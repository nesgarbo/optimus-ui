import { describe, expect, it, vi } from 'vitest';
import type { DataGridEngineOptions } from '@openng/optimus-ui/types/datagrid';
import { DEFAULT_DETAIL_HEIGHT, detailPlugin } from './detail';
import { createDataGridEngine, type DataGridEngine } from './engine';
import { frozenPlugin } from './frozen';
import { paginationPlugin } from './pagination';
import { selectionPlugin } from './selection';
import { makeProducts, type Product } from './testing';
import { rowIdKind, rowIdPayload, ROW_ID_DETAIL } from './row-structure';

const key = (k: string, extra: Partial<{ altKey: boolean; ctrlKey: boolean }> = {}) => ({ altKey: false, ctrlKey: false, key: k, metaKey: false, shiftKey: false, ...extra });

function grid(options: DataGridEngineOptions<Product> = {}, count = 6): DataGridEngine {
    const engine = createDataGridEngine<Product>({ data: makeProducts(count), dataKey: 'id', plugins: [detailPlugin()], ...options });
    engine.registerColumn({ field: 'id', width: 60 } as never, 0);
    engine.registerColumn({ field: 'name', width: 120 } as never, 1);
    engine.ready();
    return engine;
}

/** The view as keys, with `~key` for the panel of a row. */
function shape(engine: DataGridEngine): string[] {
    return Array.from({ length: engine.getRowCount() }, (_, i) => (engine.getRowKind(i) === 'detail' ? `~${String(engine.getOwnerKey(i))}` : String(engine.getKey(i))));
}

describe('detailPlugin: the view', () => {
    it('a closed panel adds no row', () => {
        const engine = grid();
        expect(engine.getRowCount()).toBe(6);
        expect(engine.getDetailRows()).toEqual([]);
        expect(engine.detailOpen(2)).toBe(false);
    });

    it('an open panel is a row under the row it belongs to', () => {
        const engine = grid();
        engine.setOptions({ expandedRows: [2, 4] });
        expect(shape(engine)).toEqual(['1', '2', '~2', '3', '4', '~4', '5', '6']);
        expect(engine.getDetailRows()).toEqual([2, 5]);
        expect(engine.detailOpen(2)).toBe(true);
    });

    it('a panel row answers the kind detail, the id of its row and the key and item of its row', () => {
        const engine = grid({ expandedRows: [2] });
        expect(engine.getRowKind(2)).toBe('detail');
        expect(rowIdKind(engine.getRowId(2))).toBe(ROW_ID_DETAIL);
        expect(rowIdPayload(engine.getRowId(2))).toBe(1);
        expect(engine.getKey(2)).toBe('\u0001detail:2');
        expect(engine.getOwnerKey(2)).toBe(2);
        expect(engine.getOwnerKey(1)).toBe(2);
        expect(engine.getViewIndexOfKey('\u0001detail:2')).toBe(2);
        expect((engine.getItem(2) as Product).id).toBe(2);
        expect(engine.getSourceRow(2)).toBe(-1);
    });

    it('a panel has no value of its own', () => {
        const engine = grid({ expandedRows: [2] });
        expect(engine.getValue(2, 'name')).toBeUndefined();
        expect(engine.getFormatted(2, 'name')).toBe('');
    });

    it('rows and panels have depths, so the grid is a treegrid', () => {
        const engine = grid({ expandedRows: [2] });
        expect(Array.from(engine.getRowIndex().depths ?? [])).toEqual([0, 0, 1, 0, 0, 0, 0]);
    });

    it('rows and panels report their structure', () => {
        const engine = grid({ expandedRows: [2] });
        expect(engine.getRowStructure(0)).toEqual({ expanded: false, kind: 'data', level: 1, posInSet: 1, setSize: 6 });
        expect(engine.getRowStructure(1)).toEqual({ expanded: true, kind: 'data', level: 1, posInSet: 2, setSize: 6 });
        expect(engine.getRowStructure(2)).toEqual({ expanded: null, kind: 'detail', level: 2, posInSet: 1, setSize: 1 });
        expect(engine.getRowStructure(3)).toMatchObject({ posInSet: 3 });
    });

    it('the parent of a panel is its row', () => {
        const engine = grid({ expandedRows: [2] });
        expect(engine.getParentRow(2)).toBe(1);
        expect(engine.getParentRow(1)).toBe(-1);
    });

    it('panels do not change the data row count', () => {
        const engine = grid({ expandedRows: [2, 3] });
        expect(engine.getRowCount()).toBe(8);
        expect(engine.getDataRowCount()).toBe(6);
        expect(Array.from(engine.viewRows()).length).toBe(6);
    });

    it('finds a row by its key past the panels above it', () => {
        const engine = grid({ expandedRows: [1, 2] });
        expect(engine.getViewIndexOfKey(3)).toBe(4);
        expect(engine.getViewIndexOfRow(2)).toBe(4);
    });

    it('row numbers count the rows and not the panels', () => {
        const engine = grid({ expandedRows: [1, 2] });
        expect(engine.getRowPosition(0)).toBe(1);
        expect(engine.getRowPosition(1)).toBeNull();
        expect(engine.getRowPosition(4)).toBe(3);
    });

    it('a key whose row is not in the data opens nothing', () => {
        const engine = grid({ expandedRows: [999] });
        expect(engine.getRowCount()).toBe(6);
        expect(engine.getDetailRows()).toEqual([]);
    });

    it('a panel follows its row when the sort changes', () => {
        const engine = grid({ expandedRows: [1] });
        engine.setSort([{ field: 'id', order: -1 }]);
        expect(shape(engine)).toEqual(['6', '5', '4', '3', '2', '1', '~1']);
    });

    it('a filter that removes the row removes its panel', () => {
        const engine = grid({ expandedRows: [1, 2] });
        engine.setFilters({ id: { matchMode: 'equals', value: 2 } });
        expect(shape(engine)).toEqual(['2', '~2']);
    });

    it('panels open inside the page and do not count toward its rows', () => {
        const engine = grid({ expandedRows: [1], plugins: [detailPlugin(), paginationPlugin({ paginator: true, rows: 3 })] });
        expect(shape(engine)).toEqual(['1', '~1', '2', '3']);
        expect(engine.use('pagination')?.getState().totalRecords).toBe(6);
        engine.setPage(1);
        expect(shape(engine)).toEqual(['4', '5', '6']);
    });

    it('a frozen row has no panel of its own', () => {
        const engine = grid({ expandedRows: [2], frozenValue: [makeProducts(6)[1] as Product], plugins: [detailPlugin(), frozenPlugin()] });
        expect(shape(engine)).toEqual(['2', '1', '2', '~2', '3', '4', '5', '6']);
        expect(engine.getRowStructure(0)).toBeNull();
    });
});

