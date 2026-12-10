import { describe, expect, it } from 'vitest';
import { createDataGridEngine, type DataGridEngine } from './engine';
import { groupPlugin } from './group';
import { pivotPlugin } from './pivot';
import { workerEntry, type DataGridComputeScope } from './worker-core';
import { workerPlugin } from './worker';

interface Item {
    id: number;
    name: string | null;
    price: number | null;
    region: string;
    stamp: Date;
    year: number;
}

const REGIONS = ['Asia', 'Europe', 'Africa', 'Oceania'];
function rowsOf(count: number): Item[] {
    return Array.from({ length: count }, (_, i) => ({
        id: i + 1,
        name: i % 11 === 0 ? null : `Item ${i % 23}`,
        price: i % 13 === 0 ? null : (i * 37) % 500,
        region: REGIONS[i % 4] as string,
        stamp: new Date(Date.UTC(2024, i % 12, 1 + (i % 28))),
        year: 2020 + (i % 3)
    }));
}

function make(count: number, plugins: unknown[], worker: boolean): DataGridEngine {
    const all = worker ? [workerPlugin({ sliceMs: 1000, workerThreshold: 50, yieldNow: () => Promise.resolve() }), ...plugins] : plugins;
    const engine = createDataGridEngine({ data: rowsOf(count), dataKey: 'id', plugins: all as never });
    engine.registerColumn({ dataType: 'number', field: 'id' });
    engine.registerColumn({ field: 'name' });
    engine.registerColumn({ dataType: 'number', field: 'price' });
    engine.registerColumn({ field: 'region' });
    engine.registerColumn({ dataType: 'date', field: 'stamp' });
    engine.registerColumn({ dataType: 'number', field: 'year' });
    return engine;
}

async function settled(engine: DataGridEngine): Promise<void> {
    for (let round = 0; round < 8; round++) {
        engine.getRowIndex();
        await engine.use('worker')!.idle();
        await new Promise((resolve) => setTimeout(resolve, 1));
        engine.getRowIndex();
        if (!engine.use('worker')!.busy()) return;
    }
}
const keysOf = (engine: DataGridEngine): unknown[] => Array.from({ length: engine.getRowCount() }, (_, i) => engine.getKey(i));

/** The same filter on a plain engine and on one with the worker: same rows, and the worker ran it. */
async function sameFilter(filters: Record<string, unknown>, extra?: (engine: DataGridEngine) => void, executor = 'inline'): Promise<number> {
    const plain = make(400, [], false);
    const engine = make(400, [], true);
    for (const e of [plain, engine]) {
        e.setFilters(filters as never);
        extra?.(e);
    }
    await settled(engine);
    expect(keysOf(engine)).toEqual(keysOf(plain));
    expect(engine.use('worker')!.stats().executor).toBe(executor);
    return engine.use('worker')!.stats().jobs;
}

describe('the compute code: filter and ids jobs', () => {
    const call = (message: Record<string, unknown>): any => {
        const out: any[] = [];
        const scope: DataGridComputeScope = { onmessage: null, postMessage: (m) => void out.push(m) };
        workerEntry(scope);
        scope.onmessage!({ data: message });
        return out.pop();
    };
    it('filters by a table, a range and a tree of both', () => {
        const codes = Int32Array.from([0, 1, 1, 2, 0]);
        const price = Float64Array.from([5, 10, 20, 30, 0]);
        const empty = Uint8Array.from([0, 0, 0, 1, 0]);
        const columns = [
            { empty: null, kind: 'i32', values: codes },
            { empty, kind: 'f64', values: price }
        ];
        const table = { col: 0, t: 'table', table: Uint8Array.from([1, 1, 0]) };
        const range = { col: 1, or: false, rules: [{ a: 5, b: 0, m: 'gt' }], t: 'range' };
        expect(Array.from(call({ columns, id: 1, n: 5, root: { c: [table, range], t: 'and' }, type: 'filter' }).positions)).toEqual([1, 2]);
        expect(Array.from(call({ columns, id: 1, n: 5, root: { c: [table, range], t: 'or' }, type: 'filter' }).positions)).toEqual([0, 1, 2, 4]);
        // A blank number passes `ne` only.
        expect(Array.from(call({ columns, id: 1, n: 5, root: { col: 1, or: true, rules: [{ a: 99, b: 0, m: 'ne' }], t: 'range' }, type: 'filter' }).positions)).toEqual([0, 1, 2, 3, 4]);
    });
    it('gives dense group ids in order of first appearance, per level', () => {
        const out: any[] = [];
        const scope: DataGridComputeScope = { onmessage: null, postMessage: (m) => void out.push(m) };
        workerEntry(scope);
        scope.onmessage!({
            data: {
                columns: [
                    { empty: null, kind: 'i32', values: Int32Array.from([5, 5, 7, 5, 7]) },
                    { empty: Uint8Array.from([0, 1, 0, 0, 1]), kind: 'f64', values: Float64Array.from([1, 0, 1, 2, 0]) }
                ],
                key: 'k',
                type: 'columns'
            }
        });
        scope.onmessage!({ data: { id: 2, keys: ['k'], type: 'ids' } });
        const ids = out.pop().ids as Int32Array[];
        expect(Array.from(ids[0] as Int32Array)).toEqual([0, 0, 1, 0, 1]);
        // (5,1) (5,empty) (7,1) (5,2) (7,empty)
        expect(Array.from(ids[1] as Int32Array)).toEqual([0, 1, 2, 3, 3 + 1]);
    });
});

