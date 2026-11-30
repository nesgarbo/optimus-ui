/**
 * A reader of bare CFF font programs (`FontFile3` of subtype `Type1C` or `CIDFontType0C`, and the `CFF ` table of an OpenType
 * font): it parses the tables and runs the Type 2 charstrings into outlines.
 */
import { baseEncoding } from './pdf-glyphlist';

/**
 * A glyph outline as a flat list of commands: `0 x y` move, `1 x y` line, `2 x1 y1 x2 y2 x y` cubic curve, `4 cx cy x y`
 * quadratic curve and `3` close, in glyph units with y up.
 *
 * @group Types
 */
export type GlyphOutline = number[];

/**
 * A glyph: its outline and its advance width in glyph units.
 *
 * @group Interface
 */
export interface GlyphShape {
    outline: GlyphOutline;
    width: number;
}

/**
 * Builds a `Path2D` from an outline.
 *
 * @group Method
 */
export function outlineToPath(outline: GlyphOutline): Path2D {
    const path = new Path2D();

    for (let i = 0; i < outline.length;) {
        switch (outline[i]) {
            case 0:
                path.moveTo(outline[i + 1], outline[i + 2]);
                i += 3;
                break;
            case 1:
                path.lineTo(outline[i + 1], outline[i + 2]);
                i += 3;
                break;
            case 2:
                path.bezierCurveTo(outline[i + 1], outline[i + 2], outline[i + 3], outline[i + 4], outline[i + 5], outline[i + 6]);
                i += 7;
                break;
            case 4:
                path.quadraticCurveTo(outline[i + 1], outline[i + 2], outline[i + 3], outline[i + 4]);
                i += 5;
                break;
            default:
                path.closePath();
                i += 1;
        }
    }

    return path;
}

/**
 * Moves every point of an outline.
 *
 * @group Method
 */
export function translateOutline(outline: GlyphOutline, dx: number, dy: number): GlyphOutline {
    const out: number[] = [];

    for (let i = 0; i < outline.length;) {
        const op = outline[i];

        out.push(op);

        const count = op === 0 || op === 1 ? 2 : op === 2 ? 6 : op === 4 ? 4 : 0;

        for (let k = 0; k < count; k += 2) out.push(outline[i + 1 + k] + dx, outline[i + 2 + k] + dy);

        i += 1 + count;
    }

    return out;
}

