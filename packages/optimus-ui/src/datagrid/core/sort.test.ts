import { describe, expect, it, vi } from 'vitest';
import { createDataGridEngine } from './engine';
import { normalizeSort, sameSort, sortAnnouncement, toggleSortMeta } from './sort';
import { defaultDataGridLocaleText } from './text';
import { keysOf, makeEngine } from './testing';

const rows = [
    { id: 1, name: 'delta', rank: 3, group: 'b', when: '2024-03-01', ok: true },
    { id: 2, name: 'Alpha', rank: 1, group: 'a', when: '2024-01-01', ok: false },
    { id: 3, name: 'charlie', rank: null, group: 'b', when: '', ok: true },
    { id: 4, name: 'Bravo', rank: 2, group: 'a', when: '2024-02-01', ok: false },
    { id: 5, name: 'echo', rank: undefined, group: 'a', when: '2024-02-01', ok: true }
];

function grid(extra: Record<string, unknown> = {}) {
    const engine = createDataGridEngine({ data: rows, dataKey: 'id', ...extra });
    engine.registerColumn({ field: 'name' });
    engine.registerColumn({ field: 'rank', dataType: 'number' });
    engine.registerColumn({ field: 'group' });
    engine.registerColumn({ field: 'when', dataType: 'date' });
    engine.registerColumn({ field: 'ok', dataType: 'boolean' });
    engine.ready();
    return engine;
}

describe('single and multi sort', () => {
    it('sorts ascending and descending by one column', () => {
        const engine = grid();
        engine.setSort([{ field: 'name', order: 1 }]);
        expect(keysOf(engine)).toEqual([2, 4, 3, 1, 5]);
        engine.setSort([{ field: 'name', order: -1 }]);
        expect(keysOf(engine)).toEqual([5, 1, 3, 4, 2]);
    });

    it('sorts text by locale rules, ignoring case', () => {
        const engine = grid();
        engine.setSort([{ field: 'name', order: 1 }]);
        expect(engine.getValue(0, 'name')).toBe('Alpha');
        expect(engine.getValue(1, 'name')).toBe('Bravo');
        expect(engine.getValue(2, 'name')).toBe('charlie');
    });

    it('breaks ties with the next column of a multi sort', () => {
        const engine = grid();
        engine.setSort([
            { field: 'group', order: 1 },
            { field: 'name', order: -1 }
        ]);
        expect(keysOf(engine)).toEqual([5, 4, 2, 1, 3]);
    });

    it('is stable: rows that tie keep the data order', () => {
        const engine = grid();
        engine.setSort([{ field: 'group', order: 1 }]);
        expect(keysOf(engine)).toEqual([2, 4, 5, 1, 3]);
        engine.setSort([{ field: 'group', order: -1 }]);
        expect(keysOf(engine)).toEqual([1, 3, 2, 4, 5]);
    });

    it('clearing the sort brings back the data order', () => {
        const engine = grid();
        engine.setSort([{ field: 'name', order: 1 }]);
        engine.use('sort')!.clearSort();
        expect(keysOf(engine)).toEqual([1, 2, 3, 4, 5]);
        expect(engine.getSort()).toEqual([]);
    });

    it('sorts numbers by value, dates by time and booleans false first', () => {
        const engine = grid();
        engine.setSort([{ field: 'rank', order: 1 }]);
        expect(keysOf(engine).slice(0, 3)).toEqual([2, 4, 1]);
        engine.setSort([{ field: 'when', order: 1 }]);
        expect(keysOf(engine).slice(0, 4)).toEqual([2, 4, 5, 1]);
        engine.setSort([{ field: 'ok', order: 1 }]);
        expect(keysOf(engine).slice(0, 2)).toEqual([2, 4]);
    });

    it('sorts numbers as text when the column says string', () => {
        const engine = createDataGridEngine({
            data: [
                { id: 1, zip: '10' },
                { id: 2, zip: '9' },
                { id: 3, zip: '100' }
            ],
            dataKey: 'id'
        });
        engine.registerColumn({ field: 'zip', dataType: 'string' });
        engine.setSort([{ field: 'zip', order: 1 }]);
        expect(keysOf(engine)).toEqual([1, 3, 2]);
    });

    it('compares bigint exactly beyond 2^53', () => {
        const base = 2n ** 60n;
        const engine = createDataGridEngine({
            data: [
                { id: 1, n: base + 2n },
                { id: 2, n: base + 1n },
                { id: 3, n: base }
            ],
            dataKey: 'id'
        });
        engine.registerColumn({ field: 'n', dataType: 'bigint' });
        engine.setSort([{ field: 'n', order: 1 }]);
        expect(keysOf(engine)).toEqual([3, 2, 1]);
    });

    it('sorts by a nested field', () => {
        const engine = makeEngine({}, 8);
        engine.setSort([
            { field: 'vendor.name', order: -1 },
            { field: 'id', order: 1 }
        ]);
        expect(engine.getValue(0, 'vendor.name')).toBe('Vendor 3');
        expect(engine.getKey(0)).toBe(4);
    });
});

