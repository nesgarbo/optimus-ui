/**
 * Fonts for drawing: turns the font dictionaries of a page into objects that split a string into glyphs, each with its
 * advance and either an outline (embedded programs: TrueType, OpenType, CFF, Type 1), a character for a similar system
 * font (fonts that are not embedded) or a content stream (Type 3).
 */
import { outlineToPath } from './pdf-cff';
import type { CffFont, GlyphShape } from './pdf-cff';
import { parseCff } from './pdf-cff';
import { CMap, loadCMap } from './pdf-cmap';
import { baseEncoding, glyphToUnicode } from './pdf-glyphlist';
import type { BaseEncodingName } from './pdf-glyphlist';
import { PdfDict, PdfName, PdfStream } from './pdf-objects';
import type { PdfObject, PdfReader } from './pdf-objects';
import { resolveStandardFontName, standardFontMetrics } from './pdf-fonts-standard';
import { TrueTypeFont } from './pdf-render-truetype';
import type { Type1Font } from './pdf-type1';
import { parseType1 } from './pdf-type1';

/**
 * One glyph of a shown string.
 *
 * @group Interface
 */
export interface GlyphInfo {
    code: number;
    /**
     * The advance in thousandths of the font size.
     */
    width: number;
    isSpace: boolean;
    path: Path2D | null;
    text: string | null;
    charProc: PdfStream | null;
    /**
     * Vertical writing: where the glyph's origin is from the position vector, and the advance down.
     */
    vx: number;
    vy: number;
    w1: number;
}

type Program = { kind: 'tt'; font: TrueTypeFont } | { kind: 'cff'; font: CffFont } | { kind: 't1'; font: Type1Font } | null;

const MAC_ROMAN_NAMES = (): readonly string[] => baseEncoding('MacRomanEncoding');
let measureContext: { font: string; measureText(text: string): { width: number } } | null = null;

function measure(css: string, text: string): number {
    if (!measureContext) {
        const canvas = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(1, 1) : Object.assign(document.createElement('canvas'), { width: 1, height: 1 });

        measureContext = canvas.getContext('2d') as typeof measureContext;
    }

    measureContext!.font = css;

    return measureContext!.measureText(text).width * 10;
}

function sniff(bytes: Uint8Array): Program {
    if (bytes.length < 4) return null;

    const tag = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);

    if (tag === 'OTTO' || tag === 'true' || tag === 'ttcf' || (bytes[0] === 0 && bytes[1] === 1 && bytes[2] === 0 && bytes[3] === 0)) {
        const font = TrueTypeFont.parse(bytes);

        return font ? { kind: 'tt', font } : null;
    }

    if (bytes[0] === 1 && bytes[1] === 0) {
        const font = parseCff(bytes);

        return font ? { kind: 'cff', font } : null;
    }

    const font = parseType1(bytes);

    return font ? { kind: 't1', font } : null;
}

async function embeddedProgram(reader: PdfReader, descriptor: PdfDict | null): Promise<Program> {
    if (!descriptor) return null;

    for (const key of ['FontFile2', 'FontFile3', 'FontFile']) {
        const stream = reader.getStream(descriptor, key);

        if (!stream) continue;

        try {
            const program = sniff((await reader.decodeStream(stream)).data);

            if (program) return program;
        } catch {
            // A broken program falls back to a system font.
        }
    }

    return null;
}

function familyOf(name: string, flags: number): { family: string; weight: number; italic: boolean } {
    const plain = name.replace(/^[A-Z]{6}\+/, '');
    const lower = plain.toLowerCase();
    const bold = /bold|black|heavy|demi|semibold/.test(lower) || (flags & (1 << 18)) !== 0;
    const italic = /italic|oblique/.test(lower) || (flags & 64) !== 0;
    let family: string;

    if (/helvetica|arial/.test(lower)) family = 'Helvetica, Arial, sans-serif';
    else if (/times/.test(lower)) family = '"Times New Roman", Times, serif';
    else if (/courier/.test(lower)) family = '"Courier New", Courier, monospace';
    else if (/symbol/.test(lower)) family = 'Symbol, "Apple Symbols", serif';
    else if (/dingbats/.test(lower)) family = '"Zapf Dingbats", "Apple Symbols", sans-serif';
    else {
        const first = plain.replace(/[-,].*$/, '').replace(/([a-z])([A-Z])/g, '$1 $2');
        const generic = flags & 1 ? 'monospace' : flags & 2 ? 'serif' : 'sans-serif';

        family = `"${first}", ${generic}`;
    }

    return { family, weight: bold ? 700 : 400, italic };
}

