/**
 * CMaps: the tables that split the string of a composite font into character codes and turn a code into a CID, and the
 * `/ToUnicode` tables that turn a code into text.
 *
 * Only embedded CMaps and the Identity ones are available; a predefined CMap by any other name reads as two-byte codes
 * with the code as CID, which is right for the Unicode ones with an embedded font.
 */
import { parseContentStream } from './pdf-parser';
import { PdfName, PdfStream, PdfString } from './pdf-objects';
import type { PdfObject, PdfReader } from './pdf-objects';

interface CodeSpace {
    length: number;
    low: number[];
    high: number[];
}

interface Range {
    low: number;
    high: number;
    value: number;
}

interface UnicodeRange {
    low: number;
    high: number;
    text: string[];
}

function codeOf(bytes: Uint8Array): number {
    let code = 0;

    for (let i = 0; i < bytes.length; i++) code = code * 256 + bytes[i];

    return code;
}

function utf16(bytes: Uint8Array): string {
    let out = '';

    if (bytes.length === 1) return String.fromCharCode(bytes[0]);

    for (let i = 0; i + 1 < bytes.length; i += 2) out += String.fromCharCode((bytes[i] << 8) | bytes[i + 1]);

    return out;
}

/**
 * A parsed CMap.
 *
 * @group Interface
 */
export class CMap {
    vertical = false;
    /**
     * Whether codes are two bytes that are their own CID (Identity-H and Identity-V, and the predefined maps that are taken for them).
     */
    identity = false;
    /**
     * The name of a predefined CMap this one stands in for.
     */
    predefined: string | null = null;
    parent: CMap | null = null;
    private readonly spaces: CodeSpace[] = [];
    private readonly cidRanges: Range[] = [];
    private readonly unicodeChars = new Map<number, string>();
    private readonly unicodeRanges: UnicodeRange[] = [];
    private sorted = true;

    static identityMap(vertical: boolean, name: string | null = null): CMap {
        const map = new CMap();

        map.identity = true;
        map.vertical = vertical;
        map.predefined = name;
        map.spaces.push({ length: 2, low: [0, 0], high: [255, 255] });

        return map;
    }

    /**
     * Reads the next code of a string. `length` is how many bytes it took, always at least one.
     */
    readCode(data: Uint8Array, pos: number): { code: number; length: number } {
        const spaces = this.spaces.length ? this.spaces : (this.parent?.spaces ?? []);
        let code = 0;

        for (let n = 1; n <= 4 && pos + n <= data.length; n++) {
            code = code * 256 + data[pos + n - 1];

            for (const space of spaces) {
                if (space.length !== n) continue;

                let inside = true;

                for (let i = 0; i < n; i++) {
                    const b = data[pos + i];

                    if (b < space.low[i] || b > space.high[i]) {
                        inside = false;
                        break;
                    }
                }

                if (inside) return { code, length: n };
            }
        }

        // No codespace matches: consume the shortest one the map defines, as readers do.
        const shortest = spaces.length ? Math.min(...spaces.map((s) => s.length)) : 1;
        const length = Math.min(shortest, data.length - pos);

        return { code: codeOf(data.subarray(pos, pos + length)), length: Math.max(length, 1) };
    }

    /**
     * The CID of a code, or 0 when the map does not cover it.
     */
    cid(code: number): number {
        if (this.identity) return code;

        if (!this.sorted) {
            this.cidRanges.sort((a, b) => a.low - b.low);
            this.sorted = true;
        }

        const ranges = this.cidRanges;
        let low = 0;
        let high = ranges.length - 1;

        while (low <= high) {
            const mid = (low + high) >> 1;
            const range = ranges[mid];

            if (code < range.low) high = mid - 1;
            else if (code > range.high) low = mid + 1;
            else return range.value + (code - range.low);
        }

        return this.parent ? this.parent.cid(code) : this.predefined || this.cidRanges.length === 0 ? code : 0;
    }

    /**
     * The text a code stands for in a ToUnicode map.
     */
    unicode(code: number): string | undefined {
        const single = this.unicodeChars.get(code);

        if (single !== undefined) return single;

        for (const range of this.unicodeRanges) {
            if (code < range.low || code > range.high) continue;

            if (range.text.length > 1) return range.text[code - range.low];

            const base = range.text[0];

            if (!base) return undefined;

            return base.slice(0, -1) + String.fromCharCode(base.charCodeAt(base.length - 1) + (code - range.low));
        }

        return this.parent?.unicode(code);
    }