const STANDARD_STRINGS =
    '.notdef space exclam quotedbl numbersign dollar percent ampersand quoteright parenleft parenright asterisk plus comma hyphen period slash zero one two three four five six seven eight nine colon semicolon less equal greater question at A B C D E F G H I J K L M N O P Q R S T U V W X Y Z bracketleft backslash bracketright asciicircum underscore quoteleft a b c d e f g h i j k l m n o p q r s t u v w x y z braceleft bar braceright asciitilde exclamdown cent sterling fraction yen florin section currency quotesingle quotedblleft guillemotleft guilsinglleft guilsinglright fi fl endash dagger daggerdbl periodcentered paragraph bullet quotesinglbase quotedblbase quotedblright guillemotright ellipsis perthousand questiondown grave acute circumflex tilde macron breve dotaccent dieresis ring cedilla hungarumlaut ogonek caron emdash AE ordfeminine Lslash Oslash OE ordmasculine ae dotlessi lslash oslash oe germandbls onesuperior logicalnot mu trademark Eth onehalf plusminus Thorn onequarter divide brokenbar degree thorn threequarters twosuperior registered minus eth multiply threesuperior copyright Aacute Acircumflex Adieresis Agrave Aring Atilde Ccedilla Eacute Ecircumflex Edieresis Egrave Iacute Icircumflex Idieresis Igrave Ntilde Oacute Ocircumflex Odieresis Ograve Otilde Scaron Uacute Ucircumflex Udieresis Ugrave Yacute Ydieresis Zcaron aacute acircumflex adieresis agrave aring atilde ccedilla eacute ecircumflex edieresis egrave iacute icircumflex idieresis igrave ntilde oacute ocircumflex odieresis ograve otilde scaron uacute ucircumflex udieresis ugrave yacute ydieresis zcaron exclamsmall Hungarumlautsmall dollaroldstyle dollarsuperior ampersandsmall Acutesmall parenleftsuperior parenrightsuperior twodotenleader onedotenleader zerooldstyle oneoldstyle twooldstyle threeoldstyle fouroldstyle fiveoldstyle sixoldstyle sevenoldstyle eightoldstyle nineoldstyle commasuperior threequartersemdash periodsuperior questionsmall asuperior bsuperior centsuperior dsuperior esuperior isuperior lsuperior msuperior nsuperior osuperior rsuperior ssuperior tsuperior ff ffi ffl parenleftinferior parenrightinferior Circumflexsmall hyphensuperior Gravesmall Asmall Bsmall Csmall Dsmall Esmall Fsmall Gsmall Hsmall Ismall Jsmall Ksmall Lsmall Msmall Nsmall Osmall Psmall Qsmall Rsmall Ssmall Tsmall Usmall Vsmall Wsmall Xsmall Ysmall Zsmall colonmonetary onefitted rupiah Tildesmall exclamdownsmall centoldstyle Lslashsmall Scaronsmall Zcaronsmall Dieresissmall Brevesmall Caronsmall Dotaccentsmall Macronsmall figuredash hypheninferior Ogoneksmall Ringsmall Cedillasmall questiondownsmall oneeighth threeeighths fiveeighths seveneighths onethird twothirds zerosuperior foursuperior fivesuperior sixsuperior sevensuperior eightsuperior ninesuperior zeroinferior oneinferior twoinferior threeinferior fourinferior fiveinferior sixinferior seveninferior eightinferior nineinferior centinferior dollarinferior periodinferior commainferior Agravesmall Aacutesmall Acircumflexsmall Atildesmall Adieresissmall Aringsmall AEsmall Ccedillasmall Egravesmall Eacutesmall Ecircumflexsmall Edieresissmall Igravesmall Iacutesmall Icircumflexsmall Idieresissmall Ethsmall Ntildesmall Ogravesmall Oacutesmall Ocircumflexsmall Otildesmall Odieresissmall OEsmall Oslashsmall Ugravesmall Uacutesmall Ucircumflexsmall Udieresissmall Yacutesmall Thornsmall Ydieresissmall 001.000 001.001 001.002 001.003 Black Bold Book Light Medium Regular Roman Semibold'.split(
        ' '
    );

interface Index {
    count: number;
    start: number[];
    end: number[];
}

interface PrivateInfo {
    subrs: Index | null;
    defaultWidth: number;
    nominalWidth: number;
}

type Dict = Map<number, number[]>;

function readIndex(data: Uint8Array, pos: number): { index: Index; next: number } {
    const count = (data[pos] << 8) | data[pos + 1];

    if (count === 0) return { index: { count: 0, start: [], end: [] }, next: pos + 2 };

    const offSize = data[pos + 2];
    const offsets: number[] = [];
    let p = pos + 3;

    for (let i = 0; i <= count; i++) {
        let value = 0;

        for (let k = 0; k < offSize; k++) value = value * 256 + data[p++];

        offsets.push(value);
    }

    const base = p - 1;
    const start: number[] = [];
    const end: number[] = [];

    for (let i = 0; i < count; i++) {
        start.push(base + offsets[i]);
        end.push(base + offsets[i + 1]);
    }

    return { index: { count, start, end }, next: base + offsets[count] };
}

