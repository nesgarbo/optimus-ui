/**
 * The object parser of the PDF engine, and the entry point that reads a content stream as a sequence of operators.
 */
import { isRegular, isWhitespace, PDF_EOF, PdfKeyword, PdfLexer, type PdfToken } from './pdf-lexer';
import { PdfDict, PdfName, PdfRef, PdfStream, type PdfObject, PdfString } from './pdf-objects';

/**
 * Options of the parser.
 *
 * @group Interface
 */
export interface PdfParserOptions {
    /**
     * Decrypts each string as it is parsed, for the objects of an encrypted file.
     */
    decryptString?: ((bytes: Uint8Array) => Uint8Array) | null;
    /**
     * Gives the value of an indirect `/Length`, or null when it cannot be known.
     */
    resolveLength?: ((ref: PdfRef) => number | null) | null;
    /**
     * A content stream: no references (`1 0 R` is three numbers) and no streams.
     */
    content?: boolean;
}

/**
 * An object read at an offset, with its identity.
 *
 * @group Interface
 */
export interface PdfIndirectObject {
    num: number;
    gen: number;
    value: PdfObject;
}

const MAX_DEPTH = 256;
const OBJ = PdfKeyword.of('obj');
const STREAM = PdfKeyword.of('stream');
const ARRAY_START = PdfKeyword.of('[');
const ARRAY_END = PdfKeyword.of(']');
const DICT_START = PdfKeyword.of('<<');
const DICT_END = PdfKeyword.of('>>');

/**
 * The position of the first occurrence of an ASCII pattern, or -1.
 */
export function indexOfBytes(bytes: Uint8Array, pattern: string, from = 0, end = bytes.length): number {
    const first = pattern.charCodeAt(0);
    const length = pattern.length;
    const last = end - length;

    for (let i = Math.max(from, 0); i <= last; i++) {
        if (bytes[i] !== first) continue;

        let k = 1;

        while (k < length && bytes[i + k] === pattern.charCodeAt(k)) k++;

        if (k === length) return i;
    }

    return -1;
}

/**
 * The position of the last occurrence of an ASCII pattern, or -1.
 */
export function lastIndexOfBytes(bytes: Uint8Array, pattern: string, from = bytes.length - pattern.length): number {
    for (let i = Math.min(from, bytes.length - pattern.length); i >= 0; i--) {
        let k = 0;

        while (k < pattern.length && bytes[i + k] === pattern.charCodeAt(k)) k++;

        if (k === pattern.length) return i;
    }

    return -1;
}

/**
 * Builds objects out of tokens.
 *
 * @group Interface
 */
export class PdfParser {
    readonly lexer: PdfLexer;
    private readonly options: PdfParserOptions;

    constructor(
        readonly bytes: Uint8Array,
        start = 0,
        options: PdfParserOptions = {},
        end = bytes.length
    ) {
        this.lexer = new PdfLexer(bytes, start, end);
        this.options = options;
    }

    get pos(): number {
        return this.lexer.pos;
    }

    set pos(value: number) {
        this.lexer.pos = value;
    }

    /**
     * Reads the next object. A keyword that is not part of an object (an operator, `endobj`, a stray `]`) comes back as a keyword.
     */
    readObject(depth = 0): PdfToken {
        const token = this.lexer.next();

        if (token instanceof PdfKeyword) {
            if (depth > MAX_DEPTH) return null;
            if (token === ARRAY_START) return this.readArray(depth + 1);
            if (token === DICT_START) return this.readDict(depth + 1);

            return token;
        }

        if (typeof token === 'number') {
            if (!this.options.content && token >= 0 && Number.isInteger(token)) {
                const ref = this.tryReference(token);

                if (ref) return ref;
            }

            return token;
        }

        if (token instanceof PdfString && this.options.decryptString) return new PdfString(this.options.decryptString(token.bytes));

        return token;
    }

