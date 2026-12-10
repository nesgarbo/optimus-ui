/**
 * A small Apache Arrow IPC writer for the tests of the reader: a flatbuffer builder, the schema, record and dictionary batches, the stream and
 * the file framing, and an LZ4 frame writer (stored blocks and run-length matches). Not exported from the entry point.
 */

type Field = { id: number; kind: 'u8' | 'i8' | 'i16' | 'i32' | 'i64' | 'bool' | 'ref'; value: number | bigint | boolean | Node | null };
type Node = { type: 'table'; fields: Field[] } | { type: 'string'; text: string } | { type: 'vec'; items: Node[] } | { type: 'structs'; rows: Array<[number, number]> };

class Builder {
    readonly out: number[] = [];
    align(n: number): void {
        while (this.out.length % n !== 0) this.out.push(0);
    }
    u8(v: number): void {
        this.out.push(v & 255);
    }
    u16(v: number): void {
        this.out.push(v & 255, (v >> 8) & 255);
    }
    u32(v: number): void {
        this.out.push(v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255);
    }
    i64(v: bigint | number): void {
        let n = BigInt.asUintN(64, BigInt(v));
        for (let i = 0; i < 8; i++) {
            this.out.push(Number(n & 255n));
            n >>= 8n;
        }
    }
    patch32(at: number, v: number): void {
        this.out[at] = v & 255;
        this.out[at + 1] = (v >>> 8) & 255;
        this.out[at + 2] = (v >>> 16) & 255;
        this.out[at + 3] = (v >>> 24) & 255;
    }
}

const SIZE: Record<Field['kind'], number> = { bool: 1, i16: 2, i32: 4, i64: 8, i8: 1, ref: 4, u8: 1 };

function write(b: Builder, node: Node): number {
    switch (node.type) {
        case 'string': {
            b.align(4);
            const at = b.out.length;
            const bytes = new TextEncoder().encode(node.text);
            b.u32(bytes.length);
            for (const byte of bytes) b.u8(byte);
            b.u8(0);
            return at;
        }
        case 'vec': {
            b.align(4);
            const at = b.out.length;
            b.u32(node.items.length);
            const slots = node.items.map(() => {
                const slot = b.out.length;
                b.u32(0);
                return slot;
            });
            node.items.forEach((item, i) => {
                const child = write(b, item);
                b.patch32(slots[i] as number, child - (slots[i] as number));
            });
            return at;
        }
        case 'structs': {
            b.align(8);
            // The count sits 4 bytes before the 8 aligned elements.
            b.u32(0);
            const at = b.out.length;
            b.u32(node.rows.length);
            for (const [x, y] of node.rows) {
                b.i64(x);
                b.i64(y);
            }
            return at;
        }
        case 'table': {
            const fields = [...node.fields].sort((x, y) => x.id - y.id);
            const maxId = fields.length ? (fields[fields.length - 1] as Field).id : -1;
            const offsets = new Array<number>(maxId + 1).fill(0);
            let size = 4;
            for (const f of fields) {
                const bytes = SIZE[f.kind];
                while (size % bytes !== 0) size++;
                offsets[f.id] = size;
                size += bytes;
            }
            b.align(8);
            const vtable = b.out.length;
            b.u16(4 + 2 * (maxId + 1));
            b.u16(size);
            for (const offset of offsets) b.u16(offset);
            b.align(8);
            const table = b.out.length;
            b.u32(table - vtable);
            const positions = new Map<Field, number>();
            let cursor = 4;
            for (const f of fields) {
                while (cursor < (offsets[f.id] as number)) {
                    b.u8(0);
                    cursor++;
                }
                positions.set(f, b.out.length);
                switch (f.kind) {
                    case 'u8':
                    case 'i8':
                        b.u8(Number(f.value));
                        break;
                    case 'bool':
                        b.u8(f.value ? 1 : 0);
                        break;
                    case 'i16':
                        b.u16(Number(f.value));
                        break;
                    case 'i32':
                    case 'ref':
                        b.u32(f.kind === 'ref' ? 0 : Number(f.value));
                        break;
                    case 'i64':
                        b.i64(f.value as bigint | number);
                        break;
                }
                cursor += SIZE[f.kind];
            }
            for (const f of fields) {
                if (f.kind !== 'ref' || f.value === null) continue;
                const child = write(b, f.value as Node);
                const slot = positions.get(f) as number;
                b.patch32(slot, child - slot);
            }
            return table;
        }
    }
}