describe('detailPlugin: opening and closing', () => {
    it('toggleRow opens and closes the panel of the row at a view index', () => {
        const engine = grid();
        expect(engine.toggleRow(1)).toBe(true);
        expect(engine.detailOpen(2)).toBe(true);
        expect(engine.toggleRow(1)).toBe(true);
        expect(engine.detailOpen(2)).toBe(false);
    });

    it('setRowExpanded says whether anything changed', () => {
        const engine = grid();
        expect(engine.setRowExpanded(0, false)).toBe(false);
        expect(engine.setRowExpanded(0, true)).toBe(true);
        expect(engine.setRowExpanded(0, true)).toBe(false);
    });

    it('toggleRow on a panel does nothing', () => {
        const engine = grid({ expandedRows: [1] });
        expect(engine.toggleRow(1)).toBe(false);
    });

    it('the api opens by view index, by key and reports whether a key is open', () => {
        const engine = grid();
        const api = engine.use('detail');
        expect(api?.setOpen(0, true)).toBe(true);
        expect(api?.isOpen(1)).toBe(true);
        expect(api?.toggle(0)).toBe(true);
        expect(api?.isOpen(1)).toBe(false);
        expect(api?.setKeyOpen(3, true)).toBe(true);
        expect(api?.setKeyOpen(3, true)).toBe(false);
        expect(api?.getExpandedKeys()).toEqual([3]);
        expect(api?.setOpen(99, true)).toBe(false);
        expect(api?.toggle(99)).toBe(false);
    });

    it('expandedRows is the model: it sets the open panels and is read back', () => {
        const engine = grid();
        engine.setOptions({ expandedRows: [1, 3] });
        expect(engine.use('detail')?.getExpandedKeys()).toEqual([1, 3]);
        engine.setOptions({ expandedRows: [] });
        expect(engine.getRowCount()).toBe(6);
    });

    it('defaultExpandedRows sets the panels that start open, and expandedRows wins', () => {
        expect(grid({ defaultExpandedRows: [2] }).getRowCount()).toBe(7);
        expect(grid({ defaultExpandedRows: [2], expandedRows: [1, 3] }).getRowCount()).toBe(8);
    });

    it('keys are normalized: 5 and 5n are one key', () => {
        const engine = grid();
        engine.use('detail')?.setExpandedKeys([2, 2n]);
        expect(engine.use('detail')?.getExpandedKeys()).toEqual([2]);
        expect(engine.use('detail')?.isOpen(2n)).toBe(true);
    });

    it('emits rowExpand and rowCollapse with the row, its place and the target detail', () => {
        const engine = grid();
        const expand = vi.fn();
        const collapse = vi.fn();
        engine.events.on('rowExpand', expand);
        engine.events.on('rowCollapse', collapse);
        engine.toggleRow(1);
        expect(expand).toHaveBeenCalledWith({ data: makeProducts(6)[1], index: 1, key: 2, target: 'detail' });
        engine.toggleRow(1);
        expect(collapse).toHaveBeenCalledWith({ data: makeProducts(6)[1], index: 1, key: 2, target: 'detail' });
    });

    it('emits expandedRowsChange with the keys, also for a model set from outside', () => {
        const engine = grid();
        const heard = vi.fn();
        engine.events.on('expandedRowsChange', heard);
        engine.toggleRow(0);
        expect(heard).toHaveBeenLastCalledWith([1]);
        engine.use('detail')?.setExpandedKeys([4, 5]);
        expect(heard).toHaveBeenLastCalledWith([4, 5]);
        engine.use('detail')?.setExpandedKeys([4, 5]);
        expect(heard).toHaveBeenCalledTimes(2);
    });

    it('an open panel stays open when the data is replaced and its row is still there', () => {
        const engine = grid({ expandedRows: [2] });
        engine.setData(makeProducts(6).map((p) => ({ ...p, name: 'x' })));
        expect(shape(engine)).toContain('~2');
    });

    it('a panel of a row that left the data goes and comes back with the row', () => {
        const engine = grid({ expandedRows: [2] });
        engine.setData(makeProducts(6).filter((p) => p.id !== 2));
        expect(shape(engine)).not.toContain('~2');
        engine.setData(makeProducts(6));
        expect(shape(engine)).toContain('~2');
    });

    it('the commands detail.toggle and detail.set', () => {
        const engine = grid();
        expect(engine.executeCommand('detail.toggle', { key: 3 })).toBe(true);
        expect(engine.detailOpen(3)).toBe(true);
        expect(engine.executeCommand('detail.set', { key: 3, open: false })).toBe(true);
        expect(engine.detailOpen(3)).toBe(false);
        expect(engine.executeCommand('detail.toggle', { key: 999 })).toBe(false);
        expect(engine.executeCommand('detail.set', { key: 3, open: 'yes' })).toBe(false);
        expect(engine.executeCommand('detail.set', { open: true })).toBe(false);
    });

    it('detail.toggle takes the active row when no key is given', () => {
        const engine = grid();
        engine.focusCell(2, 'id');
        expect(engine.executeCommand('detail.toggle')).toBe(true);
        expect(engine.detailOpen(2)).toBe(true);
    });

    it('announces when asked to', () => {
        const engine = grid();
        engine.drainAnnouncements();
        engine.toggleRow(0, 'detail', true);
        expect(engine.drainAnnouncements().map((a) => a.text)).toEqual(['1 expanded']);
    });

    it('saves and restores the open panels', () => {
        const engine = grid({ expandedRows: [2, 4] });
        const saved = engine.getState(['plugins']);
        expect(saved.plugins?.['detail']).toEqual({ keys: [2, 4] });
        const other = grid();
        other.applyState(saved);
        expect(other.getRowCount()).toBe(8);
    });

    it('expandedRows without the plugin logs once', () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        createDataGridEngine({ expandedRows: [1] });
        expect(spy).toHaveBeenCalledTimes(1);
        expect(String(spy.mock.calls[0]?.[0])).toContain('detailPlugin()');
        expect(createDataGridEngine({}).detailOpen(1)).toBe(false);
    });
});