    private tryReference(num: number): PdfRef | null {
        const { lexer } = this;
        const start = lexer.pos;

        // Only bother when a digit comes next.
        lexer.skipSpace();

        const c = lexer.bytes[lexer.pos];

        if (c >= 48 && c <= 57) {
            const gen = lexer.next();

            if (typeof gen === 'number' && Number.isInteger(gen) && gen >= 0) {
                lexer.skipSpace();

                if (lexer.bytes[lexer.pos] === 0x52 && !isRegular(lexer.bytes[lexer.pos + 1] ?? 32)) {
                    lexer.pos++;

                    return new PdfRef(num, gen);
                }
            }
        }

        lexer.pos = start;

        return null;
    }

    private readArray(depth: number): PdfObject[] {
        const out: PdfObject[] = [];

        for (;;) {
            const start = this.lexer.pos;
            const item = this.readObject(depth);

            if (item === ARRAY_END || item === PDF_EOF) break;

            if (item instanceof PdfKeyword) {
                // An array that is never closed ends where the object does.
                if (item.value === 'endobj' || item.value === 'endstream' || item === DICT_END) {
                    this.lexer.pos = start;

                    break;
                }

                continue;
            }

            out.push(item);
        }

        return out;
    }

    private readDict(depth: number): PdfDict {
        const dict = new PdfDict();

        for (;;) {
            const start = this.lexer.pos;
            const key = this.readObject(depth);

            if (key === DICT_END || key === PDF_EOF) break;

            if (key instanceof PdfKeyword) {
                if (key.value === 'endobj' || key.value === 'endstream' || key.value === 'stream') {
                    this.lexer.pos = start;

                    break;
                }

                continue;
            }

            if (!(key instanceof PdfName)) continue;

            const valueStart = this.lexer.pos;
            const value = this.readObject(depth);

            if (value instanceof PdfKeyword) {
                if (value === DICT_END || value === PDF_EOF) {
                    dict.set(key.value, null);

                    break;
                }

                // A key with no value before the next one: the keyword is not it.
                this.lexer.pos = valueStart;
                dict.set(key.value, null);

                if (value.value === 'endobj' || value.value === 'endstream' || value.value === 'stream') break;

                continue;
            }

            dict.set(key.value, value);
        }

        return dict;
    }

    /**
     * Reads `N G obj ... endobj` at the current position, with the stream body when the object has one. Null when there is no object here.
     */
    readIndirectObject(): PdfIndirectObject | null {
        const num = this.lexer.next();
        const gen = this.lexer.next();
        const keyword = this.lexer.next();

        if (typeof num !== 'number' || typeof gen !== 'number' || keyword !== OBJ) return null;

        const first = this.readObject();
        const value = first instanceof PdfKeyword ? null : first;

        if (value instanceof PdfDict) {
            const save = this.lexer.pos;

            if (this.lexer.next() === STREAM) return { num, gen, value: this.readStreamBody(value) };

            this.lexer.pos = save;
        }

        return { num, gen, value };
    }

    private readStreamBody(dict: PdfDict): PdfStream {
        const { bytes } = this;
        const end = this.lexer.end;
        let start = this.lexer.pos;

        // The keyword is followed by CRLF or LF; a lone CR is read as the line break too.
        if (bytes[start] === 13) start += bytes[start + 1] === 10 ? 2 : 1;
        else if (bytes[start] === 10) start++;
        else {
            while (start < end && (bytes[start] === 32 || bytes[start] === 9)) start++;

            if (bytes[start] === 13) start += bytes[start + 1] === 10 ? 2 : 1;
            else if (bytes[start] === 10) start++;
        }

        let length: number | null = null;
        const declared = dict.get('Length');

        if (typeof declared === 'number') length = declared;
        else if (declared instanceof PdfRef && this.options.resolveLength) length = this.options.resolveLength(declared);

        if (length !== null && Number.isFinite(length) && length >= 0 && start + length <= end) {
            let p = start + length;

            while (p < end && isWhitespace(bytes[p])) p++;

            if (indexOfBytes(bytes, 'endstream', p, Math.min(p + 9, end)) === p) {
                this.lexer.pos = p + 9;

                return new PdfStream(dict, bytes.subarray(start, start + length));
            }
        }

        // The length is wrong or unknown: the data runs to the next `endstream`.
        let stop = indexOfBytes(bytes, 'endstream', start, end);

        if (stop < 0) {
            stop = indexOfBytes(bytes, 'endobj', start, end);

            if (stop < 0) stop = end;
        }

        this.lexer.pos = stop;

        let dataEnd = stop;

        if (dataEnd > start && bytes[dataEnd - 1] === 10) dataEnd--;
        if (dataEnd > start && bytes[dataEnd - 1] === 13) dataEnd--;

        if (indexOfBytes(bytes, 'endstream', stop, stop + 9) === stop) this.lexer.pos = stop + 9;

        return new PdfStream(dict, bytes.subarray(start, dataEnd));
    }
}

