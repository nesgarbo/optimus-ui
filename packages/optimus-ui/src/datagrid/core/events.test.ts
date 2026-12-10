import { describe, expect, it, vi } from 'vitest';
import { DataGridAnnouncer } from './announce';
import { DATA_GRID_EVENT_NAMES, DataGridEventBus } from './events';
import { countText, defaultDataGridLocaleText, formatCount, mergeLocaleText, pluralText } from './text';
import { aggregateValues, createRowIndex, defaultAggregation, identityRowIndex, isRowIndex, rowIndexToArray } from './rows';
import { createCollation, DataGridFormatter, foldText, inferDataType, startOfDay, startOfNextDay, toDateValue, toTime } from './format';
import { clamp, createOnce, deepEqual, fillText, isEmptyValue, readPath, sameSet } from './util';

describe('the event bus', () => {
    it('calls the listeners of an event with the payload and returns an unsubscribe', () => {
        const bus = new DataGridEventBus();
        const fn = vi.fn();
        const off = bus.on('pageChange', fn);
        expect(bus.emit('pageChange', 3)).toBe(1);
        off();
        expect(bus.emit('pageChange', 4)).toBe(0);
        expect(fn).toHaveBeenCalledTimes(1);
        expect(fn).toHaveBeenCalledWith(3);
    });

    it('once fires once', () => {
        const bus = new DataGridEventBus();
        const fn = vi.fn();
        bus.once('ready', fn);
        bus.emit('ready');
        bus.emit('ready');
        expect(fn).toHaveBeenCalledTimes(1);
    });

    it('a listener that throws does not stop the others and goes to onError', () => {
        const onError = vi.fn();
        const bus = new DataGridEventBus(onError);
        const fn = vi.fn();
        bus.on('rowsChange', () => {
            throw new Error('x');
        });
        bus.on('rowsChange', fn);
        bus.emit('rowsChange', 5);
        expect(fn).toHaveBeenCalledWith(5);
        expect(onError).toHaveBeenCalledWith(expect.any(Error), 'rowsChange');
    });

    it('off, listenerCount, clear and mute', () => {
        const bus = new DataGridEventBus();
        const fn = vi.fn();
        bus.on('densityChange', fn);
        expect(bus.listenerCount('densityChange')).toBe(1);
        expect(bus.mute(() => bus.emit('densityChange', 'compact'))).toBe(0);
        bus.off('densityChange', fn);
        expect(bus.listenerCount('densityChange')).toBe(0);
        bus.on('densityChange', fn);
        bus.clear();
        expect(bus.listenerCount('densityChange')).toBe(0);
        expect(fn).not.toHaveBeenCalled();
    });

    it('lists every name of the contract emits plus the model changes', () => {
        const contract = [
            'activeCellChange',
            'cellEdit',
            'cellEditCancel',
            'cellEditComplete',
            'cellEditInit',
            'cellsPaste',
            'cellsRefused',
            'columnReorder',
            'columnResizeEnd',
            'copyRequest',
            'densityChange',
            'editingKeysChange',
            'endReached',
            'expandedGroupsChange',
            'expandedKeysChange',
            'expandedRowsChange',
            'exportRequest',
            'filter',
            'filterQueryChange',
            'filtersChange',
            'globalFilterChange',
            'groupRowsByChange',
            'loadEnd',
            'loadStart',
            'pageChange',
            'pivotColumnsChange',
            'pivotModeChange',
            'pivotRowsChange',
            'pivotValuesChange',
            'pluginError',
            'printRequest',
            'ready',
            'requestError',
            'rowClick',
            'rowCollapse',
            'rowContextMenu',
            'rowDoubleClick',
            'rowDragEnd',
            'rowDrop',
            'rowEditCancel',
            'rowEditInit',
            'rowEditSave',
            'rowExpand',
            'rowMove',
            'rowReorder',
            'rowsAdd',
            'rowsChange',
            'rowsRemove',
            'rowWindowChange',
            'selectionEvent',
            'sortEvent',
            'stateRestore',
            'stateSaveError'
        ];
        for (const name of contract) expect(DATA_GRID_EVENT_NAMES).toContain(name);
        expect(contract).toHaveLength(53);
    });
});