function numberList(reader: PdfReader, value: PdfObject | undefined): number[] {
    const array = reader.resolve(value);

    return Array.isArray(array) ? array.map((v) => Number(reader.resolve(v)) || 0) : [];
}

/**
 * A font as the renderer draws it.
 *
 * @group Interface
 */
export class RenderFont {
    kind: 'path' | 'system' | 'type3' = 'system';
    vertical = false;
    fontMatrix: number[] = [0.001, 0, 0, 0.001, 0, 0];
    css = { family: 'sans-serif', weight: 400, italic: false };
    type3Resources: PdfDict | null = null;
    private readonly glyphCache = new Map<number, GlyphInfo>();
    private makeGlyph: (code: number, cid: number, isSpace: boolean) => GlyphInfo = () => {
        throw new Error('font not loaded');
    };
    private cmap: CMap | null = null;

    static async load(reader: PdfReader, dict: PdfDict): Promise<RenderFont> {
        const font = new RenderFont();

        try {
            await font.init(reader, dict);
        } catch {
            font.kind = 'system';
            font.makeGlyph = (code, _cid, isSpace) => ({ code, width: 500, isSpace, path: null, text: code >= 32 ? String.fromCharCode(code) : null, charProc: null, vx: 0, vy: 0, w1: 0 });
        }

        return font;
    }

    /**
     * Splits a shown string into glyphs.
     */
    glyphs(bytes: Uint8Array): GlyphInfo[] {
        const out: GlyphInfo[] = [];

        if (this.cmap) {
            for (let i = 0; i < bytes.length;) {
                const { code, length } = this.cmap.readCode(bytes, i);

                i += length;
                out.push(this.glyph(code, length === 1 && code === 32));
            }
        } else {
            for (let i = 0; i < bytes.length; i++) out.push(this.glyph(bytes[i], bytes[i] === 32));
        }

        return out;
    }

    private glyph(code: number, isSpace: boolean): GlyphInfo {
        let glyph = this.glyphCache.get(code);

        if (!glyph) {
            glyph = this.makeGlyph(code, this.cmap ? this.cmap.cid(code) : code, isSpace);
            this.glyphCache.set(code, glyph);
        }

        return glyph;
    }

    private async init(reader: PdfReader, dict: PdfDict): Promise<void> {
        const subtype = reader.getName(dict, 'Subtype') ?? 'Type1';

        if (subtype === 'Type0') return this.initComposite(reader, dict);
        if (subtype === 'Type3') return this.initType3(reader, dict);

        return this.initSimple(reader, dict, subtype);
    }

