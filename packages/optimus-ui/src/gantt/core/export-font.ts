/**
 * Fonts for detached output: a reader for static TrueType files (cmap, hmtx, head, hhea, OS/2 embedding rights), text measurement, the
 * script profile (Latin, unvocalized Arabic, unpointed Hebrew, horizontal BMP CJK) and the visual ordering and Arabic joining used by the
 * PDF backend. Pure TypeScript: no platform font lookup, no DOM.
 */
import type { GanttFontSource } from '@openng/optimus-ui/types/gantt';
import { stop } from './io-util';

export interface FontInfo {
    readonly ascent: number;
    readonly bbox: readonly [number, number, number, number];
    readonly bytes: Uint8Array;
    readonly capHeight: number;
    readonly descent: number;
    readonly family: string;
    readonly id: string;
    readonly italic: boolean;
    readonly numGlyphs: number;
    readonly source: GanttFontSource;
    readonly unitsPerEm: number;
    readonly weight: number;
    /** The glyph id of a code point, or 0 when the font has none. */
    glyph(codePoint: number): number;
    /** The advance of a glyph in font units. */
    advance(glyph: number): number;
}

export type FontResult = { readonly font: FontInfo; readonly ok: true } | { readonly code: string; readonly message: string; readonly ok: false };

const fail = (code: string, message: string): FontResult => ({ code, message, ok: false });

/** Reads a static TrueType font. Rejects CFF, variable and collection fonts and fonts without embedding permission. */
export function parseTrueType(source: GanttFontSource): FontResult {
    const bytes = source.bytes;
    if (!(bytes instanceof Uint8Array) || bytes.length < 12) return fail('font-invalid', `Font ${source.id} is not a font file.`);
    if (source.embedding !== 'permitted') return fail('font-embedding-restricted', `Font ${source.id} does not permit embedding.`);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const tag = view.getUint32(0);
    if (tag === 0x4f54544f) return fail('font-format-unsupported', `Font ${source.id} is an OpenType CFF font; only static TrueType outlines are supported.`);
    if (tag === 0x74746366) return fail('font-format-unsupported', `Font ${source.id} is a font collection; supply one static TrueType font.`);
    if (tag !== 0x00010000 && tag !== 0x74727565) return fail('font-format-unsupported', `Font ${source.id} is not a TrueType font.`);
    const count = view.getUint16(4);
    const tables = new Map<string, { length: number; offset: number }>();
    for (let i = 0; i < count; i++) {
        const at = 12 + i * 16;
        if (at + 16 > bytes.length) return fail('font-invalid', `Font ${source.id} has a damaged table directory.`);
        const name = String.fromCharCode(bytes[at]!, bytes[at + 1]!, bytes[at + 2]!, bytes[at + 3]!);
        const offset = view.getUint32(at + 8);
        const length = view.getUint32(at + 12);
        if (offset + length > bytes.length) return fail('font-invalid', `Font ${source.id} has a table outside the file.`);
        tables.set(name, { length, offset });
    }
    for (const required of ['head', 'hhea', 'hmtx', 'maxp', 'cmap', 'glyf', 'loca']) if (!tables.has(required)) return fail('font-format-unsupported', `Font ${source.id} has no ${required} table; a static TrueType font is required.`);
    if (tables.has('fvar')) return fail('font-format-unsupported', `Font ${source.id} is a variable font; supply a static instance.`);
    const at = (name: string): number => (tables.get(name) as { offset: number }).offset;
    const unitsPerEm = view.getUint16(at('head') + 18);
    if (unitsPerEm < 16 || unitsPerEm > 16384) return fail('font-invalid', `Font ${source.id} has an invalid unitsPerEm.`);
    const bbox: [number, number, number, number] = [view.getInt16(at('head') + 36), view.getInt16(at('head') + 38), view.getInt16(at('head') + 40), view.getInt16(at('head') + 42)];
    const ascent = view.getInt16(at('hhea') + 4);
    const descent = view.getInt16(at('hhea') + 6);
    const metricCount = view.getUint16(at('hhea') + 34);
    const numGlyphs = view.getUint16(at('maxp') + 4);
    let capHeight = Math.round(ascent * 0.7);
    const os2 = tables.get('OS/2');
    if (os2) {
        const fsType = view.getUint16(os2.offset + 8);
        if (fsType & 0x0002) return fail('font-embedding-restricted', `Font ${source.id} is marked restricted license embedding (OS/2 fsType).`);
        if (os2.length >= 90 && view.getUint16(os2.offset) >= 2) capHeight = view.getInt16(os2.offset + 88) || capHeight;
    }
    if (metricCount === 0 || at('hmtx') + metricCount * 4 > bytes.length) return fail('font-invalid', `Font ${source.id} has damaged horizontal metrics.`);
    const cmap = readCmap(view, at('cmap'), tables.get('cmap')!.length);
    if (!cmap) return fail('font-unicode-cmap-missing', `Font ${source.id} has no Unicode cmap.`);
    const hmtx = at('hmtx');
    const font: FontInfo = {
        advance(glyph: number): number {
            const index = glyph < metricCount ? glyph : metricCount - 1;
            return view.getUint16(hmtx + index * 4);
        },
        ascent,
        bbox,
        bytes,
        capHeight,
        descent,
        family: source.family,
        glyph: cmap,
        id: source.id,
        italic: source.style === 'italic',
        numGlyphs,
        source,
        unitsPerEm,
        weight: source.weight
    };
    return { font, ok: true };
}

