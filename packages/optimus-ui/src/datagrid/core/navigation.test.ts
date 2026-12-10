import { describe, expect, it, vi } from 'vitest';
import { createDataGridEngine } from './engine';
import { frozenPlugin } from './frozen';
import { clampPosition, firstTabStop, isHeaderRow, isMovementKey, moveBy, navigate, tabIndexOf, type DataGridNavMetrics } from './navigation';
import { paginationPlugin } from './pagination';
import { makeEngine, makeProducts, type Product } from './testing';

const key = (k: string, extra: Partial<{ ctrlKey: boolean; metaKey: boolean; shiftKey: boolean; altKey: boolean }> = {}) => ({ altKey: false, ctrlKey: false, key: k, metaKey: false, shiftKey: false, ...extra });
const metrics: DataGridNavMetrics = { colCount: 5, headerRows: 1, pageRows: 10, rowCount: 100 };
const at = (row: number, col: number) => ({ col, row });

describe('navigate (pure)', () => {
    it('arrows move one cell and stop at the edges, never wrapping', () => {
        expect(navigate(at(2, 2), key('ArrowDown'), metrics)).toEqual({ kind: 'move', position: at(3, 2) });
        expect(navigate(at(2, 2), key('ArrowUp'), metrics)).toEqual({ kind: 'move', position: at(1, 2) });
        expect(navigate(at(2, 2), key('ArrowRight'), metrics)).toEqual({ kind: 'move', position: at(2, 3) });
        expect(navigate(at(2, 2), key('ArrowLeft'), metrics)).toEqual({ kind: 'move', position: at(2, 1) });
        expect(navigate(at(99, 4), key('ArrowDown'), metrics)).toEqual({ kind: 'move', position: at(99, 4) });
        expect(navigate(at(99, 4), key('ArrowRight'), metrics)).toEqual({ kind: 'move', position: at(99, 4) });
        expect(navigate(at(-1, 0), key('ArrowUp'), metrics)).toEqual({ kind: 'move', position: at(-1, 0) });
        expect(navigate(at(0, 0), key('ArrowLeft'), metrics)).toEqual({ kind: 'move', position: at(0, 0) });
    });

    it('the up arrow goes from the first body row to the header row, and through the group header rows above it', () => {
        const grouped = { ...metrics, headerRows: 3 };
        expect(navigate(at(0, 1), key('ArrowUp'), grouped).kind).toBe('move');
        expect(navigate(at(0, 1), key('ArrowUp'), grouped)).toEqual({ kind: 'move', position: at(-1, 1) });
        expect(navigate(at(-1, 1), key('ArrowUp'), grouped)).toEqual({ kind: 'move', position: at(-2, 1) });
        expect(navigate(at(-3, 1), key('ArrowUp'), grouped)).toEqual({ kind: 'move', position: at(-3, 1) });
        expect(navigate(at(-1, 1), key('ArrowDown'), grouped)).toEqual({ kind: 'move', position: at(0, 1) });
    });

    it('Home and End go to the first and last cell of the row', () => {
        expect(navigate(at(5, 3), key('Home'), metrics)).toEqual({ kind: 'move', position: at(5, 0) });
        expect(navigate(at(5, 1), key('End'), metrics)).toEqual({ kind: 'move', position: at(5, 4) });
    });

    it('Ctrl or Cmd with Home goes to the first header cell and with End to the last cell of the last row', () => {
        expect(navigate(at(50, 3), key('Home', { ctrlKey: true }), metrics)).toEqual({ kind: 'move', position: at(-1, 0) });
        expect(navigate(at(50, 3), key('End', { metaKey: true }), metrics)).toEqual({ kind: 'move', position: at(99, 4) });
    });

    it('Page Up and Page Down move by the rows that fit', () => {
        expect(navigate(at(30, 2), key('PageDown'), metrics)).toEqual({ kind: 'move', position: at(40, 2) });
        expect(navigate(at(30, 2), key('PageUp'), metrics)).toEqual({ kind: 'move', position: at(20, 2) });
        expect(navigate(at(95, 2), key('PageDown'), metrics)).toEqual({ kind: 'move', position: at(99, 2) });
        expect(navigate(at(3, 2), key('PageUp'), metrics)).toEqual({ kind: 'move', position: at(0, 2) });
        expect(navigate(at(-1, 2), key('PageDown'), metrics)).toEqual({ kind: 'move', position: at(9, 2) });
        expect(navigate(at(-1, 2), key('PageUp'), metrics)).toEqual({ kind: 'move', position: at(-1, 2) });
    });

    it('a right to left grid flips the arrows', () => {
        const rtl = { ...metrics, rtl: true };
        expect(navigate(at(0, 2), key('ArrowLeft'), rtl)).toEqual({ kind: 'move', position: at(0, 3) });
        expect(navigate(at(0, 2), key('ArrowRight'), rtl)).toEqual({ kind: 'move', position: at(0, 1) });
    });

    it('Tab is left to the browser unless tabNavigation is cell, which walks the cells in reading order', () => {
        expect(navigate(at(0, 0), key('Tab'), metrics)).toEqual({ kind: 'none' });
        const cell = { ...metrics, tabNavigation: 'cell' as const };
        expect(navigate(at(0, 0), key('Tab'), cell)).toEqual({ kind: 'move', position: at(0, 1) });
        expect(navigate(at(0, 4), key('Tab'), cell)).toEqual({ kind: 'move', position: at(1, 0) });
        expect(navigate(at(1, 0), key('Tab', { shiftKey: true }), cell)).toEqual({ kind: 'move', position: at(0, 4) });
        expect(navigate(at(99, 4), key('Tab'), cell)).toEqual({ kind: 'leave' });
        expect(navigate(at(-1, 0), key('Tab', { shiftKey: true }), cell)).toEqual({ kind: 'leave' });
        expect(navigate(at(0, 0), key('Tab', { ctrlKey: true }), cell)).toEqual({ kind: 'none' });
    });

    it('other keys and Alt chords are not movement', () => {
        expect(navigate(at(0, 0), key('a'), metrics)).toEqual({ kind: 'none' });
        expect(navigate(at(0, 0), key('ArrowRight', { altKey: true }), metrics)).toEqual({ kind: 'none' });
        expect(isMovementKey(key('PageUp'))).toBe(true);
        expect(isMovementKey(key('ArrowDown', { altKey: true }))).toBe(false);
        expect(isMovementKey(key('x'))).toBe(false);
    });

    it('a body with no rows keeps the cell in the header', () => {
        const empty = { ...metrics, rowCount: 0 };
        expect(navigate(at(-1, 1), key('ArrowDown'), empty)).toEqual({ kind: 'move', position: at(-1, 1) });
        expect(navigate(at(-1, 1), key('End', { ctrlKey: true }), empty)).toEqual({ kind: 'move', position: at(-1, 4) });
    });

    it('moveBy and clampPosition keep a position inside the grid', () => {
        expect(moveBy(at(2, 2), 3, -1, metrics)).toEqual(at(5, 1));
        expect(moveBy(at(2, 2), -50, 50, metrics)).toEqual(at(-1, 4));
        expect(clampPosition(at(500, 500), metrics)).toEqual(at(99, 4));
        expect(firstTabStop({ ...metrics, headerRows: 2 })).toEqual(at(-2, 0));
        expect(tabIndexOf(at(1, 1), at(1, 1))).toBe(0);
        expect(tabIndexOf(at(1, 2), at(1, 1))).toBe(-1);
        expect(isHeaderRow(-1)).toBe(true);
        expect(isHeaderRow(0)).toBe(false);
    });
});