const t = (fields: Field[]): Node => ({ fields, type: 'table' });
const ref = (id: number, value: Node): Field => ({ id, kind: 'ref', value });

export type ArrowTestType =
    | 'int8'
    | 'int16'
    | 'int32'
    | 'int64'
    | 'uint8'
    | 'uint16'
    | 'uint32'
    | 'uint64'
    | 'float16'
    | 'float32'
    | 'float64'
    | 'utf8'
    | 'largeutf8'
    | 'bool'
    | 'date32'
    | 'date64'
    | 'timestamp-s'
    | 'timestamp-ms'
    | 'timestamp-us'
    | 'timestamp-ns'
    | 'decimal'
    | 'list'
    | 'dict';

export interface ArrowTestColumn {
    /** Dictionary values, for `dict`. Rows then hold the index (or null). */
    dictionary?: string[];
    /** `dict` only: the width of the indices in bits, 32 by default. */
    indexBits?: number;
    name: string;
    /** For `decimal`: the scale. */
    scale?: number;
    type: ArrowTestType;
    values: Array<number | bigint | string | boolean | null>;
}

export interface ArrowTestOptions {
    batches?: number;
    compress?: 'lz4' | 'lz4-stored' | 'zstd';
    /** Frame the messages without the 0xFFFFFFFF continuation (old writers). */
    legacy?: boolean;
    /** The file format, with its magic and footer, instead of the stream format. */
    file?: boolean;
    /** Send the dictionary of a `dict` column as two deltas. */
    deltaDictionary?: boolean;
    /** Leave the end of stream marker out. */
    noEnd?: boolean;
}

function typeNode(column: ArrowTestColumn): { tag: number; node: Node } {
    const int = (bits: number, signed: boolean): Node =>
        t([
            { id: 0, kind: 'i32', value: bits },
            { id: 1, kind: 'bool', value: signed }
        ]);
    switch (column.type) {
        case 'int8':
            return { node: int(8, true), tag: 2 };
        case 'int16':
            return { node: int(16, true), tag: 2 };
        case 'int32':
            return { node: int(32, true), tag: 2 };
        case 'int64':
            return { node: int(64, true), tag: 2 };
        case 'uint8':
            return { node: int(8, false), tag: 2 };
        case 'uint16':
            return { node: int(16, false), tag: 2 };
        case 'uint32':
            return { node: int(32, false), tag: 2 };
        case 'uint64':
            return { node: int(64, false), tag: 2 };
        case 'float16':
            return { node: t([{ id: 0, kind: 'i16', value: 0 }]), tag: 3 };
        case 'float32':
            return { node: t([{ id: 0, kind: 'i16', value: 1 }]), tag: 3 };
        case 'float64':
            return { node: t([{ id: 0, kind: 'i16', value: 2 }]), tag: 3 };
        case 'utf8':
        case 'dict':
            return { node: t([]), tag: 5 };
        case 'largeutf8':
            return { node: t([]), tag: 20 };
        case 'bool':
            return { node: t([]), tag: 6 };
        case 'date32':
            return { node: t([{ id: 0, kind: 'i16', value: 0 }]), tag: 8 };
        case 'date64':
            return { node: t([{ id: 0, kind: 'i16', value: 1 }]), tag: 8 };
        case 'timestamp-s':
            return { node: t([{ id: 0, kind: 'i16', value: 0 }]), tag: 10 };
        case 'timestamp-ms':
            return { node: t([{ id: 0, kind: 'i16', value: 1 }, ref(1, { text: 'UTC', type: 'string' })]), tag: 10 };
        case 'timestamp-us':
            return { node: t([{ id: 0, kind: 'i16', value: 2 }]), tag: 10 };
        case 'timestamp-ns':
            return { node: t([{ id: 0, kind: 'i16', value: 3 }]), tag: 10 };
        case 'decimal':
            return {
                node: t([
                    { id: 0, kind: 'i32', value: 10 },
                    { id: 1, kind: 'i32', value: column.scale ?? 2 },
                    { id: 2, kind: 'i32', value: 128 }
                ]),
                tag: 7
            };
        case 'list':
            return { node: t([]), tag: 12 };
    }
}

