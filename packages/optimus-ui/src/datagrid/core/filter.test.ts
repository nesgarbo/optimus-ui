import { describe, expect, it, vi } from 'vitest';
import { createDataGridEngine } from './engine';
import {
    compileRule,
    DATA_GRID_MATCH_MODES,
    defaultMatchMode,
    distinctValues,
    FilterMatchMode,
    FilterOperator,
    filterPlugin,
    isActiveRule,
    isDataGridFilterGroup,
    isEmptyFilterValue,
    matchModesFor,
    normalizeFieldFilter,
    rowFilterPlugin
} from './filter';
import { createCollation } from './format';
import { keysOf, makeEngine, makeProducts } from './testing';

const people = [
    { id: 1, name: 'Élodie', age: 31, born: '2000-05-01', city: 'Paris', tags: ['a', 'b'], active: true, note: 'blue band' },
    { id: 2, name: 'elodie smith', age: 45, born: '1980-01-15', city: 'Lyon', tags: ['b'], active: false, note: null },
    { id: 3, name: 'Bob', age: 18, born: '2006-12-31', city: 'Paris', tags: [], active: true, note: '' },
    { id: 4, name: 'Carla', age: null, born: null, city: null, tags: ['c'], active: false, note: 'red' },
    { id: 5, name: 'Dan', age: 60, born: '1965-07-04T10:30:00', city: 'Nice', tags: ['a'], active: true, note: 'Blue Phone' }
];

function grid(filters?: Record<string, unknown>, extra: Record<string, unknown> = {}) {
    const engine = createDataGridEngine({ data: people, dataKey: 'id', ...extra });
    engine.registerColumn({ field: 'name' });
    engine.registerColumn({ field: 'age', dataType: 'number' });
    engine.registerColumn({ field: 'born', dataType: 'date' });
    engine.registerColumn({ field: 'city' });
    engine.registerColumn({ field: 'active', dataType: 'boolean' });
    engine.registerColumn({ field: 'note' });
    engine.ready();
    if (filters) engine.setFilters(filters);
    return engine;
}

const ids = (filters: Record<string, unknown>) => keysOf(grid(filters));

describe('text match modes', () => {
    it('contains ignores case and accents', () => {
        expect(ids({ name: { value: 'elodie', matchMode: 'contains' } })).toEqual([1, 2]);
        expect(ids({ name: { value: 'ÉLODIE', matchMode: 'contains' } })).toEqual([1, 2]);
    });

    it('notContains keeps cells with no value', () => {
        expect(ids({ city: { value: 'par', matchMode: 'notContains' } })).toEqual([2, 4, 5]);
    });

    it('startsWith and endsWith', () => {
        expect(ids({ name: { value: 'el', matchMode: 'startsWith' } })).toEqual([1, 2]);
        expect(ids({ name: { value: 'smith', matchMode: 'endsWith' } })).toEqual([2]);
    });

    it('equals and notEquals', () => {
        expect(ids({ city: { value: 'paris', matchMode: 'equals' } })).toEqual([1, 3]);
        expect(ids({ city: { value: 'paris', matchMode: 'notEquals' } })).toEqual([2, 4, 5]);
    });

    it('a bare value is read as contains', () => {
        expect(ids({ name: 'bob' })).toEqual([3]);
    });

    it('a cell with no value matches only the negated modes', () => {
        expect(ids({ city: { value: 'x', matchMode: 'equals' } })).toEqual([]);
        expect(ids({ city: { value: 'x', matchMode: 'notEquals' } })).toEqual([1, 2, 3, 4, 5]);
    });

    it('isEmpty and isNotEmpty ignore the value; isEmpty finds null, undefined and the empty text', () => {
        expect(ids({ note: { matchMode: 'isEmpty' } })).toEqual([2, 3]);
        expect(ids({ note: { matchMode: 'isNotEmpty' } })).toEqual([1, 4, 5]);
        expect(ids({ city: { matchMode: 'isEmpty', value: 'ignored' } })).toEqual([4]);
    });

    it('in and notIn match a list exactly', () => {
        expect(ids({ city: { value: ['Paris', 'Nice'], matchMode: 'in' } })).toEqual([1, 3, 5]);
        expect(ids({ city: { value: ['Paris', 'Nice'], matchMode: 'notIn' } })).toEqual([2, 4]);
        expect(ids({ city: { value: ['paris'], matchMode: 'in' } })).toEqual([]);
    });

    it('a null in the list finds the empty cells; notIn keeps blank cells unless the list names them', () => {
        expect(ids({ city: { value: ['Nice', null], matchMode: 'in' } })).toEqual([4, 5]);
        expect(ids({ city: { value: ['Nice', null], matchMode: 'notIn' } })).toEqual([1, 2, 3]);
        expect(ids({ note: { value: [''], matchMode: 'in' } })).toEqual([3]);
    });

    it('in matches arrays by deep equality', () => {
        const engine = grid({ tags: { value: [['a', 'b']], matchMode: 'in' } });
        expect(keysOf(engine)).toEqual([1]);
    });
});