describe('a filter through the worker', () => {
    it('number comparisons and between', async () => {
        expect(await sameFilter({ price: { matchMode: 'gt', value: 250 } })).toBeGreaterThan(0);
        await sameFilter({ price: { matchMode: 'between', value: [100, 200] } });
        await sameFilter({ price: { matchMode: 'equals', value: 37 } });
        await sameFilter({ price: { matchMode: 'notEquals', value: 37 } });
    });
    it('text modes by table over the distinct values, blank cells included', async () => {
        await sameFilter({ name: { matchMode: 'contains', value: 'item 1' } });
        await sameFilter({ name: { matchMode: 'notContains', value: 'item 1' } });
        await sameFilter({ name: { matchMode: 'isEmpty' } });
        await sameFilter({ region: { matchMode: 'in', value: ['Asia', 'Africa'] } });
    });
    it('several constraints of a field with and, or', async () => {
        await sameFilter({
            price: {
                constraints: [
                    { matchMode: 'lt', value: 50 },
                    { matchMode: 'gt', value: 450 }
                ],
                operator: 'or'
            }
        });
        await sameFilter({
            price: {
                constraints: [
                    { matchMode: 'gt', value: 50 },
                    { matchMode: 'lt', value: 450 }
                ],
                operator: 'and'
            }
        });
    });
    it('dates and several fields at once', async () => {
        await sameFilter({ stamp: { matchMode: 'dateAfter', value: new Date(Date.UTC(2024, 5, 1)) }, region: { matchMode: 'equals', value: 'Europe' } });
        await sameFilter({ stamp: { matchMode: 'gte', value: new Date(Date.UTC(2024, 5, 1)) } });
    });
    it('the global filter and a filter query', async () => {
        await sameFilter({}, (e) => e.setGlobalFilter('item 2'));
        await sameFilter({}, (e) =>
            e.use('filter')!.setFilterQuery({
                conditions: [
                    { field: 'price', matchMode: 'lt', value: 100 },
                    {
                        conditions: [
                            { field: 'region', matchMode: 'equals', value: 'Asia' },
                            { field: 'name', matchMode: 'contains', value: '7' }
                        ],
                        operator: 'or'
                    }
                ],
                operator: 'and'
            } as never)
        );
    });
    it('a custom match mode stays in the page, in slices', async () => {
        await sameFilter({ price: { matchMode: 'odd', value: 0 } }, (e) => void e.use('filter')!.registerFunction('odd', (cell) => typeof cell === 'number' && cell % 2 === 1), 'none');
    });
});

describe('grouping and pivot through the worker', () => {
    it('the groups are the same as the ones made in the page', async () => {
        const plain = make(400, [groupPlugin({ aggregations: { price: 'sum' }, by: ['region', 'year'] })], false);
        const engine = make(400, [groupPlugin({ aggregations: { price: 'sum' }, by: ['region', 'year'] })], true);
        await settled(engine);
        expect(engine.getRowCount()).toBe(plain.getRowCount());
        for (const e of [plain, engine]) e.use('group')!.expandAll();
        await settled(engine);
        expect(keysOf(engine)).toEqual(keysOf(plain));
        expect(engine.use('worker')!.stats().jobs).toBeGreaterThan(0);
        for (let i = 0; i < plain.getRowCount(); i++) {
            if (plain.getRowKind(i) === 'group') expect(engine.use('group')!.aggregate(i, 'price')).toEqual(plain.use('group')!.aggregate(i, 'price'));
        }
    });
    it('keeps the groups on screen until the new ones are made', async () => {
        const engine = make(400, [groupPlugin({ by: ['region'] })], true);
        await settled(engine);
        const before = engine.getRowCount();
        engine.use('group')!.setGroupBy(['year']);
        expect(engine.getRowCount()).toBe(before);
        await settled(engine);
        expect(engine.use('group')!.describe(0)).toMatchObject({ field: 'year' });
    });
    it('the pivot is the same as the one made in the page', async () => {
        const options = { active: true, columns: ['year'], grandTotalRow: 'bottom' as const, rows: ['region'], totalColumns: 'after' as const, values: [{ aggregation: 'sum' as const, field: 'price' }] };
        const plain = make(400, [pivotPlugin(options)], false);
        const engine = make(400, [pivotPlugin(options)], true);
        await settled(engine);
        expect(
            engine
                .use('pivot')!
                .layout()
                .columns.map((c) => c.field)
        ).toEqual(
            plain
                .use('pivot')!
                .layout()
                .columns.map((c) => c.field)
        );
        expect(engine.getRowCount()).toBe(plain.getRowCount());
        for (let i = 0; i < plain.getRowCount(); i++) expect(engine.use('pivot')!.aggregates(i)).toEqual(plain.use('pivot')!.aggregates(i));
        expect(engine.use('pivot')!.stats().offloaded).toBeGreaterThan(0);
    });
});