function fieldNode(column: ArrowTestColumn, dictionaryId: number): Node {
    const { tag, node } = typeNode(column);
    const fields: Field[] = [ref(0, { text: column.name, type: 'string' }), { id: 1, kind: 'bool', value: true }, { id: 2, kind: 'u8', value: tag }, ref(3, node)];
    if (column.type === 'dict') {
        const index = t([
            { id: 0, kind: 'i32', value: column.indexBits ?? 32 },
            { id: 1, kind: 'bool', value: true }
        ]);
        fields.push(ref(4, t([{ id: 0, kind: 'i64', value: dictionaryId }, ref(1, index)])));
    }
    fields.push(ref(5, { items: column.type === 'list' ? [t([ref(0, { text: 'item', type: 'string' })])] : [], type: 'vec' }));
    return t(fields);
}

function message(header: Node, tag: number, bodyLength: number): Uint8Array {
    const b = new Builder();
    b.u32(0);
    const root = write(b, t([{ id: 0, kind: 'i16', value: 4 }, { id: 1, kind: 'u8', value: tag }, ref(2, header), { id: 3, kind: 'i64', value: bodyLength }]));
    b.patch32(0, root);
    return Uint8Array.from(b.out);
}

/* ----- LZ4 ----- */

function lz4Sequence(literals: Uint8Array, matchLength: number, out: number[]): void {
    const l = literals.length;
    const m = matchLength > 0 ? matchLength - 4 : 0;
    out.push(((l >= 15 ? 15 : l) << 4) | (matchLength > 0 ? (m >= 15 ? 15 : m) : 0));
    if (l >= 15) {
        let rest = l - 15;
        while (rest >= 255) {
            out.push(255);
            rest -= 255;
        }
        out.push(rest);
    }
    for (const byte of literals) out.push(byte);
    if (matchLength > 0) {
        out.push(1, 0);
        if (m >= 15) {
            let rest = m - 15;
            while (rest >= 255) {
                out.push(255);
                rest -= 255;
            }
            out.push(rest);
        }
    }
}

/** An LZ4 frame of 64 KB independent blocks: runs of one byte become a match with offset 1, other bytes literals. */
export function lz4Frame(data: Uint8Array, stored = false): Uint8Array {
    const out: number[] = [0x04, 0x22, 0x4d, 0x18, 0x60, 0x40, 0x82];
    for (let start = 0; start < Math.max(data.length, 1); start += 65536) {
        const chunk = data.subarray(start, Math.min(start + 65536, data.length));
        if (chunk.length === 0) break;
        let block: number[] = [];
        if (stored) block = [...chunk];
        else {
            let i = 0;
            let literalStart = 0;
            while (i < chunk.length) {
                let run = 1;
                while (i + run < chunk.length && chunk[i + run] === chunk[i]) run++;
                if (run >= 12 && i > literalStart) {
                    // The literals before the run, then the first byte of the run as a literal and the rest as a match.
                    lz4Sequence(chunk.subarray(literalStart, i + 1), run - 1, block);
                    i += run;
                    literalStart = i;
                } else if (run >= 12 && i === literalStart) {
                    lz4Sequence(chunk.subarray(i, i + 1), run - 1, block);
                    i += run;
                    literalStart = i;
                } else i += run;
            }
            lz4Sequence(chunk.subarray(literalStart), 0, block);
        }
        const size = stored ? block.length | 0x80000000 : block.length;
        const view = new Uint8Array(4);
        new DataView(view.buffer).setUint32(0, size >>> 0, true);
        out.push(...view, ...block);
    }
    out.push(0, 0, 0, 0);
    return Uint8Array.from(out);
}

/* ----- the writer ----- */

function pad8(n: number): number {
    return Math.ceil(n / 8) * 8;
}

