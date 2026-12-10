import { describe, expect, it } from 'vitest';
import type { ColumnVector } from '@openng/optimus-ui/types/datagrid';
import { lz4FrameDecode, readArrowIpc } from './arrow';
import { lz4Frame, writeArrow, type ArrowTestColumn } from './arrow-testing';
import { isNullAt, vectorValueAt } from './columnar';
import { createDataGridEngine } from './engine';

const column = (source: { column: (f: string) => ColumnVector | undefined }, name: string): ColumnVector => source.column(name) as ColumnVector;
const read = (vector: ColumnVector, n: number): unknown[] => Array.from({ length: n }, (_, i) => vectorValueAt(vector, i));

describe('readArrowIpc: numbers', () => {
    it('reads integers of every width into typed arrays', () => {
        const columns: ArrowTestColumn[] = [
            { name: 'a', type: 'int8', values: [-1, 2, 127] },
            { name: 'b', type: 'int16', values: [-300, 5, 32000] },
            { name: 'c', type: 'int32', values: [-70000, 1, 2147483647] },
            { name: 'd', type: 'uint8', values: [0, 255, 7] },
            { name: 'e', type: 'uint16', values: [0, 65535, 9] },
            { name: 'f', type: 'uint32', values: [0, 4294967295, 3] }
        ];
        const { source, rowCount, fields } = readArrowIpc(writeArrow(columns));
        expect(rowCount).toBe(3);
        expect(read(column(source, 'a'), 3)).toEqual([-1, 2, 127]);
        expect(read(column(source, 'b'), 3)).toEqual([-300, 5, 32000]);
        expect(read(column(source, 'c'), 3)).toEqual([-70000, 1, 2147483647]);
        expect(read(column(source, 'd'), 3)).toEqual([0, 255, 7]);
        expect(read(column(source, 'e'), 3)).toEqual([0, 65535, 9]);
        expect(read(column(source, 'f'), 3)).toEqual([0, 4294967295, 3]);
        expect((column(source, 'a') as { values: unknown }).values).toBeInstanceOf(Int8Array);
        expect((column(source, 'f') as { values: unknown }).values).toBeInstanceOf(Uint32Array);
        expect(fields.map((f) => f.arrowType)).toEqual(['Int8', 'Int16', 'Int32', 'Uint8', 'Uint16', 'Uint32']);
        expect(fields.every((f) => f.dataType === 'number')).toBe(true);
    });
    it('reads 64 bit integers as numbers when every value fits a double, a bigint otherwise', () => {
        const small = readArrowIpc(writeArrow([{ name: 'x', type: 'int64', values: [1, -5, 9007199254740991] }])).source;
        expect(column(small, 'x').type).toBe('number');
        expect(read(column(small, 'x'), 3)).toEqual([1, -5, 9007199254740991]);
        const big = readArrowIpc(writeArrow([{ name: 'x', type: 'int64', values: [1n, 2n ** 60n, -(2n ** 62n)] }])).source;
        expect(column(big, 'x').type).toBe('bigint');
        expect(read(column(big, 'x'), 3)).toEqual([1n, 2n ** 60n, -(2n ** 62n)]);
        const unsigned = readArrowIpc(writeArrow([{ name: 'x', type: 'uint64', values: [1n, 2n ** 63n + 5n] }])).source;
        expect(column(unsigned, 'x').type).toBe('bigint');
        expect(read(column(unsigned, 'x'), 2)).toEqual([1n, 2n ** 63n + 5n]);
    });
    it('reads floats, halves included', () => {
        const { source } = readArrowIpc(
            writeArrow([
                { name: 'h', type: 'float16', values: [1.5, -2, 0.25, 65504] },
                { name: 's', type: 'float32', values: [1.5, -0.5, 3.25, 1e10] },
                { name: 'd', type: 'float64', values: [Math.PI, -1e300, 0, 1.5] }
            ])
        );
        expect(read(column(source, 'h'), 4)).toEqual([1.5, -2, 0.25, 65504]);
        expect(read(column(source, 's'), 4)).toEqual([1.5, -0.5, 3.25, Math.fround(1e10)]);
        expect(read(column(source, 'd'), 4)).toEqual([Math.PI, -1e300, 0, 1.5]);
        expect((column(source, 'd') as { values: unknown }).values).toBeInstanceOf(Float64Array);
    });
    it('reads decimals as numbers', () => {
        const { source, fields } = readArrowIpc(writeArrow([{ name: 'p', scale: 2, type: 'decimal', values: [12.34, -5.5, 0, 100] }]));
        expect(read(column(source, 'p'), 4)).toEqual([12.34, -5.5, 0, 100]);
        expect(fields[0]!.arrowType).toBe('Decimal128(10, 2)');
    });
    it('marks nulls with one bit a row', () => {
        const { source } = readArrowIpc(writeArrow([{ name: 'x', type: 'int32', values: [1, null, 3, null] }]));
        const vector = column(source, 'x');
        expect(read(vector, 4)).toEqual([1, null, 3, null]);
        expect(isNullAt(vector, 1)).toBe(true);
        expect(vector.nulls).toHaveLength(1);
    });
    it('leaves the nulls out of a column that has none', () => {
        const { source } = readArrowIpc(writeArrow([{ name: 'x', type: 'int32', values: [1, 2] }]));
        expect(column(source, 'x').nulls).toBeUndefined();
    });
});

