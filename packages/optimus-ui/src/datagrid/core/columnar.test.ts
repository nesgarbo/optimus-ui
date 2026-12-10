import { describe, expect, it, vi } from 'vitest';
import type { ColumnVector } from '@openng/optimus-ui/types/datagrid';
import { buildKeyLookup, columnarRowIndex, createColumnarSource, DataGridColumnarStore, isColumnarSource, isNullAt, vectorValueAt, rowProxyPlugin } from './columnar';
import { createDataGridEngine } from './engine';

function make(rows = 8) {
    const id = new Int32Array(rows);
    const price = new Float64Array(rows);
    const name = new Uint8Array(rows);
    const created = new Float64Array(rows);
    const active = new Uint8Array(rows);
    const nulls = new Uint32Array(Math.ceil(rows / 32));
    const dictionary = ['pear', 'apple', 'fig', 'kiwi'];
    for (let i = 0; i < rows; i++) {
        id[i] = i + 1;
        price[i] = ((i * 37) % 11) + 0.5;
        name[i] = i % 4;
        created[i] = Date.UTC(2024, 0, 1 + i);
        active[i] = i % 2;
        if (i === 3) nulls[0] = (nulls[0] as number) | (1 << 3);
    }
    return createColumnarSource(rows, {
        active: { type: 'boolean', values: active },
        created: { type: 'date', values: created },
        id: { type: 'number', values: id },
        name: { codes: name, dictionary, type: 'string' },
        price: { nulls, type: 'number', values: price }
    });
}

function grid(rows = 8, extra: Record<string, unknown> = {}) {
    const source = make(rows);
    const engine = createDataGridEngine({ data: source, dataKey: 'id', ...extra });
    engine.registerColumn({ field: 'id', dataType: 'number' });
    engine.registerColumn({ field: 'name' });
    engine.registerColumn({ field: 'price', dataType: 'number' });
    engine.registerColumn({ field: 'created', dataType: 'date' });
    engine.registerColumn({ field: 'active', dataType: 'boolean' });
    engine.ready();
    return { engine, source };
}

describe('createColumnarSource', () => {
    it('holds the row count and the vectors', () => {
        const source = make();
        expect(source.rowCount).toBe(8);
        expect(source.column('id')?.type).toBe('number');
        expect(source.column('missing')).toBeUndefined();
        expect(isColumnarSource(source)).toBe(true);
    });
    it('is not a columnar source for an array or a plain object', () => {
        expect(isColumnarSource([])).toBe(false);
        expect(isColumnarSource({})).toBe(false);
        expect(isColumnarSource(null)).toBe(false);
    });
    it('refuses a vector of the wrong length and names the column', () => {
        expect(() => createColumnarSource(3, { a: { type: 'number', values: new Float64Array(2) } })).toThrow(/"a".*2 entries.*3 rows/);
    });
    it('refuses a nulls array that is too short', () => {
        expect(() => createColumnarSource(40, { a: { nulls: new Uint32Array(1), type: 'number', values: new Float64Array(40) } })).toThrow(/nulls/);
    });
    it('refuses a code outside the dictionary unless validation is off', () => {
        const column: ColumnVector = { codes: Uint8Array.from([0, 5]), dictionary: ['a'], type: 'string' };
        expect(() => createColumnarSource(2, { a: column })).toThrow(/code 5/);
        expect(() => createColumnarSource(2, { a: column }, { validateCodes: false })).not.toThrow();
    });
    it('refuses a bad row count and an unknown type', () => {
        expect(() => createColumnarSource(-1, {})).toThrow(RangeError);
        expect(() => createColumnarSource(1, { a: { type: 'weird', values: [1] } as never })).toThrow(/unknown type/);
    });
    it('replaces a column with update, bumps the version and tells the listeners', () => {
        const source = make();
        const listener = vi.fn();
        const stop = source.subscribe?.(listener);
        const before = source.version;
        source.update('price', { type: 'number', values: new Float64Array(8).fill(1) });
        expect(source.version).toBe(before + 1);
        expect(listener).toHaveBeenCalledTimes(1);
        stop?.();
        source.update('price', { type: 'number', values: new Float64Array(8) });
        expect(listener).toHaveBeenCalledTimes(1);
    });
    it('checks an update against the row count', () => {
        const source = make();
        expect(() => source.update('price', { type: 'number', values: new Float64Array(2) })).toThrow(/2 entries/);
    });
});