function readCmap(view: DataView, base: number, length: number): ((codePoint: number) => number) | null {
    const count = view.getUint16(base + 2);
    let best: { format: number; offset: number } | null = null;
    for (let i = 0; i < count; i++) {
        const platform = view.getUint16(base + 4 + i * 8);
        const encoding = view.getUint16(base + 6 + i * 8);
        const offset = base + view.getUint32(base + 8 + i * 8);
        if (offset + 4 > base + length + 0x100000) continue;
        const unicode = platform === 0 || (platform === 3 && (encoding === 1 || encoding === 10));
        if (!unicode) continue;
        const format = view.getUint16(offset);
        if (format === 12 || (format === 4 && (!best || best.format !== 12))) best = { format, offset };
    }
    if (!best) return null;
    const { format, offset } = best;
    if (format === 4) {
        const segments = view.getUint16(offset + 6) / 2;
        const ends = offset + 14;
        const starts = ends + segments * 2 + 2;
        const deltas = starts + segments * 2;
        const ranges = deltas + segments * 2;
        return (cp) => {
            if (cp > 0xffff) return 0;
            let lo = 0;
            let hi = segments - 1;
            while (lo <= hi) {
                const mid = (lo + hi) >> 1;
                const end = view.getUint16(ends + mid * 2);
                if (cp > end) lo = mid + 1;
                else if (cp < view.getUint16(starts + mid * 2)) hi = mid - 1;
                else {
                    const delta = view.getInt16(deltas + mid * 2);
                    const range = view.getUint16(ranges + mid * 2);
                    if (range === 0) return (cp + delta) & 0xffff;
                    const at = ranges + mid * 2 + range + (cp - view.getUint16(starts + mid * 2)) * 2;
                    if (at + 2 > view.byteLength) return 0;
                    const glyph = view.getUint16(at);
                    return glyph === 0 ? 0 : (glyph + delta) & 0xffff;
                }
            }
            return 0;
        };
    }
    const groups = view.getUint32(offset + 12);
    return (cp) => {
        let lo = 0;
        let hi = groups - 1;
        while (lo <= hi) {
            const mid = (lo + hi) >> 1;
            const at = offset + 16 + mid * 12;
            const start = view.getUint32(at);
            const end = view.getUint32(at + 4);
            if (cp < start) hi = mid - 1;
            else if (cp > end) lo = mid + 1;
            else return view.getUint32(at + 8) + (cp - start);
        }
        return 0;
    };
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Script profile                                                                                                                       */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

export type ScriptClass = 'latin' | 'arabic' | 'hebrew' | 'cjk' | 'neutral' | 'digit';

/**
 * Classifies a code point for the supported script profile. Returns the offending reason for what is outside it: combining marks (vowel
 * points, diacritic marks), scripts other than Latin, Arabic, Hebrew and CJK, and anything beyond the Basic Multilingual Plane.
 */
export function classify(codePoint: number): ScriptClass | { readonly unsupported: 'mark' | 'script' | 'plane' | 'control' } {
    const cp = codePoint;
    if (cp > 0xffff) return { unsupported: 'plane' };
    if (cp < 0x20 || (cp >= 0x7f && cp < 0xa0)) return { unsupported: 'control' };
    if (
        (cp >= 0x0300 && cp <= 0x036f) ||
        (cp >= 0x064b && cp <= 0x065f) ||
        cp === 0x0670 ||
        (cp >= 0x06d6 && cp <= 0x06ed) ||
        (cp >= 0x0591 && cp <= 0x05bd) ||
        cp === 0x05bf ||
        cp === 0x05c1 ||
        cp === 0x05c2 ||
        cp === 0x05c4 ||
        cp === 0x05c5 ||
        cp === 0x05c7 ||
        (cp >= 0x200c && cp <= 0x200f) ||
        (cp >= 0xfe00 && cp <= 0xfe0f) ||
        (cp >= 0x20d0 && cp <= 0x20ff)
    )
        return { unsupported: 'mark' };
    if (cp >= 0x30 && cp <= 0x39) return 'digit';
    if (cp < 0x0250 || (cp >= 0x1e00 && cp <= 0x1eff)) return /[\p{L}]/u.test(String.fromCodePoint(cp)) ? 'latin' : 'neutral';
    if ((cp >= 0x2000 && cp <= 0x206f) || (cp >= 0x20a0 && cp <= 0x20cf) || (cp >= 0x2100 && cp <= 0x2bff)) return 'neutral';
    if (cp >= 0x0600 && cp <= 0x06ff) {
        if (cp >= 0x0660 && cp <= 0x0669) return 'digit';
        if (cp === 0x060c || cp === 0x061b || cp === 0x061f || cp === 0x0640) return 'neutral';
        if (cp >= 0x0621 && cp <= 0x064a) return 'arabic';
        if (cp >= 0x066a && cp <= 0x066d) return 'neutral';
        if ((cp >= 0x0671 && cp <= 0x06d3) || cp === 0x06d5) return 'arabic';
        return { unsupported: 'script' };
    }
    if ((cp >= 0x05d0 && cp <= 0x05ea) || cp === 0x05be || cp === 0x05c0 || cp === 0x05c3 || cp === 0x05c6 || cp === 0x05f3 || cp === 0x05f4 || (cp >= 0x05f0 && cp <= 0x05f2)) return 'hebrew';
    if ((cp >= 0x3000 && cp <= 0x303f) || (cp >= 0x3040 && cp <= 0x30ff) || (cp >= 0x31f0 && cp <= 0x31ff) || (cp >= 0x3400 && cp <= 0x4dbf) || (cp >= 0x4e00 && cp <= 0x9fff) || (cp >= 0xf900 && cp <= 0xfaff) || (cp >= 0xff00 && cp <= 0xffef))
        return 'cjk';
    return { unsupported: 'script' };
}

/** The first unsupported character of a text, or null when every character is inside the profile. */
export function firstUnsupported(text: string): { char: string; reason: 'mark' | 'script' | 'plane' | 'control' } | null {
    for (const char of text) {
        const result = classify(char.codePointAt(0) as number);
        if (typeof result === 'object') return { char, reason: result.unsupported };
    }
    return null;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Arabic joining and visual order                                                                                                      */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** Presentation Forms-B code points of the unvocalized Arabic letters: [isolated, final, initial, medial] (0 = form does not exist). */
const ARABIC_FORMS: Readonly<Record<number, readonly [number, number, number, number]>> = {
    0x0621: [0xfe80, 0, 0, 0],
    0x0622: [0xfe81, 0xfe82, 0, 0],
    0x0623: [0xfe83, 0xfe84, 0, 0],
    0x0624: [0xfe85, 0xfe86, 0, 0],
    0x0625: [0xfe87, 0xfe88, 0, 0],
    0x0626: [0xfe89, 0xfe8a, 0xfe8b, 0xfe8c],
    0x0627: [0xfe8d, 0xfe8e, 0, 0],
    0x0628: [0xfe8f, 0xfe90, 0xfe91, 0xfe92],
    0x0629: [0xfe93, 0xfe94, 0, 0],
    0x062a: [0xfe95, 0xfe96, 0xfe97, 0xfe98],
    0x062b: [0xfe99, 0xfe9a, 0xfe9b, 0xfe9c],
    0x062c: [0xfe9d, 0xfe9e, 0xfe9f, 0xfea0],
    0x062d: [0xfea1, 0xfea2, 0xfea3, 0xfea4],
    0x062e: [0xfea5, 0xfea6, 0xfea7, 0xfea8],
    0x062f: [0xfea9, 0xfeaa, 0, 0],
    0x0630: [0xfeab, 0xfeac, 0, 0],
    0x0631: [0xfead, 0xfeae, 0, 0],
    0x0632: [0xfeaf, 0xfeb0, 0, 0],
    0x0633: [0xfeb1, 0xfeb2, 0xfeb3, 0xfeb4],
    0x0634: [0xfeb5, 0xfeb6, 0xfeb7, 0xfeb8],
    0x0635: [0xfeb9, 0xfeba, 0xfebb, 0xfebc],
    0x0636: [0xfebd, 0xfebe, 0xfebf, 0xfec0],
    0x0637: [0xfec1, 0xfec2, 0xfec3, 0xfec4],
    0x0638: [0xfec5, 0xfec6, 0xfec7, 0xfec8],
    0x0639: [0xfec9, 0xfeca, 0xfecb, 0xfecc],
    0x063a: [0xfecd, 0xfece, 0xfecf, 0xfed0],
    0x0641: [0xfed1, 0xfed2, 0xfed3, 0xfed4],
    0x0642: [0xfed5, 0xfed6, 0xfed7, 0xfed8],
    0x0643: [0xfed9, 0xfeda, 0xfedb, 0xfedc],
    0x0644: [0xfedd, 0xfede, 0xfedf, 0xfee0],
    0x0645: [0xfee1, 0xfee2, 0xfee3, 0xfee4],
    0x0646: [0xfee5, 0xfee6, 0xfee7, 0xfee8],
    0x0647: [0xfee9, 0xfeea, 0xfeeb, 0xfeec],
    0x0648: [0xfeed, 0xfeee, 0, 0],
    0x0649: [0xfeef, 0xfef0, 0, 0],
    0x064a: [0xfef1, 0xfef2, 0xfef3, 0xfef4]
};
const LAM_ALEF: Readonly<Record<number, readonly [number, number]>> = { 0x0622: [0xfef5, 0xfef6], 0x0623: [0xfef7, 0xfef8], 0x0625: [0xfef9, 0xfefa], 0x0627: [0xfefb, 0xfefc] };
const joinsNext = (cp: number): boolean => {
    const forms = ARABIC_FORMS[cp];
    return forms !== undefined && forms[2] !== 0;
};
const joinsPrevious = (cp: number): boolean => ARABIC_FORMS[cp] !== undefined || cp === 0x0640;

/** One drawn glyph: the code point to look up in the font and the logical characters it stands for (for text extraction). */
export interface ShapedGlyph {
    readonly codePoint: number;
    readonly logical: string;
}

/**
 * Orders a text for drawing left to right: Arabic letters take their joined presentation forms, right-to-left runs are reversed and digits
 * and Latin runs inside them keep their order. `rtl` sets the paragraph direction. The logical characters travel with each glyph.
 */
export function shapeVisual(text: string, rtl: boolean): ShapedGlyph[] {
    const chars = [...text].map((char) => char.codePointAt(0) as number);
    const kinds = chars.map((cp) => classify(cp));
    const isRtl = (i: number): boolean => kinds[i] === 'arabic' || kinds[i] === 'hebrew';
    // Joining.
    const shaped: ShapedGlyph[] = chars.map((cp) => ({ codePoint: cp, logical: String.fromCodePoint(cp) }));
    for (let i = 0; i < chars.length; i++) {
        const cp = chars[i] as number;
        if (!ARABIC_FORMS[cp]) continue;
        const previous = i > 0 && joinsNext(chars[i - 1] as number) ? 1 : 0;
        const nextCp = chars[i + 1];
        if (cp === 0x0644 && nextCp !== undefined && LAM_ALEF[nextCp]) {
            const pair = LAM_ALEF[nextCp] as readonly [number, number];
            shaped[i] = { codePoint: previous ? pair[1] : pair[0], logical: String.fromCodePoint(cp, nextCp) };
            shaped[i + 1] = { codePoint: 0, logical: '' };
            i++;
            continue;
        }
        const next = nextCp !== undefined && joinsPrevious(nextCp) ? 1 : 0;
        const forms = ARABIC_FORMS[cp] as readonly [number, number, number, number];
        const joined = previous && next && forms[3] ? forms[3] : previous && forms[1] ? forms[1] : next && forms[2] ? forms[2] : forms[0];
        shaped[i] = { codePoint: joined, logical: String.fromCodePoint(cp) };
    }
    const glyphs = shaped.filter((glyph) => glyph.codePoint !== 0);
    // Visual order: reverse each right-to-left run; in a right-to-left paragraph reverse the run order too.
    const dirOf = (index: number, glyph: ShapedGlyph): 'r' | 'l' | 'n' => {
        const logical = glyph.logical.codePointAt(0) as number;
        const kind = classify(logical);
        void index;
        if (kind === 'arabic' || kind === 'hebrew') return 'r';
        if (kind === 'latin' || kind === 'digit' || kind === 'cjk') return 'l';
        return 'n';
    };
    const runs: { dir: 'r' | 'l'; items: ShapedGlyph[] }[] = [];
    glyphs.forEach((glyph, index) => {
        let dir = dirOf(index, glyph);
        if (dir === 'n') dir = runs.length ? (runs[runs.length - 1] as { dir: 'r' | 'l' }).dir : rtl ? 'r' : 'l';
        const last = runs[runs.length - 1];
        if (last && last.dir === dir) last.items.push(glyph);
        else runs.push({ dir, items: [glyph] });
    });
    void isRtl;
    const ordered = rtl ? [...runs].reverse() : runs;
    return ordered.flatMap((run) => (run.dir === 'r' ? [...run.items].reverse() : run.items));
}

/** The width of a text in CSS pixels at a font size, using the supplied font and the visual glyph order. Missing glyphs count as zero and are reported by `missingGlyph`. */
export function textWidth(font: FontInfo, text: string, size: number, rtl = false): number {
    let units = 0;
    for (const glyph of shapeVisual(text, rtl)) units += font.advance(font.glyph(glyph.codePoint));
    return (units * size) / font.unitsPerEm;
}

/** The first character of a text that the font has no glyph for, or null. */
export function missingGlyph(font: FontInfo, text: string): string | null {
    for (const glyph of shapeVisual(text, false)) if (font.glyph(glyph.codePoint) === 0 && glyph.codePoint !== 0x20) return glyph.logical || String.fromCodePoint(glyph.codePoint);
    return null;
}

/** Whether the first strongly directional character of a text is right to left (the base direction of the paragraph). */
export function paragraphRtl(text: string): boolean {
    for (const char of text) {
        const kind = classify(char.codePointAt(0) as number);
        if (kind === 'arabic' || kind === 'hebrew') return true;
        if (kind === 'latin' || kind === 'cjk') return false;
    }
    return false;
}

/** Parses a font or stops with the diagnostic of the first problem. */
export function parseFont(source: GanttFontSource, path: string): FontInfo {
    const result = parseTrueType(source);
    if (result.ok === false) stop(result.code, result.message, { category: 'format', path });
    return result.font;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Subsetting for PDF                                                                                                                   */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

function checksum(bytes: Uint8Array): number {
    let sum = 0;
    for (let i = 0; i < bytes.length; i += 4) sum = (sum + (((bytes[i] ?? 0) << 24) | ((bytes[i + 1] ?? 0) << 16) | ((bytes[i + 2] ?? 0) << 8) | (bytes[i + 3] ?? 0))) >>> 0;
    return sum;
}

/**
 * A copy of the font that keeps the outlines of the used glyphs (and the glyphs their composites refer to) and nothing else. Glyph ids do
 * not change, so the PDF text keeps addressing the same ids. Tables not needed for drawing (cmap, OS/2, name, layout) are dropped.
 */
export function subsetFont(font: FontInfo, glyphs: Iterable<number>): Uint8Array {
    const bytes = font.bytes;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const tables = new Map<string, Uint8Array>();
    const count = view.getUint16(4);
    for (let i = 0; i < count; i++) {
        const at = 12 + i * 16;
        const tag = String.fromCharCode(bytes[at]!, bytes[at + 1]!, bytes[at + 2]!, bytes[at + 3]!);
        tables.set(tag, bytes.subarray(view.getUint32(at + 8), view.getUint32(at + 8) + view.getUint32(at + 12)));
    }
    const head = tables.get('head') as Uint8Array;
    const glyf = tables.get('glyf') as Uint8Array;
    const loca = tables.get('loca') as Uint8Array;
    const locaView = new DataView(loca.buffer, loca.byteOffset, loca.byteLength);
    const longLoca = new DataView(head.buffer, head.byteOffset, head.byteLength).getInt16(50) === 1;
    const total = font.numGlyphs;
    const offsetOf = (index: number): number => (longLoca ? locaView.getUint32(index * 4) : locaView.getUint16(index * 2) * 2);
    const glyfView = new DataView(glyf.buffer, glyf.byteOffset, glyf.byteLength);
    const used = new Set<number>([0]);
    const queue = [...glyphs].filter((gid) => gid >= 0 && gid < total);
    while (queue.length) {
        const gid = queue.pop() as number;
        if (used.has(gid)) continue;
        used.add(gid);
        const start = offsetOf(gid);
        const end = offsetOf(gid + 1);
        if (end - start < 10 || start + 10 > glyf.length) continue;
        if (glyfView.getInt16(start) >= 0) continue;
        let at = start + 10;
        for (;;) {
            if (at + 4 > glyf.length) break;
            const flags = glyfView.getUint16(at);
            queue.push(glyfView.getUint16(at + 2));
            at += 4 + (flags & 1 ? 4 : 2);
            if (flags & 8) at += 2;
            else if (flags & 0x40) at += 4;
            else if (flags & 0x80) at += 8;
            if (!(flags & 0x20)) break;
        }
    }
    const pieces: Uint8Array[] = [];
    const newLoca = new Uint8Array((total + 1) * 4);
    const newLocaView = new DataView(newLoca.buffer);
    let length = 0;
    for (let gid = 0; gid < total; gid++) {
        newLocaView.setUint32(gid * 4, length);
        if (!used.has(gid)) continue;
        const start = offsetOf(gid);
        const end = offsetOf(gid + 1);
        if (end <= start || end > glyf.length) continue;
        const piece = glyf.subarray(start, end);
        const padded = new Uint8Array(Math.ceil(piece.length / 4) * 4);
        padded.set(piece);
        pieces.push(padded);
        length += padded.length;
    }
    newLocaView.setUint32(total * 4, length);
    const newGlyf = new Uint8Array(length);
    let cursor = 0;
    for (const piece of pieces) {
        newGlyf.set(piece, cursor);
        cursor += piece.length;
    }
    const newHead = new Uint8Array(head);
    new DataView(newHead.buffer).setInt16(50, 1);
    new DataView(newHead.buffer).setUint32(8, 0);
    const out = new Map<string, Uint8Array>([
        ['glyf', newGlyf],
        ['head', newHead],
        ['hhea', tables.get('hhea') as Uint8Array],
        ['hmtx', tables.get('hmtx') as Uint8Array],
        ['loca', newLoca],
        ['maxp', tables.get('maxp') as Uint8Array]
    ]);
    for (const tag of ['cvt ', 'fpgm', 'prep']) if (tables.has(tag)) out.set(tag, tables.get(tag) as Uint8Array);
    const tags = [...out.keys()].sort();
    const headerSize = 12 + tags.length * 16;
    let size = headerSize;
    for (const tag of tags) size += Math.ceil((out.get(tag) as Uint8Array).length / 4) * 4;
    const result = new Uint8Array(size);
    const resultView = new DataView(result.buffer);
    resultView.setUint32(0, 0x00010000);
    resultView.setUint16(4, tags.length);
    const entrySelector = Math.floor(Math.log2(tags.length));
    resultView.setUint16(6, 2 ** entrySelector * 16);
    resultView.setUint16(8, entrySelector);
    resultView.setUint16(10, tags.length * 16 - 2 ** entrySelector * 16);
    let offset = headerSize;
    tags.forEach((tag, index) => {
        const data = out.get(tag) as Uint8Array;
        const at = 12 + index * 16;
        for (let i = 0; i < 4; i++) result[at + i] = tag.charCodeAt(i);
        resultView.setUint32(at + 4, checksum(data));
        resultView.setUint32(at + 8, offset);
        resultView.setUint32(at + 12, data.length);
        result.set(data, offset);
        offset += Math.ceil(data.length / 4) * 4;
    });
    // checkSumAdjustment: 0xB1B0AFBA minus the checksum of the whole file.
    const headAt = result.length ? offsetOfTag(result, 'head') : 0;
    resultView.setUint32(headAt + 8, (0xb1b0afba - checksum(result)) >>> 0);
    return result;
}

function offsetOfTag(file: Uint8Array, wanted: string): number {
    const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
    const count = view.getUint16(4);
    for (let i = 0; i < count; i++) {
        const at = 12 + i * 16;
        if (String.fromCharCode(file[at]!, file[at + 1]!, file[at + 2]!, file[at + 3]!) === wanted) return view.getUint32(at + 8);
    }
    return 0;
}
