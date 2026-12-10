import { describe, expect, it, vi } from 'vitest';
import { createDataGridEngine } from './engine';
import { paginationPlugin } from './pagination';
import { countSelectedCells, createSelection, EMPTY_SELECTION, isKeySelected, resolveRanges, sameSelection, selectedCount, selectionDelta } from './selection';
import { keysOf, makeEngine, makeProducts, type Product } from './testing';

const sel = (keys: number[], all = false) => createSelection({ all, keys });

function grid(extra: Record<string, unknown> = {}, count = 10) {
    return makeEngine({ selectionMode: 'multiple', ...extra } as never, count);
}

describe('the selection value', () => {
    it('EMPTY_SELECTION holds nothing', () => {
        expect(EMPTY_SELECTION).toEqual({ all: false, keys: new Set(), ranges: [] });
        expect(grid().getSelection()).toBe(EMPTY_SELECTION);
    });

    it('a row is selected when all is false and its key is in keys, or all is true and it is not', () => {
        expect(isKeySelected(sel([1]), 1)).toBe(true);
        expect(isKeySelected(sel([1]), 2)).toBe(false);
        expect(isKeySelected(sel([1], true), 1)).toBe(false);
        expect(isKeySelected(sel([1], true), 2)).toBe(true);
    });

    it('selectedCount counts a select all with exceptions', () => {
        expect(selectedCount(sel([1, 2]), 10)).toBe(2);
        expect(selectedCount(sel([1, 2], true), 10)).toBe(8);
        expect(selectedCount(sel([], true), 0)).toBe(0);
    });

    it('selectionDelta tells the rows that went in and out', () => {
        expect(selectionDelta(sel([1, 2]), sel([2, 3]))).toEqual({ all: false, selected: [3], unselected: [1] });
        expect(selectionDelta(sel([1]), sel([4], true))).toEqual({ all: 'selected', selected: [], unselected: [4] });
        expect(selectionDelta(sel([4], true), sel([5]))).toEqual({ all: 'cleared', selected: [5], unselected: [] });
        expect(selectionDelta(sel([1, 2], true), sel([2, 3], true))).toEqual({ all: false, selected: [1], unselected: [3] });
    });

    it('sameSelection compares rows and ranges', () => {
        expect(sameSelection(sel([1, 2]), sel([2, 1]))).toBe(true);
        expect(sameSelection(sel([1]), sel([1], true))).toBe(false);
        const r = { end: { field: 'a', rowKey: 2 }, start: { field: 'a', rowKey: 1 } };
        expect(sameSelection(createSelection({ ranges: [r] }), createSelection({ ranges: [{ ...r }] }))).toBe(true);
        expect(sameSelection(createSelection({ ranges: [r] }), EMPTY_SELECTION)).toBe(false);
    });

    it('setSelection copies the keys, treats 5 and 5n as one key and fires selectionChange but no selectionEvent', () => {
        const engine = grid();
        const change = vi.fn();
        const event = vi.fn();
        engine.events.on('selectionChange', change);
        engine.events.on('selectionEvent', event);
        const keys = new Set<number | bigint>([2, 3n]);
        engine.setSelection({ all: false, keys, ranges: [] });
        keys.add(9);
        expect(engine.isSelected(3)).toBe(true);
        expect(engine.isSelected(9)).toBe(false);
        expect(change).toHaveBeenCalledTimes(1);
        expect(event).not.toHaveBeenCalled();
        engine.setSelection({ all: false, keys: new Set([2, 3]), ranges: [] });
        expect(change).toHaveBeenCalledTimes(1);
    });
});

describe('single selection', () => {
    it('keeps at most one row: a click moves the selection and a click on the selected row clears it', () => {
        const engine = grid({ selectionMode: 'single' });
        engine.selectFromClick(2, 'id');
        engine.selectFromClick(4, 'id');
        expect([...engine.getSelection().keys]).toEqual([4]);
        engine.selectFromClick(4, 'id');
        expect(engine.getSelection().keys.size).toBe(0);
    });

    it('a double click on the selected row does not clear it', () => {
        const engine = grid({ selectionMode: 'single' });
        engine.selectFromClick(2, 'id');
        expect(engine.selectFromClick(2, 'id', { double: true })).toBe(false);
        expect(engine.isSelected(2)).toBe(true);
    });

    it('selectAll does nothing in single mode', () => {
        const engine = grid({ selectionMode: 'single' });
        engine.selectAll();
        expect(engine.getSelection().keys.size).toBe(0);
        expect(engine.getSelection().all).toBe(false);
    });
});

