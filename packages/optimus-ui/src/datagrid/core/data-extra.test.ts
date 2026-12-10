import { describe, expect, it, vi } from 'vitest';
import type { ColumnVector, DataGridProcessContext, DataGridRowDelta, RowIndex } from '@openng/optimus-ui/types/datagrid';
import { createColumnarSource, DataGridColumnarStore, vectorDataType, vectorValueAt } from './columnar';
import { createDataGridEngine } from './engine';
import { liveDataPlugin } from './live';
import { makeRowComparator, mergeAscending, patchSortedIndex } from './live-patch';
import { createRowIndex, DataGridRowSource } from './rows';
import { DataGridServerStore } from './server';
import { DataGridServerList, LOADING_ITEM, placeholderKey } from './server-list';
import { diffCells, EMPTY_TRANSACTION_RESULT, keyReader, mergeTransactionResults, removeKey } from './transactions';
import { workerEntry, type DataGridComputeScope } from './worker-core';

describe('transactions helpers', () => {
    it('keyReader reads a field path, a function or the position', () => {
        expect(keyReader('id')({ id: 7 }, 3)).toBe(7);
        expect(keyReader('a.b')({ a: { b: 'x' } }, 3)).toBe('x');
        expect(keyReader((row: unknown) => (row as { n: number }).n * 2)({ n: 4 }, 0)).toBe(8);
        expect(keyReader(undefined)({}, 9)).toBe(9);
        expect(keyReader('id')({ id: null }, 5)).toBe(5);
        expect(keyReader((() => ({})) as never)({}, 6)).toBe(6);
    });
    it('removeKey takes a key or a row that carries it', () => {
        const read = keyReader('id');
        expect(removeKey(5, read)).toBe(5);
        expect(removeKey('a', read)).toBe('a');
        expect(removeKey(5n, read)).toBe(5);
        expect(removeKey({ id: 9 }, read)).toBe(9);
        expect(removeKey({ other: 1 }, read)).toBeUndefined();
        expect(removeKey(null, read)).toBeUndefined();
        expect(removeKey(undefined, read)).toBeUndefined();
    });
    it('diffCells lists the fields that differ, by value and not by identity', () => {
        expect(diffCells(1, { a: 1, b: 2 }, { a: 1, b: 3, c: 4 })).toEqual([
            { field: 'b', key: 1, oldValue: 2, value: 3 },
            { field: 'c', key: 1, oldValue: undefined, value: 4 }
        ]);
        expect(diffCells(1, { d: new Date(5) }, { d: new Date(5) })).toEqual([]);
        expect(diffCells(1, { d: new Date(5) }, { d: new Date(6) })).toHaveLength(1);
        expect(diffCells(1, { a: Number.NaN }, { a: Number.NaN })).toEqual([]);
        expect(diffCells(1, { v: { n: 1 } }, { v: { n: 2 } }, ['v.n'])).toEqual([{ field: 'v.n', key: 1, oldValue: 1, value: 2 }]);
        expect(diffCells(1, null, { a: 1 })).toEqual([{ field: 'a', key: 1, oldValue: undefined, value: 1 }]);
    });
    it('merges the results of two transactions', () => {
        const merged = mergeTransactionResults({ added: [1], cells: [], removed: [2], skipped: 1 }, { added: [3], cells: [{ field: 'x', key: 1, oldValue: 1, value: 2 }], removed: [], skipped: 2 });
        expect(merged).toEqual({ added: [1, 3], cells: [{ field: 'x', key: 1, oldValue: 1, value: 2 }], removed: [2], skipped: 3 });
        expect(EMPTY_TRANSACTION_RESULT.skipped).toBe(0);
        expect(Object.isFrozen(EMPTY_TRANSACTION_RESULT)).toBe(true);
    });
});