    private async initSimple(reader: PdfReader, dict: PdfDict, subtype: string): Promise<void> {
        const baseFont = reader.getName(dict, 'BaseFont') ?? '';
        const descriptor = reader.getDict(dict, 'FontDescriptor');
        const flags = (descriptor && reader.getNumber(descriptor, 'Flags')) || 0;
        const program = await embeddedProgram(reader, descriptor);
        const standard = resolveStandardFontName(baseFont);
        const metrics = standard ? standardFontMetrics(baseFont) : null;
        const symbolic = standard === 'Symbol' || standard === 'ZapfDingbats' || ((flags & 4) !== 0 && (flags & 32) === 0);
        const encoding = reader.resolve(dict.get('Encoding'));
        const differences: string[] = [];
        let base: BaseEncodingName | null = null;
        const encodingNames: Record<string, BaseEncodingName> = {
            WinAnsiEncoding: 'WinAnsiEncoding',
            MacRomanEncoding: 'MacRomanEncoding',
            MacExpertEncoding: 'MacExpertEncoding',
            StandardEncoding: 'StandardEncoding'
        };

        if (encoding instanceof PdfName) {
            base = encodingNames[encoding.value] ?? null;
        } else if (encoding instanceof PdfDict) {
            base = encodingNames[reader.getName(encoding, 'BaseEncoding') ?? ''] ?? null;

            let code = 0;

            for (const item of reader.getArray(encoding, 'Differences') ?? []) {
                const v = reader.resolve(item);

                if (typeof v === 'number') code = v;
                else if (v instanceof PdfName) differences[code++] = v.value;
            }
        }

        const hasEncoding = base !== null || differences.length > 0;

        if (!base && !program) base = standard === 'Symbol' ? 'SymbolEncoding' : standard === 'ZapfDingbats' ? 'ZapfDingbatsEncoding' : subtype === 'TrueType' ? 'WinAnsiEncoding' : 'StandardEncoding';

        const nameOf = (code: number): string => differences[code] || (base ? baseEncoding(base)[code] : '') || '';
        const firstChar = reader.getNumber(dict, 'FirstChar') ?? 0;
        const widths = numberList(reader, dict.get('Widths'));
        const missing = (descriptor && reader.getNumber(descriptor, 'MissingWidth')) || 0;
        const toUnicode = dict.get('ToUnicode') ? await loadCMap(reader, dict.get('ToUnicode')) : null;
        const finish = (code: number, isSpace: boolean, shape: GlyphShape | null, scale: number, path: Path2D | null, text: string | null, natural: number): GlyphInfo => {
            let width: number;
            const i = code - firstChar;

            if (widths.length && i >= 0 && i < widths.length) width = widths[i];
            else if (widths.length) width = missing;
            else if (metrics) width = metrics.widthOfGlyph(nameOf(code)) ?? metrics.widths(code);
            else width = shape ? shape.width * scale * 1000 : natural;

            return { code, width, isSpace, path, text, charProc: null, vx: 0, vy: 0, w1: 0 };
        };

        this.css = familyOf(baseFont, flags || (metrics?.flags ?? 0));

        if (program) {
            this.kind = 'path';

            const cache = new Map<number, Path2D | null>();
            const pathOf = (key: number, shape: GlyphShape | null): Path2D | null => {
                if (!shape) return null;

                let path = cache.get(key);

                if (path === undefined) {
                    path = shape.outline.length ? outlineToPath(shape.outline) : null;
                    cache.set(key, path);
                }

                return path;
            };

            if (program.kind === 't1') {
                const font = program.font;

                this.fontMatrix = font.fontMatrix;
                this.makeGlyph = (code, _cid, isSpace) => {
                    const name = differences[code] || (base ? baseEncoding(base)[code] : '') || font.encoding[code];
                    const shape = font.glyph(name) ?? font.glyph('.notdef');

                    return finish(code, isSpace, shape, font.fontMatrix[0], pathOf(code, shape), null, 0);
                };
            } else if (program.kind === 'cff') {
                const font = program.font;

                this.fontMatrix = font.fontMatrix;
                this.makeGlyph = (code, _cid, isSpace) => {
                    const name = nameOf(code);
                    const gid = (name ? font.gidOfName(name) : undefined) ?? font.gidOfCode(code) ?? (font.isCID ? font.gidOfCid(code) : undefined) ?? 0;
                    const shape = font.glyph(gid);

                    return finish(code, isSpace, shape, font.fontMatrix[0], pathOf(code, shape), null, 0);
                };
            } else {
                const font = program.font;

                this.fontMatrix = font.cff ? font.cff.fontMatrix : [1 / font.unitsPerEm, 0, 0, 1 / font.unitsPerEm, 0, 0];
                this.makeGlyph = (code, _cid, isSpace) => {
                    const gid = this.trueTypeGid(font, code, nameOf(code), symbolic, hasEncoding);
                    const shape = font.glyph(gid);
                    const natural = (font.advance(gid) * 1000) / font.unitsPerEm;

                    return finish(code, isSpace, shape, this.fontMatrix[0], pathOf(code, shape), null, natural);
                };
            }

            return;
        }

        this.kind = 'system';
        this.makeGlyph = (code, _cid, isSpace) => {
            const name = nameOf(code);
            let unicode = name ? glyphToUnicode(name) : undefined;
            const mapped = toUnicode?.unicode(code);

            if (mapped && (unicode === undefined || !name)) unicode = mapped.codePointAt(0);

            if (unicode === undefined && code >= 32) unicode = code;

            const text = unicode !== undefined && unicode > 32 ? String.fromCodePoint(unicode) : null;
            const css = `${this.css.italic ? 'italic ' : ''}${this.css.weight} 100px ${this.css.family}`;

            return finish(code, isSpace, null, 0.001, null, text, isSpace ? 278 : text ? measure(css, text) : 500);
        };
    }