describe('detailPlugin: keys', () => {
    it('Alt with Right opens the panel of the row and Alt with Left closes it', () => {
        const engine = grid();
        engine.focusCell(2, 'name');
        expect(engine.handleKey(key('ArrowRight', { altKey: true })).handled).toBe(true);
        expect(engine.detailOpen(2)).toBe(true);
        expect(engine.handleKey(key('ArrowLeft', { altKey: true })).handled).toBe(true);
        expect(engine.detailOpen(2)).toBe(false);
    });

    it('Down goes from the row onto the panel and Left from the panel back to its row', () => {
        const engine = grid({ expandedRows: [2] });
        engine.focusCell(2, 'name');
        engine.handleKey(key('ArrowDown'));
        expect(engine.getFocusPosition()?.row).toBe(2);
        expect(engine.getRowKind(2)).toBe('detail');
        expect(engine.handleKey(key('ArrowLeft')).handled).toBe(true);
        expect(engine.getFocusPosition()?.row).toBe(1);
    });

    it('Alt with Right on a grid with no detail plugin is left alone', () => {
        const engine = createDataGridEngine<Product>({ data: makeProducts(3), dataKey: 'id' });
        engine.registerColumn({ field: 'id' } as never, 0);
        engine.ready();
        engine.focusCell(1, 'id');
        expect(engine.handleKey(key('ArrowRight', { altKey: true })).handled).toBe(false);
    });

    it('a click on a panel selects nothing', () => {
        const engine = grid({ expandedRows: [2], plugins: [detailPlugin(), selectionPlugin()], selectionMode: 'multiple' });
        expect(engine.selectFromClick(engine.getKey(2), 'name', {})).toBe(false);
        expect(engine.getSelection().keys.size).toBe(0);
    });

    it('a Shift range over a panel selects the rows only', () => {
        const engine = grid({ expandedRows: [2], plugins: [detailPlugin(), selectionPlugin()], selectionMode: 'multiple' });
        engine.selectFromClick(1, 'name', {});
        engine.selectFromClick(3, 'name', { shiftKey: true });
        expect(Array.from(engine.getSelection().keys).sort()).toEqual([1, 2, 3]);
    });
});