    get hasUnicode(): boolean {
        return this.unicodeChars.size > 0 || this.unicodeRanges.length > 0;
    }

    /**
     * Adds the definitions of CMap source text.
     */
    parse(bytes: Uint8Array): { useCMap: string | null } {
        let useCMap: string | null = null;

        for (const { op, args } of parseContentStream(bytes)) {
            switch (op) {
                case 'endcodespacerange':
                    for (let i = 0; i + 1 < args.length; i += 2) {
                        const low = args[i];
                        const high = args[i + 1];

                        if (low instanceof PdfString && high instanceof PdfString && low.bytes.length === high.bytes.length && low.bytes.length > 0) {
                            this.spaces.push({ length: low.bytes.length, low: Array.from(low.bytes), high: Array.from(high.bytes) });
                        }
                    }

                    break;
                case 'endcidrange':
                    for (let i = 0; i + 2 < args.length; i += 3) {
                        const low = args[i];
                        const high = args[i + 1];
                        const cid = args[i + 2];

                        if (low instanceof PdfString && high instanceof PdfString && typeof cid === 'number') {
                            this.cidRanges.push({ low: codeOf(low.bytes), high: codeOf(high.bytes), value: cid });
                            this.sorted = false;
                        }
                    }

                    break;
                case 'endcidchar':
                    for (let i = 0; i + 1 < args.length; i += 2) {
                        const code = args[i];
                        const cid = args[i + 1];

                        if (code instanceof PdfString && typeof cid === 'number') {
                            const c = codeOf(code.bytes);

                            this.cidRanges.push({ low: c, high: c, value: cid });
                            this.sorted = false;
                        }
                    }

                    break;
                case 'endbfchar':
                    for (let i = 0; i + 1 < args.length; i += 2) {
                        const code = args[i];
                        const text = args[i + 1];

                        if (code instanceof PdfString && text instanceof PdfString) this.unicodeChars.set(codeOf(code.bytes), utf16(text.bytes));
                    }

                    break;
                case 'endbfrange':
                    for (let i = 0; i + 2 < args.length; i += 3) {
                        const low = args[i];
                        const high = args[i + 1];
                        const target = args[i + 2];

                        if (!(low instanceof PdfString) || !(high instanceof PdfString)) continue;

                        if (target instanceof PdfString) {
                            this.unicodeRanges.push({ low: codeOf(low.bytes), high: codeOf(high.bytes), text: [utf16(target.bytes)] });
                        } else if (Array.isArray(target)) {
                            this.unicodeRanges.push({ low: codeOf(low.bytes), high: codeOf(high.bytes), text: target.map((t) => (t instanceof PdfString ? utf16(t.bytes) : '')) });
                        }
                    }

                    break;
                case 'usecmap':
                    if (args[0] instanceof PdfName) useCMap = args[0].value;

                    break;
                case 'def':
                    // `/WMode 1 def` makes the writing direction vertical.
                    if (args.length >= 2 && args[args.length - 2] instanceof PdfName && (args[args.length - 2] as PdfName).value === 'WMode') this.vertical = args[args.length - 1] === 1;

                    break;
                default:
                    break;
            }
        }

        return { useCMap };
    }
}

function predefined(name: string): CMap {
    // Identity-H/V and the Unicode CMaps are taken as two-byte codes that map to themselves.
    return CMap.identityMap(/-V$/.test(name) || name === 'V', name);
}

/**
 * Loads the `/Encoding` of a composite font or a `/ToUnicode` entry: a name, or a stream with the CMap source.
 *
 * @group Method
 */
export async function loadCMap(reader: PdfReader, object: PdfObject | undefined, depth = 0): Promise<CMap | null> {
    const resolved = reader.resolve(object);

    if (resolved instanceof PdfName) return predefined(resolved.value);

    if (!(resolved instanceof PdfStream) || depth > 4) return null;

    try {
        const map = new CMap();
        const { data } = await reader.decodeStream(resolved);
        const { useCMap } = map.parse(data);
        const wmode = reader.getNumber(resolved.dict, 'WMode');

        if (wmode === 1) map.vertical = true;

        const parent = resolved.dict.get('UseCMap');

        if (parent) map.parent = await loadCMap(reader, parent, depth + 1);
        else if (useCMap) map.parent = predefined(useCMap);

        return map;
    } catch {
        return null;
    }
}