describe('the announcer', () => {
    it('drops messages before start and after destroy, and ignores empty ones', () => {
        const a = new DataGridAnnouncer();
        expect(a.announce('x')).toBeNull();
        a.start();
        expect(a.announce('')).toBeNull();
        expect(a.announce('x')?.id).toBe(1);
        a.destroy();
        expect(a.announce('y')).toBeNull();
    });

    it('announceLater waits, replaces a pending message of the same key and says the last text', () => {
        vi.useFakeTimers();
        try {
            const a = new DataGridAnnouncer();
            a.start();
            let text = 'a';
            a.announceLater('k', () => text, 100);
            text = 'b';
            a.announceLater('k', () => text, 100);
            expect(a.isPending('k')).toBe(true);
            vi.advanceTimersByTime(99);
            expect(a.drain()).toEqual([]);
            vi.advanceTimersByTime(2);
            expect(a.drain().map((m) => m.text)).toEqual(['b']);
            expect(a.isPending('k')).toBe(false);
        } finally {
            vi.useRealTimers();
        }
    });

    it('cancel and cancelAll stop waiting messages, and a replaceable clock works', () => {
        const timers: Array<() => void> = [];
        const a = new DataGridAnnouncer({ clearTimeout: () => undefined, setTimeout: (fn) => (timers.push(fn), timers.length) });
        a.start();
        a.announceLater('x', () => 'later', 10);
        a.cancel('x');
        a.announceLater('y', () => 'y', 10);
        a.cancelAll();
        expect(a.isPending('y')).toBe(false);
        timers.forEach((t) => t());
        expect(a.drain().length).toBeLessThanOrEqual(2);
    });

    it('keeps the last text, notifies subscribers and clear forgets the last text', () => {
        const a = new DataGridAnnouncer();
        a.start();
        const seen = vi.fn();
        a.subscribe(seen);
        a.announce('one');
        expect(a.last).toBe('one');
        a.clear();
        expect(a.announce('one')?.repeated).toBe(false);
        expect(seen).toHaveBeenCalledTimes(2);
    });

    it('keeps only the latest 50 messages', () => {
        const a = new DataGridAnnouncer();
        a.start();
        for (let i = 0; i < 60; i++) a.announce(`m${i}`);
        const drained = a.drain();
        expect(drained).toHaveLength(50);
        expect(drained[0]?.text).toBe('m10');
    });
});

describe('texts', () => {
    it('the English defaults are the documented ones', () => {
        const t = defaultDataGridLocaleText;
        expect(t.sortedAscending).toBe('Sorted by {field}, ascending');
        expect(t.sortRemoved).toBe('Sorting removed from {field}');
        expect(t.empty).toBe('No rows to show');
        expect(t.rowCountNone).toBe('No rows');
        expect(t.pageChanged).toBe('Page {page} of {pageCount}');
        expect(t.selectedCount).toBe('{count} selected');
        expect(t.booleanTrue).toBe('Yes');
        expect(t.matchModes.startsWith).toBe('Starts With');
        expect(t.reorderBlocked.sorted).toBe('the grid is sorted');
        expect(t.cellsPasted).toEqual({ one: 'Pasted {count} cell', other: 'Pasted {count} cells' });
    });

    it('lays a translation over the defaults key by key', () => {
        const merged = mergeLocaleText(defaultDataGridLocaleText, { empty: 'Nada', matchModes: { contains: 'Contiene' } });
        expect(merged.empty).toBe('Nada');
        expect(merged.matchModes.contains).toBe('Contiene');
        expect(merged.matchModes.equals).toBe('Equals');
        expect(mergeLocaleText(defaultDataGridLocaleText, null)).toBe(defaultDataGridLocaleText);
    });

    it('chooses a plural form by the locale and formats the count', () => {
        const label = { one: '{count} row', other: '{count} rows', zero: 'none' };
        expect(pluralText(label, 1, 'en')).toBe('{count} row');
        expect(pluralText(label, 5, 'en')).toBe('{count} rows');
        expect(pluralText(label, 0, 'en')).toBe('none');
        expect(pluralText('plain', 3)).toBe('plain');
        expect(pluralText(undefined, 3)).toBe('');
        expect(countText(label, 1234, 'en')).toBe('1,234 rows');
        expect(countText(label, 1, 'en')).toBe('1 row');
        expect(formatCount(1204, 'en-US')).toBe('1,204');
        expect(countText('{count} of {total}', 5, 'en', { total: 9 })).toBe('5 of 9');
    });

    it('a locale with other plural categories picks its own', () => {
        const label = { one: 'jedan', few: 'nekoliko', other: 'mnogo' };
        expect(pluralText(label, 3, 'hr')).toBe('nekoliko');
    });
});

describe('rows helpers', () => {
    it('row indexes get a new version each and are recognized', () => {
        const a = identityRowIndex(3);
        const b = identityRowIndex(3);
        expect(a.version).not.toBe(b.version);
        expect(rowIndexToArray(a)).toEqual([0, 1, 2]);
        expect(isRowIndex(a)).toBe(true);
        expect(isRowIndex({ length: 1, order: [0], version: 1 })).toBe(false);
        expect(isRowIndex(null)).toBe(false);
        expect(createRowIndex(new Uint32Array(5), 2, { pinned: 1 }).pinned).toBe(1);
        expect(isRowIndex({ length: 9, order: new Uint32Array(2), version: 1 })).toBe(false);
    });

    it('aggregations: sum, avg, min, max, count, first, last and a function', () => {
        const ctx = { field: 'x', valuesOf: () => [] };
        const values = [3, null, 1, 5, ''];
        expect(aggregateValues(values, 'sum', ctx)).toBe(9);
        expect(aggregateValues(values, 'avg', ctx)).toBe(3);
        expect(aggregateValues(values, 'min', ctx)).toBe(1);
        expect(aggregateValues(values, 'max', ctx)).toBe(5);
        expect(aggregateValues(values, 'count', ctx)).toBe(5);
        expect(aggregateValues(values, 'first', ctx)).toBe(3);
        expect(aggregateValues(values, 'last', ctx)).toBe(5);
        expect(aggregateValues([], 'avg', ctx)).toBeUndefined();
        expect(aggregateValues(values, (v) => v.length, ctx)).toBe(5);
        expect(defaultAggregation('number')).toBe('sum');
        expect(defaultAggregation('string')).toBe('count');
    });
});

