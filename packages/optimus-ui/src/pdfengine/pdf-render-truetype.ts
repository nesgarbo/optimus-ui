/**
 * A reader of TrueType and OpenType font programs for drawing: glyph outlines, advances and the `cmap` lookups.
 * The outlines are read here instead of being handed to the browser, so a subset that a browser would refuse (no `cmap`,
 * no `name`) still draws.
 */
import { CffFont, parseCff } from './pdf-cff';
import type { GlyphOutline, GlyphShape } from './pdf-cff';

interface CmapTable {
    platform: number;
    encoding: number;
    offset: number;
}

/**
 * A parsed TrueType or OpenType font.
 *
 * @group Interface
 */
export class TrueTypeFont {
    unitsPerEm = 1000;
    glyphCount = 0;
    cff: CffFont | null = null;
    cmaps: CmapTable[] = [];
    private view!: DataView;
    private tables = new Map<string, { offset: number; length: number }>();
    private longLoca = false;
    private metrics = 0;
    private readonly cache = new Map<number, GlyphShape | null>();

    static parse(data: Uint8Array): TrueTypeFont | null {
        try {
            const font = new TrueTypeFont();

            font.view = new DataView(data.buffer, data.byteOffset, data.byteLength);

            return font.read(data) ? font : null;
        } catch {
            return null;
        }
    }

    private read(data: Uint8Array): boolean {
        const v = this.view;
        let base = 0;

        // A collection: take its first font.
        if (v.getUint32(0) === 0x74746366) base = v.getUint32(12);

        const count = v.getUint16(base + 4);

        for (let i = 0; i < count; i++) {
            const p = base + 12 + i * 16;
            const tag = String.fromCharCode(data[p], data[p + 1], data[p + 2], data[p + 3]);

            this.tables.set(tag, { offset: v.getUint32(p + 8), length: v.getUint32(p + 12) });
        }

        const head = this.tables.get('head');
        const maxp = this.tables.get('maxp');

        if (head) {
            this.unitsPerEm = v.getUint16(head.offset + 18) || 1000;
            this.longLoca = v.getInt16(head.offset + 50) !== 0;
        }

        if (maxp) this.glyphCount = v.getUint16(maxp.offset + 4);

        const hhea = this.tables.get('hhea');

        if (hhea) this.metrics = v.getUint16(hhea.offset + 34);

        const cff = this.tables.get('CFF ');

        if (cff) {
            this.cff = parseCff(data.subarray(cff.offset, cff.offset + cff.length));

            if (!this.cff) return false;

            this.glyphCount = this.cff.glyphCount;
        } else if (!this.tables.has('glyf') || !this.tables.has('loca')) {
            return false;
        }

        const cmap = this.tables.get('cmap');

        if (cmap) {
            const n = v.getUint16(cmap.offset + 2);

            for (let i = 0; i < n; i++) {
                const p = cmap.offset + 4 + i * 8;

                this.cmaps.push({ platform: v.getUint16(p), encoding: v.getUint16(p + 2), offset: cmap.offset + v.getUint32(p + 4) });
            }
        }

        return true;
    }

    hasCmap(platform: number, encoding: number): boolean {
        return this.cmaps.some((c) => c.platform === platform && c.encoding === encoding);
    }

    /**
     * The glyph a `cmap` subtable gives a code, 0 when it has none or there is no such subtable.
     */
    lookup(platform: number, encoding: number, code: number): number {
        const table = this.cmaps.find((c) => c.platform === platform && c.encoding === encoding);

        if (!table) return 0;

        const v = this.view;
        const o = table.offset;
        const format = v.getUint16(o);

        if (format === 0) return code < 256 ? v.getUint8(o + 6 + code) : 0;

        if (format === 6) {
            const first = v.getUint16(o + 6);
            const n = v.getUint16(o + 8);

            return code >= first && code < first + n ? v.getUint16(o + 10 + (code - first) * 2) : 0;
        }

        if (format === 4) {
            const segments = v.getUint16(o + 6) >> 1;
            const ends = o + 14;
            const starts = ends + segments * 2 + 2;
            const deltas = starts + segments * 2;
            const offsets = deltas + segments * 2;

            for (let s = 0; s < segments; s++) {
                if (code > v.getUint16(ends + s * 2)) continue;

                const start = v.getUint16(starts + s * 2);

                if (code < start) return 0;

                const range = v.getUint16(offsets + s * 2);
                const delta = v.getInt16(deltas + s * 2);

                if (range === 0) return (code + delta) & 0xffff;

                const g = v.getUint16(offsets + s * 2 + range + (code - start) * 2);

                return g ? (g + delta) & 0xffff : 0;
            }

            return 0;
        }

        if (format === 12) {
            const groups = v.getUint32(o + 12);

            for (let g = 0; g < groups; g++) {
                const p = o + 16 + g * 12;
                const start = v.getUint32(p);
                const end = v.getUint32(p + 4);

                if (code >= start && code <= end) return v.getUint32(p + 8) + (code - start);
            }
        }

        return 0;
    }

    advance(gid: number): number {
        const hmtx = this.tables.get('hmtx');

        if (!hmtx || !this.metrics) return this.cff?.glyph(gid)?.width ?? this.unitsPerEm;

        return this.view.getUint16(hmtx.offset + Math.min(gid, this.metrics - 1) * 4);
    }