function readDict(data: Uint8Array, start: number, end: number): Dict {
    const dict: Dict = new Map();
    let operands: number[] = [];
    let p = start;

    while (p < end) {
        const b = data[p++];

        if (b <= 21) {
            const op = b === 12 ? 1200 + data[p++] : b;

            dict.set(op, operands);
            operands = [];
        } else if (b === 28) {
            operands.push(((data[p] << 24) | (data[p + 1] << 16)) >> 16);
            p += 2;
        } else if (b === 29) {
            operands.push((data[p] << 24) | (data[p + 1] << 16) | (data[p + 2] << 8) | data[p + 3]);
            p += 4;
        } else if (b === 30) {
            let text = '';

            for (let done = false; !done && p < end;) {
                const byte = data[p++];

                for (const nibble of [byte >> 4, byte & 15]) {
                    if (nibble === 15) {
                        done = true;
                        break;
                    }

                    text += nibble < 10 ? String(nibble) : nibble === 10 ? '.' : nibble === 11 ? 'E' : nibble === 12 ? 'E-' : nibble === 14 ? '-' : '';
                }
            }

            operands.push(parseFloat(text) || 0);
        } else if (b >= 32 && b <= 246) {
            operands.push(b - 139);
        } else if (b >= 247 && b <= 250) {
            operands.push((b - 247) * 256 + data[p++] + 108);
        } else if (b >= 251 && b <= 254) {
            operands.push(-(b - 251) * 256 - data[p++] - 108);
        }
    }

    return dict;
}

function subrBias(count: number): number {
    return count < 1240 ? 107 : count < 33900 ? 1131 : 32768;
}

/**
 * A parsed CFF font.
 *
 * @group Interface
 */
export class CffFont {
    isCID = false;
    glyphCount = 0;
    fontMatrix: number[] = [0.001, 0, 0, 0.001, 0, 0];
    private data!: Uint8Array;
    private strings!: Index;
    private globalSubrs!: Index;
    private charStrings!: Index;
    private charset: number[] = [];
    private encoding = new Map<number, number>();
    private privates: PrivateInfo[] = [];
    private fdSelect: Uint8Array | null = null;
    private names: Map<string, number> | null = null;
    private cids: Map<number, number> | null = null;
    private readonly cache = new Map<number, GlyphShape>();

    static parse(data: Uint8Array): CffFont | null {
        try {
            const font = new CffFont();

            font.data = data;

            return font.read() ? font : null;
        } catch {
            return null;
        }
    }

    private sidString(sid: number): string {
        if (sid < 391) return STANDARD_STRINGS[sid] ?? '';

        const i = sid - 391;

        if (i >= this.strings.count) return '';

        let s = '';

        for (let p = this.strings.start[i]; p < this.strings.end[i]; p++) s += String.fromCharCode(this.data[p]);

        return s;
    }

    private readPrivate(scope: Dict): PrivateInfo {
        const info: PrivateInfo = { subrs: null, defaultWidth: 0, nominalWidth: 0 };
        const entry = scope.get(18);

        if (!entry || entry.length < 2) return info;

        const [size, offset] = entry;
        const priv = readDict(this.data, offset, offset + size);

        info.defaultWidth = priv.get(20)?.[0] ?? 0;
        info.nominalWidth = priv.get(21)?.[0] ?? 0;

        const subrs = priv.get(19)?.[0];

        if (subrs) info.subrs = readIndex(this.data, offset + subrs).index;

        return info;
    }