describe('dates, collation and formatting helpers', () => {
    it('reads days and moments', () => {
        expect(toDateValue(new Date(2024, 0, 5))).toEqual({ day: true, time: new Date(2024, 0, 5).getTime() });
        expect(toDateValue(new Date(2024, 0, 5, 3))?.day).toBe(false);
        expect(toDateValue('2024-01-05')).toEqual({ day: true, time: new Date(2024, 0, 5).getTime() });
        expect(toDateValue('2024-01-05T10:00:00')?.day).toBe(false);
        expect(toDateValue('2024-02-31')).toBeNull();
        expect(toDateValue('Item 1')).toBeNull();
        expect(toDateValue('15 January 2024')?.day).toBe(false);
        expect(toDateValue(null)).toBeNull();
        expect(toDateValue(new Date('x'))).toBeNull();
        expect(startOfDay(new Date(2024, 0, 5, 18).getTime())).toBe(new Date(2024, 0, 5).getTime());
        expect(startOfNextDay(new Date(2024, 0, 5, 18).getTime())).toBe(new Date(2024, 0, 6).getTime());
        expect(toTime('2024-01-05')).toBe(new Date(2024, 0, 5).getTime());
        expect(toTime(5)).toBe(5);
        expect(toTime({})).toBeNaN();
        expect(inferDataType(new Date())).toBe('date');
        expect(inferDataType(1n)).toBe('bigint');
        expect(inferDataType(true)).toBe('boolean');
    });

    it('folds text without accents and in lower case', () => {
        expect(foldText('Élodie', 'fr')).toBe('elodie');
        expect(foldText('İSTANBUL', 'tr')).not.toBe('');
        expect(foldText('X', 'not a locale !')).toBe('x');
    });

    it('collation compares by locale and breaks ties by code unit; an unknown locale falls back', () => {
        const c = createCollation('en');
        expect(c.compare('a', 'B')).toBeLessThan(0);
        expect(c.compare('A', 'a')).not.toBe(0);
        expect(c.compare('a', 'A')).toBe(-c.compare('A', 'a'));
        expect(c.compare('x', 'x')).toBe(0);
        expect(createCollation('zz-not-a-locale-12345').compare('a', 'b')).toBeLessThan(0);
        const numeric = createCollation('en', { numeric: true });
        expect(numeric.compare('a2', 'a10')).toBeLessThan(0);
    });

    it('the formatter writes numbers, dates, booleans and falls back for bad input', () => {
        const f = new DataGridFormatter({ booleanText: () => ['Y', 'N'], locale: () => 'en-US', timeZone: () => 'UTC' });
        expect(f.plain({ field: 'x', format: { style: 'percent' } }, 0.5, 'number')).toBe('50%');
        expect(f.plain(undefined, new Date(Date.UTC(2024, 0, 5)), 'date')).toBe('1/5/2024');
        expect(f.plain(undefined, true, 'boolean')).toBe('Y');
        expect(f.plain(undefined, null, 'string')).toBe('');
        expect(f.plain(undefined, 'abc', 'number')).toBe('abc');
        expect(f.plain(undefined, 'zz', 'date')).toBe('zz');
        expect(f.plain(undefined, '12', 'number')).toBe('12');
        expect(f.plain(undefined, 12n, 'bigint')).toBe('12');
        expect(f.plain(undefined, new Date(Date.UTC(2024, 0, 5)), undefined)).toBe('1/5/2024');
        f.reset();
    });

    it('util helpers', () => {
        expect(readPath({ a: { b: 1 } }, 'a.b')).toBe(1);
        expect(readPath({ 'a.b': 2, a: { b: 1 } }, 'a.b')).toBe(2);
        expect(readPath(null, 'a')).toBeUndefined();
        expect(readPath({ a: null }, 'a.b')).toBeUndefined();
        expect(isEmptyValue(NaN)).toBe(true);
        expect(isEmptyValue(0)).toBe(false);
        expect(deepEqual({ a: [1, { b: 2 }] }, { a: [1, { b: 2 }] })).toBe(true);
        expect(deepEqual(new Date(1), new Date(1))).toBe(true);
        expect(deepEqual(new Set([1]), new Set([1]))).toBe(true);
        expect(deepEqual({ a: 1 }, { a: 2 })).toBe(false);
        expect(deepEqual([1], [1, 2])).toBe(false);
        expect(sameSet(new Set([1, 2]), new Set([2, 1]))).toBe(true);
        expect(clamp(NaN, 1, 5)).toBe(1);
        expect(clamp(9, 1, 5)).toBe(5);
        expect(fillText('{a} and {b}', { a: 1 })).toBe('1 and {b}');
        const once = createOnce();
        expect(once('x')).toBe(true);
        expect(once('x')).toBe(false);
    });
});
