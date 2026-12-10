import { describe, expect, it, vi } from 'vitest';
import { editingPlugin } from './editing';
import { historyPlugin } from './history';
import { paginationPlugin } from './pagination';
import { findInText, replaceInText, searchPlugin } from './search';
import { makeEditEngine } from './testing-edit';

const setup = (extra: Parameters<typeof makeEditEngine>[0] = [], options: Parameters<typeof makeEditEngine>[1] = {}) => {
    const h = makeEditEngine([editingPlugin({ mode: 'cell' }), searchPlugin(), ...extra], options, 12);
    return Object.assign(h, { search: h.engine.use('search')! });
};

describe('findInText and replaceInText', () => {
    it('finds non overlapping matches left to right, ignoring case', () => {
        expect(findInText('Banana', 'an')).toEqual([
            { length: 2, start: 1 },
            { length: 2, start: 3 }
        ]);
        expect(findInText('aaaa', 'aa')).toEqual([
            { length: 2, start: 0 },
            { length: 2, start: 2 }
        ]);
        expect(findInText('Hello', 'HELLO')).toHaveLength(1);
    });

    it('can match the case and whole cells', () => {
        expect(findInText('Hello', 'HELLO', { caseSensitive: true })).toEqual([]);
        expect(findInText('Hello', 'Hello', { caseSensitive: true })).toHaveLength(1);
        expect(findInText('Hello world', 'hello', { wholeCell: true })).toEqual([]);
        expect(findInText('Hello', 'hello', { wholeCell: true })).toEqual([{ length: 5, start: 0 }]);
    });

    it('an empty query or text finds nothing', () => {
        expect(findInText('abc', '')).toEqual([]);
        expect(findInText('', 'a')).toEqual([]);
    });

    it('replaces from the last match to the first', () => {
        expect(
            replaceInText(
                'banana',
                [
                    { length: 2, start: 1 },
                    { length: 2, start: 3 }
                ],
                'XYZ'
            )
        ).toBe('bXYZXYZa');
        expect(replaceInText('abc', [], 'x')).toBe('abc');
        expect(replaceInText('abc', [{ length: 1, start: 1 }], '')).toBe('ac');
    });
});

describe('searchPlugin: find', () => {
    it('finds the cells whose shown text matches, across every column', () => {
        const h = setup();
        expect(h.search.find('item 1')).toBe(4);
        expect(h.search.matches().map((m) => [m.key, m.field, m.start, m.length])).toEqual([
            [1, 'name', 0, 6],
            [10, 'name', 0, 6],
            [11, 'name', 0, 6],
            [12, 'name', 0, 6]
        ]);
    });

    it('does not filter the rows', () => {
        const h = setup();
        h.search.find('item 3');
        expect(h.engine.getRowCount()).toBe(12);
    });

    it('searches the text a cell shows, not the raw value', () => {
        const h = setup([], { locale: 'en-US' });
        h.engine.registerColumn({ editable: true, field: 'price', valueFormatter: (v: unknown) => `USD ${String(v)}`, dataType: 'number' }, 2);
        expect(h.search.find('usd 1')).toBeGreaterThan(0);
        expect(h.search.matches()[0]?.field).toBe('price');
    });

    it('limits the fields', () => {
        const h = setup();
        expect(h.search.find('note', { fields: ['note'] })).toBe(8);
        expect(h.search.find('note', { fields: ['name'] })).toBe(0);
    });

    it('accepts a function that tests each cell', () => {
        const h = setup();
        const count = h.search.find(({ field, value }) => field === 'price' && (value as number) > 18);
        expect(count).toBe(3);
        expect(h.search.matches()[0]).toMatchObject({ field: 'price', length: 2, start: 0 });
    });

    it('a function that throws matches nothing and is reported once', () => {
        const reportError = vi.fn();
        const h = setup([], { reportError });
        expect(
            h.search.find(() => {
                throw new Error('x');
            })
        ).toBe(0);
        expect(reportError).toHaveBeenCalledTimes(1);
    });

    it('an empty query finds nothing', () => {
        const h = setup();
        expect(h.search.find('')).toBe(0);
        expect(h.search.current()).toBeNull();
    });

    it('searches every page of the view', () => {
        const h = setup([paginationPlugin({ paginator: true, rows: 3 })]);
        expect(h.search.find('item')).toBe(12);
    });

    it('follows the sort and the filter: only the rows of the view are searched', () => {
        const h = setup();
        h.engine.setFilters({ name: { matchMode: 'startsWith', value: 'Item 1' } });
        expect(h.search.find('item')).toBe(4);
    });

    it('wholeCell and caseSensitive', () => {
        const h = setup();
        expect(h.search.find('Item 2', { wholeCell: true })).toBe(1);
        expect(h.search.find('item 2', { caseSensitive: true })).toBe(0);
    });
});

