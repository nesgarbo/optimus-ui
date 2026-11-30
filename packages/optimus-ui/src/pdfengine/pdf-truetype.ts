/**
 * TrueType and OpenType fonts: reading them, measuring text, cutting a subset out of one, and embedding one in a document as a Type0 font.
 *
 * A font with TrueType outlines is cut down to the glyphs the document uses and embedded as CIDFontType2. A font with CFF outlines
 * (`.otf`) is embedded whole as CIDFontType0, with the glyph index as the CID, which is right for the usual name-keyed CFF.
 */
import type { PdfDocument } from './pdf-document';
import { PdfDict, PdfName, PdfRef, PdfStream, PdfString, type PdfObject } from './pdf-objects';

const utf16 = new TextDecoder('utf-16be');
const latin1 = new TextDecoder('latin1');

interface Table {
    offset: number;
    length: number;
}

/**
 * A font file that has been read.
 *
 * @group Interface
 */
export class TrueTypeFont {
    readonly tables = new Map<string, Table>();
    readonly view: DataView;
    readonly isCff: boolean;
    readonly unitsPerEm: number;
    readonly numGlyphs: number;
    readonly bbox: [number, number, number, number];
    /**
     * Typographic ascent and descent in font units; `descent` is negative.
     */
    readonly ascent: number;
    readonly descent: number;
    readonly capHeight: number;
    readonly italicAngle: number;
    readonly postScriptName: string;
    private readonly hMetrics: number;
    private readonly longLoca: boolean;
    private cmapOffset = -1;
    private cmapFormat = 0;
    private symbolic = false;

    private constructor(
        readonly bytes: Uint8Array,
        base: number
    ) {
        this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

        const tag = this.view.getUint32(base);

        if (tag !== 0x00010000 && tag !== 0x74727565 && tag !== 0x4f54544f) throw new Error('Not a TrueType or OpenType font');

        const count = this.view.getUint16(base + 4);

        for (let i = 0; i < count; i++) {
            const at = base + 12 + i * 16;
            const name = String.fromCharCode(bytes[at], bytes[at + 1], bytes[at + 2], bytes[at + 3]);

            this.tables.set(name, { offset: this.view.getUint32(at + 8), length: this.view.getUint32(at + 12) });
        }

        this.isCff = this.tables.has('CFF ') && !this.tables.has('glyf');

        const head = this.table('head');
        const hhea = this.table('hhea');
        const maxp = this.table('maxp');

        if (!head || !hhea || !maxp) throw new Error('The font lacks a required table');

        this.unitsPerEm = this.view.getUint16(head + 18) || 1000;
        this.bbox = [this.view.getInt16(head + 36), this.view.getInt16(head + 38), this.view.getInt16(head + 40), this.view.getInt16(head + 42)];
        this.longLoca = this.view.getInt16(head + 50) === 1;
        this.ascent = this.view.getInt16(hhea + 4);
        this.descent = this.view.getInt16(hhea + 6);
        this.hMetrics = this.view.getUint16(hhea + 34);
        this.numGlyphs = this.view.getUint16(maxp + 4);

        const os2 = this.table('OS/2');
        const post = this.table('post');
        const cap = os2 !== null && this.tables.get('OS/2')!.length >= 90 && this.view.getUint16(os2) >= 2 ? this.view.getInt16(os2 + 88) : 0;

        this.capHeight = cap || this.ascent;
        this.italicAngle = post !== null ? this.view.getInt32(post + 4) / 65536 : 0;
        this.postScriptName = this.readName(6) || 'Font';
        this.selectCmap();
    }

    /**
     * Reads a font file: TrueType (`.ttf`), OpenType with either kind of outlines (`.otf`), or the first font of a collection. Throws when it is none of them.
     */
    static parse(input: Uint8Array | ArrayBuffer): TrueTypeFont {
        const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);

        if (bytes.length < 12) throw new Error('Not a font');

        const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        const base = view.getUint32(0) === 0x74746366 ? view.getUint32(12) : 0;