describe('multiple selection', () => {
    it('a click toggles a row', () => {
        const engine = grid();
        engine.selectFromClick(2, 'id');
        engine.selectFromClick(4, 'id');
        engine.selectFromClick(2, 'id');
        expect([...engine.getSelection().keys]).toEqual([4]);
    });

    it('Shift selects the span from the last clicked row, replacing the selection', () => {
        const engine = grid();
        engine.selectFromClick(2, 'id');
        engine.selectFromClick(1, 'id');
        engine.selectFromClick(5, 'id', { shiftKey: true });
        expect([...engine.getSelection().keys].sort()).toEqual([1, 2, 3, 4, 5]);
        engine.selectFromClick(9, 'id');
        engine.selectFromClick(8, 'id', { shiftKey: true });
        expect([...engine.getSelection().keys].sort()).toEqual([8, 9]);
    });

    it('Shift with Ctrl adds the span to the selection', () => {
        const engine = grid();
        engine.selectFromClick(1, 'id');
        engine.selectFromClick(8, 'id');
        engine.selectFromClick(5, 'id', { shiftKey: true, ctrlKey: true });
        expect([...engine.getSelection().keys].sort()).toEqual([1, 5, 6, 7, 8]);
    });

    it('the span follows the sorted view', () => {
        const engine = grid();
        engine.setSort([{ field: 'id', order: -1 }]);
        engine.selectFromClick(10, 'id');
        engine.selectFromClick(8, 'id', { shiftKey: true });
        expect([...engine.getSelection().keys].sort()).toEqual([10, 8, 9].sort());
    });

    it('metaKeySelection: a plain click selects only that row and Ctrl adds or removes', () => {
        const engine = grid({ metaKeySelection: true });
        engine.selectFromClick(2, 'id');
        engine.selectFromClick(3, 'id');
        expect([...engine.getSelection().keys]).toEqual([3]);
        engine.selectFromClick(5, 'id', { ctrlKey: true });
        expect([...engine.getSelection().keys].sort()).toEqual([3, 5]);
        engine.selectFromClick(3, 'id', { metaKey: true });
        expect([...engine.getSelection().keys]).toEqual([5]);
        engine.selectFromClick(5, 'id');
        expect([...engine.getSelection().keys]).toEqual([5]);
    });

    it('a double click selects an unselected row and never toggles it off', () => {
        const engine = grid();
        engine.selectFromClick(2, 'id', { double: true });
        expect(engine.isSelected(2)).toBe(true);
        expect(engine.selectFromClick(2, 'id', { double: true })).toBe(false);
        expect(engine.isSelected(2)).toBe(true);
    });

    it('does nothing without selectionMode', () => {
        const engine = grid({ selectionMode: null });
        expect(engine.selectFromClick(2, 'id')).toBe(false);
    });

    it('a user click emits selectionEvent with the value and the type', () => {
        const engine = grid();
        const seen: unknown[] = [];
        engine.events.on('selectionEvent', (e) => seen.push(e.type));
        engine.selectFromClick(2, 'id', {}, 'checkbox');
        engine.selectFromClick(2, 'id', {}, 'radio');
        expect(seen).toEqual(['checkbox', 'radio']);
    });
});