describe('number match modes', () => {
    it('compares with equals, notEquals, lt, lte, gt, gte', () => {
        expect(ids({ age: { value: 31, matchMode: 'equals' } })).toEqual([1]);
        expect(ids({ age: { value: 31, matchMode: 'notEquals' } })).toEqual([2, 3, 4, 5]);
        expect(ids({ age: { value: 31, matchMode: 'lt' } })).toEqual([3]);
        expect(ids({ age: { value: 31, matchMode: 'lte' } })).toEqual([1, 3]);
        expect(ids({ age: { value: 45, matchMode: 'gt' } })).toEqual([5]);
        expect(ids({ age: { value: 45, matchMode: 'gte' } })).toEqual([2, 5]);
    });

    it('between includes both ends', () => {
        expect(ids({ age: { value: [18, 45], matchMode: 'between' } })).toEqual([1, 2, 3]);
    });

    it('a pair with an end missing, and an empty list, do not filter', () => {
        expect(ids({ age: { value: [18, null], matchMode: 'between' } })).toEqual([1, 2, 3, 4, 5]);
        expect(ids({ age: { value: [], matchMode: 'in' } })).toEqual([1, 2, 3, 4, 5]);
    });

    it('0 is a value and filters', () => {
        const engine = createDataGridEngine({
            data: [
                { id: 1, n: 0 },
                { id: 2, n: 5 }
            ],
            dataKey: 'id'
        });
        engine.registerColumn({ field: 'n', dataType: 'number' });
        engine.setFilters({ n: { value: 0, matchMode: 'equals' } });
        expect(keysOf(engine)).toEqual([1]);
    });

    it('is strict: the text "5" matches no cell of a number column', () => {
        const engine = createDataGridEngine({ data: [{ id: 1, n: 5 }], dataKey: 'id' });
        engine.registerColumn({ field: 'n', dataType: 'number' });
        engine.setFilters({ n: { value: '5', matchMode: 'equals' } });
        expect(keysOf(engine)).toEqual([]);
    });

    it('except a number column whose cells hold text', () => {
        const engine = createDataGridEngine({
            data: [
                { id: 1, n: '5.0' },
                { id: 2, n: '6' }
            ],
            dataKey: 'id'
        });
        engine.registerColumn({ field: 'n', dataType: 'number' });
        engine.setFilters({ n: { value: '5', matchMode: 'equals' } });
        expect(keysOf(engine)).toEqual([1]);
    });

    it('lt gt and between compare text in the order the column sorts', () => {
        const engine = createDataGridEngine({
            data: [
                { id: 1, w: 'apple' },
                { id: 2, w: 'pear' },
                { id: 3, w: null }
            ],
            dataKey: 'id'
        });
        engine.setFilters({ w: { value: 'm', matchMode: 'lt' } });
        expect(keysOf(engine)).toEqual([1]);
        engine.setFilters({ w: { value: ['b', 'z'], matchMode: 'between' } });
        expect(keysOf(engine)).toEqual([2]);
    });
});