describe('row source mutation', () => {
    const make = () => new DataGridRowSource({ dataKey: 'id', items: [{ id: 1 }, { id: 2 }, { id: 3 }], read: () => undefined });
    it('keeps its own copy of the array from the first write', () => {
        const items = [{ id: 1 }, { id: 2 }];
        const source = new DataGridRowSource({ dataKey: 'id', items, read: () => undefined });
        source.replaceItem(0, { id: 1, x: 1 });
        source.append([{ id: 3 }]);
        expect(items).toEqual([{ id: 1 }, { id: 2 }]);
        expect(source.rowCount).toBe(3);
    });
    it('replaceItem moves the key when the row has another one', () => {
        const source = make();
        expect(source.rowOfKey(2)).toBe(1);
        source.replaceItem(1, { id: 20 });
        expect(source.rowOfKey(2)).toBe(-1);
        expect(source.rowOfKey(20)).toBe(1);
    });
    it('append marks a key that already exists as shared', () => {
        const source = make();
        source.rowOfKey(1);
        source.append([{ id: 1 }, { id: 4 }]);
        expect(source.isKeyShared(1)).toBe(true);
        expect(source.rowOfKey(4)).toBe(4 - 0);
    });
    it('removeSlots compacts the rows and the keys', () => {
        const source = make();
        source.removeSlots(new Set([0, 2]));
        expect(source.rowCount).toBe(1);
        expect(source.getKey(0)).toBe(2);
        expect(source.rowOfKey(1)).toBe(-1);
        expect(source.rowOfKey(2)).toBe(0);
        source.removeSlots(new Set());
        expect(source.rowCount).toBe(1);
    });
    it('keyOfItem falls back to the position for a row with no key', () => {
        const source = make();
        expect(source.keyOfItem({}, 8)).toBe(8);
        expect(source.keyOfItem({ id: 'z' }, 8)).toBe('z');
    });
});

describe('merge and patch helpers', () => {
    it('mergeAscending merges two ascending lists', () => {
        expect(Array.from(mergeAscending(Uint32Array.from([1, 4, 9]), 3, [2, 3, 10], 3))).toEqual([1, 2, 3, 4, 9, 10]);
        expect(Array.from(mergeAscending(new Uint32Array(0), 0, [5], 1))).toEqual([5]);
        expect(Array.from(mergeAscending(Uint32Array.from([5]), 1, [], 0))).toEqual([5]);
    });
    function context(values: Array<number | null>, order = values.map((_, i) => i)): DataGridProcessContext {
        const engine = createDataGridEngine({ data: values.map((n, i) => ({ id: i, n })), dataKey: 'id' });
        engine.registerColumn({ dataType: 'number', field: 'n' });
        const input = createRowIndex(Uint32Array.from(order), order.length);
        return { ...engine.createProcessContext(input), liveHold: undefined };
    }
    const info = () => ({ dataType: 'number' as const, def: undefined });
    it('makeRowComparator orders by the sort, empty values by nullOrder, ties by row', () => {
        const ctx = context([5, null, 5, 1]);
        const compare = makeRowComparator(ctx, [{ field: 'n', order: 1 }], info);
        expect([0, 1, 2, 3].sort(compare)).toEqual([3, 0, 2, 1]);
        const desc = makeRowComparator(ctx, [{ field: 'n', order: -1 }], info);
        expect([0, 1, 2, 3].sort(desc)).toEqual([0, 2, 3, 1]);
    });
    it('patchSortedIndex returns the same index when nothing the sort reads changed', () => {
        const ctx = context([3, 1, 2]);
        const previous = createRowIndex(Uint32Array.from([1, 2, 0]), 3);
        const delta: DataGridRowDelta = { fields: new Set(['other']), from: 0, slots: Uint32Array.from([0]), to: 1 };
        expect(patchSortedIndex(ctx, previous, [{ field: 'n', order: 1 }], info, delta)!.result).toBe(previous);
    });
    it('patchSortedIndex moves a row whose value changed and puts a new row in its place', () => {
        const values = [3, 1, 2, 0];
        const ctx = context(values);
        const previous = createRowIndex(Uint32Array.from([1, 2, 0]), 3);
        const input: RowIndex = createRowIndex(Uint32Array.from([0, 1, 2, 3]), 4);
        const patched = patchSortedIndex({ ...ctx, input }, previous, [{ field: 'n', order: 1 }], info, { fields: new Set(['n']), from: 0, slots: Uint32Array.from([3]), to: 1 })!;
        expect(Array.from(patched.result.order.subarray(0, patched.result.length))).toEqual([3, 1, 2, 0]);
    });
    it('patchSortedIndex drops a row that left the input', () => {
        const ctx = context([3, 1, 2], [0, 2]);
        const previous = createRowIndex(Uint32Array.from([1, 2, 0]), 3);
        const patched = patchSortedIndex(ctx, previous, [{ field: 'n', order: 1 }], info, { fields: new Set(['n']), from: 0, slots: Uint32Array.from([1]), to: 1 })!;
        expect(Array.from(patched.result.order.subarray(0, patched.result.length))).toEqual([2, 0]);
    });
    it('patchSortedIndex keeps a held row where it was', () => {
        const pending: number[] = [];
        const ctx = { ...context([3, 1, 2]), liveHold: { active: () => true, pend: (slots: readonly number[]) => void pending.push(...slots), pending: () => pending.length } };
        const previous = createRowIndex(Uint32Array.from([1, 2, 0]), 3);
        const patched = patchSortedIndex(ctx, previous, [{ field: 'n', order: 1 }], info, { fields: new Set(['n']), from: 0, slots: Uint32Array.from([1]), to: 1 })!;
        expect(patched.held).toEqual([1]);
        expect(pending).toEqual([1]);
        expect(patched.result).not.toBeUndefined();
        const released = patchSortedIndex(ctx, previous, [{ field: 'n', order: 1 }], info, { fields: new Set(['n']), from: 0, release: true, slots: Uint32Array.from([1]), to: 1 })!;
        expect(released.held).toEqual([]);
    });
});