describe('readArrowIpc: text, booleans, dates', () => {
    it('reads text as dictionary codes, deduplicated, with the narrowest codes', () => {
        const { source, fields } = readArrowIpc(writeArrow([{ name: 't', type: 'utf8', values: ['b', 'a', 'b', 'é', 'a', 'b'] }]));
        const vector = column(source, 't') as Extract<ColumnVector, { type: 'string' }>;
        expect(vector.dictionary).toEqual(['b', 'a', 'é']);
        expect(vector.codes).toBeInstanceOf(Uint8Array);
        expect(read(vector, 6)).toEqual(['b', 'a', 'b', 'é', 'a', 'b']);
        expect(fields[0]).toEqual({ arrowType: 'Utf8', dataType: 'string', name: 't' });
    });
    it('reads large text and nulls and empty strings', () => {
        const { source } = readArrowIpc(writeArrow([{ name: 't', type: 'largeutf8', values: ['x', null, '', 'x'] }]));
        expect(read(column(source, 't'), 4)).toEqual(['x', null, '', 'x']);
    });
    it('uses 16 bit codes past 256 distinct texts', () => {
        const values = Array.from({ length: 300 }, (_, i) => `v${i}`);
        const { source } = readArrowIpc(writeArrow([{ name: 't', type: 'utf8', values }]));
        expect((column(source, 't') as { codes: unknown }).codes).toBeInstanceOf(Uint16Array);
    });
    it('keeps the codes of a dictionary encoded column', () => {
        const { source, fields } = readArrowIpc(writeArrow([{ dictionary: ['red', 'green', 'blue'], indexBits: 8, name: 'c', type: 'dict', values: [2, 0, 1, 0, null] }]));
        const vector = column(source, 'c') as Extract<ColumnVector, { type: 'string' }>;
        expect(vector.dictionary).toEqual(['red', 'green', 'blue']);
        expect(read(vector, 5)).toEqual(['blue', 'red', 'green', 'red', null]);
        expect(fields[0]!.arrowType).toBe('Dictionary<Utf8, Int8>');
        expect(fields[0]!.dataType).toBe('string');
    });
    it('joins the deltas of a dictionary', () => {
        const { source } = readArrowIpc(writeArrow([{ dictionary: ['a', 'b', 'c', 'd'], name: 'c', type: 'dict', values: [3, 0, 2] }], { deltaDictionary: true }));
        expect(read(column(source, 'c'), 3)).toEqual(['d', 'a', 'c']);
    });
    it('reads booleans', () => {
        const { source } = readArrowIpc(writeArrow([{ name: 'b', type: 'bool', values: [true, false, true, null, true, false, false, true, true] }]));
        expect(read(column(source, 'b'), 9)).toEqual([true, false, true, null, true, false, false, true, true]);
        expect(column(source, 'b').type).toBe('boolean');
    });
    it('reads dates and timestamps as milliseconds since the epoch', () => {
        const day = 19_000;
        const ms = Date.UTC(2026, 0, 5, 10, 30);
        const { source, fields } = readArrowIpc(
            writeArrow([
                { name: 'd32', type: 'date32', values: [day, null] },
                { name: 'd64', type: 'date64', values: [ms, 0] },
                { name: 's', type: 'timestamp-s', values: [ms / 1000, 0] },
                { name: 'ms', type: 'timestamp-ms', values: [ms, 0] },
                { name: 'us', type: 'timestamp-us', values: [ms * 1000, 0] },
                { name: 'ns', type: 'timestamp-ns', values: [BigInt(ms) * 1_000_000n, 0] }
            ])
        );
        expect((column(source, 'd32') as { values: Float64Array }).values[0]).toBe(day * 86_400_000);
        expect(read(column(source, 'd32'), 2)[1]).toBeNull();
        for (const name of ['d64', 's', 'ms', 'us', 'ns']) expect((column(source, name) as { values: Float64Array }).values[0]).toBe(ms);
        expect(fields.map((f) => f.dataType)).toEqual(['date', 'date', 'date', 'date', 'date', 'date']);
        expect(fields[3]!.arrowType).toBe('Timestamp<MILLISECOND, UTC>');
    });
});