describe('date match modes', () => {
    it('dateIs means the same calendar day', () => {
        expect(ids({ born: { value: new Date(2000, 4, 1), matchMode: 'dateIs' } })).toEqual([1]);
        expect(ids({ born: { value: '2000-05-01', matchMode: 'dateIs' } })).toEqual([1]);
    });

    it('dateIs matches a record on that day whatever its time', () => {
        expect(ids({ born: { value: '1965-07-04', matchMode: 'dateIs' } })).toEqual([5]);
    });

    it('dateIs with a time compares with that moment', () => {
        expect(ids({ born: { value: new Date(1965, 6, 4, 10, 30), matchMode: 'dateIs' } })).toEqual([5]);
        expect(ids({ born: { value: new Date(1965, 6, 4, 10, 31), matchMode: 'dateIs' } })).toEqual([]);
    });

    it('dateIsNot keeps cells with no value', () => {
        expect(ids({ born: { value: '2000-05-01', matchMode: 'dateIsNot' } })).toEqual([2, 3, 4, 5]);
    });

    it('dateBefore a day means before that day starts, dateAfter after it ends', () => {
        expect(ids({ born: { value: '1980-01-15', matchMode: 'dateBefore' } })).toEqual([5]);
        expect(ids({ born: { value: '1980-01-15', matchMode: 'dateAfter' } })).toEqual([1, 3]);
    });

    it('dateAfter a moment compares with that moment', () => {
        expect(ids({ born: { value: new Date(1965, 6, 4, 10, 0), matchMode: 'dateAfter' } })).toEqual([1, 2, 3, 5]);
    });

    it('between takes the whole day when its end is a day', () => {
        expect(ids({ born: { value: ['1965-07-01', '1965-07-04'], matchMode: 'between' } })).toEqual([5]);
    });

    it('a text that is not a date matches no row', () => {
        expect(ids({ born: { value: 'Item 1', matchMode: 'dateIs' } })).toEqual([]);
    });

    it('lt, gte and the others compare dates by time', () => {
        expect(ids({ born: { value: new Date(1990, 0, 1), matchMode: 'lt' } })).toEqual([2, 5]);
    });
});

describe('boolean columns and custom modes', () => {
    it('equals and notEquals on a boolean', () => {
        expect(ids({ active: { value: true, matchMode: 'equals' } })).toEqual([1, 3, 5]);
        expect(ids({ active: { value: true, matchMode: 'notEquals' } })).toEqual([2, 4]);
    });

    it('a custom function from filterPlugin options receives the value, the filter value and the locale', () => {
        const fn = vi.fn((value: unknown, filter: unknown) => String(value).length === filter);
        const engine = createDataGridEngine({ data: people, dataKey: 'id', locale: 'es', plugins: [filterPlugin({ functions: { len: fn } })] });
        engine.setFilters({ name: { value: 3, matchMode: 'len' } });
        expect(keysOf(engine)).toEqual([3, 5]);
        expect(fn).toHaveBeenCalledWith('Bob', 3, 'es');
    });

    it('registerFunction adds a mode and returns how to remove it', () => {
        const engine = grid();
        const off = engine.use('filter')!.registerFunction('custom', (v) => v === 'Dan');
        engine.setFilters({ name: { value: 'x', matchMode: 'custom' } });
        expect(keysOf(engine)).toEqual([5]);
        expect(engine.use('filter')!.registeredModes()).toEqual(['custom']);
        off();
        expect(engine.use('filter')!.registeredModes()).toEqual([]);
    });

    it('a mode that is neither built in nor registered matches no row and is reported once', () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const engine = grid({ name: { value: 'x', matchMode: 'nope' } });
        expect(keysOf(engine)).toEqual([]);
        engine.invalidateStages();
        engine.getRowIndex();
        expect(spy).toHaveBeenCalledTimes(1);
        spy.mockRestore();
    });

    it('a filter function that throws counts the row as no match, reported once', () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const engine = createDataGridEngine({
            data: people,
            dataKey: 'id',
            plugins: [
                filterPlugin({
                    functions: {
                        boom: () => {
                            throw new Error('x');
                        }
                    }
                })
            ]
        });
        engine.setFilters({ name: { value: 1, matchMode: 'boom' } });
        expect(keysOf(engine)).toEqual([]);
        expect(spy).toHaveBeenCalledTimes(1);
        spy.mockRestore();
    });

    it('exports the mode names and the modes of each data type', () => {
        expect(FilterMatchMode.Gte).toBe('gte');
        expect(FilterOperator.Or).toBe('or');
        expect(matchModesFor('number')[0]).toBe('equals');
        expect(matchModesFor('date')).toEqual(DATA_GRID_MATCH_MODES.date);
        expect(matchModesFor('numeric')).toEqual(DATA_GRID_MATCH_MODES.number);
        expect(matchModesFor(undefined)[0]).toBe('startsWith');
        expect(defaultMatchMode('string')).toBe('contains');
        expect(defaultMatchMode('boolean')).toBe('equals');
        expect(defaultMatchMode('date')).toBe('dateIs');
    });
});