/**
 * Parses one object from text, for tests and small tools. Strings are Latin-1.
 *
 * @group Method
 */
export function parseObject(text: string | Uint8Array): PdfObject {
    const bytes = typeof text === 'string' ? Uint8Array.from(text, (c) => c.charCodeAt(0) & 0xff) : text;
    const value = new PdfParser(bytes).readObject();

    return value instanceof PdfKeyword ? null : value;
}

// -------------------------------------------------------------------------------------------------
// Content streams
// -------------------------------------------------------------------------------------------------

/**
 * One operator of a content stream with its operands. For `BI`, `inlineImage` holds the image and `args` is empty.
 *
 * @group Interface
 */
export interface ContentOperation {
    op: string;
    args: PdfObject[];
    /**
     * The inline image of a `BI ... ID ... EI` sequence. Its dictionary has the abbreviated keys (`W`, `H`, `BPC`, `CS`, `F`, `DP`, `D`, `IM`, `I`) and the
     * abbreviated names (`Fl`, `G`, `RGB`...) expanded to their full forms; `data` is the encoded image data, untouched.
     */
    inlineImage?: { dict: PdfDict; data: Uint8Array };
}

const INLINE_KEYS: Record<string, string> = { BPC: 'BitsPerComponent', CS: 'ColorSpace', D: 'Decode', DP: 'DecodeParms', F: 'Filter', H: 'Height', IM: 'ImageMask', I: 'Interpolate', W: 'Width', L: 'Length' };
const INLINE_FILTERS: Record<string, string> = { AHx: 'ASCIIHexDecode', A85: 'ASCII85Decode', LZW: 'LZWDecode', Fl: 'FlateDecode', RL: 'RunLengthDecode', CCF: 'CCITTFaxDecode', DCT: 'DCTDecode' };
const INLINE_SPACES: Record<string, string> = { G: 'DeviceGray', RGB: 'DeviceRGB', CMYK: 'DeviceCMYK', I: 'Indexed' };

function expandName(value: PdfObject, table: Record<string, string>): PdfObject {
    return value instanceof PdfName && table[value.value] ? PdfName.of(table[value.value]) : value;
}

function expandInlineDict(raw: PdfDict): PdfDict {
    const dict = new PdfDict();

    for (const [key, value] of raw.entries) {
        const full = INLINE_KEYS[key] ?? key;
        let out = value;

        if (full === 'Filter') out = Array.isArray(value) ? value.map((v) => expandName(v, INLINE_FILTERS)) : expandName(value, INLINE_FILTERS);
        else if (full === 'ColorSpace') out = Array.isArray(value) ? value.map((v, i) => (i < 2 ? expandName(v, INLINE_SPACES) : v)) : expandName(value, INLINE_SPACES);

        dict.set(full, out);
    }

    return dict;
}

function numberOf(value: PdfObject | undefined): number {
    return typeof value === 'number' ? value : NaN;
}

/**
 * The number of bytes an unfiltered inline image takes, or -1 when the colour space is a named resource and the size cannot be told.
 */
function inlineImageLength(dict: PdfDict): number {
    const width = numberOf(dict.get('Width'));
    const height = numberOf(dict.get('Height'));

    if (!(width > 0 && height > 0)) return -1;

    let components = 1;
    let bits = numberOf(dict.get('BitsPerComponent'));

    if (dict.get('ImageMask') === true) bits = 1;
    else {
        let space = dict.get('ColorSpace');

        if (Array.isArray(space)) space = space[0];

        if (!(space instanceof PdfName)) return -1;

        if (space.value === 'DeviceRGB') components = 3;
        else if (space.value === 'DeviceCMYK') components = 4;
        else if (space.value !== 'DeviceGray' && space.value !== 'Indexed') return -1;
    }

    if (!(bits > 0)) return -1;

    return Math.ceil((width * components * bits) / 8) * height;
}