describe('searchPlugin: marks and navigation', () => {
    it('no match is current after a find until next or previous, and they wrap', () => {
        const h = setup();
        h.search.find('item 1');
        expect(h.search.state()).toEqual({ count: 4, index: -1, scanned: 12, scanning: false });
        expect(h.search.next()?.key).toBe(1);
        expect(h.search.state().index).toBe(0);
        expect(h.search.next()?.key).toBe(10);
        expect(h.search.next()?.key).toBe(11);
        h.search.next();
        expect(h.search.next()?.key).toBe(1);
        expect(h.search.previous()?.key).toBe(12);
        expect(h.search.state().index).toBe(3);
    });

    it('current gives the current match', () => {
        const h = setup();
        h.search.find('item 5');
        expect(h.search.current()).toBeNull();
        h.search.next();
        expect(h.search.current()).toMatchObject({ field: 'name', key: 5 });
    });

    it('next with no matches gives null', () => {
        const h = setup();
        h.search.find('zzz');
        expect(h.search.next()).toBeNull();
        expect(h.search.previous()).toBeNull();
        expect(h.search.state().index).toBe(-1);
    });

    it('gives the matches of a cell by key or by view index', () => {
        const h = setup();
        h.search.find('item 3');
        expect(h.search.matchesOf(3, 'name')).toHaveLength(1);
        expect(h.search.matchesOf(3, 'note')).toEqual([]);
        expect(h.search.matchesAt(2, 'name')).toHaveLength(1);
        expect(h.search.matchesAt(1, 'name')).toEqual([]);
        expect(h.search.matchesAt(99, 'name')).toEqual([]);
    });

    it('a cell with two matches lists both', () => {
        const h = setup();
        h.rows = h.rows.map((r) => (r.id === 1 ? { ...r, name: 'abab' } : r));
        h.engine.setData(h.rows);
        h.search.find('ab');
        expect(h.search.matchesOf(1, 'name').map((m) => m.start)).toEqual([0, 2]);
    });

    it('clear removes the marks', () => {
        const h = setup();
        h.search.find('item');
        h.search.clear();
        expect(h.search.matches()).toEqual([]);
        expect(h.search.state()).toEqual({ count: 0, index: -1, scanned: 0, scanning: false });
        expect(h.search.matchesOf(1, 'name')).toEqual([]);
    });

    it('notifies the scan listeners and the search slice', () => {
        const h = setup();
        const scan = vi.fn();
        const slice = vi.fn();
        const stop = h.search.onScan(scan);
        h.engine.subscribe('search.version' as never, slice);
        h.search.find('item');
        h.search.next();
        expect(scan).toHaveBeenCalledTimes(2);
        expect(slice).toHaveBeenCalled();
        stop();
        h.search.clear();
        expect(scan).toHaveBeenCalledTimes(2);
    });

    it('whenScanned resolves with the count', async () => {
        const h = setup();
        h.search.find('item 1');
        await expect(h.search.whenScanned()).resolves.toBe(4);
    });

    it('scans again when the data is replaced and keeps the current match', () => {
        const h = setup();
        h.search.find('item 1');
        h.search.next();
        const current = h.search.current();
        h.rows = h.rows.map((r) => (r.id === 3 ? { ...r, name: 'Item 1b' } : r));
        h.engine.setData(h.rows);
        expect(h.search.state().count).toBe(5);
        expect(h.search.current()).toMatchObject({ key: current?.key });
    });
});

