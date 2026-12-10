import { describe, expect, it, vi } from 'vitest';
import type { DataGridEngineOptions, DataGridPivotOptions } from '@openng/optimus-ui/types/datagrid';
import { createDataGridEngine, type DataGridEngine } from './engine';
import { frozenPlugin } from './frozen';
import { groupPlugin } from './group';
import { pivotPlugin, pivotValueId, PIVOT_GROUP_FIELD } from './pivot';

interface Sale {
    id: number;
    region: string;
    country: string;
    quarter: string;
    year: number;
    product: string;
    revenue: number | null;
    units: number;
}

const COUNTRIES: Array<[string, string]> = [
    ['Asia', 'India'],
    ['Asia', 'Japan'],
    ['Europe', 'France'],
    ['Europe', 'Germany']
];
const QUARTERS = ['Q1', 'Q2', 'Q3'];

/** 16 sales: every country, quarter and year once, with predictable numbers. */
function sales(): Sale[] {
    const out: Sale[] = [];
    let id = 1;
    for (const year of [2024, 2025]) {
        for (const quarter of QUARTERS.slice(0, 2)) {
            for (const [i, [region, country]] of COUNTRIES.entries()) {
                out.push({ country, id, product: i % 2 ? 'Phone' : 'Watch', quarter, region, revenue: id * 100, units: id, year });
                id++;
            }
        }
    }
    return out;
}

function pivot(options: DataGridPivotOptions = {}, extra: DataGridEngineOptions<Sale> = {}, data: Sale[] = sales()): DataGridEngine {
    const engine = createDataGridEngine<Sale>({
        data,
        dataKey: 'id',
        plugins: [pivotPlugin({ active: true, columns: ['quarter'], rows: ['region', 'country'], values: [{ aggregation: 'sum', field: 'revenue' }], ...options })],
        ...extra
    });
    [
        { field: 'region' },
        { field: 'country' },
        { field: 'quarter' },
        { dataType: 'number' as const, field: 'year' },
        { field: 'product' },
        { dataType: 'number' as const, field: 'revenue', header: 'Revenue', format: { currency: 'USD', maximumFractionDigits: 0, style: 'currency' as const } },
        { dataType: 'number' as const, field: 'units', header: 'Units' }
    ].forEach((def, i) => engine.registerColumn(def, i));
    engine.ready();
    return engine;
}

const labels = (engine: DataGridEngine): string[] => Array.from({ length: engine.getRowCount() }, (_, i) => String(engine.getValue(i, PIVOT_GROUP_FIELD)));
const fields = (engine: DataGridEngine): string[] => [...engine.columns.visible()];

const sum = (ids: number[]): number => ids.reduce((total, id) => total + id * 100, 0);
const idsOf = (predicate: (s: Sale) => boolean): number[] =>
    sales()
        .filter(predicate)
        .map((s) => s.id);

describe('pivotPlugin: pivot mode', () => {
    it('shows the row groups and the generated columns instead of the declared ones', () => {
        const engine = pivot();
        expect(fields(engine)).toEqual([PIVOT_GROUP_FIELD, 'pivot:Q1|revenue:sum', 'pivot:Q2|revenue:sum']);
        expect(labels(engine)).toEqual(['Asia', 'Europe']);
        expect(engine.getRowKind(0)).toBe('group');
    });

    it('turning the mode off brings the declared columns back as they were', () => {
        const engine = pivot();
        engine.columns.setWidth('region', 321);
        engine.use('pivot')?.setActive(false);
        expect(fields(engine)).toEqual(['region', 'country', 'quarter', 'year', 'product', 'revenue', 'units']);
        expect(engine.columns.get('region')?.width).toBe(321);
        expect(engine.getRowCount()).toBe(16);
        expect(engine.getRowIndex().structure).toBeUndefined();
    });

    it('is off by default and turns on with setActive', () => {
        const engine = pivot({ active: false });
        expect(engine.use('pivot')?.isActive()).toBe(false);
        expect(engine.getRowCount()).toBe(16);
        engine.use('pivot')?.setActive(true);
        expect(engine.getRowCount()).toBe(2);
    });

    it('the root inputs set the model and the mode', () => {
        const engine = pivot({ active: false, columns: [], rows: [], values: [] });
        engine.setOptions({ pivotColumns: ['year'], pivotMode: true, pivotRows: ['region'], pivotValues: [{ aggregation: 'sum', field: 'units' }] });
        expect(fields(engine)).toEqual([PIVOT_GROUP_FIELD, 'pivot:2024|units:sum', 'pivot:2025|units:sum']);
        expect(labels(engine)).toEqual(['Asia', 'Europe']);
    });

    it('emits the model events when it changes', () => {
        const engine = pivot();
        const rows = vi.fn();
        const columns = vi.fn();
        const values = vi.fn();
        const mode = vi.fn();
        engine.events.on('pivotRowsChange', rows);
        engine.events.on('pivotColumnsChange', columns);
        engine.events.on('pivotValuesChange', values);
        engine.events.on('pivotModeChange', mode);
        engine.use('pivot')?.setModel({ rows: ['country'] });
        engine.use('pivot')?.setModel({ columns: ['year'], values: [{ aggregation: 'sum', field: 'units' }] });
        engine.use('pivot')?.setActive(false);
        expect(rows).toHaveBeenCalledWith(['country']);
        expect(columns).toHaveBeenCalledWith(['year']);
        expect(values).toHaveBeenCalledTimes(1);
        expect(mode).toHaveBeenCalledWith(false);
        engine.use('pivot')?.setModel({ rows: ['country'] });
        expect(rows).toHaveBeenCalledTimes(1);
    });

    it('getModel gives the model as set', () => {
        const engine = pivot({ columns: [{ field: 'year', order: -1 }, 'quarter'] });
        expect(engine.use('pivot')?.getModel()).toEqual({ columns: [{ field: 'year', order: -1 }, 'quarter'], rows: ['region', 'country'], values: [{ aggregation: 'sum', field: 'revenue' }] });
    });

    it('without the plugin the inputs log once and the methods answer empty', () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const engine = createDataGridEngine({ data: [], pivotMode: true });
        expect(spy).toHaveBeenCalledTimes(1);
        expect(String(spy.mock.calls[0]?.[0])).toContain('pivotPlugin()');
        expect(engine.pivotAggregations()).toEqual([]);
    });
});

