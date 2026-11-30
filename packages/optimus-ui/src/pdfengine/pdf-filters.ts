/**
 * The stream filters of the PDF engine: Flate (with an inflater of its own that survives corrupt data), LZW, ASCII85, ASCIIHex,
 * RunLength, and the predictors that go with Flate and LZW.
 *
 * The image codecs (DCT, JPX, JBIG2, CCITT) are not decoded here: `decodeStreamData` stops before them.
 */
import { PdfDict, PdfName, PdfStream, type DecodedStream, type PdfImageFilter, type PdfObject } from './pdf-objects';

// -------------------------------------------------------------------------------------------------
// Inflate
// -------------------------------------------------------------------------------------------------

const LENGTH_BASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
const LENGTH_EXTRA = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DIST_BASE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
const DIST_EXTRA = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
const CODE_LENGTH_ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

class InflateError extends Error {}

interface HuffmanTable {
    table: Int32Array;
    bits: number;
}

/**
 * Builds a lookup table indexed by the next `bits` bits of input (the first bit of a code is the lowest): each entry holds
 * the symbol shifted left 4 and the length of its code, or 0 for a bit pattern no code starts with.
 */
function buildTable(lengths: ArrayLike<number>, count: number): HuffmanTable {
    let maxLength = 0;
    const lengthCounts = new Uint16Array(16);

    for (let i = 0; i < count; i++) {
        lengthCounts[lengths[i]]++;

        if (lengths[i] > maxLength) maxLength = lengths[i];
    }

    if (maxLength === 0) return { table: new Int32Array(2), bits: 1 };

    lengthCounts[0] = 0;

    const next = new Uint16Array(16);
    let code = 0;

    for (let len = 1; len <= 15; len++) {
        code = (code + lengthCounts[len - 1]) << 1;
        next[len] = code;
    }

    const size = 1 << maxLength;
    const table = new Int32Array(size);

    for (let symbol = 0; symbol < count; symbol++) {
        const len = lengths[symbol];

        if (!len) continue;

        const assigned = next[len]++;
        // The code is read most significant bit first, so it is reversed to index the table.
        let reversed = 0;

        for (let b = 0; b < len; b++) reversed |= ((assigned >> b) & 1) << (len - 1 - b);

        const entry = (symbol << 4) | len;

        for (let fill = reversed; fill < size; fill += 1 << len) table[fill] = entry;
    }

    return { table, bits: maxLength };
}

let fixedLiteral: HuffmanTable | undefined;
let fixedDistance: HuffmanTable | undefined;

function fixedTables(): [HuffmanTable, HuffmanTable] {
    if (!fixedLiteral || !fixedDistance) {
        const lengths = new Uint8Array(288);

        lengths.fill(8, 0, 144);
        lengths.fill(9, 144, 256);
        lengths.fill(7, 256, 280);
        lengths.fill(8, 280, 288);
        fixedLiteral = buildTable(lengths, 288);
        fixedDistance = buildTable(new Uint8Array(30).fill(5), 30);
    }

    return [fixedLiteral, fixedDistance];
}

/**
 * Inflates zlib or raw deflate data. It never throws: when the data is corrupt or cut short, what was decoded up to that point is returned.
 *
 * @group Method
 */
