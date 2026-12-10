import { describe, expect, it } from 'vitest';
import type { DataGridBlockPivotColumn, DataGridBlockRequest, DataGridBlockResponse } from '@openng/optimus-ui/types/datagrid';
import { createDataGridEngine, type DataGridEngine } from './engine';
import { pivotPlugin } from './pivot';
import { pluginEntry } from './plugin';
import { serverPlugin } from './server';
import { settle } from './server-testing';

type Row = Record<string, unknown>;
const SALES: Row[] = [];
for (const [region, country] of [
    ['Europe', 'Spain'],
    ['Europe', 'France'],
    ['Asia', 'Japan']
] as const) {
    for (const year of [2024, 2025]) SALES.push({ country, id: SALES.length + 1, region, revenue: (SALES.length + 1) * 100, year });
}

/** A small pivot server: groups by `groupBy` under `groupKeys`, one cell per year, a total and the grand total row. */
function answer(request: DataGridBlockRequest): DataGridBlockResponse {
    const by = request.groupBy ?? [];
    const keys = request.groupKeys ?? [];
    const pivot = request.pivot!;
    const years = [...new Set(SALES.map((s) => s['year'] as number))].sort((a, b) => (a - b) * (pivot.columns[0]?.order ?? 1));
    const value = pivot.values[0]!;
    const columns: DataGridBlockPivotColumn[] = [...years.map((year) => ({ field: `y${year}`, keys: [year], value: value.id })), ...(pivot.totalColumns ? [{ field: 'all', keys: [], value: value.id }] : [])];
    const cellsOf = (rows: Row[]): Row => {
        const out: Row = { count: rows.length };
        for (const year of years) out[`y${year}`] = rows.filter((r) => r['year'] === year).reduce((n, r) => n + (r['revenue'] as number), 0);
        out['all'] = rows.reduce((n, r) => n + (r['revenue'] as number), 0);
        return out;
    };
    const inside = SALES.filter((s) => keys.every((key, level) => s[by[level] as string] === key));
    const field = by[keys.length] as string;
    const groups = new Map<unknown, Row[]>();
    for (const row of inside) groups.set(row[field], [...(groups.get(row[field]) ?? []), row]);
    let rows = [...groups].map(([name, list]) => ({ [field]: name, ...cellsOf(list) }));
    for (const item of [...request.sort].reverse()) {
        rows = rows.sort((a, b) => ((a[item.field] as number | string) < (b[item.field] as number | string) ? -1 : (a[item.field] as number | string) > (b[item.field] as number | string) ? 1 : 0) * item.order);
    }
    if (request.sort.length === 0) rows.sort((a, b) => String(a[field]).localeCompare(String(b[field])));
    return {
        pivotColumns: columns,
        ...(pivot.grandTotalRow && keys.length === 0 ? { pivotTotal: cellsOf(inside) } : {}),
        rowCount: rows.length,
        rows: rows.slice(request.start, request.end)
    };
}

function makeGrid(requests: DataGridBlockRequest[], options: { rows?: string[] } = {}): DataGridEngine {
    const engine = createDataGridEngine({
        dataKey: 'id',
        dataMode: 'server',
        plugins: [
            pluginEntry(serverPlugin(), { requestDelay: 0, schedule: (callback: () => void) => (callback(), () => undefined) } as never),
            pivotPlugin({ active: true, columns: [{ field: 'year', order: -1 }], grandTotalRow: 'bottom', rows: options.rows ?? ['region', 'country'], totalColumns: 'after', values: [{ aggregation: 'sum', field: 'revenue' }] })
        ]
    });
    for (const field of ['region', 'country', 'year', 'revenue', 'id']) engine.registerColumn({ dataType: field === 'region' || field === 'country' ? 'string' : 'number', field });
    engine.setViewport({ height: 400, scrollLeft: 0, scrollTop: 0, width: 800 });
    engine.ready();
    engine.use('server')!.configure({
        blockSize: 10,
        dataSource: {
            getRows: async (request: DataGridBlockRequest<AbortSignal>) => {
                requests.push(request);
                return answer(request);
            }
        } as never
    });
    return engine;
}