describe('pivotPlugin: rows', () => {
    it('opens and closes row groups as groups do', () => {
        const engine = pivot();
        expect(engine.toggleRow(0)).toBe(true);
        expect(labels(engine)).toEqual(['Asia', 'India', 'Japan', 'Europe']);
        expect(engine.toggleRow(0)).toBe(true);
        expect(labels(engine)).toEqual(['Asia', 'Europe']);
    });

    it('a group of the last row field has no rows below it and cannot open', () => {
        const engine = pivot({ defaultExpandedDepth: 1 });
        expect(engine.getRowStructure(1)).toEqual({ expanded: null, kind: 'group', level: 2, posInSet: 1, setSize: 2 });
        expect(engine.toggleRow(1)).toBe(false);
        expect(engine.nodeExpanded(1)).toBeNull();
    });

    it('defaultExpandedDepth opens the first level, -1 every level', () => {
        expect(pivot({ defaultExpandedDepth: 1 }).getRowCount()).toBe(2 + 4);
        expect(pivot({ defaultExpandedDepth: -1 }).getRowCount()).toBe(2 + 4);
        expect(pivot({ defaultExpandedDepth: 0 }).getRowCount()).toBe(2);
    });

    it('expandAllRows and collapseAllRows answer for the pivot', () => {
        const engine = pivot();
        engine.expandAllRows();
        expect(engine.getRowCount()).toBe(6);
        engine.collapseAllRows();
        expect(engine.getRowCount()).toBe(2);
    });

    it('lists and sets the open keys and reports them', () => {
        const engine = pivot();
        const heard = vi.fn();
        engine.events.on('expandedGroupsChange', heard);
        engine.toggleRow(1);
        expect(engine.use('pivot')?.getExpandedKeys()).toEqual(['\u0001group:["Europe"]']);
        expect(heard).toHaveBeenCalledWith(['\u0001group:["Europe"]']);
        engine.use('pivot')?.setExpandedKeys(['\u0001group:["Asia"]']);
        expect(labels(engine)).toEqual(['Asia', 'India', 'Japan', 'Europe']);
    });

    it('groupInfo describes a pivot group with its count', () => {
        const engine = pivot();
        expect(engine.groupInfo(0)).toEqual({ count: 8, expanded: false, field: 'region', key: '\u0001group:["Asia"]', level: 1, value: 'Asia' });
        expect(engine.use('pivot')?.describe(99)).toBeNull();
    });

    it('with no row field the pivot is one row, the total', () => {
        const engine = pivot({ rows: [] });
        expect(engine.getRowCount()).toBe(1);
        expect(labels(engine)).toEqual(['Total']);
        expect(engine.groupInfo(0)).toMatchObject({ count: 16, level: 1 });
        expect(engine.getValue(0, 'pivot:Q1|revenue:sum')).toBe(sum(idsOf((s) => s.quarter === 'Q1')));
    });

    it('groups are sorted by value, not by the order the rows come in', () => {
        const data = sales().reverse();
        const engine = pivot({}, {}, data);
        expect(labels(engine)).toEqual(['Asia', 'Europe']);
        engine.expandAllRows();
        expect(labels(engine)).toEqual(['Asia', 'India', 'Japan', 'Europe', 'France', 'Germany']);
    });

    it('a missing value makes a group named (Blank)', () => {
        const data = sales();
        (data[0] as Sale).region = '';
        const engine = pivot({}, {}, data);
        expect(labels(engine)).toContain('(Blank)');
    });
});