describe('searchPlugin: replace', () => {
    it('replaces the current match, as one change with the origin replace', () => {
        const h = setup();
        h.search.find('item 1');
        h.search.next();
        h.search.next();
        const result = h.search.replace('Thing', false);
        expect(result).toEqual({ applied: 1, rejected: 0, skipped: 0 });
        expect(h.events).toHaveLength(1);
        expect(h.events[0]?.origin).toBe('replace');
        expect(h.events[0]?.changes).toEqual([{ field: 'name', key: 10, oldValue: 'Item 10', value: 'Thing0' }]);
    });

    it('replaces every match as one change list', () => {
        const h = setup();
        h.search.find('item');
        const result = h.search.replace('Part', true);
        expect(result.applied).toBe(12);
        expect(h.events).toHaveLength(1);
        expect(h.events[0]?.changes).toHaveLength(12);
        expect(h.rows[0]?.name).toBe('Part 1');
    });

    it('replaces several matches of one cell in one write', () => {
        const h = setup();
        h.rows = h.rows.map((r) => (r.id === 1 ? { ...r, name: 'abab' } : r));
        h.engine.setData(h.rows);
        h.search.find('ab', { fields: ['name'] });
        h.search.replace('X', true);
        expect(h.events[0]?.changes).toEqual([{ field: 'name', key: 1, oldValue: 'abab', value: 'XX' }]);
    });

    it('a cell that is not editable is skipped, not written', () => {
        const h = setup();
        h.search.find('1', { fields: ['id', 'name'] });
        const result = h.search.replace('9', true);
        expect(result.skipped).toBeGreaterThan(0);
        expect(h.events[0]?.changes.every((c) => c.field === 'name')).toBe(true);
    });

    it('text a column cannot read is rejected', () => {
        const h = setup();
        h.search.find('1', { fields: ['price'] });
        h.search.next();
        const result = h.search.replace('x', false);
        expect(result.rejected).toBe(1);
        expect(h.events).toHaveLength(0);
    });

    it('replace text goes through the column parser: a number column takes a number', () => {
        const h = setup();
        h.search.find('10', { fields: ['price'] });
        h.search.next();
        h.search.replace('99', false);
        expect(h.events[0]?.changes[0]).toMatchObject({ field: 'price', key: 1, value: 99 });
    });

    it('replacements previews the new text and flags what cannot be written', () => {
        const h = setup();
        h.search.find('item 1', { fields: ['name', 'id'] });
        const plan = h.search.replacements('Thing', true);
        expect(plan[0]).toEqual({ field: 'name', key: 1, text: 'Thing' });
        h.search.find(() => true, { fields: ['id'] });
        h.search.next();
        expect(h.search.replacements('x', false)[0]).toMatchObject({ field: 'id', unwritable: true });
    });

    it('a function query cannot be replaced', () => {
        const h = setup();
        h.search.find(({ field }) => field === 'name');
        const result = h.search.replace('x', true);
        expect(result.applied).toBe(0);
    });

    it('replace with nothing found changes nothing', () => {
        const h = setup();
        h.search.find('zzz');
        expect(h.search.replace('x', true)).toEqual({ applied: 0, rejected: 0, skipped: 0 });
        expect(h.events).toHaveLength(0);
    });

    it('a replace is one history step', () => {
        const h = setup([historyPlugin()]);
        h.search.find('item');
        h.search.replace('Part', true);
        expect(h.engine.use('history')?.getState().undo).toBe(1);
        h.engine.use('history')?.undo();
        expect(h.rows[0]?.name).toBe('Item 1');
    });

    it('without the editing plugin replace reports the missing plugin', () => {
        const reportError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const h = makeEditEngine([searchPlugin()]);
        const search = h.engine.use('search')!;
        search.find('item');
        expect(search.replace('x', true)).toEqual({ applied: 0, rejected: 0, skipped: 0 });
        expect(reportError).toHaveBeenCalledTimes(1);
    });

    it('the commands search.find, search.next, search.replace and search.clear run', () => {
        const h = setup();
        expect(h.engine.executeCommand('search.find', { args: { query: 'item 2' } })).toBe(true);
        expect(h.search.state().count).toBe(1);
        expect(h.engine.executeCommand('search.next')).toBe(true);
        expect(h.engine.executeCommand('search.replace', { args: { text: 'X', all: true } })).toBe(true);
        expect(h.events).toHaveLength(1);
        expect(h.engine.executeCommand('search.clear')).toBe(true);
        expect(h.search.matches()).toEqual([]);
    });
});