describe('select all', () => {
    it('is one flag: all true with no exceptions', () => {
        const engine = grid();
        engine.selectAll();
        expect(engine.getSelection()).toMatchObject({ all: true });
        expect(engine.getSelection().keys.size).toBe(0);
        expect(engine.use('selection')!.getState()).toBe('all');
        expect(engine.use('selection')!.getCount()).toBe(10);
    });

    it('deselecting a row after select all adds an exception', () => {
        const engine = grid();
        engine.selectAll();
        engine.selectFromClick(3, 'id');
        expect(engine.getSelection().all).toBe(true);
        expect([...engine.getSelection().keys]).toEqual([3]);
        expect(engine.isSelected(3)).toBe(false);
        expect(engine.isSelected(4)).toBe(true);
        expect(engine.use('selection')!.getCount()).toBe(9);
        expect(engine.use('selection')!.getState()).toBe('some');
    });

    it('under a filter takes only the rows the filter lets through, so clearing the filter later adds nothing', () => {
        const engine = grid();
        engine.setFilters({ id: { value: 4, matchMode: 'lte' } });
        engine.selectAll();
        expect(engine.getSelection().all).toBe(false);
        expect([...engine.getSelection().keys].sort()).toEqual([1, 2, 3, 4]);
        engine.setFilters({});
        expect(engine.use('selection')!.getCount()).toBe(4);
        expect(engine.use('selection')!.getState()).toBe('some');
    });

    it('a row that a filter hides stays selected while its key is in the selection', () => {
        const engine = grid();
        engine.selectFromClick(8, 'id');
        engine.setFilters({ id: { value: 4, matchMode: 'lte' } });
        expect(engine.isSelected(8)).toBe(true);
        expect([...engine.getSelectedRows()].map((r) => r.key)).toEqual([8]);
    });

    it('selects across pages by default and only the page with selectionPageOnly', () => {
        const all = grid({ plugins: [paginationPlugin({ paginator: true, rows: 3 })] });
        all.selectAll();
        expect(all.getSelection().all).toBe(true);
        expect(all.use('selection')!.getCount()).toBe(10);
        const page = grid({ plugins: [paginationPlugin({ paginator: true, rows: 3 })], selectionPageOnly: true });
        page.selectAll();
        expect([...page.getSelection().keys].sort()).toEqual([1, 2, 3]);
        expect(page.use('selection')!.getState()).toBe('all');
        page.setPage(1);
        expect(page.use('selection')!.getState()).toBe('none');
        page.selectAll();
        expect(page.use('selection')!.getCount()).toBe(6);
    });

    it('selectionPageOnly keeps the rows selected on other pages', () => {
        const engine = grid({ plugins: [paginationPlugin({ paginator: true, rows: 3 })], selectionPageOnly: true });
        engine.selectFromClick(9, 'id');
        engine.selectAll();
        expect(engine.isSelected(9)).toBe(true);
        expect(engine.isSelected(2)).toBe(true);
    });

    it('header state reads none, some, all over the rows in scope', () => {
        const engine = grid();
        const api = engine.use('selection')!;
        expect(api.getState()).toBe('none');
        engine.selectFromClick(1, 'id');
        expect(api.getState()).toBe('some');
        engine.selectAll();
        expect(api.getState()).toBe('all');
    });

    it('Ctrl A selects all with the keyboard in multiple mode only', () => {
        const engine = grid();
        engine.focusCell(2, 'id');
        engine.handleKey({ altKey: false, ctrlKey: true, key: 'a', metaKey: false, shiftKey: false });
        expect(engine.getSelection().all).toBe(true);
        const single = grid({ selectionMode: 'single' });
        single.focusCell(2, 'id');
        expect(single.handleKey({ altKey: false, ctrlKey: true, key: 'a', metaKey: false, shiftKey: false }).handled).toBe(false);
    });
});

describe('locked rows', () => {
    it('rowSelectable keeps rows out of clicks, spans and select all', () => {
        const engine = grid({ rowSelectable: ({ data }: { data: Product }) => data.id % 2 === 1 });
        engine.selectFromClick(2, 'id');
        expect(engine.getSelection().keys.size).toBe(0);
        engine.selectFromClick(1, 'id');
        engine.selectFromClick(5, 'id', { shiftKey: true });
        expect([...engine.getSelection().keys].sort()).toEqual([1, 3, 5]);
        engine.selectAll();
        expect([...engine.getSelection().keys].sort()).toEqual([1, 3, 5, 7, 9]);
        expect(engine.use('selection')!.isSelectable(2)).toBe(false);
        expect(engine.use('selection')!.getState()).toBe('all');
    });

    it('the rule gets the row and its index in the data', () => {
        const rule = vi.fn(() => true);
        const engine = grid({ rowSelectable: rule });
        engine.selectFromClick(3, 'id');
        expect(rule).toHaveBeenCalledWith({ data: expect.objectContaining({ id: 3 }), index: 2 });
    });

    it('setRowSelectable and setOptions change the rule', () => {
        const engine = grid();
        engine.use('selection')!.setRowSelectable(() => false);
        engine.selectFromClick(1, 'id');
        expect(engine.getSelection().keys.size).toBe(0);
        engine.setOptions({ rowSelectable: undefined } as never);
        engine.selectFromClick(1, 'id');
        expect(engine.isSelected(1)).toBe(true);
    });
});