describe('pivotPlugin: cells', () => {
    it('sums the value of every group under every key', () => {
        const engine = pivot();
        expect(engine.getValue(0, 'pivot:Q1|revenue:sum')).toBe(sum(idsOf((s) => s.region === 'Asia' && s.quarter === 'Q1')));
        expect(engine.getValue(1, 'pivot:Q2|revenue:sum')).toBe(sum(idsOf((s) => s.region === 'Europe' && s.quarter === 'Q2')));
    });

    it('an inner group has its own numbers', () => {
        const engine = pivot({ defaultExpandedDepth: 1 });
        expect(engine.getValue(1, 'pivot:Q1|revenue:sum')).toBe(sum(idsOf((s) => s.country === 'India' && s.quarter === 'Q1')));
    });

    it('groupAggregates and the pivot api give every cell of a row by field', () => {
        const engine = pivot();
        expect(engine.groupAggregates(0)).toEqual({
            'pivot:Q1|revenue:sum': sum(idsOf((s) => s.region === 'Asia' && s.quarter === 'Q1')),
            'pivot:Q2|revenue:sum': sum(idsOf((s) => s.region === 'Asia' && s.quarter === 'Q2'))
        });
        expect(engine.use('pivot')?.aggregate(0, 'pivot:Q1|revenue:sum')).toBe(engine.getValue(0, 'pivot:Q1|revenue:sum'));
        expect(engine.use('pivot')?.aggregatedFields()).toEqual(['pivot:Q1|revenue:sum', 'pivot:Q2|revenue:sum']);
    });

    it('a cell is read from the source rows once per aggregate', () => {
        const engine = pivot();
        const first = engine.getValue(0, 'pivot:Q1|revenue:sum');
        expect(engine.getValue(0, 'pivot:Q1|revenue:sum')).toBe(first);
    });

    it('avg, min, max, count, first and last', () => {
        const q1 = idsOf((s) => s.region === 'Asia' && s.quarter === 'Q1');
        const check = (aggregation: string, expected: number) => {
            const engine = pivot({ values: [{ aggregation, field: 'units' }] });
            expect(engine.getValue(0, `pivot:Q1|units:${aggregation}`)).toBe(expected);
        };
        check('avg', q1.reduce((t, n) => t + n, 0) / q1.length);
        check('min', Math.min(...q1));
        check('max', Math.max(...q1));
        check('count', q1.length);
        check('first', q1[0] as number);
        check('last', q1[q1.length - 1] as number);
    });

    it('an average is the average of the rows, not of the averages', () => {
        const data: Sale[] = [
            { country: 'a', id: 1, product: 'p', quarter: 'Q1', region: 'r', revenue: 1, units: 1, year: 1 },
            { country: 'a', id: 2, product: 'p', quarter: 'Q1', region: 'r', revenue: 1, units: 1, year: 1 },
            { country: 'a', id: 3, product: 'p', quarter: 'Q2', region: 'r', revenue: 1, units: 10, year: 1 }
        ];
        const engine = pivot({ columns: [], rows: ['region'], totalColumns: 'after', values: [{ aggregation: 'avg', field: 'units' }] }, {}, data);
        expect(engine.getValue(0, 'pivot:total|units:avg')).toBe(4);
    });

    it('a function aggregation gets the values and the context', () => {
        const median = (values: readonly unknown[]) => {
            const numbers = values.filter((v): v is number => typeof v === 'number').sort((a, b) => a - b);
            return numbers.length === 0 ? undefined : numbers[Math.floor(numbers.length / 2)];
        };
        const engine = pivot({ values: [{ aggregation: median, field: 'units' }] });
        expect(fields(engine)[1]).toBe('pivot:Q1|units:0');
        const q1 = idsOf((s) => s.region === 'Asia' && s.quarter === 'Q1');
        expect(engine.getValue(0, 'pivot:Q1|units:0')).toBe(q1[Math.floor(q1.length / 2)]);
        const weighted = pivot({
            values: [{ aggregation: (values, ctx) => (values as number[]).reduce((t, v, i) => t + v * (ctx.valuesOf('revenue')[i] as number), 0), field: 'units' }]
        });
        const rows = sales().filter((s) => s.region === 'Asia' && s.quarter === 'Q1');
        expect(weighted.getValue(0, 'pivot:Q1|units:0')).toBe(rows.reduce((t, s) => t + s.units * (s.revenue as number), 0));
    });

    it('a name registered with the plugin works and the panel offers it', () => {
        const engine = pivot({ aggregations: { range: (values) => Math.max(...(values as number[])) - Math.min(...(values as number[])) }, values: [{ aggregation: 'range', field: 'units' }] });
        const q1 = idsOf((s) => s.region === 'Asia' && s.quarter === 'Q1');
        expect(engine.getValue(0, 'pivot:Q1|units:range')).toBe(Math.max(...q1) - Math.min(...q1));
        expect(engine.pivotAggregations()).toEqual(['sum', 'avg', 'min', 'max', 'count', 'first', 'last', 'range']);
        expect(engine.use('pivot')?.aggregationNames()).toEqual(engine.pivotAggregations());
    });

    it('a cell with no rows is empty and one whose values are all empty is blank', () => {
        const data = sales();
        const engine = pivot(
            { columns: ['year'], rows: ['country'], values: [{ aggregation: 'sum', field: 'revenue' }] },
            {},
            data.filter((s) => !(s.country === 'India' && s.year === 2025))
        );
        expect(labels(engine)).toEqual(['France', 'Germany', 'India', 'Japan']);
        expect(engine.getValue(2, 'pivot:2025|revenue:sum')).toBeUndefined();
        expect(engine.getValue(2, 'pivot:2024|revenue:sum')).toBe(sum(idsOf((x) => x.country === 'India' && x.year === 2024)));
        const blank = pivot(
            {},
            {},
            sales().map((s) => ({ ...s, revenue: null }))
        );
        expect(blank.getValue(0, 'pivot:Q1|revenue:sum')).toBeUndefined();
        expect(blank.getFormatted(0, 'pivot:Q1|revenue:sum')).toBe('');
    });

    it('min and max of dates are dates', () => {
        const data = [
            { id: 1, d: new Date(2024, 0, 5), k: 'a' },
            { id: 2, d: new Date(2024, 0, 9), k: 'a' }
        ];
        const engine = createDataGridEngine({
            data,
            dataKey: 'id',
            plugins: [
                pivotPlugin({
                    active: true,
                    columns: [],
                    rows: ['k'],
                    values: [
                        { aggregation: 'max', field: 'd' },
                        { aggregation: 'min', field: 'd' }
                    ]
                })
            ]
        });
        engine.registerColumn({ field: 'k' } as never, 0);
        engine.registerColumn({ dataType: 'date', field: 'd' } as never, 1);
        expect(engine.getValue(0, 'pivot:d:max')).toEqual(new Date(2024, 0, 9));
        expect(engine.getValue(0, 'pivot:d:min')).toEqual(new Date(2024, 0, 5));
    });

    it('the value columns take the format of the source column, except counts and non-numeric sums', () => {
        const engine = pivot({
            values: [
                { aggregation: 'sum', field: 'revenue' },
                { aggregation: 'count', field: 'revenue' }
            ]
        });
        expect(engine.getFormatted(0, 'pivot:Q1|revenue:sum')).toMatch(/\$/);
        expect(engine.getFormatted(0, 'pivot:Q1|revenue:count')).toBe('4');
        expect(engine.getColumnDef('pivot:Q1|revenue:count')?.format).toBeUndefined();
        expect(engine.getColumnDef('pivot:Q1|revenue:sum')?.format).toBeDefined();
    });

    it('total and totals read the cells over every row', () => {
        const engine = pivot();
        expect(engine.use('pivot')?.total('pivot:Q1|revenue:sum')).toBe(sum(idsOf((s) => s.quarter === 'Q1')));
        expect(engine.use('pivot')?.totals()).toEqual({ 'pivot:Q1|revenue:sum': sum(idsOf((s) => s.quarter === 'Q1')), 'pivot:Q2|revenue:sum': sum(idsOf((s) => s.quarter === 'Q2')) });
        expect(engine.total('revenue')).toBe(sum(sales().map((s) => s.id)));
    });
});