describe('empty values and locale', () => {
    it('puts empty values last by default, both ways', () => {
        const engine = grid();
        engine.setSort([{ field: 'rank', order: 1 }]);
        expect(keysOf(engine).slice(-2).sort()).toEqual([3, 5]);
        engine.setSort([{ field: 'rank', order: -1 }]);
        expect(keysOf(engine).slice(-2).sort()).toEqual([3, 5]);
    });

    it('nullOrder first puts empty values first ascending and last descending', () => {
        const engine = grid({ nullOrder: 'first' });
        engine.setSort([{ field: 'rank', order: 1 }]);
        expect(keysOf(engine).slice(0, 2).sort()).toEqual([3, 5]);
        engine.setSort([{ field: 'rank', order: -1 }]);
        expect(keysOf(engine).slice(-2).sort()).toEqual([3, 5]);
    });

    it('treats the empty string and an empty date as empty', () => {
        const engine = grid();
        engine.setSort([{ field: 'when', order: 1 }]);
        expect(keysOf(engine).at(-1)).toBe(3);
    });

    it('configure changes where empty values go', () => {
        const engine = grid();
        engine.setSort([{ field: 'rank', order: 1 }]);
        engine.configure({ nullOrder: 'first' });
        expect(keysOf(engine).slice(0, 2).sort()).toEqual([3, 5]);
    });

    it('orders text by the locale: Å after Z in Swedish, next to A in German', () => {
        const data = [
            { id: 1, w: 'Zebra' },
            { id: 2, w: 'Åa' },
            { id: 3, w: 'Ab' }
        ];
        const sv = createDataGridEngine({ data, dataKey: 'id', locale: 'sv' });
        sv.setSort([{ field: 'w', order: 1 }]);
        expect(keysOf(sv)).toEqual([3, 1, 2]);
        const de = createDataGridEngine({ data, dataKey: 'id', locale: 'de' });
        de.setSort([{ field: 'w', order: 1 }]);
        expect(keysOf(de)).toEqual([2, 3, 1]);
    });

    it('breaks ties between texts the collator calls equal by code unit, so the order is total', () => {
        const engine = createDataGridEngine({
            data: [
                { id: 1, w: 'a' },
                { id: 2, w: 'A' }
            ],
            dataKey: 'id'
        });
        engine.setSort([{ field: 'w', order: 1 }]);
        const asc = keysOf(engine);
        engine.setSort([{ field: 'w', order: -1 }]);
        expect(keysOf(engine)).toEqual([...asc].reverse());
    });
});

describe('custom comparator', () => {
    const stages = ['Lead', 'Qualified', 'Proposal', 'Won'];
    const data = [
        { id: 1, s: 'Won' },
        { id: 2, s: 'Lead' },
        { id: 3, s: null },
        { id: 4, s: 'Proposal' }
    ];

    it('sorts by the order of the comparator, written for ascending', () => {
        const engine = createDataGridEngine({ data, dataKey: 'id' });
        engine.registerColumn({ field: 's', comparator: (a, b) => stages.indexOf(a as string) - stages.indexOf(b as string) });
        engine.setSort([{ field: 's', order: 1 }]);
        expect(keysOf(engine)).toEqual([2, 4, 1, 3]);
        engine.setSort([{ field: 's', order: -1 }]);
        expect(keysOf(engine)).toEqual([1, 4, 2, 3]);
    });

    it('never passes an empty value to the comparator', () => {
        const comparator = vi.fn((a: unknown, b: unknown) => stages.indexOf(a as string) - stages.indexOf(b as string));
        const engine = createDataGridEngine({ data, dataKey: 'id' });
        engine.registerColumn({ field: 's', comparator });
        engine.setSort([{ field: 's', order: 1 }]);
        engine.getRowIndex();
        expect(comparator.mock.calls.flat()).not.toContain(null);
    });

    it('getComparator returns the comparator of a column or null', () => {
        const engine = grid();
        const fn = () => 0;
        expect(engine.use('sort')!.getComparator({ field: 'x', comparator: fn })).toBe(fn);
        expect(engine.use('sort')!.getComparator({ field: 'x' })).toBeNull();
    });
});