describe('the active cell in the engine', () => {
    function grid(extra: Record<string, unknown> = {}, count = 30) {
        const engine = makeEngine({ rowHeight: 40, ...extra } as never, count);
        engine.setViewport({ height: 440, width: 1000 });
        return engine;
    }

    it('there is one tab stop: the first header cell until a cell is active, then the active cell', () => {
        const engine = grid();
        expect(engine.getTabStop()).toEqual({ field: 'id', row: -1 });
        engine.focusCell(5, 'price');
        expect(engine.getTabStop()).toEqual({ field: 'price', row: 4 });
        expect(engine.getActiveCell()).toEqual({ field: 'price', key: 5 });
    });

    it('focusCell makes the cell active and emits activeCellChange; null for a row or field that does not exist', () => {
        const engine = grid();
        const seen: unknown[] = [];
        engine.events.on('activeCellChange', (c) => seen.push(c));
        expect(engine.focusCell(3, 'name')).toEqual({ field: 'name', row: 2 });
        engine.focusCell(3, 'name');
        expect(seen).toEqual([{ field: 'name', key: 3 }]);
        expect(engine.focusCell(999, 'name')).toBeNull();
        expect(engine.focusCell(3, 'nope')).toBeNull();
        expect(engine.getActiveCell()).toEqual({ field: 'name', key: 3 });
    });

    it('the active cell is held by the key of its row, so a sort does not lose it', () => {
        const engine = grid();
        engine.focusCell(3, 'name');
        engine.setSort([{ field: 'id', order: -1 }]);
        expect(engine.getActiveCell()).toEqual({ field: 'name', key: 3 });
        expect(engine.getFocusPosition()).toEqual({ field: 'name', row: 27 });
        engine.setFilters({ id: { value: 5, matchMode: 'lt' } });
        expect(engine.getActiveCell()).toEqual({ field: 'name', key: 3 });
        engine.setFilters({ id: { value: 3, matchMode: 'gt' } });
        expect(engine.getActiveCell()).toBeNull();
    });

    it('a header cell gives null as the active cell', () => {
        const engine = grid();
        engine.focusHeaderCell('price');
        expect(engine.getActiveCell()).toBeNull();
        expect(engine.getFocusPosition()).toEqual({ field: 'price', row: -1 });
        expect(engine.focusHeaderCell('nope')).toBeNull();
    });

    it('moveActiveCell moves by rows and columns and stops at the edges', () => {
        const engine = grid();
        engine.focusCell(3, 'name');
        expect(engine.moveActiveCell(2, 1)).toEqual({ field: 'category', row: 4 });
        expect(engine.moveActiveCell(-100, -100)).toEqual({ field: 'id', row: -1 });
        expect(engine.moveActiveCell(1000, 0)).toEqual({ field: 'id', row: 29 });
    });

    it('moveActiveCell from nothing starts at the first body cell', () => {
        const engine = grid();
        expect(engine.moveActiveCell(0, 0)).toEqual({ field: 'id', row: 0 });
    });

    it('handleKey moves with the arrows, Home, End and Ctrl Home / Ctrl End', () => {
        const engine = grid();
        engine.focusCell(3, 'name');
        expect(engine.handleKey(key('ArrowDown'))).toMatchObject({ handled: true, moved: { field: 'name', row: 3 } });
        expect(engine.handleKey(key('ArrowRight'))).toMatchObject({ moved: { field: 'category', row: 3 } });
        engine.handleKey(key('End'));
        expect(engine.getActiveCell()).toEqual({ field: 'vendor.name', key: 4 });
        engine.handleKey(key('Home'));
        expect(engine.getActiveCell()?.field).toBe('id');
        engine.handleKey(key('End', { ctrlKey: true }));
        expect(engine.getActiveCell()).toEqual({ field: 'vendor.name', key: 30 });
        engine.handleKey(key('Home', { metaKey: true }));
        expect(engine.getFocusPosition()).toEqual({ field: 'id', row: -1 });
    });

    it('Page Down moves by the rows that fit the viewport', () => {
        const engine = grid();
        engine.focusCell(1, 'id');
        engine.handleKey(key('PageDown'));
        expect(engine.getFocusPosition()?.row).toBe(9);
        engine.handleKey(key('PageUp'));
        expect(engine.getFocusPosition()?.row).toBe(0);
    });

    it('from a header cell the down arrow enters the body', () => {
        const engine = grid();
        engine.focusHeaderCell('name');
        engine.handleKey(key('ArrowDown'));
        expect(engine.getActiveCell()).toEqual({ field: 'name', key: 1 });
    });

    it('Tab is not handled in grid mode and walks cells in cell mode', () => {
        const engine = grid();
        engine.focusCell(1, 'id');
        expect(engine.handleKey(key('Tab')).handled).toBe(false);
        const cell = grid({ tabNavigation: 'cell' });
        cell.focusCell(1, 'id');
        expect(cell.handleKey(key('Tab'))).toMatchObject({ handled: true, moved: { field: 'name', row: 0 } });
        cell.handleKey(key('End', { ctrlKey: true }));
        expect(cell.handleKey(key('Tab')).handled).toBe(false);
    });

    it('a hidden column is skipped by the arrows', () => {
        const engine = grid();
        engine.columns.setHidden('category', true);
        engine.focusCell(1, 'name');
        engine.handleKey(key('ArrowRight'));
        expect(engine.getActiveCell()?.field).toBe('price');
    });

    it('right to left flips the arrows', () => {
        const engine = grid({ rtl: true });
        engine.focusCell(1, 'name');
        engine.handleKey(key('ArrowLeft'));
        expect(engine.getActiveCell()?.field).toBe('category');
    });

    it('stays inside the page of a paginated grid and focusCell turns to the page of the row', () => {
        const engine = grid({ plugins: [paginationPlugin({ paginator: true, rows: 5 })] });
        engine.focusCell(5, 'name');
        engine.handleKey(key('ArrowDown'));
        expect(engine.getActiveCell()?.key).toBe(5);
        expect(engine.focusCell(12, 'name')).toEqual({ field: 'name', row: 1 });
        expect(engine.use('pagination')!.getState().page).toBe(2);
        engine.handleKey(key('End', { ctrlKey: true }));
        expect(engine.getActiveCell()?.key).toBe(15);
    });

    it('frozen rows are rows of the keyboard too, first and last', () => {
        const rows = makeProducts(10);
        const engine = createDataGridEngine<Product>({ data: rows, dataKey: 'id', plugins: [frozenPlugin()], frozenValue: [rows[7]!], frozenBottomValue: [rows[2]!] });
        engine.registerColumn({ field: 'id' });
        engine.ready();
        engine.focusHeaderCell('id');
        engine.handleKey(key('ArrowDown'));
        expect(engine.getActiveCell()?.key).toBe(8);
        engine.handleKey(key('End', { ctrlKey: true }));
        expect(engine.getActiveCell()?.key).toBe(3);
    });

    it('an unhandled key leaves the key to the browser', () => {
        const engine = grid();
        engine.focusCell(1, 'id');
        expect(engine.handleKey(key('q')).handled).toBe(false);
        expect(engine.handleKey(key('ArrowRight', { altKey: true })).handled).toBe(false);
    });

    it('a grid with no columns handles nothing', () => {
        const engine = createDataGridEngine({ data: makeProducts(2) });
        expect(engine.handleKey(key('ArrowDown')).handled).toBe(false);
        expect(engine.moveActiveCell(1, 1)).toBeNull();
        expect(engine.getTabStop()).toBeNull();
    });

    it('one tab stop: only the cell at the tab stop has tabindex 0', () => {
        const engine = grid();
        engine.focusCell(2, 'name');
        const stop = engine.getTabStop()!;
        expect(tabIndexOf({ col: engine.columns.visible().indexOf(stop.field), row: stop.row }, { col: 1, row: 1 })).toBe(0);
    });
});