describe('readArrowIpc: framing', () => {
    const rows = Array.from({ length: 25 }, (_, i) => i * 3);
    const strings = rows.map((v) => `s${v % 4}`);
    const columns: ArrowTestColumn[] = [
        { name: 'n', type: 'int32', values: rows },
        { name: 's', type: 'utf8', values: strings }
    ];
    const expectRead = (bytes: Uint8Array) => {
        const { source, rowCount } = readArrowIpc(bytes);
        expect(rowCount).toBe(25);
        expect(read(column(source, 'n'), 25)).toEqual(rows);
        expect(read(column(source, 's'), 25)).toEqual(strings);
    };
    it('reads the stream format', () => expectRead(writeArrow(columns)));
    it('reads the file format with its magic and footer', () => expectRead(writeArrow(columns, { file: true })));
    it('reads messages framed without the continuation marker', () => expectRead(writeArrow(columns, { legacy: true })));
    it('reads a stream that has no end marker', () => expectRead(writeArrow(columns, { noEnd: true })));
    it('joins several record batches', () => {
        expectRead(writeArrow(columns, { batches: 4 }));
        expectRead(writeArrow(columns, { batches: 25 }));
    });
    it('joins batches with nulls and a shared dictionary', () => {
        const values = [1, null, 3, 4, null, 6, 7, 8];
        const { source } = readArrowIpc(
            writeArrow(
                [
                    { name: 'n', type: 'int32', values },
                    { dictionary: ['x', 'y'], name: 'd', type: 'dict', values: [0, 1, 1, null, 0, 0, 1, 1] }
                ],
                { batches: 3 }
            )
        );
        expect(read(column(source, 'n'), 8)).toEqual(values);
        expect(read(column(source, 'd'), 8)).toEqual(['x', 'y', 'y', null, 'x', 'x', 'y', 'y']);
    });
    it('reads an input that is a view into a bigger buffer, and a number column that is not aligned', () => {
        const bytes = writeArrow(columns);
        const holder = new Uint8Array(bytes.length + 3);
        holder.set(bytes, 3);
        const view = holder.subarray(3);
        expectRead(view);
        expect(readArrowIpc(view.buffer.slice(3)).rowCount).toBe(25);
    });
    it('reads zero rows', () => {
        const { rowCount, source } = readArrowIpc(writeArrow([{ name: 'n', type: 'int32', values: [] }]));
        expect(rowCount).toBe(0);
        expect(source.rowCount).toBe(0);
    });
    it('throws for data that is cut short or holds no schema', () => {
        const bytes = writeArrow(columns);
        expect(() => readArrowIpc(bytes.subarray(0, bytes.length - 100))).toThrow(/cut short/);
        expect(() => readArrowIpc(new Uint8Array([0xff, 0xff, 0xff, 0xff, 0, 0, 0, 0]))).toThrow(/no schema/);
        expect(() => readArrowIpc(new Uint8Array(0))).toThrow(/no schema/);
    });
});