describe('constraints and operators', () => {
    it('constraints join with and by default', () => {
        expect(
            ids({
                age: {
                    constraints: [
                        { value: 18, matchMode: 'gte' },
                        { value: 45, matchMode: 'lte' }
                    ]
                }
            })
        ).toEqual([1, 2, 3]);
    });

    it('constraints join with or when the operator says so', () => {
        expect(
            ids({
                name: {
                    operator: 'or',
                    constraints: [
                        { value: 'bob', matchMode: 'equals' },
                        { value: 'dan', matchMode: 'equals' }
                    ]
                }
            })
        ).toEqual([3, 5]);
    });

    it('column filters of different fields combine with and', () => {
        expect(ids({ city: { value: 'paris', matchMode: 'equals' }, age: { value: 20, matchMode: 'gt' } })).toEqual([1]);
    });

    it('a rule with an empty value does not filter, so a half filled filter leaves every row in', () => {
        expect(ids({ name: { value: '', matchMode: 'contains' } })).toHaveLength(5);
        expect(isActiveRule({ matchMode: 'contains', value: null })).toBe(false);
        expect(isEmptyFilterValue(undefined, 'equals')).toBe(true);
        expect(isEmptyFilterValue([1, 2], 'between')).toBe(false);
    });

    it('reads every form of a field filter', () => {
        expect(normalizeFieldFilter('x', 'string')).toEqual({ operator: 'and', rules: [{ matchMode: 'contains', value: 'x' }] });
        expect(normalizeFieldFilter(5, 'number')).toEqual({ operator: 'and', rules: [{ matchMode: 'equals', value: 5 }] });
        expect(normalizeFieldFilter(['a'], 'string')).toEqual({ operator: 'and', rules: [{ matchMode: 'in', value: ['a'] }] });
        expect(normalizeFieldFilter(null)).toBeNull();
        expect(normalizeFieldFilter({ value: 'v' }, 'string')?.rules[0]?.matchMode).toBe('contains');
    });

    it('the filter API edits constraints one by one', () => {
        const engine = grid();
        const api = engine.use('filter')!;
        api.addConstraint('age');
        expect(api.getFieldFilterMeta('age')).toEqual({ value: null, matchMode: 'equals' });
        api.setConstraint('age', 0, 18, 'gte');
        api.addConstraint('age', 'lt');
        api.setConstraint('age', 1, 40);
        expect(keysOf(engine)).toEqual([1, 3]);
        api.setOperator('age', 'or');
        expect(keysOf(engine)).toHaveLength(4);
        api.setConstraintMatchMode('age', 1, 'gt');
        api.removeConstraint('age', 0);
        expect(keysOf(engine)).toEqual([2, 5]);
        api.removeConstraint('age', 0);
        expect(api.getFilters()).toEqual({});
    });

    it('setFieldFilter replaces or removes the filter of a field and clearFieldFilter keeps the modes', () => {
        const engine = grid();
        const api = engine.use('filter')!;
        api.setFieldFilter('name', { value: 'bob', matchMode: 'startsWith' });
        expect(api.hasFilterValue('name')).toBe(true);
        api.clearFieldFilter('name');
        expect(api.hasFilterValue('name')).toBe(false);
        expect(api.getFieldFilterMeta('name')).toEqual({ value: null, matchMode: 'startsWith' });
        api.setFieldFilter('name', null);
        expect(api.getFilters()).toEqual({});
    });

    it('getFieldFilterMeta gives contains with no value while a field has no filter', () => {
        expect(grid().use('filter')!.getFieldFilterMeta('name')).toEqual({ value: null, matchMode: 'contains' });
    });

    it('setFilters with an equal value does nothing and drops null entries', () => {
        const engine = grid();
        const seen = vi.fn();
        engine.events.on('filtersChange', seen);
        engine.setFilters({ name: 'bob', city: null });
        engine.setFilters({ name: 'bob' });
        expect(seen).toHaveBeenCalledTimes(1);
        expect(engine.getFilters()).toEqual({ name: 'bob' });
    });

    it('an empty object removes every column filter', () => {
        const engine = grid({ name: 'bob' });
        engine.setFilters({});
        expect(keysOf(engine)).toHaveLength(5);
    });

    it('reads a field with a dot through the path', () => {
        const engine = makeEngine({}, 8);
        engine.setFilters({ 'vendor.name': { value: 'Vendor 1', matchMode: 'equals' } });
        expect(keysOf(engine)).toEqual([2, 6]);
    });
});