export function inflate(input: Uint8Array): Uint8Array {
    let pos = 0;

    // A zlib header: deflate method, a check that makes the first two bytes a multiple of 31, and maybe a dictionary id.
    if (input.length >= 2 && (input[0] & 0x0f) === 8 && ((input[0] << 8) | input[1]) % 31 === 0) {
        pos = 2;

        if (input[1] & 0x20) pos += 4;
    }

    let out = new Uint8Array(Math.max(input.length * 4, 1024));
    let op = 0;
    let bitBuffer = 0;
    let bitCount = 0;

    const ensure = (extra: number): void => {
        if (op + extra <= out.length) return;

        const grown = new Uint8Array(Math.max(out.length * 2, op + extra));

        grown.set(out.subarray(0, op));
        out = grown;
    };
    const need = (count: number): void => {
        while (bitCount < count) {
            if (pos >= input.length) throw new InflateError('end of data');

            bitBuffer |= input[pos++] << bitCount;
            bitCount += 8;
        }
    };
    const bits = (count: number): number => {
        if (count === 0) return 0;

        need(count);

        const value = bitBuffer & ((1 << count) - 1);

        bitBuffer >>>= count;
        bitCount -= count;

        return value;
    };
    const decode = (huffman: HuffmanTable): number => {
        // Fill as much as is there; the end of the data may leave fewer bits than the longest code, which a shorter code still fits in.
        while (bitCount < huffman.bits && pos < input.length) {
            bitBuffer |= input[pos++] << bitCount;
            bitCount += 8;
        }

        const entry = huffman.table[bitBuffer & ((1 << huffman.bits) - 1)];
        const length = entry & 15;

        if (!length) throw new InflateError('bad code');
        if (length > bitCount) throw new InflateError('end of data');

        bitBuffer >>>= length;
        bitCount -= length;

        return entry >> 4;
    };

    try {
        let last = false;

        while (!last) {
            last = bits(1) === 1;

            const type = bits(2);

            if (type === 0) {
                // A stored block starts on a byte boundary; whole bytes the decoder read ahead are given back.
                pos -= bitCount >> 3;
                bitBuffer = 0;
                bitCount = 0;

                if (pos + 4 > input.length) throw new InflateError('end of data');

                const length = input[pos] | (input[pos + 1] << 8);

                pos += 4;

                const available = Math.min(length, input.length - pos);

                ensure(available);
                out.set(input.subarray(pos, pos + available), op);
                op += available;
                pos += available;

                if (available < length) throw new InflateError('end of data');

                continue;
            }

            if (type === 3) throw new InflateError('bad block');

            let literal: HuffmanTable;
            let distance: HuffmanTable;

            if (type === 1) [literal, distance] = fixedTables();
            else {
                const literals = bits(5) + 257;
                const distances = bits(5) + 1;
                const codeLengths = bits(4) + 4;
                const order = new Uint8Array(19);

                for (let i = 0; i < codeLengths; i++) order[CODE_LENGTH_ORDER[i]] = bits(3);

                const meta = buildTable(order, 19);
                const lengths = new Uint8Array(literals + distances);
                let i = 0;

                while (i < literals + distances) {
                    const symbol = decode(meta);

                    if (symbol < 16) lengths[i++] = symbol;
                    else {
                        let repeat: number;
                        let value = 0;

                        if (symbol === 16) {
                            if (i === 0) throw new InflateError('bad lengths');

                            value = lengths[i - 1];
                            repeat = 3 + bits(2);
                        } else if (symbol === 17) repeat = 3 + bits(3);
                        else repeat = 11 + bits(7);

                        if (i + repeat > literals + distances) throw new InflateError('bad lengths');

                        while (repeat--) lengths[i++] = value;
                    }
                }

                literal = buildTable(lengths.subarray(0, literals), literals);
                distance = buildTable(lengths.subarray(literals), distances);
            }

            for (;;) {
                const symbol = decode(literal);

                if (symbol < 256) {
                    ensure(1);
                    out[op++] = symbol;

                    continue;
                }

                if (symbol === 256) break;

                const lengthIndex = symbol - 257;

                if (lengthIndex >= 29) throw new InflateError('bad length');

                const length = LENGTH_BASE[lengthIndex] + bits(LENGTH_EXTRA[lengthIndex]);
                const distanceSymbol = decode(distance);

                if (distanceSymbol >= 30) throw new InflateError('bad distance');

                const back = DIST_BASE[distanceSymbol] + bits(DIST_EXTRA[distanceSymbol]);

                if (back > op) throw new InflateError('distance too far');

                ensure(length);

                for (let k = 0; k < length; k++, op++) out[op] = out[op - back];
            }
        }
    } catch (error) {
        if (!(error instanceof InflateError)) throw error;
    }

    return out.subarray(0, op);
}