describe('readArrowIpc: limits and options', () => {
    const columns: ArrowTestColumn[] = [
        { name: 'id', type: 'int32', values: [1, 2, 3] },
        { name: 'price', type: 'float64', values: [1.5, 2.5, 3.5] },
        { name: 'tags', type: 'list', values: [null, null, null] }
    ];
    it('reads only the columns asked for and skips the others without decoding them', () => {
        const { fields, source } = readArrowIpc(writeArrow(columns), { columns: ['id', 'price'] });
        expect(fields.map((f) => f.name)).toEqual(['id', 'price']);
        expect(source.column('tags')).toBeUndefined();
        expect(read(column(source, 'price'), 3)).toEqual([1.5, 2.5, 3.5]);
    });
    it('throws for a nested column and names the column and its type', () => {
        expect(() => readArrowIpc(writeArrow(columns))).toThrow(/"tags" has the type List/);
    });
    it('refuses more than maxRows rows and names the option', () => {
        expect(() => readArrowIpc(writeArrow(columns.slice(0, 1)), { maxRows: 2 })).toThrow(/maxRows/);
        expect(() => readArrowIpc(writeArrow(columns.slice(0, 1)), { maxRows: 3 })).not.toThrow();
    });
    it('stops once the unpacked columns pass maxBytes and names the option', () => {
        const wide: ArrowTestColumn[] = [{ name: 'a', type: 'float64', values: Array.from({ length: 100 }, (_, i) => i) }];
        expect(() => readArrowIpc(writeArrow(wide), { maxBytes: 100 })).toThrow(/maxBytes/);
        expect(() => readArrowIpc(writeArrow(wide), { maxBytes: 1000 })).not.toThrow();
    });
    it('gives the engine a source with the keys by name and the data types from the fields', () => {
        const { source, fields } = readArrowIpc(writeArrow(columns.slice(0, 2)));
        const engine = createDataGridEngine({ data: source, dataKey: 'id' });
        for (const field of fields) engine.registerColumn({ dataType: field.dataType, field: field.name });
        expect(engine.getRowCount()).toBe(3);
        expect(engine.rowOfKey(2)).toBe(1);
        engine.setSort([{ field: 'price', order: -1 }]);
        expect(engine.getKey(0)).toBe(3);
        expect(typeof (source as unknown as { update: unknown }).update).toBe('function');
    });
});

describe('readArrowIpc: compression', () => {
    const rows = Array.from({ length: 300 }, (_, i) => (i < 200 ? 7 : i));
    const strings = rows.map((v) => (v === 7 ? 'same' : `s${v}`));
    const columns: ArrowTestColumn[] = [
        { name: 'n', type: 'int32', values: rows },
        { name: 's', type: 'utf8', values: strings },
        { name: 'z', type: 'float64', values: rows.map((v) => (v === 7 ? null : v)) }
    ];
    const check = (bytes: Uint8Array) => {
        const { source } = readArrowIpc(bytes);
        expect(read(column(source, 'n'), 300)).toEqual(rows);
        expect(read(column(source, 's'), 300)).toEqual(strings);
        expect(read(column(source, 'z'), 300)).toEqual(rows.map((v) => (v === 7 ? null : v)));
    };
    it('decompresses LZ4 frames with runs matched', () => check(writeArrow(columns, { compress: 'lz4' })));
    it('decompresses LZ4 frames of stored blocks', () => check(writeArrow(columns, { compress: 'lz4-stored' })));
    it('decompresses compressed batches in the file format', () => check(writeArrow(columns, { compress: 'lz4', file: true, batches: 3 })));
    it('refuses ZSTD and says why', () => {
        expect(() => readArrowIpc(writeArrow(columns, { compress: 'zstd' }))).toThrow(/ZSTD/);
    });
    it('lz4FrameDecode round trips data with long runs and long literals', () => {
        const data = new Uint8Array(200_000);
        for (let i = 0; i < data.length; i++) data[i] = i < 100_000 ? 5 : (i * 7919) & 255;
        expect(lz4FrameDecode(lz4Frame(data), data.length)).toEqual(data);
        expect(lz4FrameDecode(lz4Frame(data, true), data.length)).toEqual(data);
    });
    it('lz4FrameDecode refuses a frame that is not one, one that is cut, and a wrong size', () => {
        expect(() => lz4FrameDecode(new Uint8Array(10), 4)).toThrow(/not an LZ4 frame/);
        const frame = lz4Frame(new Uint8Array(100).fill(3));
        expect(() => lz4FrameDecode(frame.subarray(0, 12), 100)).toThrow(RangeError);
        expect(() => lz4FrameDecode(frame, 50)).toThrow(RangeError);
        expect(() => lz4FrameDecode(frame, 200)).toThrow(/expected/);
    });
});