/**
 * Whether the bytes after a candidate `EI` look like the rest of a content stream and not like image data.
 */
function looksLikeContent(bytes: Uint8Array, from: number): boolean {
    const stop = Math.min(from + 16, bytes.length);

    for (let i = from; i < stop; i++) {
        const c = bytes[i];

        if (c > 0x7f || (c < 0x20 && !isWhitespace(c))) return false;
    }

    return true;
}

function readInlineImage(parser: PdfParser): { dict: PdfDict; data: Uint8Array } {
    const { lexer, bytes } = parser;
    const raw = new PdfDict();

    for (;;) {
        const key = parser.readObject();

        if (key === PDF_EOF) return { dict: expandInlineDict(raw), data: new Uint8Array(0) };
        if (key instanceof PdfKeyword) {
            if (key.value === 'ID') break;

            continue;
        }

        if (!(key instanceof PdfName)) continue;

        const value = parser.readObject();

        if (value instanceof PdfKeyword) {
            if (value.value === 'ID') break;

            continue;
        }

        raw.set(key.value, value);
    }

    const dict = expandInlineDict(raw);
    // One white space byte separates ID from the data.
    const start = lexer.pos + (isWhitespace(bytes[lexer.pos] ?? 0) ? 1 : 0);
    const end = bytes.length;

    if (!dict.has('Filter')) {
        const length = inlineImageLength(dict);

        if (length >= 0 && start + length <= end) {
            let p = start + length;

            while (p < end && isWhitespace(bytes[p])) p++;

            if (bytes[p] === 0x45 && bytes[p + 1] === 0x49 && (p + 2 >= end || !isRegular(bytes[p + 2]))) {
                lexer.pos = p + 2;

                return { dict, data: bytes.subarray(start, start + length) };
            }
        }
    }

    // ASCII filters say where their data ends, which is a better guide than what comes after an `EI`.
    const filter = dict.get('Filter');
    const first = Array.isArray(filter) ? filter[0] : filter;
    let scanFrom = start;

    if (first instanceof PdfName && first.value === 'ASCIIHexDecode') {
        const at = bytes.indexOf(0x3e, start);

        if (at >= 0) scanFrom = at + 1;
    } else if (first instanceof PdfName && first.value === 'ASCII85Decode') {
        const at = indexOfBytes(bytes, '~>', start);

        if (at >= 0) scanFrom = at + 2;
    }

    for (let i = scanFrom; i < end - 1; i++) {
        if (bytes[i] !== 0x45 || bytes[i + 1] !== 0x49) continue;
        if (i > scanFrom && !isWhitespace(bytes[i - 1])) continue;
        if (i + 2 < end && !isWhitespace(bytes[i + 2])) continue;
        if (!looksLikeContent(bytes, i + 2)) continue;

        lexer.pos = i + 2;

        return { dict, data: bytes.subarray(start, i > start && isWhitespace(bytes[i - 1]) ? i - 1 : i) };
    }

    lexer.pos = end;

    return { dict, data: bytes.subarray(start, end) };
}

/**
 * Reads a content stream as a sequence of operators with their operands, inline images included. The bytes must already be decoded.
 *
 * @group Method
 */
export function* parseContentStream(bytes: Uint8Array): Generator<ContentOperation> {
    const parser = new PdfParser(bytes, 0, { content: true });
    let args: PdfObject[] = [];

    for (;;) {
        const item = parser.readObject();

        if (item === PDF_EOF) return;

        if (!(item instanceof PdfKeyword)) {
            args.push(item);

            continue;
        }

        const op = item.value;
        const c = op.charCodeAt(0);

        // The delimiters that were left over (`]`, `>>`) and junk are not operators.
        if (!((c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 0x27 || c === 0x22)) continue;

        if (op === 'BI') {
            yield { op, args: [], inlineImage: readInlineImage(parser) };
            args = [];

            continue;
        }

        yield { op, args };
        args = [];
    }
}