describe('the compute code: more of the protocol', () => {
    function call(message: Record<string, unknown>) {
        const out: any[] = [];
        const scope: DataGridComputeScope = { onmessage: null, postMessage: (m) => void out.push(m) };
        workerEntry(scope);
        return { out, post: (m: Record<string, unknown>) => (scope.onmessage!({ data: m }), out.pop()), scope, message };
    }
    it('sorts three columns with a stable merge sort, nulls placed by nullOrder', () => {
        const { post } = call({});
        post({
            columns: [
                { empty: Uint8Array.from([0, 1, 0, 0]), kind: 'f64', values: Float64Array.from([1, 0, 1, 1]) },
                { empty: null, kind: 'i32', values: Int32Array.from([2, 2, 1, 1]) },
                { empty: null, kind: 'f64', values: Float64Array.from([9, 9, 9, 9]) }
            ],
            key: 'k',
            type: 'columns'
        });
        expect(Array.from(post({ id: 1, keys: ['k'], nullOrder: 'last', orders: [1, 1, 1], type: 'sort' }).order as Uint32Array)).toEqual([2, 3, 0, 1]);
        expect(Array.from(post({ id: 2, keys: ['k'], nullOrder: 'first', orders: [1, 1, 1], type: 'sort' }).order as Uint32Array)).toEqual([1, 2, 3, 0]);
    });
    it('sorts two keys held under different names in one job', () => {
        const { post } = call({});
        post({ columns: [{ empty: null, kind: 'i32', values: Int32Array.from([2, 1, 2]) }], key: 'a', type: 'columns' });
        post({ columns: [{ empty: null, kind: 'f64', values: Float64Array.from([1, 1, 0]) }], key: 'b', type: 'columns' });
        expect(Array.from(post({ id: 1, keys: ['a', 'b'], nullOrder: 'last', orders: [1, 1], type: 'sort' }).order as Uint32Array)).toEqual([1, 2, 0]);
    });
    it('ignores a cancel for a job that is not running and answers other jobs', () => {
        const { post, out } = call({});
        post({ id: 9, type: 'cancel' });
        post({ columns: [{ empty: null, kind: 'f64', values: Float64Array.from([2, 1]) }], key: 'k', type: 'columns' });
        const answer = post({ id: 9, keys: ['k'], nullOrder: 'last', orders: [1], type: 'sort' });
        expect(answer.type).toBe('cancelled');
        expect(out).toHaveLength(0);
    });
    it('answers a lookup for the integer kind', () => {
        const { post } = call({});
        const answer = post({ id: 1, kind: 'i32', type: 'lookup', values: Int32Array.from([3, 1, 2]) });
        expect(Array.from(answer.order as Uint32Array)).toEqual([1, 2, 0]);
    });
    it('sorts infinities and extremes of a float column in numeric order', () => {
        const { post } = call({});
        const values = Float64Array.from([Infinity, -Infinity, Number.MAX_VALUE, -Number.MAX_VALUE, Number.MIN_VALUE, -Number.MIN_VALUE, 0]);
        post({ columns: [{ empty: null, kind: 'f64', values }], key: 'k', type: 'columns' });
        const order = Array.from(post({ id: 1, keys: ['k'], nullOrder: 'last', orders: [1], type: 'sort' }).order as Uint32Array);
        expect(order.map((i) => values[i])).toEqual([-Infinity, -Number.MAX_VALUE, -Number.MIN_VALUE, 0, Number.MIN_VALUE, Number.MAX_VALUE, Infinity]);
    });
});