describe('global filter', () => {
    it('matches any visible column, ignoring case and accents', () => {
        const engine = grid();
        engine.setGlobalFilter('elodie');
        expect(keysOf(engine)).toEqual([1, 2]);
        engine.setGlobalFilter('BLUE');
        expect(keysOf(engine)).toEqual([1, 5]);
    });

    it('looks only at globalFilterFields when given', () => {
        const engine = grid(undefined, { globalFilterFields: ['city'] });
        engine.setGlobalFilter('blue');
        expect(keysOf(engine)).toEqual([]);
        engine.setGlobalFilter('par');
        expect(keysOf(engine)).toEqual([1, 3]);
    });

    it('searches the text the cells show: a formatted price matches 1,250 and 1250', () => {
        const engine = createDataGridEngine({
            data: [
                { id: 1, p: 1250.5 },
                { id: 2, p: 99 }
            ],
            dataKey: 'id',
            locale: 'en-US'
        });
        engine.registerColumn({ field: 'p', dataType: 'number', format: { style: 'currency', currency: 'USD' } });
        engine.setGlobalFilter('$1,250');
        expect(keysOf(engine)).toEqual([1]);
        engine.setGlobalFilter('1250');
        expect(keysOf(engine)).toEqual([1]);
        engine.setGlobalFilter('99');
        expect(keysOf(engine)).toEqual([2]);
    });

    it('a boolean column matches the text it shows and the words true and false', () => {
        const engine = grid();
        engine.setGlobalFilter('no');
        expect(keysOf(engine)).toContain(2);
        engine.setGlobalFilter('false');
        expect(keysOf(engine)).toEqual([2, 4]);
    });

    it('an empty text removes the filter', () => {
        const engine = grid();
        engine.setGlobalFilter('bob');
        engine.setGlobalFilter('');
        expect(keysOf(engine)).toHaveLength(5);
        expect(engine.use('filter')!.getGlobalFilter()).toBeNull();
    });

    it('combines with column filters: a row stays only when all of them keep it', () => {
        const engine = grid({ age: { value: 40, matchMode: 'gt' } });
        engine.setGlobalFilter('smith');
        expect(keysOf(engine)).toEqual([2]);
    });

    it('startsWith mode and explicit fields through the API', () => {
        const engine = grid();
        engine.use('filter')!.setGlobalFilter('par', ['city'], 'startsWith');
        expect(keysOf(engine)).toEqual([1, 3]);
        expect(engine.use('filter')!.getGlobalFilter()).toEqual({ fields: ['city'], matchMode: 'startsWith', value: 'par' });
    });

    it('prepareFilter builds the texts before the first search', () => {
        const engine = grid();
        engine.prepareFilter(['name']);
        engine.setGlobalFilter('bob');
        expect(keysOf(engine)).toEqual([3]);
    });

    it('searches the columns that are visible now', () => {
        const engine = grid();
        engine.columns.setHidden('city', true);
        engine.setGlobalFilter('lyon');
        expect(keysOf(engine)).toEqual([]);
        engine.columns.setHidden('city', false);
        expect(keysOf(engine)).toEqual([2]);
    });

    it('emits globalFilterChange', () => {
        const engine = grid();
        const seen: unknown[] = [];
        engine.events.on('globalFilterChange', (v) => seen.push(v));
        engine.setGlobalFilter('bob');
        engine.setGlobalFilter('');
        expect(seen).toEqual(['bob', undefined]);
    });
});