function bytesOfColumn(column: ArrowTestColumn, rows: Array<number | bigint | string | boolean | null>): Uint8Array[] {
    const n = rows.length;
    const validity = new Uint8Array(Math.ceil(n / 8));
    let nullCount = 0;
    rows.forEach((value, i) => {
        if (value === null) nullCount++;
        else validity[i >>> 3] = (validity[i >>> 3] as number) | (1 << (i & 7));
    });
    const head = nullCount === 0 ? new Uint8Array(0) : validity;
    const fixed = <T extends { buffer: ArrayBufferLike; byteOffset: number; byteLength: number }>(array: T): Uint8Array => new Uint8Array(array.buffer, array.byteOffset, array.byteLength);
    const num = (v: number | bigint | string | boolean | null): number => (v === null ? 0 : Number(v));
    switch (column.type) {
        case 'int8':
            return [head, fixed(Int8Array.from(rows, num))];
        case 'int16':
            return [head, fixed(Int16Array.from(rows, num))];
        case 'int32':
            return [head, fixed(Int32Array.from(rows, num))];
        case 'uint8':
            return [head, fixed(Uint8Array.from(rows, num))];
        case 'uint16':
            return [head, fixed(Uint16Array.from(rows, num))];
        case 'uint32':
            return [head, fixed(Uint32Array.from(rows, num))];
        case 'int64':
        case 'date64':
        case 'timestamp-s':
        case 'timestamp-ms':
        case 'timestamp-us':
        case 'timestamp-ns':
            return [head, fixed(BigInt64Array.from(rows, (v) => (v === null ? 0n : BigInt(v as number | bigint))))];
        case 'uint64':
            return [head, fixed(BigUint64Array.from(rows, (v) => (v === null ? 0n : BigInt(v as number | bigint))))];
        case 'float32':
            return [head, fixed(Float32Array.from(rows, num))];
        case 'float64':
            return [head, fixed(Float64Array.from(rows, num))];
        case 'float16': {
            const out = new Uint16Array(n);
            const f32 = new Float32Array(1);
            const u32 = new Uint32Array(f32.buffer);
            rows.forEach((v, i) => {
                f32[0] = num(v);
                const x = u32[0] as number;
                const sign = (x >>> 16) & 0x8000;
                const exp = ((x >>> 23) & 0xff) - 127 + 15;
                const frac = (x >>> 13) & 0x3ff;
                out[i] = exp <= 0 ? sign : exp >= 31 ? sign | 0x7c00 : sign | (exp << 10) | frac;
            });
            return [head, fixed(out)];
        }
        case 'date32':
            return [head, fixed(Int32Array.from(rows, num))];
        case 'bool': {
            const bits = new Uint8Array(Math.ceil(n / 8));
            rows.forEach((v, i) => {
                if (v) bits[i >>> 3] = (bits[i >>> 3] as number) | (1 << (i & 7));
            });
            return [head, bits];
        }
        case 'decimal': {
            const out = new Uint8Array(n * 16);
            const view = new DataView(out.buffer);
            rows.forEach((v, i) => {
                const unscaled = v === null ? 0n : BigInt(Math.round(Number(v) * 10 ** (column.scale ?? 2)));
                view.setBigUint64(i * 16, BigInt.asUintN(64, unscaled), true);
                view.setBigInt64(i * 16 + 8, unscaled < 0n ? -1n : 0n, true);
            });
            return [head, out];
        }
        case 'utf8':
        case 'largeutf8': {
            const encoder = new TextEncoder();
            const parts = rows.map((v) => encoder.encode(v === null ? '' : String(v)));
            const large = column.type === 'largeutf8';
            const offsets = large ? new BigInt64Array(n + 1) : new Int32Array(n + 1);
            let at = 0;
            parts.forEach((part, i) => {
                at += part.length;
                if (large) (offsets as unknown as BigInt64Array)[i + 1] = BigInt(at);
                else (offsets as Int32Array)[i + 1] = at;
            });
            const data = new Uint8Array(at);
            let cursor = 0;
            for (const part of parts) {
                data.set(part, cursor);
                cursor += part.length;
            }
            return [head, fixed(offsets), data];
        }
        case 'dict': {
            const bits = column.indexBits ?? 32;
            const array = bits === 8 ? Int8Array.from(rows, num) : bits === 16 ? Int16Array.from(rows, num) : Int32Array.from(rows, num);
            return [head, fixed(array)];
        }
        case 'list':
            return [head, new Uint8Array(0), new Uint8Array(0)];
    }
}