describe('detailPlugin: height', () => {
    it('assumes 160 px for a panel until it is measured', () => {
        expect(DEFAULT_DETAIL_HEIGHT).toBe(160);
        const engine = grid({ expandedRows: [2], rowHeight: 40 });
        expect(engine.use('detail')?.getDetailHeight()).toBe(160);
        expect(engine.getRowLayout().totalHeight).toBe(6 * 40 + 160);
    });

    it('detailHeight is the first guess', () => {
        const engine = grid({ detailHeight: 96, expandedRows: [2], rowHeight: 40 });
        expect(engine.getRowLayout().totalHeight).toBe(6 * 40 + 96);
        engine.setOptions({ detailHeight: 200 });
        expect(engine.getRowLayout().totalHeight).toBe(6 * 40 + 200);
        engine.use('detail')?.setDetailHeight(undefined);
        expect(engine.use('detail')?.getDetailHeight()).toBe(160);
    });

    it('a panel takes the height of its content once it is measured', () => {
        const engine = grid({ expandedRows: [2], rowHeight: 40 });
        engine.setMeasuredRowHeight(2, 75);
        expect(engine.getRowLayout().totalHeight).toBe(6 * 40 + 75);
    });

    it('a measured panel keeps its height while others open', () => {
        const engine = grid({ expandedRows: [2], rowHeight: 40 });
        engine.setMeasuredRowHeight(2, 75);
        engine.use('detail')?.setExpandedKeys([2, 4]);
        // The second panel is still the first guess.
        expect(engine.getRowLayout().totalHeight).toBe(6 * 40 + 75 + 160);
    });

    it('rows of a grid with panels keep their own height', () => {
        const engine = grid({ expandedRows: [2], rowHeight: 40 });
        engine.setMeasuredRowHeight(2, 75);
        const layout = engine.getRowLayout();
        expect(layout.offsetOf(2)).toBe(80);
        expect(layout.heightOf(2)).toBe(75);
        expect(layout.heightOf(3)).toBe(40);
        expect(layout.offsetOf(3)).toBe(155);
    });

    it('a row height function does not see the panels', () => {
        const rowHeight = vi.fn((item: unknown) => ((item as Product).id === 1 ? 60 : 40));
        const engine = grid({ expandedRows: [2], rowHeight: rowHeight as never });
        expect(engine.getRowLayout().totalHeight).toBe(60 + 40 * 5 + 160);
        expect(rowHeight.mock.calls.every(([item]) => item !== undefined)).toBe(true);
    });

    it('a panel measured in an auto height grid keeps its own measure', () => {
        const engine = grid({ expandedRows: [2], rowHeight: 'auto' });
        engine.setMeasuredRowHeight(0, 50);
        engine.setMeasuredRowHeight(2, 90);
        expect(engine.getRowLayout().heightOf(2)).toBe(90);
        expect(engine.getRowLayout().heightOf(0)).toBe(50);
    });

    it('detailHeight below 1 is ignored', () => {
        const engine = grid({ expandedRows: [2], rowHeight: 40 });
        engine.use('detail')?.setDetailHeight(0);
        expect(engine.use('detail')?.getDetailHeight()).toBe(160);
    });

    it('the window covers the panel as a row', () => {
        const engine = grid({ expandedRows: [1], rowHeight: 40 });
        engine.setViewport({ height: 200, scrollTop: 0, width: 400 });
        const window = engine.getWindow();
        expect(window.rowStart).toBe(0);
        expect(window.scrollHeight).toBe(6 * 40 + 160);
    });
});