    private read(): boolean {
        const data = this.data;

        if (data[0] !== 1) return false;

        let pos = data[2];
        const nameIndex = readIndex(data, pos);
        const topIndex = readIndex(data, nameIndex.next);
        const stringIndex = readIndex(data, topIndex.next);
        const globalIndex = readIndex(data, stringIndex.next);

        this.strings = stringIndex.index;
        this.globalSubrs = globalIndex.index;

        if (!topIndex.index.count) return false;

        const top = readDict(data, topIndex.index.start[0], topIndex.index.end[0]);
        const charStringsOffset = top.get(17)?.[0];

        if (!charStringsOffset) return false;

        this.charStrings = readIndex(data, charStringsOffset).index;
        this.glyphCount = this.charStrings.count;

        const matrix = top.get(1207);

        if (matrix && matrix.length === 6) this.fontMatrix = matrix;

        this.isCID = top.has(1230);

        // Charset: a SID (or a CID in a CID-keyed font) for each glyph.
        const charsetOffset = top.get(15)?.[0] ?? 0;

        this.charset = new Array(this.glyphCount).fill(0);

        if (charsetOffset > 2) {
            pos = charsetOffset;

            const format = data[pos++];

            if (format === 0) {
                for (let g = 1; g < this.glyphCount; g++, pos += 2) this.charset[g] = (data[pos] << 8) | data[pos + 1];
            } else {
                for (let g = 1; g < this.glyphCount;) {
                    const first = (data[pos] << 8) | data[pos + 1];
                    let left: number;

                    if (format === 1) {
                        left = data[pos + 2];
                        pos += 3;
                    } else {
                        left = (data[pos + 2] << 8) | data[pos + 3];
                        pos += 4;
                    }

                    for (let k = 0; k <= left && g < this.glyphCount; k++) this.charset[g++] = first + k;
                }
            }
        } else if (charsetOffset === 0) {
            // ISOAdobe: the SIDs 0 to 228 in order.
            for (let g = 1; g < this.glyphCount; g++) this.charset[g] = g;
        }

        if (this.isCID) {
            const fdArrayOffset = top.get(1236)?.[0];

            if (fdArrayOffset) {
                const fds = readIndex(data, fdArrayOffset).index;

                for (let i = 0; i < fds.count; i++) this.privates.push(this.readPrivate(readDict(data, fds.start[i], fds.end[i])));
            }

            const selectOffset = top.get(1237)?.[0];

            if (selectOffset) this.fdSelect = this.readFdSelect(selectOffset);
        } else {
            this.privates.push(this.readPrivate(top));
            this.readEncoding(top.get(16)?.[0] ?? 0);
        }

        if (!this.privates.length) this.privates.push({ subrs: null, defaultWidth: 0, nominalWidth: 0 });

        return true;
    }

    private readFdSelect(offset: number): Uint8Array {
        const data = this.data;
        const select = new Uint8Array(this.glyphCount);
        const format = data[offset];

        if (format === 0) {
            for (let g = 0; g < this.glyphCount; g++) select[g] = data[offset + 1 + g];
        } else if (format === 3) {
            const ranges = (data[offset + 1] << 8) | data[offset + 2];
            let p = offset + 3;

            for (let r = 0; r < ranges; r++, p += 3) {
                const first = (data[p] << 8) | data[p + 1];
                const fd = data[p + 2];
                const next = (data[p + 3] << 8) | data[p + 4];

                for (let g = first; g < next && g < this.glyphCount; g++) select[g] = fd;
            }
        }

        return select;
    }

    private readEncoding(offset: number): void {
        const data = this.data;

        if (offset <= 1) {
            // The Standard encoding, by glyph name. Expert is not supported and reads as Standard.
            const names = baseEncoding('StandardEncoding');
            const byName = this.nameMap();

            for (let code = 0; code < 256; code++) {
                const gid = names[code] ? byName.get(names[code]) : undefined;

                if (gid !== undefined) this.encoding.set(code, gid);
            }

            return;
        }

        let p = offset;
        const format = data[p++];

        if ((format & 127) === 0) {
            const count = data[p++];

            for (let i = 1; i <= count; i++) this.encoding.set(data[p++], i);
        } else {
            const ranges = data[p++];
            let gid = 1;

            for (let r = 0; r < ranges; r++) {
                const first = data[p++];
                const left = data[p++];

                for (let k = 0; k <= left; k++) this.encoding.set(first + k, gid++);
            }
        }

        if (format & 128) {
            const count = data[p++];

            for (let i = 0; i < count; i++) {
                const code = data[p++];
                const sid = (data[p] << 8) | data[p + 1];

                p += 2;

                const gid = this.charset.indexOf(sid);

                if (gid > 0) this.encoding.set(code, gid);
            }
        }
    }

    private nameMap(): Map<string, number> {
        if (!this.names) {
            this.names = new Map();

            if (!this.isCID) for (let g = 0; g < this.glyphCount; g++) if (!this.names.has(this.glyphName(g))) this.names.set(this.glyphName(g), g);
        }

        return this.names;
    }

    glyphName(gid: number): string {
        return this.isCID ? '' : this.sidString(this.charset[gid] ?? 0);
    }

    gidOfName(name: string): number | undefined {
        return this.nameMap().get(name);
    }

    gidOfCode(code: number): number | undefined {
        return this.encoding.get(code);
    }