describe('vector reads', () => {
    it('reads each type as the grid shows it', () => {
        const source = make();
        expect(vectorValueAt(source.column('id') as ColumnVector, 0)).toBe(1);
        expect(vectorValueAt(source.column('name') as ColumnVector, 1)).toBe('apple');
        expect(vectorValueAt(source.column('active') as ColumnVector, 1)).toBe(true);
        expect(vectorValueAt(source.column('created') as ColumnVector, 0)).toEqual(new Date(Date.UTC(2024, 0, 1)));
        expect(vectorValueAt(source.column('price') as ColumnVector, 3)).toBeNull();
        expect(isNullAt(source.column('price') as ColumnVector, 3)).toBe(true);
        expect(isNullAt(source.column('price') as ColumnVector, 2)).toBe(false);
    });
    it('reads a bigint column and a date that is NaN', () => {
        const source = createColumnarSource(2, { big: { type: 'bigint', values: BigInt64Array.from([5n, 2n ** 60n]) }, when: { type: 'date', values: Float64Array.from([Number.NaN, 0]) } });
        expect(vectorValueAt(source.column('big') as ColumnVector, 1)).toBe(2n ** 60n);
        expect(vectorValueAt(source.column('when') as ColumnVector, 0)).toBeNull();
    });
});

describe('the engine over a columnar source', () => {
    it('shows the rows without making row objects and reads cells from the vectors', () => {
        const { engine } = grid();
        expect(engine.isColumnar()).toBe(true);
        expect(engine.getRowCount()).toBe(8);
        expect(engine.getKey(2)).toBe(3);
        expect(engine.getValue(1, 'name')).toBe('apple');
        expect(engine.getFormatted(1, 'name')).toBe('apple');
        expect(engine.getDataType('price')).toBe('number');
    });
    it('knows the data type from the vector when the column does not declare it', () => {
        const source = make();
        const engine = createDataGridEngine({ data: source, dataKey: 'id' });
        expect(engine.getDataType('created')).toBe('date');
        expect(engine.getDataType('active')).toBe('boolean');
        expect(engine.getDataType('name')).toBe('string');
    });
    it('sorts a number column from its vector, nulls last', () => {
        const { engine } = grid();
        engine.setSort([{ field: 'price', order: 1 }]);
        const keys = Array.from({ length: 8 }, (_, i) => engine.getKey(i));
        expect(keys[keys.length - 1]).toBe(4);
        const prices = keys.slice(0, -1).map((k) => engine.getValueOfKey(k, 'price') as number);
        expect(prices).toEqual([...prices].sort((a, b) => a - b));
    });
    it('sorts descending with nulls still last', () => {
        const { engine } = grid();
        engine.setSort([{ field: 'price', order: -1 }]);
        expect(engine.getKey(7)).toBe(4);
        expect(engine.getValue(0, 'price')).toBe(9.5);
    });
    it('sorts a text column by its dictionary with the collation, ties in source order', () => {
        const { engine } = grid();
        engine.setSort([{ field: 'name', order: 1 }]);
        const names = Array.from({ length: 8 }, (_, i) => engine.getValue(i, 'name'));
        expect(names).toEqual(['apple', 'apple', 'fig', 'fig', 'kiwi', 'kiwi', 'pear', 'pear']);
        expect(engine.getKey(0)).toBe(2);
        expect(engine.getKey(1)).toBe(6);
    });
    it('sorts dates and booleans', () => {
        const { engine } = grid();
        engine.setSort([{ field: 'created', order: -1 }]);
        expect(engine.getKey(0)).toBe(8);
        engine.setSort([{ field: 'active', order: 1 }]);
        expect(engine.getValue(0, 'active')).toBe(false);
        expect(engine.getValue(7, 'active')).toBe(true);
    });
    it('sorts a bigint column exactly past 2^53', () => {
        const source = createColumnarSource(3, { id: { type: 'number', values: Float64Array.from([1, 2, 3]) }, big: { type: 'bigint', values: BigInt64Array.from([2n ** 60n + 1n, 2n ** 60n, 7n]) } });
        const engine = createDataGridEngine({ data: source, dataKey: 'id' });
        engine.registerColumn({ field: 'big', dataType: 'bigint' });
        engine.setSort([{ field: 'big', order: 1 }]);
        expect([0, 1, 2].map((i) => engine.getKey(i))).toEqual([3, 2, 1]);
    });
    it('filters a text column and the global filter', () => {
        const { engine } = grid();
        engine.setFilters({ name: { matchMode: 'startsWith', value: 'f' } });
        expect(engine.getRowCount()).toBe(2);
        engine.clearFilters();
        engine.setGlobalFilter('kiwi');
        expect(engine.getRowCount()).toBe(2);
    });
    it('filters a number range', () => {
        const { engine } = grid();
        engine.setFilters({ id: { matchMode: 'gte', value: 6 } });
        expect(engine.getRowCount()).toBe(3);
    });
    it('selects all without loading and keeps the keys', () => {
        const { engine } = grid(8, { selectionMode: 'multiple' });
        engine.use('selection')?.selectAll();
        expect(engine.getSelection().all).toBe(true);
        expect(engine.use('selection')?.getCount()).toBe(8);
    });
    it('follows a column update once and re-sorts', () => {
        const { engine, source } = grid();
        engine.setSort([{ field: 'id', order: 1 }]);
        expect(engine.getKey(0)).toBe(1);
        source.update('id', { type: 'number', values: Int32Array.from([8, 7, 6, 5, 4, 3, 2, 1]) });
        engine.getRowIndex();
        expect(engine.getRowIndex().order[0]).toBe(7);
        expect(engine.getKey(0)).toBe(1);
        expect(engine.rowOfKey(1)).toBe(7);
    });
    it('follows a new version of a source that offers no subscribe the next time it reads', () => {
        const base = make();
        let version = 1;
        const custom = {
            column: (f: string) => base.column(f),
            rowCount: 8,
            get version() {
                return version;
            }
        };
        const engine = createDataGridEngine({ data: custom, dataKey: 'id' });
        expect(engine.getValue(0, 'price')).toBe(0.5);
        base.update('price', { type: 'number', values: new Float64Array(8).fill(9) });
        version = 2;
        engine.getRowIndex();
        expect(engine.getValue(0, 'price')).toBe(9);
    });
    it('uses the position as the key when there is no dataKey', () => {
        const engine = createDataGridEngine({ data: make() });
        expect(engine.getKey(3)).toBe(3);
        expect(engine.rowOfKey(5)).toBe(5);
        expect(engine.rowOfKey(50)).toBe(-1);
    });
    it('answers a valueGetter over the row proxy', () => {
        const source = make();
        const engine = createDataGridEngine({ data: source, dataKey: 'id' });
        engine.registerColumn({ field: 'double', dataType: 'number', valueGetter: (row) => (row as { id: number }).id * 2 });
        expect(engine.getValue(2, 'double')).toBe(6);
    });
});