describe('the API', () => {
    it('toggle, selectKeys, selectOnly and clearSelection', () => {
        const engine = grid();
        const api = engine.use('selection')!;
        api.toggle(1, 'multiple');
        api.selectKeys([2, 3], true);
        expect([...api.getSelection().keys].sort()).toEqual([1, 2, 3]);
        api.selectKeys([2], false);
        api.selectOnly(7);
        expect([...api.getSelection().keys]).toEqual([7]);
        api.clearSelection();
        expect(api.getSelection()).toMatchObject({ all: false });
        expect(api.getSelection().keys.size).toBe(0);
    });

    it('selectKeys with all true edits the exceptions', () => {
        const engine = grid();
        const api = engine.use('selection')!;
        api.selectAll();
        api.selectKeys([2, 3], false);
        expect([...api.getSelection().keys].sort()).toEqual([2, 3]);
        api.selectKeys([2], true);
        expect([...api.getSelection().keys]).toEqual([3]);
    });

    it('group selection is off in an engine without groups', () => {
        const api = grid().use('selection')!;
        expect(api.selectsGroups()).toBe(false);
        expect(api.getGroupState(0)).toBe('none');
        expect(api.selectGroup(0, true)).toBe(false);
        expect(api.toggleGroup(0)).toBe(false);
    });

    it('clearSelection on the engine fires selectionEvent and selectionChange', () => {
        const engine = grid();
        engine.selectFromClick(1, 'id');
        const event = vi.fn();
        const change = vi.fn();
        engine.events.on('selectionEvent', event);
        engine.events.on('selectionChange', change);
        engine.clearSelection();
        expect(event).toHaveBeenCalledWith(expect.objectContaining({ type: 'all' }));
        expect(change).toHaveBeenCalledTimes(1);
    });

    it('getSelectedRows yields row objects in data order, and after select all every row but the exceptions', () => {
        const engine = grid();
        engine.selectFromClick(5, 'id');
        engine.selectFromClick(2, 'id');
        expect([...engine.getSelectedRows<Product>()].map((r) => r.item?.id)).toEqual([2, 5]);
        engine.selectAll();
        engine.selectFromClick(1, 'id');
        const rows = [...engine.getSelectedRows<Product>()];
        expect(rows).toHaveLength(9);
        expect(rows.find((r) => r.key === 1)).toBeUndefined();
    });
});

describe('rows that come and go', () => {
    it('a selected row that leaves the data leaves the selection, and selectionChange says so', () => {
        const engine = grid();
        engine.selectFromClick(2, 'id');
        engine.selectFromClick(9, 'id');
        const change = vi.fn();
        engine.events.on('selectionChange', change);
        engine.setData(makeProducts(5));
        expect([...engine.getSelection().keys]).toEqual([2]);
        expect(change).toHaveBeenCalledTimes(1);
    });

    it('a row in both the old and the new data stays selected', () => {
        const engine = grid();
        engine.selectFromClick(2, 'id');
        engine.setData(makeProducts(10).map((p) => ({ ...p })));
        expect(engine.isSelected(2)).toBe(true);
    });

    it('a row added after a select all is not selected', () => {
        const engine = grid();
        engine.selectAll();
        engine.setData(makeProducts(12));
        expect(engine.isSelected(11)).toBe(false);
        expect(engine.isSelected(3)).toBe(true);
        expect(engine.use('selection')!.getCount()).toBe(10);
    });

    it('a key selected before its row arrives waits for the row', () => {
        const engine = grid({ data: [] });
        engine.setSelection({ all: false, keys: new Set([4]), ranges: [] });
        expect(engine.use('selection')!.getCount()).toBe(0);
        engine.setData(makeProducts(6));
        expect(engine.isSelected(4)).toBe(true);
        expect(engine.use('selection')!.getCount()).toBe(1);
    });

    it('setting data to an empty array clears the selection', () => {
        const engine = grid();
        engine.selectAll();
        engine.selectFromClick(2, 'id');
        engine.setData([]);
        expect(engine.getSelection().keys.size).toBe(0);
        expect(engine.use('selection')!.getCount()).toBe(0);
    });
});