describe('server store and list', () => {
    it('the store answers loading rows for slots that have not arrived', () => {
        const list = new DataGridServerList((row) => (row as { id: number }).id);
        list.reset(5);
        const store = new DataGridServerStore(list);
        expect(store.rowCount).toBe(5);
        expect(store.getItem(2)).toBe(LOADING_ITEM);
        expect(store.isLoaded(2)).toBe(false);
        expect(store.getKey(2)).toBe(placeholderKey(2));
        expect(store.getValue(2, 'id')).toBeUndefined();
        list.put(0, [{ id: 10 }, { id: 11 }]);
        expect(store.isLoaded(1)).toBe(true);
        expect(store.getKey(1)).toBe(11);
        expect(store.getValue(1, 'id')).toBe(11);
        expect(store.rowOfKey(10)).toBe(0);
        expect(store.isKeyShared(10)).toBe(false);
    });
    it('the loading item is frozen and empty', () => {
        expect(Object.isFrozen(LOADING_ITEM)).toBe(true);
        expect(Object.keys(LOADING_ITEM)).toEqual([]);
    });
    it('put with no rows removes the range it covers', () => {
        const list = new DataGridServerList((row) => (row as { id: number }).id);
        list.put(0, [{ id: 1 }, { id: 2 }, { id: 3 }]);
        list.put(1, []);
        expect(list.loadedRows()).toBe(3);
        expect(list.has(1)).toBe(true);
    });
    it('touch and evict keep the chunks in view', () => {
        const list = new DataGridServerList((row) => (row as { id: number }).id);
        for (let b = 0; b < 5; b++) list.put(b * 2, [{ id: b * 2 }, { id: b * 2 + 1 }]);
        list.touch(0, 2);
        expect(list.evict(10, () => false)).toBe(0);
        list.evict(2, (chunk) => chunk.start === 0);
        expect(list.chunks.length).toBe(2);
        expect(list.has(0)).toBe(true);
    });
    it('insert at the start and at the end', () => {
        const list = new DataGridServerList((row) => (row as { id: number }).id);
        list.put(0, [{ id: 1 }, { id: 2 }]);
        list.insert(0, [{ id: 0 }]);
        list.insert(3, [{ id: 3 }]);
        expect([0, 1, 2, 3].map((slot) => (list.get(slot) as { id: number }).id)).toEqual([0, 1, 2, 3]);
        list.insert(0, []);
        expect(list.loadedRows()).toBe(4);
    });
    it('covers answers false across a gap and true across adjacent chunks', () => {
        const list = new DataGridServerList((row) => (row as { id: number }).id);
        list.put(0, [{ id: 1 }, { id: 2 }]);
        list.put(2, [{ id: 3 }]);
        expect(list.covers(0, 3)).toBe(true);
        list.put(5, [{ id: 9 }]);
        expect(list.covers(0, 6)).toBe(false);
        expect(list.covers(4, 4)).toBe(true);
    });
});

describe('columnar store details', () => {
    it('vectorDataType maps a vector to the data type of the grid', () => {
        expect(vectorDataType({ type: 'number', values: new Float64Array(1) })).toBe('number');
        expect(vectorDataType({ codes: new Uint8Array(1), dictionary: ['a'], type: 'string' })).toBe('string');
        expect(vectorDataType({ type: 'bigint', values: new BigInt64Array(1) })).toBe('bigint');
    });
    it('reads a date vector as a Date and a boolean as true or false', () => {
        const date: ColumnVector = { type: 'date', values: Float64Array.from([86400000]) };
        expect(vectorValueAt(date, 0)).toEqual(new Date(86400000));
        expect(vectorValueAt({ type: 'boolean', values: Uint8Array.from([0, 1]) }, 1)).toBe(true);
    });
    it('keys of a date column are their time', () => {
        const source = createColumnarSource(2, { d: { type: 'date', values: Float64Array.from([1000, 2000]) } });
        const store = new DataGridColumnarStore(source, 'd');
        expect(store.getKey(1)).toBe(2000);
    });
    it('a source with fields lists them in a plain object copy of a row', () => {
        const source = createColumnarSource(1, { a: { type: 'number', values: Float64Array.from([4]) }, b: { codes: Uint8Array.from([0]), dictionary: ['x'], type: 'string' } });
        const store = new DataGridColumnarStore(source, 'a');
        expect(store.toObject(0)).toEqual({ a: 4, b: 'x' });
        expect(Object.keys(store.getItem(0) as object)).toEqual(['a', 'b']);
        expect(JSON.stringify(store.getItem(0))).toBe('{"a":4,"b":"x"}');
    });
    it('follow tells which fields changed and stops after release', () => {
        const source = createColumnarSource(2, { a: { type: 'number', values: new Float64Array(2) }, b: { type: 'number', values: new Float64Array(2) } });
        const store = new DataGridColumnarStore(source, 'a');
        store.vector('a');
        store.vector('b');
        const seen: string[][] = [];
        store.follow((fields) => seen.push([...fields]));
        source.update('b', { type: 'number', values: Float64Array.from([1, 2]) });
        expect(seen).toEqual([['b']]);
        store.release();
        source.update('a', { type: 'number', values: Float64Array.from([1, 2]) });
        expect(seen).toHaveLength(1);
    });
    it('a store over a source with no fields has empty row objects but still reads columns by name', () => {
        const base = createColumnarSource(1, { a: { type: 'number', values: Float64Array.from([4]) } });
        const bare = { column: (f: string) => base.column(f), rowCount: 1, version: 1 };
        const store = new DataGridColumnarStore(bare, 'a');
        expect((store.getItem(0) as { a: number }).a).toBe(4);
        expect(store.toObject(0)).toEqual({});
    });
});