describe('row lookup by key', () => {
    it('uses a binary search for increasing keys, with no memory', () => {
        const lookup = buildKeyLookup({ type: 'number', values: Int32Array.from([1, 2, 5, 9]) }, 4);
        expect(lookup.kind).toBe('sorted');
        expect(lookup.bytes).toBe(0);
        expect(lookup.find(5)).toBe(2);
        expect(lookup.find(4)).toBe(-1);
        expect(lookup.find(5n)).toBe(2);
    });
    it('keeps a sorted list of rows, 4 bytes a row, for keys in random order', () => {
        const lookup = buildKeyLookup({ type: 'number', values: Int32Array.from([9, 1, 5, 2]) }, 4);
        expect(lookup.kind).toBe('permutation');
        expect(lookup.bytes).toBe(16);
        expect(lookup.find(9)).toBe(0);
        expect(lookup.find(2)).toBe(3);
        expect(lookup.find(3)).toBe(-1);
    });
    it('keeps the first row of every text for text keys', () => {
        const lookup = buildKeyLookup({ codes: Uint8Array.from([1, 0, 1]), dictionary: ['a', 'b'], type: 'string' }, 3);
        expect(lookup.kind).toBe('codes');
        expect(lookup.find('b')).toBe(0);
        expect(lookup.find('a')).toBe(1);
        expect(lookup.find('z')).toBe(-1);
    });
    it('finds a bigint key and answers sorted for increasing ones', () => {
        const sorted = buildKeyLookup({ type: 'bigint', values: BigInt64Array.from([1n, 2n ** 60n]) }, 2);
        expect(sorted.kind).toBe('sorted');
        expect(sorted.find(2n ** 60n)).toBe(1);
        const random = buildKeyLookup({ type: 'bigint', values: BigInt64Array.from([5n, 1n]) }, 2);
        expect(random.kind).toBe('permutation');
        expect(random.find(1)).toBe(1);
        expect(random.find(1.5)).toBe(-1);
    });
    it('finds the first row of a shared key and says the key is shared', () => {
        const source = createColumnarSource(3, { id: { type: 'number', values: Int32Array.from([4, 2, 4]) } });
        const store = new DataGridColumnarStore(source, 'id');
        expect(store.rowOfKey(4)).toBe(0);
        expect(store.isKeyShared(4)).toBe(true);
        expect(store.isKeyShared(2)).toBe(false);
        expect(store.isKeyShared(9)).toBe(false);
    });
    it('builds the lookup on a function key by scanning once', () => {
        const source = createColumnarSource(3, { id: { type: 'number', values: Int32Array.from([4, 2, 4]) } });
        const store = new DataGridColumnarStore(source, (row: unknown) => (row as { id: number }).id * 10);
        expect(store.rowOfKey(20)).toBe(1);
        expect(store.isKeyShared(40)).toBe(true);
    });
    it('rebuilds the lookup after the key column is replaced', () => {
        const source = createColumnarSource(2, { id: { type: 'number', values: Int32Array.from([1, 2]) } });
        const store = new DataGridColumnarStore(source, 'id');
        expect(store.rowOfKey(2)).toBe(1);
        source.update('id', { type: 'number', values: Int32Array.from([5, 6]) });
        store.sync();
        expect(store.rowOfKey(6)).toBe(1);
        expect(store.rowOfKey(2)).toBe(-1);
    });
    it('prepareKeys builds the lookup ahead of the first find', () => {
        const store = new DataGridColumnarStore(make(), 'id');
        expect(store.prepareKeys()?.kind).toBe('sorted');
    });
});