describe('cells and ranges', () => {
    it('selectionUnit cell: a click selects one cell, Ctrl adds another, Shift extends a rectangle from the last click', () => {
        const engine = grid({ selectionUnit: 'cell' });
        engine.selectFromClick(2, 'name');
        expect(engine.getSelection().ranges).toHaveLength(1);
        engine.selectFromClick(4, 'price', { ctrlKey: true });
        expect(engine.getSelection().ranges).toHaveLength(2);
        engine.selectFromClick(3, 'name');
        engine.selectFromClick(5, 'price', { shiftKey: true });
        const [range] = engine.getSelection().ranges;
        expect(range).toEqual({ end: { field: 'price', rowKey: 5 }, start: { field: 'name', rowKey: 3 } });
        expect(engine.getSelection().keys.size).toBe(0);
    });

    it('single mode replaces the selected cell', () => {
        const engine = grid({ selectionUnit: 'cell', selectionMode: 'single' });
        engine.selectFromClick(2, 'name');
        engine.selectFromClick(4, 'price', { ctrlKey: true });
        expect(engine.getSelection().ranges).toEqual([{ end: { field: 'price', rowKey: 4 }, start: { field: 'price', rowKey: 4 } }]);
    });

    it('range mode extends the last range while a drag moves', () => {
        const engine = grid({ selectionUnit: 'range' });
        engine.selectFromClick(2, 'name');
        engine.extendSelectionTo(4, 'category');
        engine.extendSelectionTo(5, 'price');
        expect(engine.getSelection().ranges).toEqual([{ end: { field: 'price', rowKey: 5 }, start: { field: 'name', rowKey: 2 } }]);
    });

    it('selectColumns selects every data row of the columns: adjacent columns make one range, columns apart one each', () => {
        const engine = grid({ selectionUnit: 'range' });
        expect(engine.selectColumns(['name', 'category', 'stock'])).toBe(true);
        expect(engine.getSelection().ranges).toEqual([
            { end: { field: 'category', rowKey: 10 }, start: { field: 'name', rowKey: 1 } },
            { end: { field: 'stock', rowKey: 10 }, start: { field: 'stock', rowKey: 1 } }
        ]);
        engine.selectColumns(['id'], true);
        expect(engine.getSelection().ranges).toHaveLength(3);
        expect(engine.selectColumns(['nope'])).toBe(false);
    });

    it('selectColumns covers the filtered rows across pages', () => {
        const engine = grid({ selectionUnit: 'range', plugins: [paginationPlugin({ paginator: true, rows: 3 })] });
        engine.setFilters({ id: { value: 8, matchMode: 'lte' } });
        engine.selectColumns(['name']);
        expect(engine.getSelection().ranges[0]?.end.rowKey).toBe(8);
    });

    it('resolves ranges to view positions and follows a sort', () => {
        const engine = grid({ selectionUnit: 'range' });
        engine.setSelection({ all: false, keys: new Set(), ranges: [{ end: { field: 'price', rowKey: 4 }, start: { field: 'name', rowKey: 2 } }] });
        expect(resolveRanges(engine, engine.getSelection().ranges)).toMatchObject([{ colEnd: 3, colStart: 1, rowEnd: 3, rowStart: 1 }]);
        engine.setSort([{ field: 'id', order: -1 }]);
        expect(resolveRanges(engine, engine.getSelection().ranges)).toMatchObject([{ rowEnd: 8, rowStart: 6 }]);
    });

    it('hiding the end column clips the range and hiding all of its columns lets it go', () => {
        const engine = grid({ selectionUnit: 'range' });
        engine.setSelection({ all: false, keys: new Set(), ranges: [{ end: { field: 'price', rowKey: 3 }, start: { field: 'name', rowKey: 2 } }] });
        engine.columns.setHidden('price', true);
        expect(resolveRanges(engine, engine.getSelection().ranges)[0]).toMatchObject({ colEnd: 2, colStart: 1 });
        engine.columns.setHiddenMany(['name', 'category'], true);
        expect(resolveRanges(engine, engine.getSelection().ranges)).toEqual([]);
    });

    it('a range whose row leaves the view is let go', () => {
        const engine = grid({ selectionUnit: 'range' });
        engine.setSelection({ all: false, keys: new Set(), ranges: [{ end: { field: 'price', rowKey: 4 }, start: { field: 'name', rowKey: 2 } }] });
        engine.setFilters({ id: { value: 3, matchMode: 'lt' } });
        expect(resolveRanges(engine, engine.getSelection().ranges)).toEqual([]);
    });

    it('counts the selected cells and leaves locked rows out', () => {
        const engine = grid({ selectionUnit: 'range', rowSelectable: ({ data }: { data: Product }) => data.id !== 3 });
        engine.setSelection({ all: false, keys: new Set(), ranges: [{ end: { field: 'category', rowKey: 4 }, start: { field: 'name', rowKey: 2 } }] });
        expect(countSelectedCells(engine, engine.getSelection().ranges)).toBe(4);
    });

    it('Ctrl A in range mode selects every cell as one range', () => {
        const engine = grid({ selectionUnit: 'range' });
        engine.focusCell(2, 'name');
        engine.handleKey({ altKey: false, ctrlKey: true, key: 'a', metaKey: false, shiftKey: false });
        expect(engine.getSelection().ranges).toEqual([{ end: { field: 'vendor.name', rowKey: 10 }, start: { field: 'id', rowKey: 1 } }]);
    });

    it('Ctrl Space selects the column of the active cell, with Shift from the anchor column', () => {
        const engine = grid({ selectionUnit: 'range' });
        engine.selectFromClick(2, 'name');
        engine.focusCell(2, 'name');
        engine.handleKey({ altKey: false, ctrlKey: true, key: ' ', metaKey: false, shiftKey: false });
        expect(engine.getSelection().ranges).toEqual([{ end: { field: 'name', rowKey: 10 }, start: { field: 'name', rowKey: 1 } }]);
        engine.focusCell(2, 'price');
        engine.handleKey({ altKey: false, ctrlKey: true, key: ' ', metaKey: false, shiftKey: true });
        expect(engine.getSelection().ranges).toEqual([{ end: { field: 'price', rowKey: 10 }, start: { field: 'name', rowKey: 1 } }]);
    });
});