    private trueTypeGid(font: TrueTypeFont, code: number, name: string, symbolic: boolean, hasEncoding: boolean): number {
        const unicode = name ? glyphToUnicode(name) : undefined;
        const viaUnicode = (): number => {
            if (unicode === undefined) return 0;

            for (const [p, e] of [
                [3, 1],
                [3, 10],
                [0, 3],
                [0, 4],
                [0, 0],
                [0, 1]
            ]) {
                const gid = font.lookup(p, e, unicode);

                if (gid) return gid;
            }

            if (font.hasCmap(1, 0)) {
                const mac = MAC_ROMAN_NAMES().indexOf(name);

                if (mac >= 0) return font.lookup(1, 0, mac);
            }

            return 0;
        };
        const viaCode = (): number => {
            for (const c of [code, 0xf000 + code, 0xf100 + code, 0xf200 + code]) {
                const gid = font.lookup(3, 0, c);

                if (gid) return gid;
            }

            return font.lookup(1, 0, code) || font.lookup(3, 1, code);
        };
        let gid = hasEncoding && !symbolic ? viaUnicode() || viaCode() : viaCode() || viaUnicode();

        if (!gid && !font.cmaps.length) gid = code;

        if (!gid && font.cff) {
            const named = name ? font.cff.gidOfName(name) : undefined;

            gid = named ?? font.cff.gidOfCode(code) ?? 0;
        }

        return gid;
    }

    private async initType3(reader: PdfReader, dict: PdfDict): Promise<void> {
        const matrix = numberList(reader, dict.get('FontMatrix'));
        const procs = reader.getDict(dict, 'CharProcs');
        const encoding = reader.getDict(dict, 'Encoding');
        const names: string[] = [];
        const firstChar = reader.getNumber(dict, 'FirstChar') ?? 0;
        const widths = numberList(reader, dict.get('Widths'));
        let code = 0;

        for (const item of (encoding && reader.getArray(encoding, 'Differences')) || []) {
            const v = reader.resolve(item);

            if (typeof v === 'number') code = v;
            else if (v instanceof PdfName) names[code++] = v.value;
        }

        this.kind = 'type3';
        this.fontMatrix = matrix.length === 6 ? matrix : [0.001, 0, 0, 0.001, 0, 0];
        this.type3Resources = reader.getDict(dict, 'Resources');
        this.makeGlyph = (c, _cid, isSpace) => {
            const proc = procs && names[c] ? reader.getStream(procs, names[c]) : null;
            const w = widths[c - firstChar] ?? 0;

            return { code: c, width: w * this.fontMatrix[0] * 1000, isSpace, path: null, text: null, charProc: proc, vx: 0, vy: 0, w1: 0 };
        };
    }