describe('pivotPlugin: columns', () => {
    it('makes a column for each combination of pivot values that occurs, in order', () => {
        const engine = pivot({ columns: ['year', 'quarter'] });
        expect(fields(engine)).toEqual([PIVOT_GROUP_FIELD, 'pivot:2024|Q1|revenue:sum', 'pivot:2024|Q2|revenue:sum', 'pivot:2025|Q1|revenue:sum', 'pivot:2025|Q2|revenue:sum']);
    });

    it('a field listed with order -1 sorts its keys descending', () => {
        const engine = pivot({ columns: [{ field: 'year', order: -1 }, 'quarter'] });
        expect(fields(engine)[1]).toBe('pivot:2025|Q1|revenue:sum');
    });

    it('a header cell comparator orders the keys', () => {
        const engine = createDataGridEngine({
            data: sales(),
            dataKey: 'id',
            plugins: [pivotPlugin({ active: true, columns: ['quarter'], rows: ['region'], values: [{ aggregation: 'sum', field: 'revenue' }] })]
        });
        engine.registerColumn({ comparator: (a: unknown, b: unknown) => String(b).localeCompare(String(a)), field: 'quarter' } as never, 0);
        engine.registerColumn({ field: 'region' } as never, 1);
        engine.registerColumn({ dataType: 'number', field: 'revenue' } as never, 2);
        expect(fields(engine)).toEqual([PIVOT_GROUP_FIELD, 'pivot:Q2|revenue:sum', 'pivot:Q1|revenue:sum']);
    });

    it('several values make a column each under every key', () => {
        const engine = pivot({
            values: [
                { aggregation: 'sum', field: 'revenue' },
                { aggregation: 'sum', field: 'units' }
            ]
        });
        expect(fields(engine)).toEqual([PIVOT_GROUP_FIELD, 'pivot:Q1|revenue:sum', 'pivot:Q1|units:sum', 'pivot:Q2|revenue:sum', 'pivot:Q2|units:sum']);
    });

    it('a value with an id keeps the names of its columns when the aggregation changes', () => {
        const engine = pivot({ values: [{ aggregation: 'sum', field: 'revenue', id: 'money' }] });
        expect(fields(engine)[1]).toBe('pivot:Q1|money');
        engine.use('pivot')?.setModel({ values: [{ aggregation: 'avg', field: 'revenue', id: 'money' }] });
        expect(fields(engine)[1]).toBe('pivot:Q1|money');
        expect(pivotValueId({ aggregation: 'sum', field: 'x' }, 0)).toBe('x:sum');
        expect(pivotValueId({ aggregation: () => 1, field: 'x' }, 3)).toBe('x:3');
    });

    it('two values that share an id make columns once', () => {
        const engine = pivot({
            values: [
                { aggregation: 'sum', field: 'revenue', id: 'a' },
                { aggregation: 'avg', field: 'units', id: 'a' }
            ]
        });
        expect(fields(engine)).toEqual([PIVOT_GROUP_FIELD, 'pivot:Q1|a', 'pivot:Q2|a']);
    });

    it('with no pivot field there is a column for each value', () => {
        const engine = pivot({
            columns: [],
            values: [
                { aggregation: 'sum', field: 'revenue' },
                { aggregation: 'sum', field: 'units' }
            ]
        });
        expect(fields(engine)).toEqual([PIVOT_GROUP_FIELD, 'pivot:revenue:sum', 'pivot:units:sum']);
    });

    it('with no values there are no value columns', () => {
        const engine = pivot({ values: [] });
        expect(fields(engine)).toEqual([PIVOT_GROUP_FIELD]);
        expect(engine.getRowCount()).toBe(2);
    });

    it('the columns follow the rows the filters keep', () => {
        const engine = pivot({}, { filters: { quarter: { matchMode: 'equals', value: 'Q2' } } });
        expect(fields(engine)).toEqual([PIVOT_GROUP_FIELD, 'pivot:Q2|revenue:sum']);
        engine.setFilters({});
        expect(fields(engine)).toEqual([PIVOT_GROUP_FIELD, 'pivot:Q1|revenue:sum', 'pivot:Q2|revenue:sum']);
    });

    it('filters narrow the rows before they are summed and the global filter reads the data columns', () => {
        const engine = pivot({}, { filters: { year: { matchMode: 'equals', value: 2025 } } });
        expect(engine.getValue(0, 'pivot:Q1|revenue:sum')).toBe(sum(idsOf((s) => s.year === 2025 && s.region === 'Asia' && s.quarter === 'Q1')));
        const global = pivot({}, { globalFilter: 'Phone', globalFilterFields: ['product'] });
        expect(global.getValue(0, 'pivot:Q1|revenue:sum')).toBe(sum(idsOf((s) => s.product === 'Phone' && s.region === 'Asia' && s.quarter === 'Q1')));
    });

    it('a missing value makes a column named (Blank) and numbers show without digit grouping', () => {
        const data = sales();
        (data[0] as Sale).quarter = '';
        const engine = pivot({ columns: ['quarter'] }, {}, data);
        const layout = engine.use('pivot')?.layout();
        expect(layout?.columns.map((c) => c.title)).toContain('(Blank)');
        const years = pivot({ columns: ['year'], values: [{ aggregation: 'sum', field: 'revenue' }] });
        expect(years.use('pivot')?.layout().columns[1]?.title).toBe('2024');
    });

    it('the pivot refuses more columns than maxColumns and leaves the value columns out', () => {
        const engine = pivot({ columns: ['id'], maxColumns: 10 });
        expect(fields(engine)).toEqual([PIVOT_GROUP_FIELD]);
        expect(engine.use('pivot')?.getError()).toMatchObject({ count: 16, kind: 'columns', limit: 10 });
        expect(engine.getRowCount()).toBe(2);
        const raised = pivot({ columns: ['id'], maxColumns: 2000 });
        expect(raised.use('pivot')?.getError()).toBeNull();
        expect(fields(raised).length).toBe(17);
    });

    it('totals and subtotals count toward the limit', () => {
        const engine = pivot({ columns: ['year', 'quarter'], maxColumns: 5, subtotalColumns: 'after', totalColumns: 'after' });
        expect(engine.use('pivot')?.getError()).toMatchObject({ kind: 'columns', count: 7 });
    });

    it('configure can raise the limit and the pivot comes back', () => {
        const engine = pivot({ columns: ['id'], maxColumns: 10 });
        engine.use('pivot')?.configure({ maxColumns: 100 });
        expect(engine.use('pivot')?.getError()).toBeNull();
        expect(fields(engine).length).toBe(17);
    });

    it('isGenerated and fitsModel tell the columns of the pivot', () => {
        const engine = pivot();
        const api = engine.use('pivot');
        expect(api?.isGenerated(PIVOT_GROUP_FIELD)).toBe(true);
        expect(api?.isGenerated('pivot:Q1|revenue:sum')).toBe(true);
        expect(api?.isGenerated('region')).toBe(false);
        expect(api?.fitsModel('pivot:Q1|revenue:sum')).toBe(true);
        expect(api?.fitsModel('pivot:Q1|units:sum')).toBe(false);
        expect(api?.fitsModel(PIVOT_GROUP_FIELD)).toBe(true);
        expect(api?.fitsModel('region')).toBe(false);
    });

    it('userColumnState leaves the generated columns out', () => {
        const engine = pivot();
        const state = engine.columns.getState();
        const kept = engine.use('pivot')?.userColumnState(state) ?? [];
        expect(kept.map((c) => c.field)).toEqual(['region', 'country', 'quarter', 'year', 'product', 'revenue', 'units']);
    });

    it('the group column is frozen at the start and read only', () => {
        const engine = pivot();
        expect(engine.columns.get(PIVOT_GROUP_FIELD)?.frozen).toBe('start');
        expect(engine.getColumnDef('pivot:Q1|revenue:sum')).toMatchObject({ editable: false, sortable: true });
    });
});