    glyph(gid: number): GlyphShape | null {
        if (gid < 0 || gid >= this.glyphCount) return null;

        if (this.cff) return this.cff.glyph(gid);

        let shape = this.cache.get(gid);

        if (shape === undefined) {
            try {
                const outline = this.outline(gid, 0);

                shape = { outline, width: this.advance(gid) };
            } catch {
                shape = null;
            }

            this.cache.set(gid, shape);
        }

        return shape;
    }

    private outline(gid: number, depth: number): GlyphOutline {
        const v = this.view;
        const loca = this.tables.get('loca')!;
        const glyf = this.tables.get('glyf')!;
        const from = this.longLoca ? v.getUint32(loca.offset + gid * 4) : v.getUint16(loca.offset + gid * 2) * 2;
        const to = this.longLoca ? v.getUint32(loca.offset + gid * 4 + 4) : v.getUint16(loca.offset + gid * 2 + 2) * 2;

        if (to <= from || depth > 6) return [];

        let p = glyf.offset + from;
        const contours = v.getInt16(p);

        p += 10;

        if (contours < 0) return this.composite(p, depth);

        const ends: number[] = [];

        for (let i = 0; i < contours; i++, p += 2) ends.push(v.getUint16(p));

        const points = contours ? ends[contours - 1] + 1 : 0;

        p += 2 + v.getUint16(p);

        const flags: number[] = [];

        while (flags.length < points) {
            const f = v.getUint8(p++);

            flags.push(f);

            if (f & 8) for (let r = v.getUint8(p++); r > 0 && flags.length < points; r--) flags.push(f);
        }

        const xs: number[] = [];
        const ys: number[] = [];
        let value = 0;

        for (const f of flags) {
            if (f & 2) {
                const d = v.getUint8(p++);

                value += f & 16 ? d : -d;
            } else if (!(f & 16)) {
                value += v.getInt16(p);
                p += 2;
            }

            xs.push(value);
        }

        value = 0;

        for (const f of flags) {
            if (f & 4) {
                const d = v.getUint8(p++);

                value += f & 32 ? d : -d;
            } else if (!(f & 32)) {
                value += v.getInt16(p);
                p += 2;
            }

            ys.push(value);
        }

        const out: number[] = [];
        let start = 0;

        for (const end of ends) {
            contour(out, xs, ys, flags, start, end);
            start = end + 1;
        }

        return out;
    }

    private composite(start: number, depth: number): GlyphOutline {
        const v = this.view;
        const out: number[] = [];
        let p = start;
        let flags: number;

        do {
            flags = v.getUint16(p);

            const gid = v.getUint16(p + 2);
            let dx: number;
            let dy: number;

            p += 4;

            if (flags & 1) {
                dx = flags & 2 ? v.getInt16(p) : v.getUint16(p);
                dy = flags & 2 ? v.getInt16(p + 2) : v.getUint16(p + 2);
                p += 4;
            } else {
                dx = flags & 2 ? v.getInt8(p) : v.getUint8(p);
                dy = flags & 2 ? v.getInt8(p + 1) : v.getUint8(p + 1);
                p += 2;
            }

            let a = 1;
            let b = 0;
            let c = 0;
            let d = 1;

            if (flags & 8) {
                a = d = v.getInt16(p) / 16384;
                p += 2;
            } else if (flags & 0x40) {
                a = v.getInt16(p) / 16384;
                d = v.getInt16(p + 2) / 16384;
                p += 4;
            } else if (flags & 0x80) {
                a = v.getInt16(p) / 16384;
                b = v.getInt16(p + 2) / 16384;
                c = v.getInt16(p + 4) / 16384;
                d = v.getInt16(p + 6) / 16384;
                p += 8;
            }

            const part = this.outline(gid, depth + 1);

            for (let i = 0; i < part.length;) {
                const op = part[i];
                const count = op === 0 || op === 1 ? 2 : op === 2 ? 6 : op === 4 ? 4 : 0;

                out.push(op);

                for (let k = 0; k < count; k += 2) {
                    const x = part[i + 1 + k];
                    const y = part[i + 2 + k];

                    out.push(a * x + c * y + (flags & 2 ? dx : 0), b * x + d * y + (flags & 2 ? dy : 0));
                }

                i += 1 + count;
            }
        } while (flags & 0x20);

        return out;
    }
}

function contour(out: number[], xs: number[], ys: number[], flags: number[], first: number, last: number): void {
    const n = last - first + 1;

    if (n < 2) return;

    const on = (i: number): boolean => (flags[first + (((i % n) + n) % n)] & 1) !== 0;
    const px = (i: number): number => xs[first + (((i % n) + n) % n)];
    const py = (i: number): number => ys[first + (((i % n) + n) % n)];
    let s = 0;
    let sx: number;
    let sy: number;
    let count = n - 1;

    while (s < n && !on(s)) s++;

    if (s === n) {
        // Every point is off the curve: start at the middle of the first two.
        sx = (px(0) + px(1)) / 2;
        sy = (py(0) + py(1)) / 2;
        s = 0;
        count = n;
    } else {
        sx = px(s);
        sy = py(s);
        s++;
    }

    out.push(0, sx, sy);

    let cx = 0;
    let cy = 0;
    let pending = false;

    for (let k = 0; k < count; k++) {
        const x = px(s + k);
        const y = py(s + k);

        if (on(s + k)) {
            if (pending) out.push(4, cx, cy, x, y);
            else out.push(1, x, y);

            pending = false;
        } else {
            if (pending) out.push(4, cx, cy, (cx + x) / 2, (cy + y) / 2);

            cx = x;
            cy = y;
            pending = true;
        }
    }

    if (pending) out.push(4, cx, cy, sx, sy);

    out.push(3);
}