describe('toggle and removable sort', () => {
    it('cycles ascending, descending, ascending', () => {
        expect(toggleSortMeta([], 'a')).toEqual([{ field: 'a', order: 1 }]);
        expect(toggleSortMeta([{ field: 'a', order: 1 }], 'a')).toEqual([{ field: 'a', order: -1 }]);
        expect(toggleSortMeta([{ field: 'a', order: -1 }], 'a')).toEqual([{ field: 'a', order: 1 }]);
    });

    it('a third press removes the sort when removable', () => {
        expect(toggleSortMeta([{ field: 'a', order: -1 }], 'a', { removable: true })).toEqual([]);
    });

    it('a plain click sorts by that column alone', () => {
        expect(
            toggleSortMeta(
                [
                    { field: 'a', order: 1 },
                    { field: 'b', order: 1 }
                ],
                'c'
            )
        ).toEqual([{ field: 'c', order: 1 }]);
    });

    it('a modified click adds the column last, or cycles it in place', () => {
        const start = [
            { field: 'a', order: 1 as const },
            { field: 'b', order: 1 as const }
        ];
        expect(toggleSortMeta(start, 'c', { multiple: true })).toEqual([...start, { field: 'c', order: 1 }]);
        expect(toggleSortMeta(start, 'a', { multiple: true })).toEqual([
            { field: 'a', order: -1 },
            { field: 'b', order: 1 }
        ]);
    });

    it('removing a column of a multi sort moves the later ones up', () => {
        const start = [
            { field: 'a', order: 1 as const },
            { field: 'b', order: -1 as const },
            { field: 'c', order: 1 as const }
        ];
        expect(toggleSortMeta(start, 'b', { multiple: true, removable: true })).toEqual([
            { field: 'a', order: 1 },
            { field: 'c', order: 1 }
        ]);
    });

    it('the engine toggles with the modifier keys and honors removableSort', () => {
        const engine = grid({ removableSort: true });
        engine.toggleSort('name');
        engine.toggleSort('group', { shiftKey: true });
        expect(engine.getSort()).toEqual([
            { field: 'name', order: 1 },
            { field: 'group', order: 1 }
        ]);
        engine.toggleSort('group', { ctrlKey: true });
        engine.toggleSort('group', { metaKey: true });
        expect(engine.getSort()).toEqual([{ field: 'name', order: 1 }]);
        engine.toggleSort('name');
        engine.toggleSort('name');
        expect(engine.getSort()).toEqual([]);
    });

    it('sortMode single replaces the sort even with a modifier', () => {
        const engine = grid({ sortMode: 'single' });
        engine.toggleSort('name');
        engine.toggleSort('group', { shiftKey: true });
        expect(engine.getSort()).toEqual([{ field: 'group', order: 1 }]);
    });

    it('a column with sortable false does not toggle', () => {
        const engine = grid();
        engine.registerColumn({ field: 'name', sortable: false });
        engine.toggleSort('name');
        expect(engine.getSort()).toEqual([]);
        expect(engine.use('sort')!.getHeaderProps('name').ariaSort).toBeUndefined();
    });

    it('sortColumn sorts by one column or takes it out with 0', () => {
        const engine = grid();
        engine.sortColumn('name', -1);
        engine.sortColumn('group', 1);
        expect(engine.getSort()).toEqual([{ field: 'group', order: 1 }]);
        engine.sortColumn('group', 0);
        expect(engine.getSort()).toEqual([]);
    });

    it('header props give aria-sort and the priority of a multi sort', () => {
        const engine = grid();
        engine.setSort([
            { field: 'group', order: -1 },
            { field: 'name', order: 1 }
        ]);
        const api = engine.use('sort')!;
        expect(api.getHeaderProps('group')).toMatchObject({ ariaSort: 'descending', order: -1, priority: 1, sortable: true });
        expect(api.getHeaderProps('name')).toMatchObject({ ariaSort: 'ascending', priority: 2, description: 'Sort priority 2' });
        expect(api.getHeaderProps('rank')).toMatchObject({ ariaSort: 'none', order: 0, priority: null, description: null });
        engine.setSort([{ field: 'name', order: 1 }]);
        expect(api.getHeaderProps('name').priority).toBeNull();
    });
});