describe('pivotPlugin: totals and subtotals', () => {
    it('a grand total row at the top or the bottom aggregates every row', () => {
        const top = pivot({ grandTotalRow: 'top' });
        expect(labels(top)).toEqual(['Total', 'Asia', 'Europe']);
        expect(top.getValue(0, 'pivot:Q1|revenue:sum')).toBe(sum(idsOf((s) => s.quarter === 'Q1')));
        expect(top.use('pivot')?.isGrandTotal(0)).toBe(true);
        expect(top.groupInfo(0)).toMatchObject({ count: 16, key: '', value: 'Total' });
        const bottom = pivot({ grandTotalRow: 'bottom' });
        expect(labels(bottom)).toEqual(['Asia', 'Europe', 'Total']);
        expect(bottom.getRowStructure(2)).toMatchObject({ expanded: null, kind: 'group', level: 1 });
    });

    it('the grand total row stays put when the groups are sorted', () => {
        const engine = pivot({ grandTotalRow: 'bottom' }, { sort: [{ field: 'pivot:Q1|revenue:sum', order: -1 }] });
        expect(labels(engine)[2]).toBe('Total');
    });

    it('total columns aggregate every pivot key of a row, before or after the others', () => {
        const after = pivot({ totalColumns: 'after' });
        expect(fields(after)).toEqual([PIVOT_GROUP_FIELD, 'pivot:Q1|revenue:sum', 'pivot:Q2|revenue:sum', 'pivot:total|revenue:sum']);
        expect(after.getValue(0, 'pivot:total|revenue:sum')).toBe(sum(idsOf((s) => s.region === 'Asia')));
        const before = pivot({ totalColumns: 'before' });
        expect(fields(before)[1]).toBe('pivot:total|revenue:sum');
        expect(before.use('pivot')?.layout().columns[1]?.kind).toBe('total');
    });

    it('subtotal columns need two pivot fields and sit before or after the keys they cover', () => {
        const none = pivot({ columns: ['quarter'], subtotalColumns: 'after' });
        expect(fields(none).length).toBe(3);
        const after = pivot({ columns: ['year', 'quarter'], subtotalColumns: 'after' });
        expect(fields(after)).toEqual([PIVOT_GROUP_FIELD, 'pivot:2024|Q1|revenue:sum', 'pivot:2024|Q2|revenue:sum', 'pivot:subtotal:2024|revenue:sum', 'pivot:2025|Q1|revenue:sum', 'pivot:2025|Q2|revenue:sum', 'pivot:subtotal:2025|revenue:sum']);
        expect(after.getValue(0, 'pivot:subtotal:2024|revenue:sum')).toBe(sum(idsOf((s) => s.region === 'Asia' && s.year === 2024)));
        const before = pivot({ columns: ['year', 'quarter'], subtotalColumns: 'before' });
        expect(fields(before)[1]).toBe('pivot:subtotal:2024|revenue:sum');
        expect(before.use('pivot')?.layout().columns[1]?.kind).toBe('subtotal');
    });

    it('a pivot of a grand total, total and subtotals together', () => {
        const engine = pivot({ columns: ['year', 'quarter'], grandTotalRow: 'top', subtotalColumns: 'after', totalColumns: 'after' });
        expect(fields(engine).length).toBe(1 + 4 + 2 + 1);
        expect(engine.getValue(0, 'pivot:total|revenue:sum')).toBe(sum(sales().map((s) => s.id)));
    });

    it('the generated column of a total carries the kind in its definition', () => {
        const engine = pivot({ totalColumns: 'after' });
        expect(
            engine
                .use('pivot')
                ?.layout()
                .columns.map((c) => c.kind)
        ).toEqual(['group', 'value', 'value', 'total']);
    });

    it('the groups of an outer row field are subtotals already', () => {
        const engine = pivot();
        expect(engine.groupAggregates(0)['pivot:Q1|revenue:sum']).toBe(sum(idsOf((s) => s.region === 'Asia' && s.quarter === 'Q1')));
    });
});