        return new TrueTypeFont(bytes, base);
    }

    private table(name: string): number | null {
        return this.tables.get(name)?.offset ?? null;
    }

    private readName(id: number): string {
        const at = this.table('name');

        if (at === null) return '';

        const count = this.view.getUint16(at + 2);
        const strings = at + this.view.getUint16(at + 4);

        for (let i = 0; i < count; i++) {
            const record = at + 6 + i * 12;

            if (this.view.getUint16(record + 6) !== id) continue;

            const platform = this.view.getUint16(record);
            const length = this.view.getUint16(record + 8);
            const start = strings + this.view.getUint16(record + 10);
            const raw = this.bytes.subarray(start, start + length);

            return (platform === 1 ? latin1.decode(raw) : utf16.decode(raw)).replace(/[^\x21-\x7e]/g, '');
        }

        return '';
    }

    private selectCmap(): void {
        const at = this.table('cmap');

        if (at === null) return;

        const count = this.view.getUint16(at + 2);
        let best = -1;
        let bestScore = -1;

        for (let i = 0; i < count; i++) {
            const record = at + 4 + i * 8;
            const platform = this.view.getUint16(record);
            const encoding = this.view.getUint16(record + 2);
            const offset = at + this.view.getUint32(record + 4);
            const format = this.view.getUint16(offset);
            const score = platform === 3 && encoding === 10 ? 6 : platform === 0 && (format === 12 || encoding === 4) ? 5 : platform === 3 && encoding === 1 ? 4 : platform === 0 ? 3 : platform === 3 && encoding === 0 ? 2 : platform === 1 ? 1 : 0;

            if ((format === 4 || format === 12 || format === 0 || format === 6) && score > bestScore) {
                best = i;
                bestScore = score;
            }
        }

        if (best < 0) return;

        const record = at + 4 + best * 8;

        this.symbolic = this.view.getUint16(record) === 3 && this.view.getUint16(record + 2) === 0;
        this.cmapOffset = at + this.view.getUint32(record + 4);
        this.cmapFormat = this.view.getUint16(this.cmapOffset);
    }

    /**
     * The glyph that shows a Unicode code point, or 0 (`.notdef`) when the font has none.
     */
    glyphIndex(codePoint: number): number {
        if (this.cmapOffset < 0) return 0;

        const gid = this.lookup(codePoint);

        if (gid) return gid;

        return this.symbolic && codePoint < 0x100 ? this.lookup(0xf000 + codePoint) : 0;
    }

    private lookup(cp: number): number {
        const { view } = this;
        const at = this.cmapOffset;

        switch (this.cmapFormat) {
            case 0:
                return cp < 256 ? view.getUint8(at + 6 + cp) : 0;
            case 6: {
                const first = view.getUint16(at + 6);
                const count = view.getUint16(at + 8);

                return cp >= first && cp < first + count ? view.getUint16(at + 10 + (cp - first) * 2) : 0;
            }
            case 4: {
                if (cp > 0xffff) return 0;

                const segments = view.getUint16(at + 6) >> 1;
                const ends = at + 14;
                const starts = ends + segments * 2 + 2;
                const deltas = starts + segments * 2;
                const ranges = deltas + segments * 2;
                let low = 0;
                let high = segments - 1;

                while (low <= high) {
                    const mid = (low + high) >> 1;

                    if (cp > view.getUint16(ends + mid * 2)) low = mid + 1;
                    else if (cp < view.getUint16(starts + mid * 2)) high = mid - 1;
                    else {
                        const delta = view.getInt16(deltas + mid * 2);
                        const range = view.getUint16(ranges + mid * 2);

                        if (range === 0) return (cp + delta) & 0xffff;

                        const glyph = view.getUint16(ranges + mid * 2 + range + (cp - view.getUint16(starts + mid * 2)) * 2);

                        return glyph ? (glyph + delta) & 0xffff : 0;
                    }
                }

                return 0;
            }
            case 12: {
                const groups = view.getUint32(at + 12);
                let low = 0;
                let high = groups - 1;

                while (low <= high) {
                    const mid = (low + high) >> 1;
                    const g = at + 16 + mid * 12;

                    if (cp > view.getUint32(g + 4)) low = mid + 1;
                    else if (cp < view.getUint32(g)) high = mid - 1;
                    else return view.getUint32(g + 8) + (cp - view.getUint32(g));
                }

                return 0;
            }
        }

        return 0;
    }

    /**
     * The advance width of a glyph in font units.
     */
    advance(gid: number): number {
        const hmtx = this.table('hmtx');

        if (hmtx === null || this.hMetrics === 0) return 0;

        return this.view.getUint16(hmtx + Math.min(gid, this.hMetrics - 1) * 4);
    }

    private leftBearing(gid: number): number {
        const hmtx = this.table('hmtx')!;

        if (gid < this.hMetrics) return this.view.getInt16(hmtx + gid * 4 + 2);

        return this.view.getInt16(hmtx + this.hMetrics * 4 + (gid - this.hMetrics) * 2);
    }

    /**
     * The width of a text at a size, in points. A character the font lacks counts as `.notdef`.
     */
    widthOfText(text: string, size: number): number {
        let total = 0;

        for (const char of text) total += this.advance(this.glyphIndex(char.codePointAt(0)!));

        return (total * size) / this.unitsPerEm;
    }

    /**
     * How far the font rises above the baseline at a size, in points.
     */
    ascentAtSize(size: number): number {
        return (this.ascent * size) / this.unitsPerEm;
    }

    /**
     * Whether the font has a glyph for every character of the text.
     */
    covers(text: string): boolean {
        for (const char of text) {
            const cp = char.codePointAt(0)!;

            if (cp === 10 || cp === 13) continue;
            if (!this.glyphIndex(cp)) return false;
        }

        return true;
    }

    private glyphRange(gid: number): [number, number] {
        const loca = this.table('loca')!;
        const glyf = this.table('glyf')!;

        if (this.longLoca) return [glyf + this.view.getUint32(loca + gid * 4), glyf + this.view.getUint32(loca + gid * 4 + 4)];

        return [glyf + this.view.getUint16(loca + gid * 2) * 2, glyf + this.view.getUint16(loca + gid * 2 + 2) * 2];
    }

    /**
     * The glyphs a composite glyph is made of.
     */
    private components(gid: number): number[] {
        const [start, end] = this.glyphRange(gid);

        if (end - start < 10 || this.view.getInt16(start) >= 0) return [];

        const out: number[] = [];
        let at = start + 10;
        let flags: number;

        do {
            flags = this.view.getUint16(at);
            out.push(this.view.getUint16(at + 2));
            at += 4 + (flags & 1 ? 4 : 2);

            if (flags & 0x8) at += 2;
            else if (flags & 0x40) at += 4;
            else if (flags & 0x80) at += 8;
        } while (flags & 0x20 && at < end);

        return out;
    }

    /**
     * A font file holding only some glyphs, in the order given: the first one given becomes glyph 0 of the new font, and so on. Glyph 0 of the
     * old font (`.notdef`) must be first. The parts of composite glyphs are added after the given ones; the result lists the old glyph of each new one.
     * Only TrueType outlines can be cut. A PDF needs no `cmap`; give `unicodes` (new glyph to code point) to write one anyway, so that the file is a font on its own.
     */
    subset(glyphs: readonly number[], unicodes?: ReadonlyMap<number, number>): { data: Uint8Array; glyphs: number[] } {
        if (this.isCff) throw new Error('A font with CFF outlines cannot be subset');

        const order = [...glyphs];
        const index = new Map<number, number>();

        order.forEach((g, i) => index.set(g, i));

        for (let i = 0; i < order.length; i++) {
            for (const part of this.components(order[i])) {
                if (!index.has(part)) {
                    index.set(part, order.length);
                    order.push(part);
                }
            }
        }

        const pieces: Uint8Array[] = [];
        const loca = new DataView(new ArrayBuffer((order.length + 1) * 4));
        let size = 0;

        order.forEach((gid, i) => {
            const [start, end] = this.glyphRange(gid);
            const data = this.bytes.slice(start, Math.max(start, end));

            if (data.length >= 10 && (data[0] & 0x80) !== 0) {
                const view = new DataView(data.buffer);
                let at = 10;
                let flags: number;

                do {
                    flags = view.getUint16(at);
                    view.setUint16(at + 2, index.get(view.getUint16(at + 2))!);
                    at += 4 + (flags & 1 ? 4 : 2);

                    if (flags & 0x8) at += 2;
                    else if (flags & 0x40) at += 4;
                    else if (flags & 0x80) at += 8;
                } while (flags & 0x20 && at < data.length);
            }

            loca.setUint32(i * 4, size);

            const padded = (data.length + 3) & ~3;

            pieces.push(data);
            size += padded;
        });

        loca.setUint32(order.length * 4, size);

        const glyf = new Uint8Array(size);
        let at = 0;

        for (const piece of pieces) {
            glyf.set(piece, at);
            at += (piece.length + 3) & ~3;
        }

        const hmtx = new Uint8Array(order.length * 4);
        const hv = new DataView(hmtx.buffer);

        order.forEach((gid, i) => {
            hv.setUint16(i * 4, this.advance(gid));
            hv.setInt16(i * 4 + 2, this.leftBearing(gid));
        });

        const copy = (name: string, patch?: (data: Uint8Array) => void): Uint8Array | null => {
            const t = this.tables.get(name);

            if (!t) return null;

            const data = this.bytes.slice(t.offset, t.offset + t.length);

            patch?.(data);

            return data;
        };
        const head = copy('head', (d) => {
            const v = new DataView(d.buffer);

            v.setUint32(8, 0);
            v.setInt16(50, 1);
        })!;
        const hhea = copy('hhea', (d) => new DataView(d.buffer).setUint16(34, order.length))!;
        const maxp = copy('maxp', (d) => new DataView(d.buffer).setUint16(4, order.length))!;
        const files: [string, Uint8Array][] = [
            ['cvt ', copy('cvt ')!],
            ['fpgm', copy('fpgm')!],
            ['glyf', glyf],
            ['head', head],
            ['hhea', hhea],
            ['hmtx', hmtx],
            ['loca', new Uint8Array(loca.buffer)],
            ['maxp', maxp],
            ['prep', copy('prep')!]
        ];
        const present = files.filter(([, d]) => d);

        if (unicodes) present.push(['cmap', buildCmap(unicodes)], ['name', buildName(this.postScriptName)], ['post', buildPost()]);

        present.sort((a, b) => (a[0] < b[0] ? -1 : 1));

        return { data: assembleFont(present), glyphs: order };
    }
}