describe('filter query', () => {
    const query = {
        operator: 'or' as const,
        conditions: [
            { field: 'city', matchMode: 'equals' as const, value: 'Nice' },
            {
                operator: 'and' as const,
                conditions: [
                    { field: 'age', matchMode: 'gt' as const, value: 20 },
                    { field: 'city', matchMode: 'equals' as const, value: 'Paris' }
                ]
            }
        ]
    };

    it('combines conditions and groups with AND and OR', () => {
        const engine = grid();
        engine.use('filter')!.setFilterQuery(query);
        expect(keysOf(engine)).toEqual([1, 5]);
        expect(isDataGridFilterGroup(query)).toBe(true);
        expect(isDataGridFilterGroup(query.conditions[0] as never)).toBe(false);
    });

    it('joins the query with the column filters by and', () => {
        const engine = grid({ age: { value: 50, matchMode: 'gt' } });
        engine.use('filter')!.setFilterQuery(query);
        expect(keysOf(engine)).toEqual([5]);
    });

    it('a condition without a value does not filter and a group left without one is skipped', () => {
        const engine = grid();
        engine.use('filter')!.setFilterQuery({
            operator: 'or',
            conditions: [
                { field: 'city', matchMode: 'equals', value: '' },
                { operator: 'and', conditions: [{ field: 'age', matchMode: 'gt', value: null }] }
            ]
        });
        expect(keysOf(engine)).toHaveLength(5);
        engine.use('filter')!.setFilterQuery({
            operator: 'or',
            conditions: [
                { field: 'city', matchMode: 'equals', value: '' },
                { field: 'city', matchMode: 'equals', value: 'Nice' }
            ]
        });
        expect(keysOf(engine)).toEqual([5]);
    });

    it('null removes the query and the filter event carries it', () => {
        const engine = grid();
        const events: unknown[] = [];
        engine.events.on('filter', (e) => events.push(e));
        engine.use('filter')!.setFilterQuery(query);
        engine.use('filter')!.setFilterQuery(null);
        expect(events).toEqual([{ filters: {}, filterQuery: query }, { filters: {} }]);
        expect(engine.getFilterQuery()).toBeNull();
    });
});

describe('clearing, state and events', () => {
    it('clearFilters removes the column filters, the query and the global filter', () => {
        const engine = grid({ name: 'bob' });
        engine.use('filter')!.setFilterQuery({ operator: 'and', conditions: [{ field: 'age', matchMode: 'gt', value: 1 }] });
        engine.setGlobalFilter('x');
        const api = engine.use('filter')!;
        expect(api.isFiltered()).toBe(true);
        engine.clearFilters();
        expect(api.isFiltered()).toBe(false);
        expect(keysOf(engine)).toHaveLength(5);
        expect(api.getFilterQuery()).toBeNull();
    });

    it('isFiltered is false for filters with no value', () => {
        expect(
            grid({ name: { value: '', matchMode: 'contains' } })
                .use('filter')!
                .isFiltered()
        ).toBe(false);
    });

    it('getFilteredRows is null while nothing filters and the kept rows after', () => {
        const engine = grid();
        expect(engine.use('filter')!.getFilteredRows()).toBeNull();
        engine.setFilters({ city: 'paris' });
        expect(engine.use('filter')!.getFilteredRows()?.length).toBe(2);
    });

    it('emits filter, filtersChange and filterQueryChange', () => {
        const engine = grid();
        const names: string[] = [];
        for (const n of ['filter', 'filtersChange', 'filterQueryChange'] as const) engine.events.on(n, () => names.push(n));
        engine.setFilters({ name: 'x' });
        engine.use('filter')!.setFilterQuery({ operator: 'and', conditions: [] });
        expect(names).toEqual(['filter', 'filtersChange', 'filter', 'filterQueryChange']);
    });

    it('announces the rows that remain, once the count holds for half a second', () => {
        vi.useFakeTimers();
        try {
            const engine = grid();
            engine.setFilters({ city: 'paris' });
            engine.setFilters({ city: 'nice' });
            expect(engine.drainAnnouncements()).toEqual([]);
            vi.advanceTimersByTime(499);
            expect(engine.drainAnnouncements()).toEqual([]);
            vi.advanceTimersByTime(2);
            expect(engine.drainAnnouncements().map((a) => a.text)).toEqual(['1 row']);
            engine.setFilters({ city: 'zzz' });
            vi.advanceTimersByTime(600);
            expect(engine.drainAnnouncements().map((a) => a.text)).toEqual(['No rows']);
            engine.setFilters({});
            vi.advanceTimersByTime(600);
            expect(engine.drainAnnouncements().map((a) => a.text)).toEqual(['5 rows']);
        } finally {
            vi.useRealTimers();
        }
    });

    it('the state round trips through getState and applyState', () => {
        const engine = grid({ name: 'bob' });
        engine.setGlobalFilter('x');
        const snapshot = engine.getState(['filters', 'globalFilter']);
        expect(snapshot).toMatchObject({ filters: { name: 'bob' }, globalFilter: 'x', version: 2 });
        engine.clearFilters();
        engine.applyState(snapshot);
        expect(engine.getFilters()).toEqual({ name: 'bob' });
    });
});