describe('pivotPlugin: layout and headers', () => {
    const layout = (options: DataGridPivotOptions) => pivot(options).use('pivot')?.layout();

    it('one pivot field and one value make one header row', () => {
        const found = layout({});
        expect(found?.headerRows.length).toBe(1);
        expect(found?.headerRows[0]?.map((c) => [c.title, c.kind, c.colSpan, c.start])).toEqual([
            ['region / country', 'label', 1, PIVOT_GROUP_FIELD],
            ['Q1', 'key', 1, 'pivot:Q1|revenue:sum'],
            ['Q2', 'key', 1, 'pivot:Q2|revenue:sum']
        ]);
    });

    it('several values add a row of value names, and a pivot field a row of keys', () => {
        const found = layout({
            values: [
                { aggregation: 'sum', field: 'revenue' },
                { aggregation: 'sum', field: 'units' }
            ]
        });
        expect(found?.headerRows.length).toBe(2);
        expect(found?.headerRows[0]?.map((c) => [c.title, c.colSpan])).toEqual([
            ['quarter', 1],
            ['Q1', 2],
            ['Q2', 2]
        ]);
        expect(found?.headerRows[1]?.map((c) => c.title)).toEqual(['region / country', 'Revenue (Sum)', 'Units (Sum)', 'Revenue (Sum)', 'Units (Sum)']);
        expect(found?.columns[1]?.headerPath).toEqual(['Q1', 'Revenue (Sum)']);
        expect(found?.columns[1]?.exportHeader).toBe('Q1 / Revenue (Sum)');
        expect(found?.columns[1]?.title).toBe('Revenue (Sum)');
    });

    it('each pivot field adds a header row above the columns', () => {
        const found = layout({ columns: ['year', 'quarter'] });
        expect(found?.headerRows.length).toBe(2);
        expect(found?.headerRows[0]?.map((c) => [c.title, c.colSpan, c.kind])).toEqual([
            ['year', 1, 'label'],
            ['2024', 2, 'key'],
            ['2025', 2, 'key']
        ]);
        expect(found?.headerRows[1]?.map((c) => c.title)).toEqual(['region / country', 'Q1', 'Q2', 'Q1', 'Q2']);
        expect(found?.columns[1]?.exportHeader).toBe('2024 / Q1 / Revenue (Sum)');
    });

    it('total and subtotal headers merge and carry their kind', () => {
        const found = layout({ columns: ['year', 'quarter'], subtotalColumns: 'after', totalColumns: 'after' });
        const top = found?.headerRows[0] ?? [];
        expect(top.map((c) => [c.title, c.kind, c.colSpan])).toEqual([
            ['year', 'label', 1],
            ['2024', 'key', 3],
            ['2025', 'key', 3],
            ['Total', 'total', 1]
        ]);
        const bottom = found?.headerRows[1] ?? [];
        expect(bottom.map((c) => [c.title, c.kind])).toEqual([
            ['region / country', 'label'],
            ['Q1', 'key'],
            ['Q2', 'key'],
            ['Total', 'total'],
            ['Q1', 'key'],
            ['Q2', 'key'],
            ['Total', 'total'],
            ['', 'total']
        ]);
    });

    it('a header cell starts at the field of its first column', () => {
        const found = layout({ columns: ['year', 'quarter'] });
        expect(found?.headerRows[0]?.map((c) => c.start)).toEqual([PIVOT_GROUP_FIELD, 'pivot:2024|Q1|revenue:sum', 'pivot:2025|Q1|revenue:sum']);
    });

    it('the group column is titled by the row fields joined, the titles come from the header cells and a title function wins', () => {
        const engine = pivot({}, {});
        expect(engine.getColumnDef(PIVOT_GROUP_FIELD)?.header).toBe('region / country');
        const titled = pivot({ titleOf: (field) => field.toUpperCase() });
        expect(titled.getColumnDef(PIVOT_GROUP_FIELD)?.header).toBe('REGION / COUNTRY');
        expect(titled.use('pivot')?.layout().columns[1]?.headerPath).toEqual(['Q1', 'REVENUE (Sum)']);
        const named = createDataGridEngine({ data: sales(), dataKey: 'id', plugins: [pivotPlugin({ active: true, columns: ['quarter'], rows: ['region'], values: [{ aggregation: 'sum', field: 'revenue' }] })] });
        named.registerColumn({ field: 'region', header: 'Region' } as never, 0);
        named.registerColumn({ field: 'quarter', header: 'Quarter' } as never, 1);
        named.registerColumn({ field: 'revenue', header: 'Revenue' } as never, 2);
        expect(named.getColumnDef(PIVOT_GROUP_FIELD)?.header).toBe('Region');
        expect(named.use('pivot')?.layout().headerRows[0]?.[0]?.title).toBe('Region');
        expect(named.use('pivot')?.layout().columns[1]?.headerPath).toEqual(['Q1', 'Revenue (Sum)']);
    });

    it('the texts of the headers can be translated', () => {
        const engine = pivot(
            {
                columns: ['year', 'quarter'],
                totalColumns: 'after',
                values: [
                    { aggregation: 'avg', field: 'revenue' },
                    { aggregation: 'count', field: 'revenue' }
                ]
            },
            { localeText: { pivotAggregations: { avg: 'Media', count: 'Cuenta' }, pivotValueHeader: '{aggregation} de {value}', total: 'Suma' } }
        );
        const found = engine.use('pivot')?.layout();
        expect(found?.columns[1]?.headerPath).toEqual(['2024', 'Q1', 'Media de Revenue']);
        expect(found?.columns.at(-1)?.headerPath).toEqual(['Suma', 'Cuenta de Revenue']);
    });

    it('the labels option wins over the localeText', () => {
        const engine = pivot({ labels: { pivotValueHeader: '{value}/{aggregation}' } }, { localeText: { pivotValueHeader: 'x' } });
        expect(engine.use('pivot')?.layout().columns[1]?.headerPath).toEqual(['Q1', 'Revenue/Sum']);
    });

    it('is empty while the mode is off', () => {
        const engine = pivot({ active: false });
        expect(engine.use('pivot')?.layout()).toEqual({ columns: [], headerRows: [] });
    });
});