function recordBatch(columns: ArrowTestColumn[], start: number, end: number, options: ArrowTestOptions): { body: Uint8Array; header: Node } {
    const length = end - start;
    const nodes: Array<[number, number]> = [];
    const buffers: Array<[number, number]> = [];
    const body: number[] = [];
    for (const column of columns) {
        const rows = column.values.slice(start, end);
        nodes.push([length, rows.filter((v) => v === null).length]);
        for (const raw of bytesOfColumn(column, rows)) {
            let bytes = raw;
            if (options.compress && raw.length > 0) {
                const size = new Uint8Array(8);
                if (options.compress === 'zstd') bytes = new Uint8Array([...size, 1, 2, 3]);
                else {
                    new DataView(size.buffer).setBigInt64(0, BigInt(raw.length), true);
                    bytes = new Uint8Array([...size, ...lz4Frame(raw, options.compress === 'lz4-stored')]);
                }
            }
            while (body.length % 8 !== 0) body.push(0);
            buffers.push([body.length, bytes.length]);
            for (const byte of bytes) body.push(byte);
        }
    }
    while (body.length % 8 !== 0) body.push(0);
    const header = t([
        { id: 0, kind: 'i64', value: length },
        { id: 1, kind: 'ref', value: { rows: nodes, type: 'structs' } },
        { id: 2, kind: 'ref', value: { rows: buffers, type: 'structs' } },
        ...(options.compress
            ? [
                  ref(
                      3,
                      t([
                          { id: 0, kind: 'i8', value: options.compress === 'zstd' ? 1 : 0 },
                          { id: 1, kind: 'i8', value: 0 }
                      ])
                  )
              ]
            : [])
    ]);
    return { body: Uint8Array.from(body), header };
}

function frame(meta: Uint8Array, body: Uint8Array, legacy: boolean): number[] {
    const length = pad8(meta.length + (legacy ? 4 : 8)) - (legacy ? 4 : 8);
    const out: number[] = [];
    const u32 = (v: number): void => void out.push(v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255);
    if (!legacy) u32(0xffffffff);
    u32(length);
    out.push(...meta);
    for (let i = meta.length; i < length; i++) out.push(0);
    out.push(...body);
    return out;
}

/** Writes Arrow IPC bytes. */
export function writeArrow(columns: ArrowTestColumn[], options: ArrowTestOptions = {}): Uint8Array {
    const rows = columns[0]?.values.length ?? 0;
    const out: number[] = [];
    const legacy = options.legacy === true;
    if (options.file) out.push(0x41, 0x52, 0x52, 0x4f, 0x57, 0x31, 0, 0);
    const schema = t([{ id: 0, kind: 'i16', value: 0 }, ref(1, { items: columns.map((c, i) => fieldNode(c, i + 1)), type: 'vec' })]);
    out.push(...frame(message(schema, 1, 0), new Uint8Array(0), legacy));
    columns.forEach((column, index) => {
        if (column.type !== 'dict') return;
        const values = column.dictionary ?? [];
        const parts = options.deltaDictionary ? [values.slice(0, Math.ceil(values.length / 2)), values.slice(Math.ceil(values.length / 2))] : [values];
        parts.forEach((part, partIndex) => {
            const dictColumn: ArrowTestColumn = { name: 'dictionary', type: 'utf8', values: part };
            const { body, header } = recordBatch([dictColumn], 0, part.length, options);
            const batch = t([{ id: 0, kind: 'i64', value: index + 1 }, ref(1, header), { id: 2, kind: 'bool', value: partIndex > 0 }]);
            out.push(...frame(message(batch, 2, body.length), body, legacy));
        });
    });
    const count = Math.max(1, options.batches ?? 1);
    const size = Math.ceil(rows / count);
    for (let start = 0; start < Math.max(rows, 1); start += Math.max(size, 1)) {
        const { body, header } = recordBatch(columns, start, Math.min(rows, start + size), options);
        out.push(...frame(message(header, 3, body.length), body, legacy));
        if (rows === 0) break;
    }
    if (!options.noEnd) out.push(...(legacy ? [0, 0, 0, 0] : [255, 255, 255, 255, 0, 0, 0, 0]));
    if (options.file) out.push(0, 0, 0, 0, 0x41, 0x52, 0x52, 0x4f, 0x57, 0x31);
    return Uint8Array.from(out);
}