describe('row objects', () => {
    it('are proxies that read the columns of their row and know their row', () => {
        const store = new DataGridColumnarStore(make(), 'id');
        const item = store.getItem(2) as Record<string, unknown>;
        expect(item['name']).toBe('fig');
        expect(columnarRowIndex(item)).toBe(2);
        expect('price' in item).toBe(true);
        expect('nope' in item).toBe(false);
        expect(columnarRowIndex({})).toBe(-1);
        expect(columnarRowIndex(null)).toBe(-1);
    });
    it('are reused for another row once the pool wraps, which is why toObject exists', () => {
        const source = make(40);
        const store = new DataGridColumnarStore(source, 'id', 4);
        const first = store.getItem(0) as { id: number; toObject(): Record<string, unknown> };
        const plain = first.toObject();
        store.getItem(4);
        expect(first.id).toBe(5);
        expect(plain['id']).toBe(1);
        expect(Object.keys(plain)).toContain('price');
    });
    it('cannot be written', () => {
        const store = new DataGridColumnarStore(make(), 'id');
        const item = store.getItem(0) as Record<string, unknown>;
        expect(() => {
            'use strict';
            item['id'] = 4;
        }).toThrow();
    });
    it('answer nothing for a row out of range', () => {
        const store = new DataGridColumnarStore(make(), 'id');
        expect(store.getItem(100)).toBeUndefined();
        expect(store.getItem(-1)).toBeUndefined();
    });
    it('rowProxyPlugin resizes the pool', () => {
        const { engine } = grid(8, { plugins: [rowProxyPlugin({ capacity: 2 })] });
        const api = engine.use('rowProxy');
        expect(api?.capacity?.()).toBe(2);
        api?.resize(64);
        expect(api?.capacity?.()).toBe(64);
        expect((engine.getSource() as DataGridColumnarStore).poolCapacity()).toBe(64);
        expect(columnarRowIndex(api?.proxyOf?.(3))).toBe(3);
    });
});