describe('pivotPlugin: sort', () => {
    it('a sort on the row group column orders the groups by value', () => {
        const engine = pivot({}, { sort: [{ field: PIVOT_GROUP_FIELD, order: -1 }] });
        expect(labels(engine)).toEqual(['Europe', 'Asia']);
    });

    it('a sort on a row field orders the groups of its level', () => {
        const engine = pivot({ defaultExpandedDepth: 1 }, { sort: [{ field: 'country', order: -1 }] });
        expect(labels(engine)).toEqual(['Asia', 'Japan', 'India', 'Europe', 'Germany', 'France']);
    });

    it('a sort on a generated column orders the groups at every level by that column', () => {
        const engine = pivot({ defaultExpandedDepth: 1 }, { sort: [{ field: 'pivot:Q1|revenue:sum', order: -1 }] });
        const q1 = (r: string) => sum(idsOf((s) => s.region === r && s.quarter === 'Q1'));
        expect(labels(engine)[0]).toBe(q1('Asia') >= q1('Europe') ? 'Asia' : 'Europe');
        expect(labels(engine).slice(0, 3)).toEqual(['Europe', 'Germany', 'France']);
        engine.setSort([{ field: 'pivot:Q1|revenue:sum', order: 1 }]);
        expect(labels(engine).slice(0, 3)).toEqual(['Asia', 'India', 'Japan']);
    });

    it('empty cells follow nullOrder', () => {
        const data = sales().filter((s) => !(s.region === 'Asia' && s.quarter === 'Q1'));
        const last = pivot({}, { sort: [{ field: 'pivot:Q1|revenue:sum', order: 1 }] }, data);
        expect(labels(last)).toEqual(['Europe', 'Asia']);
        const first = pivot({}, { nullOrder: 'first', sort: [{ field: 'pivot:Q1|revenue:sum', order: 1 }] }, data);
        expect(labels(first)).toEqual(['Asia', 'Europe']);
    });

    it('a sort on a generated column does not break the sort stage', () => {
        const engine = pivot({}, { sort: [{ field: 'pivot:Q1|revenue:sum', order: -1 }] });
        expect(engine.getStageErrors()).toEqual([]);
        expect(engine.getSort()).toEqual([{ field: 'pivot:Q1|revenue:sum', order: -1 }]);
    });
});