describe('engine and the plugins that hold rows', () => {
    it('getViewport tells the size and scroll the grid was given', () => {
        const engine = createDataGridEngine({ data: [] });
        engine.setViewport({ height: 300, scrollLeft: 5, scrollTop: 6, width: 700 });
        expect(engine.getViewport()).toEqual({ height: 300, scrollLeft: 5, scrollTop: 6, width: 700 });
    });
    it('isRowLoading is false for rows held in an array', () => {
        const engine = createDataGridEngine({ data: [{ id: 1 }], dataKey: 'id' });
        expect(engine.isRowLoading(0)).toBe(false);
        expect(engine.isRowLoading(-1)).toBe(false);
        expect(engine.isRowLoading(5)).toBe(false);
    });
    it('wasRemoved remembers keys that left and forgets them when they come back', () => {
        const engine = createDataGridEngine({ data: [{ id: 1 }, { id: 2 }], dataKey: 'id', plugins: [liveDataPlugin()] });
        expect(engine.wasRemoved(1)).toBe(false);
        engine.applyTransaction({ remove: [1] });
        expect(engine.wasRemoved(1)).toBe(true);
        engine.applyTransaction({ add: [{ id: 1 }] });
        expect(engine.wasRemoved(1)).toBe(false);
    });
    it('getRowState counts the changes made in place and the replacements', () => {
        const engine = createDataGridEngine({ data: [{ id: 1 }], dataKey: 'id', plugins: [liveDataPlugin()] });
        const start = engine.getRowState();
        engine.applyTransaction({ update: [{ id: 1, x: 2 }] });
        expect(engine.getRowState()).toBe(start + 1);
        engine.setData([{ id: 2 }]);
        expect(engine.getRowState()).toBe(start + 2);
    });
    it('a getState snapshot carries the grouping and the expansion', async () => {
        const { groupPlugin } = await import('./group');
        const engine = createDataGridEngine({
            data: [
                { c: 'a', id: 1 },
                { c: 'b', id: 2 }
            ],
            dataKey: 'id',
            groupRowsBy: ['c'],
            plugins: [groupPlugin()]
        });
        engine.registerColumn({ field: 'c' });
        engine.use('group')!.expandAll();
        const snapshot = engine.getState(['grouping']);
        expect(snapshot.groupRowsBy).toEqual(['c']);
        expect(snapshot.expandedGroups?.length).toBe(2);
        const other = createDataGridEngine({ data: [{ c: 'a', id: 1 }], dataKey: 'id', plugins: [groupPlugin()] });
        other.registerColumn({ field: 'c' });
        other.applyState({ groupRowsBy: ['c'], expandedGroups: snapshot.expandedGroups!, version: 2 });
        expect(other.use('group')!.getGroupBy()).toEqual(['c']);
    });
    it('a columnar source is not copied when the same source is set again', () => {
        const source = createColumnarSource(2, { id: { type: 'number', values: Float64Array.from([1, 2]) } });
        const engine = createDataGridEngine({ data: source, dataKey: 'id' });
        const version = engine.getDataVersion();
        engine.setData(source);
        expect(engine.getDataVersion()).toBe(version);
    });
    it('data given as a new columnar source replaces the old one and releases it', () => {
        const a = createColumnarSource(2, { id: { type: 'number', values: Float64Array.from([1, 2]) } });
        const b = createColumnarSource(3, { id: { type: 'number', values: Float64Array.from([5, 6, 7]) } });
        const engine = createDataGridEngine({ data: a, dataKey: 'id' });
        engine.setData(b);
        expect(engine.getRowCount()).toBe(3);
        const spy = vi.fn();
        engine.onChange(spy);
        a.update('id', { type: 'number', values: Float64Array.from([9, 9]) });
        expect(spy).not.toHaveBeenCalled();
        engine.setData([{ id: 1 }]);
        expect(engine.isColumnar()).toBe(false);
    });
});