describe('controlled sort and events', () => {
    it('setSort with an equal sort does nothing and emits nothing', () => {
        const engine = grid();
        const seen = vi.fn();
        engine.events.on('sortChange', seen);
        engine.setSort([{ field: 'name', order: 1 }]);
        engine.setSort([{ field: 'name', order: 1 }]);
        expect(seen).toHaveBeenCalledTimes(1);
    });

    it('drops entries with no direction and repeated fields', () => {
        expect(
            normalizeSort([
                { field: 'a', order: 0 },
                { field: 'b', order: 1 },
                { field: 'b', order: -1 }
            ])
        ).toEqual([{ field: 'b', order: 1 }]);
        expect(normalizeSort(undefined)).toEqual([]);
        expect(
            normalizeSort(
                [
                    { field: 'a', order: 1 },
                    { field: 'b', order: 1 }
                ],
                true
            )
        ).toEqual([{ field: 'a', order: 1 }]);
        expect(sameSort([{ field: 'a', order: 1 }], [{ field: 'a', order: -1 }])).toBe(false);
    });

    it('a click emits sortEvent with the field, the order and, for a modified click, the whole sort', () => {
        const engine = grid();
        const events: unknown[] = [];
        engine.events.on('sortEvent', (e) => events.push(e));
        engine.toggleSort('name');
        engine.toggleSort('group', { shiftKey: true });
        expect(events).toEqual([
            { field: 'name', order: 1 },
            {
                field: 'group',
                multiSortMeta: [
                    { field: 'name', order: 1 },
                    { field: 'group', order: 1 }
                ],
                order: 1
            }
        ]);
    });

    it('writing the sort in code emits no sortEvent and no announcement', () => {
        const engine = grid();
        const events = vi.fn();
        engine.events.on('sortEvent', events);
        engine.setSort([{ field: 'name', order: 1 }]);
        expect(events).not.toHaveBeenCalled();
        expect(engine.drainAnnouncements()).toEqual([]);
    });

    it('sorts the filtered rows only', () => {
        const engine = grid();
        engine.setFilters({ group: { value: 'a', matchMode: 'equals' } });
        engine.setSort([{ field: 'name', order: 1 }]);
        expect(keysOf(engine)).toEqual([2, 4, 5]);
    });

    it('a sort stays after the data is replaced with new rows', () => {
        const engine = grid();
        engine.setSort([{ field: 'name', order: 1 }]);
        engine.setData([...rows, { id: 6, name: 'Aardvark', rank: 9, group: 'a', when: '2024-05-01', ok: true }]);
        expect(engine.getKey(0)).toBe(6);
    });
});

describe('announcements', () => {
    const text = defaultDataGridLocaleText;
    const title = (f: string) => f.charAt(0).toUpperCase() + f.slice(1);

    it('builds the message of a sort change', () => {
        expect(sortAnnouncement(text as never, title, [], [{ field: 'price', order: -1 }])).toBe('Sorted by Price, descending');
        expect(sortAnnouncement(text as never, title, [], [{ field: 'price', order: 1 }])).toBe('Sorted by Price, ascending');
        expect(sortAnnouncement(text as never, title, [{ field: 'price', order: -1 }], [])).toBe('Sorting removed from Price');
    });

    it('joins the messages of a multi sort with ", then "', () => {
        expect(
            sortAnnouncement(
                text as never,
                title,
                [],
                [
                    { field: 'category', order: 1 },
                    { field: 'price', order: -1 }
                ]
            )
        ).toBe('Sorted by Category, ascending, then Sorted by Price, descending');
    });

    it('announces a click through the live region, with the column title', () => {
        const engine = grid();
        engine.registerColumn({ field: 'rank', dataType: 'number', header: 'Rating' });
        engine.toggleSort('rank');
        engine.toggleSort('rank');
        expect(engine.drainAnnouncements().map((a) => a.text)).toEqual(['Sorted by Rating, ascending', 'Sorted by Rating, descending']);
    });

    it('announces the removal of a column from the sort', () => {
        const engine = grid({ removableSort: true });
        engine.toggleSort('name');
        engine.toggleSort('name');
        engine.toggleSort('name');
        expect(
            engine
                .drainAnnouncements()
                .map((a) => a.text)
                .at(-1)
        ).toBe('Sorting removed from name');
    });

    it('uses translated texts', () => {
        const engine = grid({ localeText: { sortedAscending: 'Ordenado por {field}, ascendente' } });
        engine.toggleSort('name');
        expect(engine.drainAnnouncements()[0]?.text).toBe('Ordenado por name, ascendente');
    });
});