/**
 * A `name` table that holds only the PostScript name, and a `post` table of format 3: what a library needs to take a cut for a font.
 */
function buildName(name: string): Uint8Array {
    const out = new Uint8Array(18 + name.length * 2);
    const view = new DataView(out.buffer);

    view.setUint16(2, 1);
    view.setUint16(4, 18);
    view.setUint16(6, 3);
    view.setUint16(8, 1);
    view.setUint16(10, 0x409);
    view.setUint16(12, 6);
    view.setUint16(14, name.length * 2);

    for (let i = 0; i < name.length; i++) view.setUint16(18 + i * 2, name.charCodeAt(i));

    return out;
}

function buildPost(): Uint8Array {
    const out = new Uint8Array(32);

    new DataView(out.buffer).setUint32(0, 0x00030000);

    return out;
}

/**
 * A `cmap` table with one format 4 subtable for (3, 1): each code point of the Basic Multilingual Plane gets a segment of its own.
 */
function buildCmap(unicodes: ReadonlyMap<number, number>): Uint8Array {
    const entries = [...unicodes.entries()].filter(([, cp]) => cp < 0xffff).sort((a, b) => a[1] - b[1]);
    const segments = entries.length + 1;
    const length = 16 + segments * 8;
    const out = new Uint8Array(12 + length);
    const view = new DataView(out.buffer);

    view.setUint16(2, 1);
    view.setUint16(4, 3);
    view.setUint16(6, 1);
    view.setUint32(8, 12);

    const base = 12;

    view.setUint16(base, 4);
    view.setUint16(base + 2, length);
    view.setUint16(base + 6, segments * 2);

    const ends = base + 14;
    const starts = ends + segments * 2 + 2;
    const deltas = starts + segments * 2;

    entries.forEach(([gid, cp], i) => {
        view.setUint16(ends + i * 2, cp);
        view.setUint16(starts + i * 2, cp);
        view.setUint16(deltas + i * 2, (gid - cp) & 0xffff);
    });

    view.setUint16(ends + entries.length * 2, 0xffff);
    view.setUint16(starts + entries.length * 2, 0xffff);
    view.setUint16(deltas + entries.length * 2, 1);

    return out;
}

