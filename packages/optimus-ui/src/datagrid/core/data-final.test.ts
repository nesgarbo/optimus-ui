import { describe, expect, it } from 'vitest';
import { readArrowIpc } from './arrow';
import { writeArrow } from './arrow-testing';
import { buildKeyLookup, columnarRowIndex, createColumnarSource } from './columnar';
import { createDataGridEngine } from './engine';
import { odataCondition, odataOrderBy } from './odata';
import { createMockServer, settle } from './server-testing';
import { serverPlugin } from './server';

describe('columnar sources: the checks createColumnarSource makes', () => {
    it('accepts a source with no columns and no rows', () => {
        const source = createColumnarSource(0, {});
        expect(source.rowCount).toBe(0);
        expect(source.version).toBe(1);
    });
    it('refuses a vector that has no array', () => {
        expect(() => createColumnarSource(1, { a: { type: 'number' } as never })).toThrow(/no values array/);
        expect(() => createColumnarSource(1, { a: { dictionary: ['x'], type: 'string' } as never })).toThrow(/no codes array/);
        expect(() => createColumnarSource(1, { a: null as never })).toThrow(/not a vector/);
    });
    it('a fractional or negative row count is refused', () => {
        expect(() => createColumnarSource(1.5, {})).toThrow(RangeError);
        expect(() => createColumnarSource(Number.NaN, {})).toThrow(RangeError);
    });
    it('every update bumps the version once', () => {
        const source = createColumnarSource(1, { a: { type: 'number', values: new Float64Array(1) } });
        source.update('a', { type: 'number', values: new Float64Array(1) });
        source.update('a', { type: 'number', values: new Float64Array(1) });
        expect(source.version).toBe(3);
    });
    it('columnarRowIndex answers -1 for an array row and a primitive', () => {
        expect(columnarRowIndex({ a: 1 })).toBe(-1);
        expect(columnarRowIndex(4)).toBe(-1);
        expect(columnarRowIndex(undefined)).toBe(-1);
    });
    it('a boolean key column finds the first true and the first false row', () => {
        const lookup = buildKeyLookup({ type: 'boolean', values: Uint8Array.from([1, 0, 1]) }, 3);
        expect(lookup.find(1)).toBe(0);
        expect(lookup.find(0)).toBe(1);
        expect(lookup.find(5)).toBe(-1);
    });
});

describe('server data: the first block of an empty result', () => {
    it('an answer with no rows ends the list at zero and shows the empty state', async () => {
        const server = createMockServer(0);
        const engine = createDataGridEngine({ dataKey: 'id', dataMode: 'server', plugins: [serverPlugin()] });
        engine.registerColumn({ field: 'id' });
        engine.setViewport({ height: 440, scrollLeft: 0, scrollTop: 0, width: 800 });
        engine.use('server')!.configure({ dataSource: server.source });
        await settle();
        expect(engine.getRowCount()).toBe(0);
        expect(engine.hasMoreRows()).toBe(false);
    });
    it('an answer that is not an object ends the list as empty and does not throw', async () => {
        const engine = createDataGridEngine({ dataKey: 'id', dataMode: 'server', plugins: [serverPlugin()] });
        engine.registerColumn({ field: 'id' });
        engine.setViewport({ height: 440, scrollLeft: 0, scrollTop: 0, width: 800 });
        engine.use('server')!.configure({ dataSource: { getRows: async () => undefined as never } });
        await settle();
        expect(engine.getRowCount()).toBe(0);
    });
    it('a source that answers more rows than the block keeps them all', async () => {
        const engine = createDataGridEngine({ dataKey: 'id', dataMode: 'server', plugins: [serverPlugin()] });
        engine.registerColumn({ field: 'id' });
        engine.setViewport({ height: 440, scrollLeft: 0, scrollTop: 0, width: 800 });
        engine.use('server')!.configure({ blockSize: 2, dataSource: { getRows: async () => ({ rowCount: 5, rows: [{ id: 1 }, { id: 2 }, { id: 3 }] }) } });
        await settle();
        expect(engine.getRowCount()).toBe(5);
        expect(engine.getKey(0)).toBe(1);
    });
});

describe('odata, more', () => {
    it('writes a number in a text column as a quoted lowered text', () => {
        expect(odataCondition('n', 'equals', 'A')).toBe("tolower(n) eq 'a'");
        expect(odataCondition('n', 'equals', 5)).toBe('n eq 5');
        expect(odataCondition('n', 'equals', true)).toBe('n eq true');
        expect(odataCondition('n', 'equals', 5n)).toBe('n eq 5');
    });
    it('leaves out a sort with no direction', () => {
        expect(
            odataOrderBy(
                [
                    { field: 'a', order: 0 as never },
                    { field: 'b', order: 1 }
                ],
                ['a', 'b']
            )
        ).toBe('b asc');
    });
});

describe('arrow, more', () => {
    it('reads a 16 bit dictionary index', () => {
        const dictionary = Array.from({ length: 300 }, (_, i) => `v${i}`);
        const { source } = readArrowIpc(writeArrow([{ dictionary, indexBits: 16, name: 'c', type: 'dict', values: [299, 0, 150] }]));
        const vector = source.column('c') as unknown as { dictionary: string[]; codes: ArrayLike<number> };
        expect(vector.dictionary).toHaveLength(300);
        expect(Array.from(vector.codes)).toEqual([299, 0, 150]);
    });
    it('reads the file format with compressed batches and nulls', () => {
        const { source } = readArrowIpc(writeArrow([{ name: 'x', type: 'int32', values: [null, 1, null, 3] }], { batches: 2, compress: 'lz4', file: true }));
        expect(source.column('x')!.nulls).toBeDefined();
        expect((source.column('x') as { values: Int32Array }).values[1]).toBe(1);
    });
    it('the readers of text and numbers agree on the number of rows across batches', () => {
        const values = Array.from({ length: 101 }, (_, i) => i);
        const { rowCount, source } = readArrowIpc(
            writeArrow(
                [
                    { name: 'a', type: 'int32', values },
                    { name: 'b', type: 'utf8', values: values.map(String) }
                ],
                { batches: 7 }
            )
        );
        expect(rowCount).toBe(101);
        expect(source.rowCount).toBe(101);
    });
});