/**
 * Inflates with the browser's `DecompressionStream` when the data is large, and with `inflate` otherwise or when the stream refuses the data,
 * so that corrupt data still gives what could be read.
 *
 * @group Method
 */
export async function inflateAsync(input: Uint8Array): Promise<Uint8Array> {
    if (input.length > 1 << 18 && typeof DecompressionStream !== 'undefined') {
        try {
            const stream = new Blob([input as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate'));

            return new Uint8Array(await new Response(stream).arrayBuffer());
        } catch {
            // Corrupt data: the tolerant path below gets what can be had.
        }
    }

    return inflate(input);
}

function adler32(data: Uint8Array): number {
    let a = 1;
    let b = 0;

    for (let i = 0; i < data.length; i++) {
        a = (a + data[i]) % 65521;
        b = (b + a) % 65521;
    }

    return ((b << 16) | a) >>> 0;
}

/**
 * Compresses bytes into a zlib stream: with `CompressionStream` when the browser has it, and with stored blocks (valid, but not smaller) when not.
 *
 * @group Method
 */
export async function encodeFlate(bytes: Uint8Array): Promise<Uint8Array> {
    if (typeof CompressionStream !== 'undefined') {
        try {
            const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new CompressionStream('deflate'));

            return new Uint8Array(await new Response(stream).arrayBuffer());
        } catch {
            // Falls back to stored blocks.
        }
    }

    const blocks = Math.max(1, Math.ceil(bytes.length / 65535));
    const out = new Uint8Array(2 + bytes.length + blocks * 5 + 4);
    let op = 0;

    out[op++] = 0x78;
    out[op++] = 0x01;

    for (let i = 0; i < blocks; i++) {
        const start = i * 65535;
        const length = Math.min(65535, bytes.length - start);

        out[op++] = i === blocks - 1 ? 1 : 0;
        out[op++] = length & 0xff;
        out[op++] = length >> 8;
        out[op++] = ~length & 0xff;
        out[op++] = (~length >> 8) & 0xff;
        out.set(bytes.subarray(start, start + length), op);
        op += length;
    }

    const sum = adler32(bytes);

    out[op++] = sum >>> 24;
    out[op++] = (sum >>> 16) & 0xff;
    out[op++] = (sum >>> 8) & 0xff;
    out[op++] = sum & 0xff;

    return out;
}

// -------------------------------------------------------------------------------------------------
// LZW, ASCII85, ASCIIHex, RunLength
// -------------------------------------------------------------------------------------------------

/**
 * Decodes LZW as PDF writes it: codes of 9 to 12 bits, most significant bit first.
 *
 * @group Method
 */
export function decodeLzw(input: Uint8Array, earlyChange = 1): Uint8Array {
    const prefix = new Int32Array(4097);
    const suffix = new Uint8Array(4097);
    const lengths = new Uint16Array(4097);
    let out = new Uint8Array(Math.max(input.length * 4, 1024));
    let op = 0;
    let next = 258;
    let width = 9;
    let previous = -1;
    let buffer = 0;
    let count = 0;
    let pos = 0;

    for (let i = 0; i < 256; i++) {
        suffix[i] = i;
        lengths[i] = 1;
    }

    const emit = (code: number): void => {
        const length = lengths[code];

        if (op + length > out.length) {
            const grown = new Uint8Array(Math.max(out.length * 2, op + length));

            grown.set(out.subarray(0, op));
            out = grown;
        }

        let c = code;

        for (let k = length - 1; k >= 0; k--) {
            out[op + k] = suffix[c];
            c = prefix[c];
        }

        op += length;
    };

    for (;;) {
        while (count < width && pos < input.length) {
            buffer = ((buffer << 8) | input[pos++]) >>> 0;
            count += 8;
        }

        if (count < width) break;

        const code = (buffer >>> (count - width)) & ((1 << width) - 1);

        count -= width;
        buffer &= (1 << count) - 1;

        if (code === 256) {
            next = 258;
            width = 9;
            previous = -1;

            continue;
        }

        if (code === 257) break;

        if (previous < 0) {
            if (code >= 256) break;

            emit(code);
            previous = code;

            continue;
        }

        if (code < next) {
            emit(code);

            // The first byte of the code is the last in the chain that `emit` wrote.
            let first = code;

            while (lengths[first] > 1) first = prefix[first];

            if (next < 4096) {
                prefix[next] = previous;
                suffix[next] = suffix[first];
                lengths[next] = lengths[previous] + 1;
                next++;
            }
        } else if (code === next && next < 4096) {
            let first = previous;

            while (lengths[first] > 1) first = prefix[first];

            prefix[next] = previous;
            suffix[next] = suffix[first];
            lengths[next] = lengths[previous] + 1;
            next++;
            emit(code);
        } else break;

        previous = code;

        const limit = next + earlyChange;

        width = limit >= 2048 ? 12 : limit >= 1024 ? 11 : limit >= 512 ? 10 : 9;
    }

    return out.subarray(0, op);
}

/**
 * Decodes ASCII base-85, with or without the `<~` opening, up to the `~>` that ends it.
 *
 * @group Method
 */
export function decodeAscii85(input: Uint8Array): Uint8Array {
    const out: number[] = [];
    const group: number[] = [];
    let pos = 0;

    while (pos < input.length && (input[pos] <= 32 || input[pos] === 0x3c)) {
        if (input[pos] === 0x3c && input[pos + 1] === 0x7e) {
            pos += 2;

            break;
        }

        if (input[pos] === 0x3c) break;

        pos++;
    }

    const flush = (size: number): void => {
        let value = 0;

        for (let i = 0; i < 5; i++) value = value * 85 + (i < size ? group[i] : 84);

        for (let i = 0; i < size - 1; i++) out.push((value >>> (24 - 8 * i)) & 0xff);
    };

    for (; pos < input.length; pos++) {
        const c = input[pos];

        if (c <= 32) continue;

        if (c === 0x7e) break;

        if (c === 0x7a && group.length === 0) {
            out.push(0, 0, 0, 0);

            continue;
        }

        if (c < 33 || c > 117) continue;

        group.push(c - 33);

        if (group.length === 5) {
            flush(5);
            group.length = 0;
        }
    }

    if (group.length > 1) flush(group.length);

    return Uint8Array.from(out);
}

/**
 * Decodes ASCII hexadecimal up to the `>` that ends it. An odd last digit is padded with 0.
 *
 * @group Method
 */
export function decodeAsciiHex(input: Uint8Array): Uint8Array {
    const out: number[] = [];
    let high = -1;

    for (let i = 0; i < input.length; i++) {
        const c = input[i];

        if (c === 0x3e) break;

        const v = c >= 48 && c <= 57 ? c - 48 : c >= 65 && c <= 70 ? c - 55 : c >= 97 && c <= 102 ? c - 87 : -1;

        if (v < 0) continue;

        if (high < 0) high = v;
        else {
            out.push((high << 4) | v);
            high = -1;
        }
    }

    if (high >= 0) out.push(high << 4);

    return Uint8Array.from(out);
}

/**
 * Decodes run-length data.
 *
 * @group Method
 */
export function decodeRunLength(input: Uint8Array): Uint8Array {
    const chunks: number[] = [];
    let i = 0;

    while (i < input.length) {
        const n = input[i++];

        if (n === 128) break;

        if (n < 128) {
            for (let k = 0; k <= n && i < input.length; k++) chunks.push(input[i++]);
        } else if (i < input.length) {
            const value = input[i++];

            for (let k = 0; k < 257 - n; k++) chunks.push(value);
        }
    }

    return Uint8Array.from(chunks);
}

// -------------------------------------------------------------------------------------------------
// Predictors
// -------------------------------------------------------------------------------------------------

/**
 * The parameters of a predictor.
 *
 * @group Interface
 */
export interface PredictorParams {
    predictor: number;
    colors: number;
    bitsPerComponent: number;
    columns: number;
}

/**
 * Undoes a predictor: TIFF (2) or PNG (10-15, the filter is read from each row).
 *
 * @group Method
 */
export function applyPredictor(data: Uint8Array, params: PredictorParams): Uint8Array {
    const { predictor, colors, bitsPerComponent, columns } = params;

    if (predictor < 2) return data;

    const bytesPerPixel = Math.max(1, (colors * bitsPerComponent + 7) >> 3);
    const rowBytes = (colors * bitsPerComponent * columns + 7) >> 3;

    if (rowBytes <= 0) return data;

    if (predictor === 2) return untiff(data, colors, bitsPerComponent, columns, rowBytes);

    const stride = rowBytes + 1;
    const rows = Math.ceil(data.length / stride);
    const out = new Uint8Array(rows * rowBytes);
    let previous = -1;

    for (let row = 0; row < rows; row++) {
        const source = row * stride;
        const target = row * rowBytes;
        const type = data[source];
        const length = Math.min(rowBytes, data.length - source - 1);

        if (length <= 0) {
            return out.subarray(0, target);
        }

        for (let i = 0; i < length; i++) {
            const raw = data[source + 1 + i];
            const left = i >= bytesPerPixel ? out[target + i - bytesPerPixel] : 0;
            const up = previous >= 0 ? out[previous + i] : 0;
            const upLeft = previous >= 0 && i >= bytesPerPixel ? out[previous + i - bytesPerPixel] : 0;
            let value: number;

            switch (type) {
                case 1:
                    value = raw + left;
                    break;
                case 2:
                    value = raw + up;
                    break;
                case 3:
                    value = raw + ((left + up) >> 1);
                    break;
                case 4: {
                    const p = left + up - upLeft;
                    const pa = Math.abs(p - left);
                    const pb = Math.abs(p - up);
                    const pc = Math.abs(p - upLeft);

                    value = raw + (pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft);
                    break;
                }
                default:
                    value = raw;
            }

            out[target + i] = value & 0xff;
        }

        previous = target;

        if (length < rowBytes) return out.subarray(0, target + length);
    }

    return out;
}

function untiff(data: Uint8Array, colors: number, bits: number, columns: number, rowBytes: number): Uint8Array {
    const out = new Uint8Array(data);
    const rows = Math.floor(data.length / rowBytes);

    for (let row = 0; row < rows; row++) {
        const base = row * rowBytes;

        if (bits === 8) {
            for (let i = colors; i < rowBytes; i++) out[base + i] = (out[base + i] + out[base + i - colors]) & 0xff;
        } else if (bits === 16) {
            for (let i = colors * 2; i + 1 < rowBytes; i += 2) {
                const sum = ((out[base + i] << 8) | out[base + i + 1]) + ((out[base + i - colors * 2] << 8) | out[base + i - colors * 2 + 1]);

                out[base + i] = (sum >> 8) & 0xff;
                out[base + i + 1] = sum & 0xff;
            }
        } else {
            // 1, 2 and 4 bits: each sample is added to the one a pixel back, bit by bit.
            const mask = (1 << bits) - 1;
            const samples = columns * colors;
            const read = (n: number): number => (out[base + ((n * bits) >> 3)] >> (8 - bits - ((n * bits) & 7))) & mask;
            const write = (n: number, v: number): void => {
                const byte = base + ((n * bits) >> 3);
                const shift = 8 - bits - ((n * bits) & 7);

                out[byte] = (out[byte] & ~(mask << shift)) | ((v & mask) << shift);
            };

            for (let n = colors; n < samples; n++) write(n, read(n) + read(n - colors));
        }
    }

    return out;
}

// -------------------------------------------------------------------------------------------------
// The chain
// -------------------------------------------------------------------------------------------------

const FILTER_ALIASES: Record<string, string> = {
    Fl: 'FlateDecode',
    LZW: 'LZWDecode',
    A85: 'ASCII85Decode',
    AHx: 'ASCIIHexDecode',
    RL: 'RunLengthDecode',
    CCF: 'CCITTFaxDecode',
    DCT: 'DCTDecode'
};

const IMAGE_FILTERS = new Set<string>(['DCTDecode', 'JPXDecode', 'JBIG2Decode', 'CCITTFaxDecode']);

function paramNumber(params: PdfDict | null, key: string, fallback: number, resolve: (o: PdfObject | undefined) => PdfObject): number {
    const value = params ? resolve(params.get(key)) : undefined;

    return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/**
 * The names of the filters of a stream, in the order they are applied, with abbreviations expanded.
 *
 * @group Method
 */
export function streamFilters(dict: PdfDict, resolve: (o: PdfObject | undefined) => PdfObject): { name: string; params: PdfDict | null }[] {
    const filter = resolve(dict.get('Filter') ?? dict.get('F'));
    const parms = resolve(dict.get('DecodeParms') ?? dict.get('DP'));
    const names = Array.isArray(filter) ? filter : filter ? [filter] : [];
    const list = Array.isArray(parms) ? parms : [parms];

    return names.map((raw, i) => {
        const name = resolve(raw);
        const params = resolve(list[i]);

        return {
            name: name instanceof PdfName ? (FILTER_ALIASES[name.value] ?? name.value) : '',
            params: params instanceof PdfDict ? params : null
        };
    });
}

/**
 * Applies the general-purpose filters of a stream, in one go: for the places that cannot wait, such as reading an object stream. It stops
 * before an image codec and reports it. A filter it does not know stops the chain too, with the data as it was.
 *
 * @group Method
 */
export function decodeStreamDataSync(stream: PdfStream, resolve: (o: PdfObject | undefined) => PdfObject, firstFlate?: Uint8Array): DecodedStream {
    let data = stream.data;
    let first = true;

    for (const { name, params } of streamFilters(stream.dict, resolve)) {
        if (IMAGE_FILTERS.has(name)) return { data, imageFilter: name as PdfImageFilter, imageParams: params };

        switch (name) {
            case 'FlateDecode':
            case 'LZWDecode': {
                data = name === 'FlateDecode' ? (first && firstFlate ? firstFlate : inflate(data)) : decodeLzw(data, paramNumber(params, 'EarlyChange', 1, resolve));

                const predictor = paramNumber(params, 'Predictor', 1, resolve);

                if (predictor > 1) {
                    data = applyPredictor(data, {
                        predictor,
                        colors: Math.max(1, paramNumber(params, 'Colors', 1, resolve)),
                        bitsPerComponent: paramNumber(params, 'BitsPerComponent', 8, resolve),
                        columns: Math.max(1, paramNumber(params, 'Columns', 1, resolve))
                    });
                }

                break;
            }
            case 'ASCII85Decode':
                data = decodeAscii85(data);
                break;
            case 'ASCIIHexDecode':
                data = decodeAsciiHex(data);
                break;
            case 'RunLengthDecode':
                data = decodeRunLength(data);
                break;
            case 'Crypt':
                break;
            default:
                return { data };
        }

        first = false;
    }

    return { data };
}

/**
 * Applies the general-purpose filters of a stream. It stops before an image codec and reports it (see `DecodedStream`). A big Flate stream is inflated by the browser.
 *
 * @group Method
 */
export async function decodeStreamData(stream: PdfStream, resolve: (o: PdfObject | undefined) => PdfObject): Promise<DecodedStream> {
    const first = streamFilters(stream.dict, resolve)[0];

    if (first?.name === 'FlateDecode' && stream.data.length > 1 << 18) return decodeStreamDataSync(stream, resolve, await inflateAsync(stream.data));

    return decodeStreamDataSync(stream, resolve);
}