    private async initComposite(reader: PdfReader, dict: PdfDict): Promise<void> {
        const descendants = reader.getArray(dict, 'DescendantFonts');
        const cidFont = descendants ? reader.resolve(descendants[0]) : null;

        if (!(cidFont instanceof PdfDict)) throw new Error('no descendant');

        const baseFont = reader.getName(cidFont, 'BaseFont') ?? reader.getName(dict, 'BaseFont') ?? '';
        const descriptor = reader.getDict(cidFont, 'FontDescriptor');
        const flags = (descriptor && reader.getNumber(descriptor, 'Flags')) || 0;
        const program = await embeddedProgram(reader, descriptor);
        const cmap = (await loadCMap(reader, dict.get('Encoding'))) ?? CMap.identityMap(false);
        const toUnicode = dict.get('ToUnicode') ? await loadCMap(reader, dict.get('ToUnicode')) : null;
        const defaultWidth = reader.getNumber(cidFont, 'DW') ?? 1000;
        const widths = new Map<number, number>();
        const verticalWidths = new Map<number, [number, number, number]>();
        const [dw2y, dw2w] = ((): [number, number] => {
            const v = numberList(reader, cidFont.get('DW2'));

            return v.length >= 2 ? [v[0], v[1]] : [880, -1000];
        })();

        this.cmap = cmap;
        this.vertical = cmap.vertical;
        this.css = familyOf(baseFont, flags);

        const w = reader.getArray(cidFont, 'W') ?? [];

        for (let i = 0; i < w.length;) {
            const first = Number(reader.resolve(w[i]));
            const second = reader.resolve(w[i + 1]);

            if (Array.isArray(second)) {
                second.forEach((v, k) => widths.set(first + k, Number(reader.resolve(v)) || 0));
                i += 2;
            } else {
                const width = Number(reader.resolve(w[i + 2])) || 0;

                for (let c = first; c <= Number(second) && c - first < 70000; c++) widths.set(c, width);

                i += 3;
            }
        }

        if (this.vertical) {
            const w2 = reader.getArray(cidFont, 'W2') ?? [];

            for (let i = 0; i < w2.length;) {
                const first = Number(reader.resolve(w2[i]));
                const second = reader.resolve(w2[i + 1]);

                if (Array.isArray(second)) {
                    for (let k = 0; k + 2 < second.length; k += 3) verticalWidths.set(first + k / 3, [Number(reader.resolve(second[k])), Number(reader.resolve(second[k + 1])), Number(reader.resolve(second[k + 2]))]);

                    i += 2;
                } else {
                    const entry: [number, number, number] = [Number(reader.resolve(w2[i + 2])), Number(reader.resolve(w2[i + 3])), Number(reader.resolve(w2[i + 4]))];

                    for (let c = first; c <= Number(second) && c - first < 70000; c++) verticalWidths.set(c, entry);

                    i += 5;
                }
            }
        }

        const gidMap = reader.getStream(cidFont, 'CIDToGIDMap');
        const gids = gidMap ? (await reader.decodeStream(gidMap)).data : null;
        const cache = new Map<number, Path2D | null>();
        const metrics = (cid: number, code: number): { width: number; vx: number; vy: number; w1: number } => {
            const width = widths.get(cid) ?? defaultWidth;
            const v = verticalWidths.get(cid);

            void code;

            return v ? { width, w1: v[0], vx: v[1], vy: v[2] } : { width, w1: dw2w, vx: width / 2, vy: dw2y };
        };

        if (program && program.kind !== 't1') {
            this.kind = 'path';

            const font = program.kind === 'tt' ? program.font : null;
            const cff = program.kind === 'cff' ? program.font : (font?.cff ?? null);

            this.fontMatrix = cff ? cff.fontMatrix : [1 / (font?.unitsPerEm ?? 1000), 0, 0, 1 / (font?.unitsPerEm ?? 1000), 0, 0];
            this.makeGlyph = (code, cid, isSpace) => {
                let shape: GlyphShape | null;

                if (cff) shape = cff.glyph(cff.gidOfCid(cid) ?? 0);
                else {
                    const gid = gids ? (gids[cid * 2] << 8) | gids[cid * 2 + 1] : cid;

                    shape = font!.glyph(gid);
                }

                let path = cache.get(cid);

                if (path === undefined) {
                    path = shape && shape.outline.length ? outlineToPath(shape.outline) : null;
                    cache.set(cid, path);
                }

                return { code, path, text: null, charProc: null, isSpace, ...metrics(cid, code) };
            };

            return;
        }

        this.kind = 'system';
        this.makeGlyph = (code, cid, isSpace) => {
            let text = toUnicode?.unicode(code) ?? null;

            if (!text && cmap.predefined && /UCS2|UTF16/.test(cmap.predefined)) text = String.fromCharCode(code);

            return { code, path: null, text: text && text.trim() ? text : null, charProc: null, isSpace, ...metrics(cid, code) };
        };
    }
}