describe('selection keys', () => {
    const key = (k: string, extra: object = {}) => ({ altKey: false, ctrlKey: false, key: k, metaKey: false, shiftKey: false, ...extra });

    it('Space toggles the active row', () => {
        const engine = grid();
        engine.focusCell(3, 'name');
        expect(engine.handleKey(key(' '))).toMatchObject({ handled: true, selectionChanged: true });
        expect(engine.isSelected(3)).toBe(true);
        engine.handleKey(key(' '));
        expect(engine.isSelected(3)).toBe(false);
    });

    it('Space does nothing without selectionMode', () => {
        const engine = grid({ selectionMode: null });
        engine.focusCell(3, 'name');
        expect(engine.handleKey(key(' ')).handled).toBe(false);
    });

    it('Shift with an arrow extends the selection from the row where it started', () => {
        const engine = grid();
        engine.focusCell(3, 'name');
        engine.handleKey(key('ArrowDown', { shiftKey: true }));
        engine.handleKey(key('ArrowDown', { shiftKey: true }));
        expect([...engine.getSelection().keys].sort()).toEqual([3, 4, 5]);
        engine.handleKey(key('ArrowUp', { shiftKey: true }));
        expect([...engine.getSelection().keys].sort()).toEqual([3, 4]);
    });

    it('Shift with an arrow in cell mode extends a range', () => {
        const engine = grid({ selectionUnit: 'range' });
        engine.selectFromClick(3, 'name');
        engine.focusCell(3, 'name');
        engine.handleKey(key('ArrowRight', { shiftKey: true }));
        engine.handleKey(key('ArrowDown', { shiftKey: true }));
        expect(engine.getSelection().ranges).toEqual([{ end: { field: 'category', rowKey: 4 }, start: { field: 'name', rowKey: 3 } }]);
    });

    it('announces the count of selected rows after 250 ms of quiet, and Selection cleared', () => {
        vi.useFakeTimers();
        try {
            const engine = grid();
            engine.selectFromClick(1, 'id');
            engine.selectFromClick(2, 'id');
            vi.advanceTimersByTime(249);
            expect(engine.drainAnnouncements()).toEqual([]);
            vi.advanceTimersByTime(2);
            expect(engine.drainAnnouncements().map((a) => a.text)).toEqual(['2 selected']);
            engine.clearSelection();
            vi.advanceTimersByTime(300);
            expect(engine.drainAnnouncements().map((a) => a.text)).toEqual(['Selection cleared']);
        } finally {
            vi.useRealTimers();
        }
    });

    it('announces cells for a range selection', () => {
        vi.useFakeTimers();
        try {
            const engine = grid({ selectionUnit: 'range' });
            engine.selectFromClick(1, 'name');
            engine.extendSelectionTo(2, 'category');
            vi.advanceTimersByTime(300);
            expect(engine.drainAnnouncements().map((a) => a.text)).toEqual(['4 selected']);
        } finally {
            vi.useRealTimers();
        }
    });
});

describe('keys in the data of a selection', () => {
    it('keys of strings work as rows keys', () => {
        const engine = createDataGridEngine({ data: [{ id: 'a' }, { id: 'b' }], dataKey: 'id', selectionMode: 'multiple' });
        engine.registerColumn({ field: 'id' });
        engine.selectFromClick('b', 'id');
        expect(keysOf(engine)).toEqual(['a', 'b']);
        expect(engine.isSelected('b')).toBe(true);
    });
});