function checksum(data: Uint8Array): number {
    let sum = 0;

    for (let i = 0; i < data.length; i += 4) sum = (sum + (((data[i] << 24) | (data[i + 1] << 16) | ((data[i + 2] ?? 0) << 8) | (data[i + 3] ?? 0)) >>> 0)) >>> 0;

    return sum;
}

function assembleFont(tables: [string, Uint8Array][]): Uint8Array {
    const count = tables.length;
    let total = 12 + count * 16;

    for (const [, d] of tables) total += (d.length + 3) & ~3;

    const out = new Uint8Array(total);
    const view = new DataView(out.buffer);
    let power = 1;
    let log = 0;

    while (power * 2 <= count) {
        power *= 2;
        log++;
    }

    view.setUint32(0, 0x00010000);
    view.setUint16(4, count);
    view.setUint16(6, power * 16);
    view.setUint16(8, log);
    view.setUint16(10, count * 16 - power * 16);

    let at = 12 + count * 16;
    let headAt = -1;

    tables.forEach(([name, data], i) => {
        const entry = 12 + i * 16;

        for (let k = 0; k < 4; k++) out[entry + k] = name.charCodeAt(k);

        view.setUint32(entry + 4, checksum(data));
        view.setUint32(entry + 8, at);
        view.setUint32(entry + 12, data.length);
        out.set(data, at);

        if (name === 'head') headAt = at;

        at += (data.length + 3) & ~3;
    });

    if (headAt >= 0) view.setUint32(headAt + 8, (0xb1b0afba - checksum(out)) >>> 0);

    return out;
}