describe('pivot on the server', () => {
    it('sends the row fields, the group keys and the pivot, and asks for the top level only', async () => {
        const requests: DataGridBlockRequest[] = [];
        makeGrid(requests);
        await settle(20);
        expect(requests).toHaveLength(1);
        expect(requests[0]).toMatchObject({
            groupBy: ['region', 'country'],
            groupKeys: [],
            pivot: { columns: [{ field: 'year', order: -1 }], grandTotalRow: true, subtotalColumns: false, totalColumns: true, values: [{ aggregation: 'sum', field: 'revenue', id: 'revenue:sum' }] },
            start: 0
        });
    });

    it('makes a column per name in pivotColumns, in the order the server gave, with the years on top and a total', async () => {
        const engine = makeGrid([]);
        await settle(20);
        const pivot = engine.use('pivot')!;
        const layout = pivot.layout();
        expect(layout.columns.map((c) => c.field)).toEqual(['pivot:group', 'pivot:y2025', 'pivot:y2024', 'pivot:all']);
        expect(layout.columns.map((c) => c.kind)).toEqual(['group', 'value', 'value', 'total']);
        expect(layout.headerRows).toHaveLength(1);
        expect(layout.headerRows[0]!.map((c) => c.title)).toEqual(['region / country', '2025', '2024', 'Total']);
        expect(pivot.isGenerated('pivot:y2025')).toBe(true);
    });

    it('shows one row per group of the top level with the cells the server computed, then the total row from pivotTotal', async () => {
        const engine = makeGrid([]);
        await settle(20);
        const pivot = engine.use('pivot')!;
        expect(engine.getRowCount()).toBe(3);
        expect(pivot.describe(0)).toMatchObject({ count: 2, expanded: false, field: 'region', level: 1, value: 'Asia' });
        expect(pivot.aggregate(0, 'pivot:y2025')).toBe(600);
        expect(pivot.aggregate(1, 'pivot:all')).toBe(100 + 200 + 300 + 400);
        expect(pivot.isGrandTotal(2)).toBe(true);
        expect(pivot.aggregate(2, 'pivot:all')).toBe(2100);
        expect(pivot.aggregate(2, 'pivot:y2024')).toBe(100 + 300 + 500);
    });

    it('asks for a group only when it opens, with the group keys', async () => {
        const requests: DataGridBlockRequest[] = [];
        const engine = makeGrid(requests);
        await settle(20);
        const before = requests.length;
        expect(engine.use('pivot')!.toggle(1)).toBe(true);
        await settle(30);
        expect(requests.slice(before)).toHaveLength(1);
        expect(requests[before]).toMatchObject({ groupBy: ['region', 'country'], groupKeys: ['Europe'] });
        expect(engine.getRowCount()).toBe(5);
        expect(engine.use('pivot')!.describe(2)).toMatchObject({ field: 'country', level: 2, value: 'France' });
        expect(engine.use('pivot')!.aggregate(2, 'pivot:all')).toBe(300 + 400);
        // A last level group is not a row to open.
        expect(engine.use('pivot')!.toggle(2)).toBe(false);
    });

    it('sends a sort on a generated header with the name the server gave, and reopens the open groups', async () => {
        const requests: DataGridBlockRequest[] = [];
        const engine = makeGrid(requests);
        await settle(20);
        engine.use('pivot')!.toggle(1);
        await settle(30);
        const before = requests.length;
        engine.setSort([{ field: 'pivot:y2025', order: -1 }]);
        await settle(60);
        const fresh = requests.slice(before);
        expect(fresh[0]).toMatchObject({ groupKeys: [], sort: [{ field: 'y2025', order: -1 }] });
        expect(fresh.some((r) => r.groupKeys?.[0] === 'Europe')).toBe(true);
        expect(engine.use('pivot')!.describe(0)).toMatchObject({ value: 'Europe' });
    });

    it('sends a sort on the group column as a sort on every row field', async () => {
        const requests: DataGridBlockRequest[] = [];
        const engine = makeGrid(requests);
        await settle(20);
        engine.setSort([{ field: 'pivot:group', order: -1 }]);
        await settle(30);
        expect(requests.at(-1)!.sort).toEqual([
            { field: 'region', order: -1 },
            { field: 'country', order: -1 }
        ]);
    });

    it('starts over from the top level when the pivot fields change', async () => {
        const requests: DataGridBlockRequest[] = [];
        const engine = makeGrid(requests);
        await settle(20);
        engine.use('pivot')!.toggle(1);
        await settle(30);
        const before = requests.length;
        engine.use('pivot')!.setModel({ rows: ['country'] });
        await settle(40);
        expect(requests.slice(before)[0]).toMatchObject({ groupBy: ['country'], groupKeys: [] });
        expect(engine.getRowCount()).toBe(4);
        expect(engine.use('pivot')!.describe(0)).toMatchObject({ field: 'country' });
    });

    it('refuses expandAll, collapseAll works', async () => {
        const engine = makeGrid([]);
        await settle(20);
        expect(() => engine.use('pivot')!.expandAll()).toThrow(/server pivots/);
        engine.use('pivot')!.toggle(1);
        await settle(30);
        engine.use('pivot')!.collapseAll();
        await settle(5);
        expect(engine.getRowCount()).toBe(3);
    });

    it('shows no total row when the pivot does not ask for it', async () => {
        const requests: DataGridBlockRequest[] = [];
        const engine = createDataGridEngine({
            dataKey: 'id',
            dataMode: 'server',
            plugins: [
                pluginEntry(serverPlugin(), { requestDelay: 0, schedule: (callback: () => void) => (callback(), () => undefined) } as never),
                pivotPlugin({ active: true, columns: ['year'], rows: ['region'], values: [{ aggregation: 'sum', field: 'revenue' }] })
            ]
        });
        for (const field of ['region', 'year', 'revenue', 'id']) engine.registerColumn({ field });
        engine.setViewport({ height: 400, scrollLeft: 0, scrollTop: 0, width: 800 });
        engine.ready();
        engine.use('server')!.configure({
            dataSource: {
                getRows: async (request: DataGridBlockRequest<AbortSignal>) => {
                    requests.push(request);
                    return answer(request);
                }
            } as never
        });
        await settle(20);
        expect(requests[0]!.pivot).toMatchObject({ grandTotalRow: false, totalColumns: false });
        expect(engine.getRowCount()).toBe(2);
        expect(
            engine
                .use('pivot')!
                .layout()
                .columns.map((c) => c.kind)
        ).toEqual(['group', 'value', 'value']);
    });
});