describe('pivotPlugin: other plugins and state', () => {
    it('frozen rows work while the pivot is on', () => {
        const engine = pivot({}, { frozenValue: [sales()[0] as Sale], plugins: [frozenPlugin(), pivotPlugin({ active: true, columns: ['quarter'], rows: ['region'], values: [{ aggregation: 'sum', field: 'revenue' }] })] });
        expect(engine.frozenRowCount()).toBe(1);
        expect(engine.getRowKind(0)).toBe('data');
        expect(engine.getRowCount()).toBe(1 + 2);
    });

    it('the grouping of the group plugin comes back when the pivot goes off', () => {
        const engine = pivot({}, { groupRowsBy: ['product'], plugins: [groupPlugin(), pivotPlugin({ active: true, columns: ['quarter'], rows: ['region'], values: [{ aggregation: 'sum', field: 'revenue' }] })] });
        expect(labels(engine)).toEqual(['Asia', 'Europe']);
        engine.use('pivot')?.setActive(false);
        expect(engine.use('group')?.getGroupBy()).toEqual(['product']);
        expect(engine.groupInfo(0)).toMatchObject({ field: 'product' });
    });

    it('saves the model without the aggregations that are functions', () => {
        const engine = pivot({ values: [{ aggregation: 'sum', field: 'revenue' }] });
        const saved = engine.getState(['plugins']);
        expect(saved.plugins?.['pivot']).toEqual({ active: true, columns: ['quarter'], rows: ['region', 'country'], values: [{ aggregation: 'sum', field: 'revenue' }] });
        const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const fn = pivot({ values: [{ aggregation: () => 1, field: 'revenue' }] });
        expect((fn.getState(['plugins']).plugins?.['pivot'] as { values: unknown[] }).values).toEqual([]);
        expect(String(spy.mock.calls[0]?.[0])).toContain('error 12');
    });

    it('restores a saved pivot and reports a saved one that is wrong', () => {
        const engine = pivot({ active: false, columns: [], rows: [], values: [] });
        engine.applyState({ plugins: { pivot: { active: true, columns: ['year'], rows: ['region'], values: [{ aggregation: 'sum', field: 'units' }] } }, version: 2 });
        expect(fields(engine)).toEqual([PIVOT_GROUP_FIELD, 'pivot:2024|units:sum', 'pivot:2025|units:sum']);
        const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        engine.applyState({ plugins: { pivot: { columns: [], rows: [] } }, version: 2 });
        engine.applyState({ plugins: { pivot: { active: true, columns: [3], rows: [] } }, version: 2 });
        engine.applyState({ plugins: { pivot: { active: true, columns: [], rows: [], values: [{ field: 'units' }] } }, version: 2 });
        engine.applyState({ plugins: { pivot: { active: true, columns: [], rows: ['nothing'] } }, version: 2 });
        const messages = spy.mock.calls.map((c) => String(c[0]));
        expect(messages.some((m) => m.includes('error 8'))).toBe(true);
        expect(messages.some((m) => m.includes('error 9'))).toBe(true);
        expect(messages.some((m) => m.includes('error 10'))).toBe(true);
        expect(messages.some((m) => m.includes('error 11'))).toBe(true);
    });

    it('flatRows lists every row group with its cells, open or closed', () => {
        const engine = pivot();
        const flat = engine.use('pivot')?.flatRows() ?? [];
        expect(flat.map((r) => [r.key, r.level])).toEqual([
            ['\u0001group:["Asia"]', 1],
            ['\u0001group:["Asia","India"]', 2],
            ['\u0001group:["Asia","Japan"]', 2],
            ['\u0001group:["Europe"]', 1],
            ['\u0001group:["Europe","France"]', 2],
            ['\u0001group:["Europe","Germany"]', 2]
        ]);
        expect(flat[0]?.aggregates?.['pivot:Q1|revenue:sum']).toBe(sum(idsOf((s) => s.region === 'Asia' && s.quarter === 'Q1')));
    });

    it('stats counts the computations and the views', () => {
        const engine = pivot();
        engine.getRowIndex();
        const before = engine.use('pivot')?.stats().computes ?? 0;
        engine.toggleRow(0);
        engine.getRowIndex();
        expect(engine.use('pivot')?.stats().computes).toBe(before);
        engine.setData(sales().slice(0, 8));
        engine.getRowIndex();
        expect(engine.use('pivot')?.stats().computes).toBe(before + 1);
        expect((engine.use('pivot')?.stats().views ?? 0) >= 2).toBe(true);
    });

    it('a pivot of no rows has no groups and no value columns', () => {
        const engine = pivot({}, {}, []);
        expect(engine.getRowCount()).toBe(0);
        expect(fields(engine)).toEqual([PIVOT_GROUP_FIELD]);
    });

    it('a pivot of a large number of rows works on keys and groups, not on rows', () => {
        const big: Sale[] = Array.from({ length: 20000 }, (_, i) => ({ country: `c${i % 40}`, id: i + 1, product: 'p', quarter: `Q${(i % 4) + 1}`, region: `r${i % 5}`, revenue: 1, units: 1, year: 2024 }));
        const engine = pivot({ rows: ['country'], totalColumns: 'after' }, {}, big);
        expect(engine.getRowCount()).toBe(40);
        expect(engine.getValue(0, 'pivot:total|revenue:sum')).toBe(500);
        expect(fields(engine).length).toBe(1 + 4 + 1);
    });
});