// -------------------------------------------------------------------------------------------------
// Embedding
// -------------------------------------------------------------------------------------------------

function hex4(n: number): string {
    return n.toString(16).toUpperCase().padStart(4, '0');
}

function utf16Hex(codePoint: number): string {
    if (codePoint < 0x10000) return hex4(codePoint);

    const c = codePoint - 0x10000;

    return hex4(0xd800 + (c >> 10)) + hex4(0xdc00 + (c & 0x3ff));
}

/**
 * A font in a document. Text is turned into the codes the font is addressed in with `encode`; the font program is written when the document is saved.
 *
 * @group Interface
 */
export class EmbeddedFont {
    /**
     * The font dictionary to name in a page's `/Font` resources.
     */
    readonly ref: PdfRef;
    private readonly glyphs: number[] = [0];
    private readonly byGlyph = new Map<number, number>([[0, 0]]);
    private readonly unicode = new Map<number, number>();

    constructor(
        private readonly doc: PdfDocument,
        readonly font: TrueTypeFont,
        private readonly subset: boolean
    ) {
        this.ref = doc.add(null);
        this.write();
        doc.onBeforeSave(() => this.write());
    }

    /**
     * The codes (two bytes each) that show a text.
     */
    encode(text: string): Uint8Array {
        const out: number[] = [];

        for (const char of text) {
            const cp = char.codePointAt(0)!;
            const gid = this.font.glyphIndex(cp);
            let code = gid;

            if (this.subset && !this.font.isCff) {
                let known = this.byGlyph.get(gid);

                if (known === undefined) {
                    known = this.glyphs.length;
                    this.glyphs.push(gid);
                    this.byGlyph.set(gid, known);
                }

                code = known;
            }

            if (gid && !this.unicode.has(code)) this.unicode.set(code, cp);

            out.push(code >> 8, code & 0xff);
        }

        return Uint8Array.from(out);
    }

    /**
     * The codes as a hex string for a content stream: `<0041>`.
     */
    encodeHex(text: string): string {
        let out = '<';

        for (const b of this.encode(text)) out += b.toString(16).padStart(2, '0');

        return out + '>';
    }