describe('announcements', () => {
    it('are not announced before the grid is ready or after it is destroyed', () => {
        const engine = createDataGridEngine({ data: makeProducts(2) });
        engine.announce('early');
        expect(engine.drainAnnouncements()).toEqual([]);
        engine.ready();
        engine.announce('hello');
        expect(engine.drainAnnouncements().map((a) => a.text)).toEqual(['hello']);
        engine.destroy();
        engine.announce('late');
        expect(engine.drainAnnouncements()).toEqual([]);
    });

    it('marks a message equal to the last one as repeated, so the region says it twice', () => {
        const engine = makeEngine({}, 2);
        engine.announce('same');
        engine.announce('same');
        engine.announce('other');
        expect(engine.drainAnnouncements().map((a) => [a.text, a.repeated])).toEqual([
            ['same', false],
            ['same', true],
            ['other', false]
        ]);
    });

    it('emits announcement events and supports an assertive alert', () => {
        const engine = makeEngine({}, 2);
        const seen = vi.fn();
        engine.events.on('announcement', seen);
        engine.announce('Enter a number', 'assertive');
        expect(seen).toHaveBeenCalledWith(expect.objectContaining({ politeness: 'assertive', text: 'Enter a number' }));
    });

    it('ready emits ready once', () => {
        const engine = createDataGridEngine({});
        const seen = vi.fn();
        engine.events.on('ready', seen);
        engine.ready();
        engine.ready();
        expect(seen).toHaveBeenCalledTimes(1);
    });
});