describe('set filter values and row filter', () => {
    it('lists the distinct values of a column with their counts, sorted, and counts the blanks', () => {
        const engine = grid();
        const list = distinctValues(engine, 'city');
        expect(list.length).toBe(3);
        expect([0, 1, 2].map((i) => list.value(i))).toEqual(['Lyon', 'Nice', 'Paris']);
        expect(list.count(2)).toBe(2);
        expect(list.blanks).toBe(1);
        expect(list.rows).toBe(5);
        expect(list.indexOf('Nice')).toBe(1);
        expect(list.indexOf('zzz')).toBe(-1);
        expect(list.text(1)).toBe('Nice');
        expect(list.search('ar')).toEqual([2]);
    });

    it('sorts numbers by value and formats the labels', () => {
        const engine = grid();
        const list = distinctValues(engine, 'age');
        expect([0, 1, 2, 3].map((i) => list.value(i))).toEqual([18, 31, 45, 60]);
    });

    it('with otherFilters lists only the rows the other filters keep', () => {
        const engine = grid({ city: { value: ['Nice'], matchMode: 'in' }, age: { value: 40, matchMode: 'gt' } });
        expect(distinctValues(engine, 'city').length).toBe(3);
        const list = distinctValues(engine, 'city', { otherFilters: true });
        expect([...Array(list.length).keys()].map((i) => list.value(i))).toEqual(['Lyon', 'Nice']);
    });

    it('a set filter is an in filter', () => {
        expect(ids({ city: { value: ['Lyon', 'Nice'], matchMode: 'in' } })).toEqual([2, 5]);
    });

    it('rowFilterPlugin keeps the rows a test of the whole row returns true for', () => {
        const engine = createDataGridEngine({ data: makeProducts(10), dataKey: 'id', plugins: [rowFilterPlugin()] });
        engine.use('rowFilter')!.setRowFilter(((row: { price: number; id: number }) => row.price * row.id > 400) as never);
        const kept = keysOf(engine);
        expect(kept.length).toBeGreaterThan(0);
        expect(kept.length).toBeLessThan(10);
        engine.use('rowFilter')!.setRowFilter(null);
        expect(keysOf(engine)).toHaveLength(10);
        expect(engine.use('rowFilter')!.getRowFilter()).toBeNull();
    });

    it('a row filter that throws hides the row and is reported once', () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const engine = createDataGridEngine({ data: makeProducts(3), dataKey: 'id', plugins: [rowFilterPlugin()] });
        engine.use('rowFilter')!.setRowFilter((() => {
            throw new Error('x');
        }) as never);
        expect(keysOf(engine)).toEqual([]);
        expect(spy).toHaveBeenCalledTimes(1);
        spy.mockRestore();
    });
});

describe('compileRule', () => {
    const ctx = { collation: createCollation('en'), dataType: 'string' as const, functions: new Map(), locale: 'en', onError: () => undefined };
    it('compiles a rule into a test of a cell', () => {
        const test = compileRule({ matchMode: 'startsWith', value: 'ab' }, ctx);
        expect(test('Abc')).toBe(true);
        expect(test('xab')).toBe(false);
        expect(test(null)).toBe(false);
    });
});