    private write(): void {
        const { font, doc } = this;
        const scale = 1000 / font.unitsPerEm;
        const whole = !this.subset || font.isCff;
        const base = font.postScriptName.replace(/[^A-Za-z0-9-]/g, '') || 'Font';
        let tag = 'AAAAAA';

        if (!whole) {
            let h = 0;

            for (const g of this.glyphs) h = (h * 31 + g) >>> 0;

            tag = Array.from({ length: 6 }, (_, i) => String.fromCharCode(65 + ((h >>> (i * 4)) % 26))).join('');
        }

        const name = PdfName.of(whole ? base : `${tag}+${base}`);
        let program: Uint8Array;
        let widths: Map<number, number>;

        if (whole) {
            program = font.bytes;
            widths = new Map();

            // The widths of the glyphs in use; the rest get the default.
            for (const gid of this.byGlyph.keys()) widths.set(gid, font.advance(gid));
            for (const code of this.unicode.keys()) widths.set(code, font.advance(code));
        } else {
            const cut = font.subset(this.glyphs);

            program = cut.data;
            widths = new Map(cut.glyphs.map((g, i) => [i, font.advance(g)]));
        }

        const stream = new PdfStream(new PdfDict(font.isCff ? { Subtype: PdfName.of('OpenType') } : { Length1: program.length }), program);
        const fileRef = doc.add(stream);
        const descriptor = doc.add(
            new PdfDict({
                Type: PdfName.of('FontDescriptor'),
                FontName: name,
                Flags: 4,
                FontBBox: font.bbox.map((n) => Math.round(n * scale)),
                ItalicAngle: font.italicAngle,
                Ascent: Math.round(font.ascent * scale),
                Descent: Math.round(font.descent * scale),
                CapHeight: Math.round(font.capHeight * scale),
                StemV: 80,
                [font.isCff ? 'FontFile3' : 'FontFile2']: fileRef
            })
        );

        const ids = [...widths.keys()].sort((a, b) => a - b);
        const w: PdfObject[] = [];

        for (let i = 0; i < ids.length;) {
            let j = i;

            while (j + 1 < ids.length && ids[j + 1] === ids[j] + 1) j++;

            w.push(
                ids[i],
                ids.slice(i, j + 1).map((id) => Math.round(widths.get(id)! * scale))
            );
            i = j + 1;
        }

        const cid = new PdfDict({
            Type: PdfName.of('Font'),
            Subtype: PdfName.of(font.isCff ? 'CIDFontType0' : 'CIDFontType2'),
            BaseFont: name,
            CIDSystemInfo: new PdfDict({ Registry: PdfString.fromText('Adobe'), Ordering: PdfString.fromText('Identity'), Supplement: 0 }),
            FontDescriptor: descriptor,
            DW: 1000,
            W: w
        });

        if (!font.isCff) cid.set('CIDToGIDMap', PdfName.of('Identity'));

        const entries = [...this.unicode.entries()].sort((a, b) => a[0] - b[0]);
        let cmap =
            '/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n';

        for (let i = 0; i < entries.length; i += 100) {
            const chunk = entries.slice(i, i + 100);

            cmap += `${chunk.length} beginbfchar\n${chunk.map(([code, cp]) => `<${hex4(code)}> <${utf16Hex(cp)}>`).join('\n')}\nendbfchar\n`;
        }

        cmap += 'endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend\n';

        const toUnicode = doc.add(
            new PdfStream(
                new PdfDict(),
                Uint8Array.from(cmap, (c) => c.charCodeAt(0))
            )
        );

        doc.set(
            this.ref,
            new PdfDict({
                Type: PdfName.of('Font'),
                Subtype: PdfName.of('Type0'),
                BaseFont: name,
                Encoding: PdfName.of('Identity-H'),
                DescendantFonts: [doc.add(cid)],
                ToUnicode: toUnicode
            })
        );
    }
}

/**
 * Embeds a TrueType or OpenType font in a document. With `subset` (the default) a TrueType font keeps only the glyphs the text written with it uses.
 *
 * @group Method
 */
export function embedFont(doc: PdfDocument, font: TrueTypeFont | Uint8Array | ArrayBuffer, options: { subset?: boolean } = {}): EmbeddedFont {
    return new EmbeddedFont(doc, font instanceof TrueTypeFont ? font : TrueTypeFont.parse(font), options.subset !== false);
}
