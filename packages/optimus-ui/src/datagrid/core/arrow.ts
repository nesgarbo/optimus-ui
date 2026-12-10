/**
 * `readArrowIpc`: Apache Arrow IPC bytes (the stream format, `.arrows`, and the file format, `.arrow`, Feather v2) into a columnar source, with
 * no dependency. Numbers become typed arrays (without a copy when the buffer is aligned and the data is one batch), text becomes dictionary
 * codes, dates and timestamps milliseconds since the epoch, 64 bit integers a number when every value fits a double and a bigint otherwise,
 * decimals numbers. LZ4 frame buffers are decompressed. A nested or binary column throws an error that names the column and its type.
 */
import type { ColumnVector, DataGridArrowData, DataGridArrowField, DataGridArrowOptions, DataGridDataType } from '@openng/optimus-ui/types/datagrid';
import { createColumnarSource } from './columnar';

const DEFAULT_MAX_ROWS = 134_217_728;
const MIN_MAX_BYTES = 64 * 1024 * 1024;
const MAGIC = [0x41, 0x52, 0x52, 0x4f, 0x57, 0x31];

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* FlatBuffers, read only                                                                                                               */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

class FlatReader {
    readonly view: DataView;
    constructor(readonly bytes: Uint8Array) {
        this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    }
    u8(at: number): number {
        return this.view.getUint8(at);
    }
    i8(at: number): number {
        return this.view.getInt8(at);
    }
    u16(at: number): number {
        return this.view.getUint16(at, true);
    }
    i16(at: number): number {
        return this.view.getInt16(at, true);
    }
    i32(at: number): number {
        return this.view.getInt32(at, true);
    }
    u32(at: number): number {
        return this.view.getUint32(at, true);
    }
    i64(at: number): number {
        return Number(this.view.getBigInt64(at, true));
    }
    root(): number {
        return this.u32(0);
    }
    /** The position of field `id` of the table at `table`, or 0 when it is not set. */
    field(table: number, id: number): number {
        const vtable = table - this.i32(table);
        const slot = 4 + 2 * id;
        if (slot >= this.u16(vtable)) return 0;
        const offset = this.u16(vtable + slot);
        return offset === 0 ? 0 : table + offset;
    }
    int(table: number, id: number, fallback = 0): number {
        const at = this.field(table, id);
        return at === 0 ? fallback : this.i32(at);
    }
    short(table: number, id: number, fallback = 0): number {
        const at = this.field(table, id);
        return at === 0 ? fallback : this.i16(at);
    }
    byte(table: number, id: number, fallback = 0): number {
        const at = this.field(table, id);
        return at === 0 ? fallback : this.i8(at);
    }
    ubyte(table: number, id: number, fallback = 0): number {
        const at = this.field(table, id);
        return at === 0 ? fallback : this.u8(at);
    }
    long(table: number, id: number, fallback = 0): number {
        const at = this.field(table, id);
        return at === 0 ? fallback : this.i64(at);
    }
    bool(table: number, id: number, fallback = false): boolean {
        const at = this.field(table, id);
        return at === 0 ? fallback : this.u8(at) !== 0;
    }
    /** The table a field points to, or 0. */
    table(table: number, id: number): number {
        const at = this.field(table, id);
        return at === 0 ? 0 : at + this.u32(at);
    }
    string(table: number, id: number): string | undefined {
        const at = this.table(table, id);
        if (at === 0) return undefined;
        const length = this.u32(at);
        return new TextDecoder().decode(this.bytes.subarray(at + 4, at + 4 + length));
    }
    /** `[start, length]` of the vector of field `id`: `start` is the position of its first element. */
    vector(table: number, id: number): [number, number] {
        const at = this.table(table, id);
        return at === 0 ? [0, 0] : [at + 4, this.u32(at)];
    }
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* The schema                                                                                                                           */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

type ArrowKind = 'int' | 'float' | 'utf8' | 'bool' | 'decimal' | 'date' | 'timestamp' | 'unsupported';

interface ArrowType {
    bitWidth?: number;
    kind: ArrowKind;
    large?: boolean;
    precision?: number;
    scale?: number;
    signed?: boolean;
    unit?: number;
    /** The name of the type as the schema states it. */
    text: string;
}

interface ArrowFieldInfo {
    dictionary: { id: number; index: ArrowType } | null;
    name: string;
    type: ArrowType;
}

const TYPE_NAMES = [
    'NONE',
    'Null',
    'Int',
    'FloatingPoint',
    'Binary',
    'Utf8',
    'Bool',
    'Decimal',
    'Date',
    'Time',
    'Timestamp',
    'Interval',
    'List',
    'Struct',
    'Union',
    'FixedSizeBinary',
    'FixedSizeList',
    'Map',
    'Duration',
    'LargeBinary',
    'LargeUtf8',
    'LargeList',
    'RunEndEncoded',
    'BinaryView',
    'Utf8View',
    'ListView',
    'LargeListView'
];
const TIME_UNITS = ['SECOND', 'MILLISECOND', 'MICROSECOND', 'NANOSECOND'];

function readType(fb: FlatReader, field: number): ArrowType {
    const tag = fb.ubyte(field, 2);
    const type = fb.table(field, 3);
    switch (tag) {
        case 2: {
            const bitWidth = type ? fb.int(type, 0) : 32;
            const signed = type ? fb.bool(type, 1) : true;
            return { bitWidth, kind: 'int', signed, text: `${signed ? 'Int' : 'Uint'}${bitWidth}` };
        }
        case 3: {
            const precision = type ? fb.short(type, 0) : 2;
            return { bitWidth: [16, 32, 64][precision] ?? 64, kind: 'float', precision, text: `Float${[16, 32, 64][precision] ?? 64}` };
        }
        case 5:
            return { kind: 'utf8', text: 'Utf8' };
        case 20:
            return { kind: 'utf8', large: true, text: 'LargeUtf8' };
        case 6:
            return { kind: 'bool', text: 'Bool' };
        case 7: {
            const precision = type ? fb.int(type, 0) : 0;
            const scale = type ? fb.int(type, 1) : 0;
            const bitWidth = type ? fb.int(type, 2, 128) : 128;
            return { bitWidth, kind: bitWidth === 128 ? 'decimal' : 'unsupported', precision, scale, text: `Decimal${bitWidth}(${precision}, ${scale})` };
        }
        case 8: {
            const unit = type ? fb.short(type, 0) : 1;
            return { kind: 'date', unit, text: unit === 0 ? 'Date32<DAY>' : 'Date64<MILLISECOND>' };
        }
        case 10: {
            const unit = type ? fb.short(type, 0) : 1;
            const zone = type ? fb.string(type, 1) : undefined;
            return { kind: 'timestamp', text: `Timestamp<${TIME_UNITS[unit] ?? unit}${zone ? `, ${zone}` : ''}>`, unit };
        }
        default:
            return { kind: 'unsupported', text: TYPE_NAMES[tag] ?? `type ${tag}` };
    }
}

function readSchema(fb: FlatReader, schema: number): ArrowFieldInfo[] {
    const [start, length] = fb.vector(schema, 1);
    const fields: ArrowFieldInfo[] = [];
    for (let i = 0; i < length; i++) {
        const at = start + i * 4;
        const field = at + fb.u32(at);
        const name = fb.string(field, 0) ?? `c${i}`;
        const dictionary = fb.table(field, 4);
        let encoded: ArrowFieldInfo['dictionary'] = null;
        const [, children] = fb.vector(field, 5);
        let type = readType(fb, field);
        if (children > 0 && type.kind !== 'unsupported') type = { kind: 'unsupported', text: type.text };
        if (dictionary) {
            const indexTable = fb.table(dictionary, 1);
            const bitWidth = indexTable ? fb.int(indexTable, 0, 32) : 32;
            const signed = indexTable ? fb.bool(indexTable, 1, true) : true;
            encoded = { id: fb.long(dictionary, 0), index: { bitWidth, kind: 'int', signed, text: `${signed ? 'Int' : 'Uint'}${bitWidth}` } };
        }
        fields.push({ dictionary: encoded, name, type });
    }
    return fields;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* LZ4                                                                                                                                  */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** Decodes one LZ4 block into `out` at `at`; matches may reach back into what was written before (linked blocks). Returns the new end. */
function lz4Block(src: Uint8Array, start: number, end: number, out: Uint8Array, at: number): number {
    let s = start;
    let d = at;
    while (s < end) {
        const token = src[s++] as number;
        let literals = token >>> 4;
        if (literals === 15) {
            let extra: number;
            do {
                extra = src[s++] as number;
                literals += extra;
            } while (extra === 255);
        }
        if (d + literals > out.length || s + literals > end) throw new RangeError('DataGrid: an LZ4 block holds more literals than its buffer.');
        out.set(src.subarray(s, s + literals), d);
        s += literals;
        d += literals;
        if (s >= end) break;
        const offset = (src[s] as number) | ((src[s + 1] as number) << 8);
        s += 2;
        if (offset === 0 || offset > d) throw new RangeError('DataGrid: an LZ4 block has a match that reaches before its start.');
        let length = token & 15;
        if (length === 15) {
            let extra: number;
            do {
                extra = src[s++] as number;
                length += extra;
            } while (extra === 255);
        }
        length += 4;
        if (d + length > out.length) throw new RangeError('DataGrid: an LZ4 block decodes to more bytes than its buffer holds.');
        for (let i = 0; i < length; i++) out[d + i] = out[d - offset + i] as number;
        d += length;
    }
    return d;
}

/** Decodes an LZ4 frame (what Arrow writes for each compressed buffer) into `size` bytes. */
export function lz4FrameDecode(src: Uint8Array, size: number): Uint8Array {
    const view = new DataView(src.buffer, src.byteOffset, src.byteLength);
    if (src.length < 7 || view.getUint32(0, true) !== 0x184d2204) throw new RangeError('DataGrid: a buffer marked LZ4 is not an LZ4 frame.');
    const flags = src[4] as number;
    const blockChecksum = (flags & 0x10) !== 0;
    const contentSize = (flags & 0x08) !== 0;
    const contentChecksum = (flags & 0x04) !== 0;
    const dictionary = (flags & 0x01) !== 0;
    let at = 6 + (contentSize ? 8 : 0) + (dictionary ? 4 : 0) + 1;
    const out = new Uint8Array(size);
    let d = 0;
    for (;;) {
        if (at + 4 > src.length) throw new RangeError('DataGrid: an LZ4 frame ends before its end mark.');
        const word = view.getUint32(at, true);
        at += 4;
        if (word === 0) break;
        const stored = (word & 0x80000000) !== 0;
        const length = word & 0x7fffffff;
        if (stored) {
            if (d + length > size) throw new RangeError('DataGrid: an LZ4 frame holds more bytes than its buffer.');
            out.set(src.subarray(at, at + length), d);
            d += length;
        } else d = lz4Block(src, at, at + length, out, d);
        at += length + (blockChecksum ? 4 : 0);
    }
    void contentChecksum;
    if (d !== size) throw new RangeError(`DataGrid: an LZ4 buffer decoded to ${d} bytes and ${size} were expected.`);
    return out;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Messages                                                                                                                             */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

interface Batch {
    readonly body: Uint8Array;
    readonly buffers: ReadonlyArray<readonly [number, number]>;
    readonly codec: number | null;
    readonly length: number;
    readonly nodes: ReadonlyArray<readonly [number, number]>;
}

function readBatch(fb: FlatReader, table: number, body: Uint8Array): Batch {
    const [nodeStart, nodeCount] = fb.vector(table, 1);
    const nodes: Array<readonly [number, number]> = [];
    for (let i = 0; i < nodeCount; i++) nodes.push([fb.i64(nodeStart + i * 16), fb.i64(nodeStart + i * 16 + 8)]);
    const [bufferStart, bufferCount] = fb.vector(table, 2);
    const buffers: Array<readonly [number, number]> = [];
    for (let i = 0; i < bufferCount; i++) buffers.push([fb.i64(bufferStart + i * 16), fb.i64(bufferStart + i * 16 + 8)]);
    const compression = fb.table(table, 3);
    return { body, buffers, codec: compression ? fb.byte(compression, 0) : null, length: fb.long(table, 0), nodes };
}

interface Parsed {
    readonly batches: Batch[];
    readonly dictionaries: Array<{ batch: Batch; delta: boolean; id: number }>;
    schema: ArrowFieldInfo[] | null;
}

function parseMessages(input: Uint8Array): Parsed {
    let at = 0;
    if (input.length >= 8 && MAGIC.every((byte, i) => input[i] === byte)) at = 8;
    const view = new DataView(input.buffer, input.byteOffset, input.byteLength);
    const parsed: Parsed = { batches: [], dictionaries: [], schema: null };
    while (at + 4 <= input.length) {
        let length = view.getInt32(at, true);
        at += 4;
        if (length === -1) {
            if (at + 4 > input.length) break;
            length = view.getInt32(at, true);
            at += 4;
        }
        if (length === 0) break;
        if (length < 0 || at + length > input.length) throw new RangeError('DataGrid: the Arrow data is cut short: a message is longer than the bytes left.');
        const fb = new FlatReader(input.subarray(at, at + length));
        const message = fb.root();
        const kind = fb.ubyte(message, 1);
        const header = fb.table(message, 2);
        const bodyLength = fb.long(message, 3);
        const body = input.subarray(at + length, at + length + bodyLength);
        if (body.length < bodyLength) throw new RangeError('DataGrid: the Arrow data is cut short: a message body is longer than the bytes left.');
        if (kind === 1) parsed.schema = readSchema(fb, header);
        else if (kind === 2) parsed.dictionaries.push({ batch: readBatch(fb, fb.table(header, 1), body), delta: fb.bool(header, 2), id: fb.long(header, 0) });
        else if (kind === 3) parsed.batches.push(readBatch(fb, header, body));
        at += length + Math.ceil(bodyLength / 8) * 8;
    }
    if (!parsed.schema) throw new RangeError('DataGrid: the Arrow data holds no schema.');
    return parsed;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Columns                                                                                                                              */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

interface Budget {
    used: number;
    readonly max: number;
}

function spend(budget: Budget, bytes: number, what: string): void {
    budget.used += bytes;
    if (budget.used > budget.max) throw new RangeError(`DataGrid: reading ${what} needs more than maxBytes (${budget.max} bytes) beyond the input. Raise maxBytes, or read fewer columns with the columns option.`);
}

class BatchBuffers {
    readonly #cache = new Map<number, Uint8Array>();
    constructor(readonly batch: Batch) {}
    /** The bytes of a buffer, decompressed when the batch is compressed. */
    get(index: number): Uint8Array {
        const cached = this.#cache.get(index);
        if (cached) return cached;
        const [offset, length] = this.batch.buffers[index] as readonly [number, number];
        let bytes = this.batch.body.subarray(offset, offset + length);
        if (this.batch.codec !== null && length > 0) {
            const size = Number(new DataView(bytes.buffer, bytes.byteOffset, 8).getBigInt64(0, true));
            if (this.batch.codec !== 0) throw new Error('DataGrid: the Arrow data is compressed with ZSTD, which the reader does not decompress. Send it uncompressed or with LZ4.');
            bytes = size === -1 ? bytes.subarray(8) : lz4FrameDecode(bytes.subarray(8), size);
        }
        this.#cache.set(index, bytes);
        return bytes;
    }
}

function aligned<T extends ArrayBufferView>(bytes: Uint8Array, Type: { new (buffer: ArrayBufferLike, byteOffset: number, length: number): T; BYTES_PER_ELEMENT: number }, count: number): T {
    if (bytes.byteOffset % Type.BYTES_PER_ELEMENT === 0) return new Type(bytes.buffer, bytes.byteOffset, count);
    const copy = new Uint8Array(count * Type.BYTES_PER_ELEMENT);
    copy.set(bytes.subarray(0, copy.length));
    return new Type(copy.buffer, 0, count);
}

function float16(value: number): number {
    const sign = value & 0x8000 ? -1 : 1;
    const exponent = (value >> 10) & 0x1f;
    const fraction = value & 0x3ff;
    if (exponent === 0) return sign * 2 ** -14 * (fraction / 1024);
    if (exponent === 31) return fraction ? Number.NaN : sign * Infinity;
    return sign * 2 ** (exponent - 15) * (1 + fraction / 1024);
}

const SAFE = BigInt(Number.MAX_SAFE_INTEGER);

function dataTypeOf(vector: ColumnVector): DataGridDataType {
    return vector.type === 'string' ? 'string' : vector.type;
}

/** Reads the column at field index `k` from every batch into one vector. */
function readColumn(fields: readonly ArrowFieldInfo[], k: number, batches: readonly Batch[], total: number, dictionaries: Map<number, unknown[]>, budget: Budget): ColumnVector {
    const info = fields[k] as ArrowFieldInfo;
    const name = info.name;
    const type = info.dictionary ? info.dictionary.index : info.type;
    if (type.kind === 'unsupported') {
        throw new TypeError(`DataGrid: the Arrow column "${name}" has the type ${type.text}, which the reader does not read. Flatten it on the server, send it as text, or convert it by hand.`);
    }
    // Buffers of the fields before this one: 2 for fixed width and bool, 3 for text.
    const firstBuffer = (): number => {
        let index = 0;
        for (let i = 0; i < k; i++) index += (fields[i] as ArrowFieldInfo).dictionary ? 2 : (fields[i] as ArrowFieldInfo).type.kind === 'utf8' ? 3 : 2;
        return index;
    };
    const bufferIndex = firstBuffer();
    let nulls: Uint32Array | undefined;
    const markNulls = (buffers: BatchBuffers, row: number, length: number, nullCount: number): void => {
        if (nullCount === 0) return;
        if (!nulls) {
            spend(budget, Math.ceil(total / 32) * 4, `the nulls of "${name}"`);
            nulls = new Uint32Array(Math.ceil(total / 32));
        }
        const validity = buffers.get(bufferIndex);
        for (let i = 0; i < length; i++) {
            const valid = validity.length === 0 ? true : ((validity[i >>> 3] as number) >>> (i & 7)) % 2 === 1;
            if (!valid) {
                const r = row + i;
                nulls[r >>> 5] = (nulls[r >>> 5] as number) | (1 << (r & 31));
            }
        }
    };
    const valuesOf = <T extends ArrayBufferView & { set(array: ArrayLike<number>, offset?: number): void }>(Type: { new (length: number): T; BYTES_PER_ELEMENT: number }, make: (b: BatchBuffers, length: number) => ArrayLike<number>): T => {
        spend(budget, total * Type.BYTES_PER_ELEMENT, `the column "${name}"`);
        const out = new Type(total);
        let row = 0;
        for (const batch of batches) {
            const buffers = new BatchBuffers(batch);
            const node = batch.nodes[k] as readonly [number, number];
            out.set(make(buffers, node[0]), row);
            markNulls(buffers, row, node[0], node[1]);
            row += node[0];
        }
        return out;
    };
    /** Adds the nulls to a vector once its values are read (they are collected while the values are). */
    const withNulls = (vector: ColumnVector): ColumnVector => (nulls ? ({ ...vector, nulls } as ColumnVector) : vector);
    const read =
        <T>(Type: { new (buffer: ArrayBufferLike, byteOffset: number, length: number): T; BYTES_PER_ELEMENT: number }) =>
        (b: BatchBuffers, length: number): ArrayLike<number> =>
            aligned(b.get(bufferIndex + 1), Type as never, length) as unknown as ArrayLike<number>;
    const intVector = (): ColumnVector => {
        const bits = type.bitWidth ?? 32;
        const signed = type.signed !== false;
        if (bits === 8) return withNulls({ type: 'number', values: signed ? valuesOf(Int8Array, read(Int8Array)) : valuesOf(Uint8Array, read(Uint8Array)) });
        if (bits === 16) return withNulls({ type: 'number', values: signed ? valuesOf(Int16Array, read(Int16Array)) : valuesOf(Uint16Array, read(Uint16Array)) });
        if (bits === 32) return withNulls({ type: 'number', values: signed ? valuesOf(Int32Array, read(Int32Array)) : valuesOf(Uint32Array, read(Uint32Array)) });
        // 64 bits: a number when every value fits a double, otherwise a bigint.
        spend(budget, total * 8, `the column "${name}"`);
        const out = signed ? new BigInt64Array(total) : new BigUint64Array(total);
        let row = 0;
        for (const batch of batches) {
            const buffers = new BatchBuffers(batch);
            const node = batch.nodes[k] as readonly [number, number];
            (out as BigInt64Array).set(aligned(buffers.get(bufferIndex + 1), (signed ? BigInt64Array : BigUint64Array) as typeof BigInt64Array, node[0]), row);
            markNulls(buffers, row, node[0], node[1]);
            row += node[0];
        }
        let fits = true;
        for (let i = 0; i < total && fits; i++) {
            const v = out[i] as bigint;
            if (v > SAFE || v < -SAFE) fits = false;
        }
        if (!fits) return withNulls({ type: 'bigint', values: out });
        spend(budget, total * 8, `the column "${name}" as numbers`);
        const numbers = new Float64Array(total);
        for (let i = 0; i < total; i++) numbers[i] = Number(out[i]);
        return withNulls({ type: 'number', values: numbers });
    };
    const column = (): ColumnVector => {
        switch (type.kind) {
            case 'int':
                return intVector();
            case 'float': {
                if (type.bitWidth === 64) return withNulls({ type: 'number', values: valuesOf(Float64Array, read(Float64Array)) });
                if (type.bitWidth === 32) return withNulls({ type: 'number', values: valuesOf(Float32Array, read(Float32Array)) });
                return withNulls({ type: 'number', values: valuesOf(Float32Array, (b, n) => Float32Array.from(aligned(b.get(bufferIndex + 1), Uint16Array, n), float16)) });
            }
            case 'bool':
                return withNulls({
                    type: 'boolean',
                    values: valuesOf(Uint8Array, (b, n) => {
                        const bits = b.get(bufferIndex + 1);
                        const out = new Uint8Array(n);
                        for (let i = 0; i < n; i++) out[i] = ((bits[i >>> 3] as number) >>> (i & 7)) % 2;
                        return out;
                    })
                });
            case 'date': {
                if (type.unit === 0) return withNulls({ type: 'date', values: valuesOf(Float64Array, (b, n) => Float64Array.from(aligned(b.get(bufferIndex + 1), Int32Array, n), (days) => days * 86_400_000)) });
                return withNulls({ type: 'date', values: valuesOf(Float64Array, (b, n) => Float64Array.from(aligned(b.get(bufferIndex + 1), BigInt64Array, n), (ms) => Number(ms))) });
            }
            case 'timestamp': {
                const divisor = [0.001, 1, 1000, 1_000_000][type.unit ?? 1] as number;
                return withNulls({ type: 'date', values: valuesOf(Float64Array, (b, n) => Float64Array.from(aligned(b.get(bufferIndex + 1), BigInt64Array, n), (v) => Number(v) / divisor)) });
            }
            case 'decimal': {
                const scale = 10 ** (type.scale ?? 0);
                return withNulls({
                    type: 'number',
                    values: valuesOf(Float64Array, (b, n) => {
                        const bytes = b.get(bufferIndex + 1);
                        const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
                        const out = new Float64Array(n);
                        for (let i = 0; i < n; i++) out[i] = Number(view.getBigUint64(i * 16, true) + (view.getBigInt64(i * 16 + 8, true) << 64n)) / scale;
                        return out;
                    })
                });
            }
            default:
                throw new TypeError(`DataGrid: the Arrow column "${name}" has the type ${type.text}, which the reader does not read.`);
        }
    };
    if (info.type.kind === 'utf8' && !info.dictionary) {
        const dictionary: string[] = [];
        const index = new Map<string, number>();
        spend(budget, total * 4, `the codes of "${name}"`);
        const codes = new Uint32Array(total);
        const decoder = new TextDecoder();
        let row = 0;
        for (const batch of batches) {
            const buffers = new BatchBuffers(batch);
            const node = batch.nodes[k] as readonly [number, number];
            const offsets = info.type.large ? aligned(buffers.get(bufferIndex + 1), BigInt64Array, node[0] + 1) : aligned(buffers.get(bufferIndex + 1), Int32Array, node[0] + 1);
            const data = buffers.get(bufferIndex + 2);
            markNulls(buffers, row, node[0], node[1]);
            for (let i = 0; i < node[0]; i++) {
                const r = row + i;
                if (nulls && ((nulls[r >>> 5] as number) >>> (r & 31)) % 2 === 1) continue;
                const text = decoder.decode(data.subarray(Number(offsets[i]), Number(offsets[i + 1])));
                let code = index.get(text);
                if (code === undefined) index.set(text, (code = dictionary.push(text) - 1));
                codes[r] = code;
            }
            row += node[0];
        }
        return withNulls({ codes: narrowCodes(codes, dictionary.length), dictionary, type: 'string' });
    }
    if (info.dictionary) {
        const values = dictionaries.get(info.dictionary.id);
        if (!values) throw new RangeError(`DataGrid: the Arrow column "${name}" is dictionary encoded and its dictionary was not found.`);
        const indices = column();
        const codes = indices.type === 'number' ? Uint32Array.from(indices.values as ArrayLike<number>) : new Uint32Array(total);
        if (values.every((value) => typeof value === 'string')) {
            return { codes: narrowCodes(codes, values.length), dictionary: values as string[], ...(indices.nulls ? { nulls: indices.nulls } : {}), type: 'string' } as ColumnVector;
        }
        // Not a text dictionary: the values are read through the codes.
        const numbers = new Float64Array(total);
        for (let i = 0; i < total; i++) numbers[i] = Number(values[codes[i] as number]);
        return { ...(indices.nulls ? { nulls: indices.nulls } : {}), type: 'number', values: numbers };
    }
    return column();
}

function narrowCodes(codes: Uint32Array, size: number): Uint32Array | Uint16Array | Uint8Array {
    if (size <= 256) return Uint8Array.from(codes);
    if (size <= 65536) return Uint16Array.from(codes);
    return codes;
}

/** Reads a dictionary (its batches in order, deltas appended) into its values. */
function readDictionary(id: number, parts: ReadonlyArray<{ batch: Batch; delta: boolean }>, valueField: ArrowFieldInfo, budget: Budget): unknown[] {
    let values: unknown[] = [];
    for (const part of parts) {
        const total = part.batch.length;
        const vector = readColumn([{ dictionary: null, name: `dictionary ${id}`, type: valueField.type }], 0, [part.batch], total, new Map(), budget);
        const read: unknown[] = [];
        for (let i = 0; i < total; i++) {
            if (vector.nulls && ((vector.nulls[i >>> 5] as number) >>> (i & 31)) % 2 === 1) read.push(null);
            else if (vector.type === 'string') read.push(vector.dictionary[vector.codes[i] as number]);
            else if (vector.type === 'date') read.push(vector.values[i]);
            else if (vector.type === 'boolean') read.push(vector.values[i] !== 0);
            else read.push(vector.values[i]);
        }
        values = part.delta ? [...values, ...read] : read;
    }
    return values;
}

/**
 * Reads Arrow IPC data into a `ColumnarSource`. `columns` limits the columns read (the others are skipped without being decoded); `maxRows`
 * (134,217,728) and `maxBytes` (32 times the input, at least 64 MB) refuse data that is bigger than the page should hold.
 */
export function readArrowIpc(input: ArrayBuffer | ArrayBufferView, options: DataGridArrowOptions = {}): DataGridArrowData {
    const bytes = input instanceof ArrayBuffer ? new Uint8Array(input) : new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
    const parsed = parseMessages(bytes);
    const schema = parsed.schema as ArrowFieldInfo[];
    const maxRows = options.maxRows ?? DEFAULT_MAX_ROWS;
    const rowCount = parsed.batches.reduce((sum, batch) => sum + batch.length, 0);
    if (rowCount > maxRows) throw new RangeError(`DataGrid: the Arrow data holds ${rowCount} rows and maxRows is ${maxRows}. Raise maxRows, or send fewer rows.`);
    const budget: Budget = { max: options.maxBytes ?? Math.max(MIN_MAX_BYTES, bytes.length * 32), used: 0 };
    const wanted = options.columns ? new Set(options.columns) : null;
    const dictionaryParts = new Map<number, Array<{ batch: Batch; delta: boolean }>>();
    for (const part of parsed.dictionaries) {
        const list = dictionaryParts.get(part.id) ?? [];
        list.push({ batch: part.batch, delta: part.delta });
        dictionaryParts.set(part.id, list);
    }
    const dictionaries = new Map<number, unknown[]>();
    const columns: Record<string, ColumnVector> = {};
    const fields: DataGridArrowField[] = [];
    for (let k = 0; k < schema.length; k++) {
        const info = schema[k] as ArrowFieldInfo;
        if (wanted && !wanted.has(info.name)) continue;
        if (info.dictionary && !dictionaries.has(info.dictionary.id)) {
            // The type of a dictionary's values is the field's own type.
            dictionaries.set(info.dictionary.id, readDictionary(info.dictionary.id, dictionaryParts.get(info.dictionary.id) ?? [], info, budget));
        }
        const vector = readColumn(schema, k, parsed.batches, rowCount, dictionaries, budget);
        columns[info.name] = vector;
        fields.push({ arrowType: info.dictionary ? `Dictionary<${info.type.text}, ${info.dictionary.index.text}>` : info.type.text, dataType: dataTypeOf(vector), name: info.name });
    }
    const source = createColumnarSource(rowCount, columns, { validateCodes: false });
    return { fields, rowCount, source };
}