    /**
     * The glyph of a CID: through the charset of a CID-keyed font, the CID itself otherwise.
     */
    gidOfCid(cid: number): number | undefined {
        if (!this.isCID) return cid < this.glyphCount ? cid : undefined;

        if (!this.cids) {
            this.cids = new Map();

            for (let g = 0; g < this.glyphCount; g++) this.cids.set(this.charset[g], g);
        }

        return this.cids.get(cid);
    }

    glyph(gid: number): GlyphShape | null {
        if (gid < 0 || gid >= this.glyphCount) return null;

        let shape = this.cache.get(gid);

        if (!shape) {
            shape = this.run(gid, 0);
            this.cache.set(gid, shape);
        }

        return shape;
    }

    private run(gid: number, depth: number): GlyphShape {
        const priv = this.privates[this.fdSelect ? Math.min(this.fdSelect[gid], this.privates.length - 1) : 0];
        const data = this.data;
        const out: number[] = [];
        const stack: number[] = [];
        const transient: number[] = [];
        let width = priv.defaultWidth;
        let widthKnown = false;
        let x = 0;
        let y = 0;
        let open = false;
        let stems = 0;
        let ops = 0;

        const takeWidth = (expected: number): void => {
            if (!widthKnown) {
                widthKnown = true;

                if (stack.length > expected) width = priv.nominalWidth + (stack.shift() as number);
            }
        };
        const moveTo = (dx: number, dy: number): void => {
            if (open) out.push(3);

            x += dx;
            y += dy;
            out.push(0, x, y);
            open = true;
        };
        const lineTo = (dx: number, dy: number): void => {
            if (!open) moveTo(0, 0);

            x += dx;
            y += dy;
            out.push(1, x, y);
        };
        const curveTo = (a: number, b: number, c: number, d: number, e: number, f: number): void => {
            if (!open) moveTo(0, 0);

            const x1 = x + a;
            const y1 = y + b;
            const x2 = x1 + c;
            const y2 = y1 + d;

            x = x2 + e;
            y = y2 + f;
            out.push(2, x1, y1, x2, y2, x, y);
        };
        const alternate = (horizontal: boolean): void => {
            const n = stack.length;

            for (let i = 0; i + 4 <= n; i += 4, horizontal = !horizontal) {
                const last = n - i === 5 ? stack[i + 4] : 0;

                if (horizontal) curveTo(stack[i], 0, stack[i + 1], stack[i + 2], last, stack[i + 3]);
                else curveTo(0, stack[i], stack[i + 1], stack[i + 2], stack[i + 3], last);
            }
        };

        const exec = (code: Uint8Array, from: number, to: number, level: number): boolean => {
            let p = from;

            while (p < to) {
                if (++ops > 200000) return true;

                const b = code[p++];

                if (b >= 32 || b === 28) {
                    if (b === 28) {
                        stack.push(((code[p] << 24) | (code[p + 1] << 16)) >> 16);
                        p += 2;
                    } else if (b <= 246) {
                        stack.push(b - 139);
                    } else if (b <= 250) {
                        stack.push((b - 247) * 256 + code[p++] + 108);
                    } else if (b <= 254) {
                        stack.push(-(b - 251) * 256 - code[p++] - 108);
                    } else {
                        stack.push(((code[p] << 24) | (code[p + 1] << 16) | (code[p + 2] << 8) | code[p + 3]) / 65536);
                        p += 4;
                    }

                    continue;
                }

                switch (b) {
                    case 1:
                    case 3:
                    case 18:
                    case 23:
                        takeWidth(stack.length & ~1);
                        stems += stack.length >> 1;
                        stack.length = 0;
                        break;
                    case 19:
                    case 20:
                        takeWidth(stack.length & ~1);
                        stems += stack.length >> 1;
                        stack.length = 0;
                        p += (stems + 7) >> 3;
                        break;
                    case 21:
                        takeWidth(2);
                        moveTo(stack[0] ?? 0, stack[1] ?? 0);
                        stack.length = 0;
                        break;
                    case 22:
                        takeWidth(1);
                        moveTo(stack[0] ?? 0, 0);
                        stack.length = 0;
                        break;
                    case 4:
                        takeWidth(1);
                        moveTo(0, stack[0] ?? 0);
                        stack.length = 0;
                        break;
                    case 5:
                        for (let i = 0; i + 2 <= stack.length; i += 2) lineTo(stack[i], stack[i + 1]);

                        stack.length = 0;
                        break;
                    case 6:
                    case 7: {
                        let horizontal = b === 6;

                        for (let i = 0; i < stack.length; i++, horizontal = !horizontal) {
                            if (horizontal) lineTo(stack[i], 0);
                            else lineTo(0, stack[i]);
                        }

                        stack.length = 0;
                        break;
                    }
                    case 8:
                        for (let i = 0; i + 6 <= stack.length; i += 6) curveTo(stack[i], stack[i + 1], stack[i + 2], stack[i + 3], stack[i + 4], stack[i + 5]);

                        stack.length = 0;
                        break;
                    case 24: {
                        let i = 0;

                        for (; i + 6 <= stack.length - 2; i += 6) curveTo(stack[i], stack[i + 1], stack[i + 2], stack[i + 3], stack[i + 4], stack[i + 5]);

                        lineTo(stack[i], stack[i + 1]);
                        stack.length = 0;
                        break;
                    }
                    case 25: {
                        let i = 0;

                        for (; i + 2 <= stack.length - 6; i += 2) lineTo(stack[i], stack[i + 1]);

                        curveTo(stack[i], stack[i + 1], stack[i + 2], stack[i + 3], stack[i + 4], stack[i + 5]);
                        stack.length = 0;
                        break;
                    }
                    case 26: {
                        let i = 0;
                        let dx1 = 0;

                        if (stack.length & 1) dx1 = stack[i++];

                        for (; i + 4 <= stack.length; i += 4, dx1 = 0) curveTo(dx1, stack[i], stack[i + 1], stack[i + 2], 0, stack[i + 3]);

                        stack.length = 0;
                        break;
                    }
                    case 27: {
                        let i = 0;
                        let dy1 = 0;

                        if (stack.length & 1) dy1 = stack[i++];

                        for (; i + 4 <= stack.length; i += 4, dy1 = 0) curveTo(stack[i], dy1, stack[i + 1], stack[i + 2], stack[i + 3], 0);

                        stack.length = 0;
                        break;
                    }
                    case 30:
                        alternate(false);
                        stack.length = 0;
                        break;
                    case 31:
                        alternate(true);
                        stack.length = 0;
                        break;
                    case 10:
                    case 29: {
                        const index = b === 10 ? priv.subrs : this.globalSubrs;
                        const n = (stack.pop() as number) + (index ? subrBias(index.count) : 0);

                        if (index && n >= 0 && n < index.count && level < 10 && exec(data, index.start[n], index.end[n], level + 1)) return true;

                        break;
                    }
                    case 11:
                        return false;
                    case 14: {
                        takeWidth(stack.length >= 4 ? 4 : 0);

                        if (stack.length >= 4 && depth < 2) {
                            const [adx, ady, bchar, achar] = stack.slice(stack.length - 4);
                            const names = baseEncoding('StandardEncoding');
                            const base = this.gidOfName(names[bchar]);
                            const accent = this.gidOfName(names[achar]);

                            if (open) out.push(3);

                            open = false;

                            if (base !== undefined) out.push(...this.run(base, depth + 1).outline);
                            if (accent !== undefined) out.push(...translateOutline(this.run(accent, depth + 1).outline, adx, ady));
                        }

                        if (open) out.push(3);

                        open = false;

                        return true;
                    }
                    case 12: {
                        const op = code[p++];

                        switch (op) {
                            case 34:
                                curveTo(stack[0], 0, stack[1], stack[2], stack[3], 0);
                                curveTo(stack[4], 0, stack[5], -stack[2], stack[6], 0);
                                break;
                            case 35:
                                curveTo(stack[0], stack[1], stack[2], stack[3], stack[4], stack[5]);
                                curveTo(stack[6], stack[7], stack[8], stack[9], stack[10], stack[11]);
                                break;
                            case 36:
                                curveTo(stack[0], stack[1], stack[2], stack[3], stack[4], 0);
                                curveTo(stack[5], 0, stack[6], stack[7], stack[8], -(stack[1] + stack[3] + stack[7]));
                                break;
                            case 37: {
                                const dx = stack[0] + stack[2] + stack[4] + stack[6] + stack[8];
                                const dy = stack[1] + stack[3] + stack[5] + stack[7] + stack[9];

                                curveTo(stack[0], stack[1], stack[2], stack[3], stack[4], stack[5]);

                                if (Math.abs(dx) > Math.abs(dy)) curveTo(stack[6], stack[7], stack[8], stack[9], stack[10], -dy);
                                else curveTo(stack[6], stack[7], stack[8], stack[9], -dx, stack[10]);

                                break;
                            }
                            case 3: {
                                const q = stack.pop() as number;
                                const a = stack.pop() as number;

                                stack.push(a && q ? 1 : 0);
                                continue;
                            }
                            case 4: {
                                const q = stack.pop() as number;
                                const a = stack.pop() as number;

                                stack.push(a || q ? 1 : 0);
                                continue;
                            }
                            case 5:
                                stack.push(stack.pop() ? 0 : 1);
                                continue;
                            case 9:
                                stack.push(Math.abs(stack.pop() as number));
                                continue;
                            case 10: {
                                const q = stack.pop() as number;

                                stack.push((stack.pop() as number) + q);
                                continue;
                            }
                            case 11: {
                                const q = stack.pop() as number;

                                stack.push((stack.pop() as number) - q);
                                continue;
                            }
                            case 12: {
                                const q = stack.pop() as number;

                                stack.push((stack.pop() as number) / (q || 1));
                                continue;
                            }
                            case 14:
                                stack.push(-(stack.pop() as number));
                                continue;
                            case 15: {
                                const q = stack.pop() as number;

                                stack.push(stack.pop() === q ? 1 : 0);
                                continue;
                            }
                            case 18:
                                stack.pop();
                                continue;
                            case 20: {
                                const i = stack.pop() as number;

                                transient[i] = stack.pop() as number;
                                continue;
                            }
                            case 21:
                                stack.push(transient[stack.pop() as number] ?? 0);
                                continue;
                            case 22: {
                                const v2 = stack.pop() as number;
                                const v1 = stack.pop() as number;
                                const s2 = stack.pop() as number;
                                const s1 = stack.pop() as number;

                                stack.push(v1 <= v2 ? s1 : s2);
                                continue;
                            }
                            case 23:
                                stack.push(0.5);
                                continue;
                            case 24: {
                                const q = stack.pop() as number;

                                stack.push((stack.pop() as number) * q);
                                continue;
                            }
                            case 26:
                                stack.push(Math.sqrt(stack.pop() as number));
                                continue;
                            case 27:
                                stack.push(stack[stack.length - 1] ?? 0);
                                continue;
                            case 28: {
                                const q = stack.pop() as number;
                                const a = stack.pop() as number;

                                stack.push(q, a);
                                continue;
                            }
                            case 29: {
                                const i = Math.max(stack.pop() as number, 0);

                                stack.push(stack[stack.length - 1 - i] ?? 0);
                                continue;
                            }
                            case 30: {
                                const j = stack.pop() as number;
                                const n = stack.pop() as number;

                                if (n > 0 && n <= stack.length) {
                                    const part = stack.splice(stack.length - n, n);
                                    const k = ((j % n) + n) % n;

                                    stack.push(...part.slice(n - k), ...part.slice(0, n - k));
                                }

                                continue;
                            }
                            default:
                                break;
                        }

                        stack.length = 0;
                        break;
                    }
                    default:
                        stack.length = 0;
                }
            }

            return false;
        };

        exec(data, this.charStrings.start[gid], this.charStrings.end[gid], 0);

        if (open) out.push(3);

        return { outline: out, width };
    }
}

/**
 * Parses a bare CFF font program. Null when the data is not one the reader understands.
 *
 * @group Method
 */
export function parseCff(data: Uint8Array): CffFont | null {
    return CffFont.parse(data);
}
