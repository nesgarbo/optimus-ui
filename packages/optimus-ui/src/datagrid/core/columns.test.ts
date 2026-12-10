import { describe, expect, it, vi } from 'vitest';
import { DataGridColumns, defineColumns, DEFAULT_COLUMN_WIDTH, fitColumnWidths, groupOfFrozen, layoutColumns } from './columns';
import { columnReorderPlugin, columnResizePlugin, columnVisibilityPlugin } from './column-plugins';
import { createDataGridEngine } from './engine';
import type { DataGridColumnDef } from '@openng/optimus-ui/types/datagrid';

function model(defs: Array<{ field: string; [k: string]: unknown }>) {
    const m = new DataGridColumns();
    defs.forEach((def, i) => m.register(def as never, i));
    return m;
}

describe('registration and order', () => {
    it('lists columns in the order of their order keys, whatever the registration order', () => {
        const m = new DataGridColumns();
        m.register({ field: 'c' }, 2);
        m.register({ field: 'a' }, 0);
        m.register({ field: 'b' }, 1);
        expect(m.fields()).toEqual(['a', 'b', 'c']);
        expect(m.documentOrder()).toEqual(['a', 'b', 'c']);
    });

    it('without order keys the registration order counts', () => {
        const m = new DataGridColumns();
        m.register({ field: 'x' });
        m.register({ field: 'y' });
        expect(m.fields()).toEqual(['x', 'y']);
    });

    it('the function returned by register removes the column and unregister does too', () => {
        const m = model([{ field: 'a' }, { field: 'b' }, { field: 'c' }]);
        const off = m.register({ field: 'd' });
        expect(m.fields()).toContain('d');
        off();
        off();
        expect(m.fields()).not.toContain('d');
        m.unregister('c');
        expect(m.fields()).toEqual(['a', 'b']);
        expect(m.has('a')).toBe(true);
    });

    it('two registrations of one field: the last defines it and removing it brings the first back', () => {
        const m = new DataGridColumns();
        m.register({ field: 'a', width: 100 }, 0);
        const off = m.register({ field: 'a', width: 200 }, 0);
        expect(m.get('a')?.width).toBe(200);
        off();
        expect(m.get('a')?.width).toBe(100);
    });

    it('a header cell that registers its field again at once keeps the width and the place the user gave the column', () => {
        const m = new DataGridColumns();
        m.register({ field: 'a', width: 100 }, 0);
        const off = m.register({ field: 'b', width: 100 }, 1);
        m.register({ field: 'c', width: 100 }, 2);
        m.setWidth('b', 250);
        m.setOrder(['b', 'a', 'c']);
        off();
        m.register({ field: 'b', width: 100, header: 'B' }, 1);
        expect(m.get('b')?.width).toBe(250);
        expect(m.isResized('b')).toBe(true);
    });

    it('setOrder sets the order the framework layer declared', () => {
        const m = model([{ field: 'a' }, { field: 'b' }, { field: 'c' }]);
        m.setOrder(['c', 'a']);
        expect(m.documentOrder()).toEqual(['c', 'a', 'b']);
        expect(m.fields()).toEqual(['c', 'a', 'b']);
    });

    it('reads nested fields and ids of computed columns like any field name', () => {
        const m = model([{ field: 'vendor.name' }, { field: 'margin', valueGetter: () => 1 }]);
        expect(m.get('vendor.name')?.field).toBe('vendor.name');
        expect(m.def('margin')?.valueGetter).toBeDefined();
    });

    it('defineColumns turns names into definitions', () => {
        expect(defineColumns('a', { field: 'b', width: 5 })).toEqual([{ field: 'a' }, { field: 'b', width: 5 }]);
        expect(groupOfFrozen(false)).toBe('center');
        expect(groupOfFrozen('end')).toBe('end');
    });
});

describe('width, frozen and hidden', () => {
    it('takes the width of the definition, or the default; limits clamp it', () => {
        const m = model([{ field: 'a', width: 80 }, { field: 'b' }, { field: 'c', width: 10, minWidth: 50 }, { field: 'd', width: 900, maxWidth: 300 }]);
        expect([m.get('a')?.width, m.get('b')?.width, m.get('c')?.width, m.get('d')?.width]).toEqual([80, DEFAULT_COLUMN_WIDTH, 50, 300]);
        expect(m.get('b')?.minWidth).toBe(40);
        expect(m.get('b')?.maxWidth).toBe(Infinity);
    });

    it('setWidth keeps the width within the limits and marks the column resized', () => {
        const m = model([{ field: 'a', width: 80, minWidth: 60, maxWidth: 200 }]);
        m.setWidth('a', 500);
        expect(m.get('a')?.width).toBe(200);
        m.setWidth('a', 10);
        expect(m.get('a')?.width).toBe(60);
        expect(m.isResized('a')).toBe(true);
        m.setWidth('a', NaN);
        expect(m.get('a')?.width).toBe(60);
    });

    it('groups visible columns by frozen edge and keeps the display order frozen start, center, frozen end', () => {
        const m = model([{ field: 'a' }, { field: 'b', frozen: 'start' }, { field: 'c' }, { field: 'd', frozen: 'end' }, { field: 'e', frozen: 'start' }]);
        expect(m.frozenStart()).toEqual(['b', 'e']);
        expect(m.center()).toEqual(['a', 'c']);
        expect(m.frozenEnd()).toEqual(['d']);
        expect(m.visible()).toEqual(['b', 'e', 'a', 'c', 'd']);
        expect(m.fields()).toEqual(['a', 'b', 'c', 'd', 'e']);
    });

    it('setFrozen freezes and releases a column', () => {
        const m = model([{ field: 'a' }, { field: 'b' }]);
        m.setFrozen('b', 'start');
        expect(m.visible()).toEqual(['b', 'a']);
        expect(m.get('b')?.frozen).toBe('start');
        m.setFrozen('b', false);
        expect(m.visible()).toEqual(['a', 'b']);
    });

    it('a hidden column leaves visible() but keeps its place', () => {
        const m = model([{ field: 'a' }, { field: 'b', hidden: true }, { field: 'c' }]);
        expect(m.visible()).toEqual(['a', 'c']);
        expect(m.fields()).toEqual(['a', 'b', 'c']);
        expect(m.get('b')?.hidden).toBe(true);
        m.setHidden('b', false);
        expect(m.visible()).toEqual(['a', 'b', 'c']);
        m.setHiddenMany(['a', 'c'], true);
        expect(m.visible()).toEqual(['b']);
    });

    it('hideBelow hides a column while the grid is narrower, and the user choice survives', () => {
        const m = model([{ field: 'a' }, { field: 'b', hideBelow: 600 }]);
        m.setHideBelowWidth(500);
        expect(m.visible()).toEqual(['a']);
        expect(m.isUserHidden('b')).toBe(false);
        m.setHideBelowWidth(700);
        expect(m.visible()).toEqual(['a', 'b']);
        m.setHideBelowWidth(null);
        expect(m.visible()).toEqual(['a', 'b']);
    });

    it('position gives the group, the index among visible columns of the group and its size', () => {
        const m = model([{ field: 'a' }, { field: 'b', frozen: 'start' }, { field: 'c' }, { field: 'x', hidden: true }]);
        expect(m.position('c')).toEqual({ group: 'center', index: 1, size: 2 });
        expect(m.position('b')).toEqual({ group: 'start', index: 0, size: 1 });
        expect(m.position('x')).toBeNull();
        expect(m.position('zzz')).toBeNull();
    });

    it('the version changes on every change and structureVersion only on structure', () => {
        const m = model([{ field: 'a' }, { field: 'b' }]);
        const v = m.version;
        const s = m.structureVersion;
        m.setWidth('a', 100);
        expect(m.version).toBeGreaterThan(v);
        expect(m.structureVersion).toBe(s);
        m.setHidden('a', true);
        expect(m.structureVersion).toBeGreaterThan(s);
    });

    it('notifies the listeners with the kind of change', () => {
        const m = model([{ field: 'a' }]);
        const kinds: string[] = [];
        const off = m.onChange((k) => kinds.push(k));
        m.setWidth('a', 90);
        m.setHidden('a', true);
        off();
        m.setHidden('a', false);
        expect(kinds).toEqual(['layout', 'structure']);
    });
});

describe('move, reorder and state', () => {
    it('move places a column at a position among all columns', () => {
        const m = model([{ field: 'a' }, { field: 'b' }, { field: 'c' }, { field: 'd' }]);
        m.move('d', 0);
        expect(m.fields()).toEqual(['d', 'a', 'b', 'c']);
        m.move('d', 99);
        expect(m.fields()).toEqual(['a', 'b', 'c', 'd']);
        m.move('nope', 0);
    });

    it('reorder moves a visible column inside its group and says whether it moved', () => {
        const m = model([{ field: 'a', frozen: 'start' }, { field: 'b' }, { field: 'c' }, { field: 'd' }]);
        expect(m.reorder('b', 2)).toBe(true);
        expect(m.center()).toEqual(['c', 'd', 'b']);
        expect(m.reorder('b', 2)).toBe(false);
        expect(m.reorder('c', 0)).toBe(false);
        expect(m.frozenStart()).toEqual(['a']);
    });

    it('reorder refuses a column that is not reorderable or hidden', () => {
        const m = model([{ field: 'a', reorderable: false }, { field: 'b' }, { field: 'h', hidden: true }]);
        expect(m.reorder('a', 1)).toBe(false);
        expect(m.reorder('h', 0)).toBe(false);
    });

    it('getState and applyState round trip width, frozen, hidden and position', () => {
        const m = model([{ field: 'a', width: 80 }, { field: 'b' }, { field: 'c' }]);
        m.setWidth('b', 222);
        m.setFrozen('c', 'end');
        m.setHidden('a', true);
        m.move('c', 0);
        const state = m.getState();
        expect(state.map((s) => s.field)).toEqual(['c', 'a', 'b']);
        const fresh = model([{ field: 'a', width: 80 }, { field: 'b' }, { field: 'c' }]);
        fresh.applyState(state);
        expect(fresh.getState()).toEqual(state);
        expect(fresh.get('b')?.width).toBe(222);
        expect(fresh.visible()).toEqual(['b', 'c']);
    });

    it('a saved layout read before the columns exist is applied as they register', () => {
        const m = new DataGridColumns();
        m.applyState([
            { field: 'b', frozen: false, hidden: false, position: 0, width: 300 },
            { field: 'a', frozen: 'start', hidden: false, position: 1, width: 90 }
        ]);
        m.register({ field: 'a' }, 0);
        m.register({ field: 'b' }, 1);
        expect(m.get('b')?.width).toBe(300);
        expect(m.get('a')?.frozen).toBe('start');
        expect(m.fields()).toEqual(['b', 'a']);
    });

    it('the state does not carry a column hidden by hideBelow as hidden', () => {
        const m = model([{ field: 'a', hideBelow: 900 }]);
        m.setHideBelowWidth(100);
        expect(m.getState()[0]?.hidden).toBe(false);
    });
});

describe('layout of widths', () => {
    const widthsOf = (m: DataGridColumns, container: number, fill = true) => Object.fromEntries(layoutColumns(m, container, { fillWidth: fill }).widths);

    it('fixed widths keep their size when they fit and grow in proportion when fill is on', () => {
        const m = model([
            { field: 'a', width: 100 },
            { field: 'b', width: 300 }
        ]);
        expect(widthsOf(m, 400)).toEqual({ a: 100, b: 300 });
        expect(widthsOf(m, 800)).toEqual({ a: 200, b: 600 });
        expect(widthsOf(m, 800, false)).toEqual({ a: 100, b: 300 });
    });

    it('widths that add up to more than the container scroll sideways', () => {
        const m = model([
            { field: 'a', width: 300 },
            { field: 'b', width: 300 }
        ]);
        const layout = layoutColumns(m, 400);
        expect(layout.totalWidth).toBe(600);
        expect(layout.offsets.get('b')).toBe(300);
    });

    it('flex columns share the room the fixed ones leave, in proportion to their flex', () => {
        const m = model([
            { field: 'a', width: 100 },
            { field: 'b', flex: 2 },
            { field: 'c', flex: 1 }
        ]);
        expect(widthsOf(m, 400)).toEqual({ a: 100, b: 200, c: 100 });
    });

    it('flex shares are whole pixels that still add up to the container', () => {
        const m = model([
            { field: 'a', flex: 1 },
            { field: 'b', flex: 1 },
            { field: 'c', flex: 1 }
        ]);
        const widths = Object.values(widthsOf(m, 500));
        expect(widths.every((w) => Number.isInteger(w))).toBe(true);
        expect(widths.reduce((a, b) => a + b, 0)).toBe(500);
    });

    it('minWidth and maxWidth hold for flex columns, and the room is shared again', () => {
        const m = model([
            { field: 'a', flex: 1, maxWidth: 100 },
            { field: 'b', flex: 1 }
        ]);
        expect(widthsOf(m, 500)).toEqual({ a: 100, b: 400 });
        const n = model([
            { field: 'a', flex: 1, minWidth: 300 },
            { field: 'b', flex: 1 }
        ]);
        expect(widthsOf(n, 400)).toEqual({ a: 300, b: 100 });
    });

    it('flex columns never shrink below their minWidth when the container is too narrow', () => {
        const m = model([
            { field: 'a', width: 300 },
            { field: 'b', flex: 1, minWidth: 80 }
        ]);
        expect(widthsOf(m, 200).b).toBe(80);
    });

    it('widths in percent: flex equal to the percentage stays proportional', () => {
        const m = model([
            { field: 'a', flex: 20 },
            { field: 'b', flex: 30 },
            { field: 'c', flex: 50 }
        ]);
        expect(widthsOf(m, 1000)).toEqual({ a: 200, b: 300, c: 500 });
        expect(widthsOf(m, 500)).toEqual({ a: 100, b: 150, c: 250 });
    });

    it('a column the user resized stops sharing and keeps its width', () => {
        const m = model([
            { field: 'a', flex: 1 },
            { field: 'b', flex: 1 }
        ]);
        m.setWidth('a', 120);
        expect(widthsOf(m, 600)).toEqual({ a: 120, b: 480 });
    });

    it('hidden columns take no room and offsets follow the display order', () => {
        const m = model([
            { field: 'a', width: 100 },
            { field: 'b', width: 100, hidden: true },
            { field: 'c', width: 100, frozen: 'start' }
        ]);
        const layout = layoutColumns(m, 200, { fillWidth: false });
        expect([...layout.offsets]).toEqual([
            ['c', 0],
            ['a', 100]
        ]);
        expect(layout.totalWidth).toBe(200);
    });

    it('a container of no width gives the own widths', () => {
        const m = model([
            { field: 'a', width: 100 },
            { field: 'b', flex: 1, minWidth: 50 }
        ]);
        expect(widthsOf(m, 0)).toEqual({ a: 100, b: 50 });
    });

    it('fitColumnWidths scales the widths to fill a container within the limits', () => {
        const m = model([
            { field: 'a', width: 100 },
            { field: 'b', width: 300, maxWidth: 300 }
        ]);
        const fit = fitColumnWidths(m, 800);
        expect(fit.get('b')).toBe(300);
        expect(fit.get('a')).toBe(500);
    });
});

describe('the column plugins', () => {
    function grid() {
        const engine = createDataGridEngine({ data: [], plugins: [columnResizePlugin(), columnReorderPlugin(), columnVisibilityPlugin()] });
        (
            [
                { field: 'a', width: 100 },
                { field: 'b', width: 100, minWidth: 60, maxWidth: 400 },
                { field: 'c', width: 100 },
                { field: 'f', width: 80, frozen: 'start' },
                { field: 'g', width: 80, frozen: 'start', resizable: false }
            ] as DataGridColumnDef[]
        ).forEach((d, i) => engine.registerColumn(d, i));
        engine.ready();
        return engine;
    }

    it('resize in fit mode gives or takes the difference from the next column', () => {
        const engine = grid();
        const result = engine.use('columnResize')!.resize('a', 150)!;
        expect(result).toMatchObject({ delta: 40, field: 'a', neighbor: { field: 'b', width: 60 }, previousWidth: 100, width: 140 });
        expect(engine.columns.get('a')?.width).toBe(140);
        expect(engine.columns.get('b')?.width).toBe(60);
    });

    it('resize respects the limits of the neighbor: it gives only what its limits allow', () => {
        const engine = grid();
        const result = engine.use('columnResize')!.resize('a', 500)!;
        expect(result.width).toBe(140);
    });

    it('expand mode changes only the column', () => {
        const engine = createDataGridEngine({ data: [], columnResizeMode: 'expand', plugins: [columnResizePlugin()] });
        engine.registerColumn({ field: 'a', width: 100 });
        engine.registerColumn({ field: 'b', width: 100 });
        const result = engine.use('columnResize')!.resize('a', 250)!;
        expect(result).toMatchObject({ neighbor: null, width: 250 });
        expect(engine.columns.get('b')?.width).toBe(100);
    });

    it('the neighbor is in the same frozen group, and the last column of a group has none', () => {
        const engine = grid();
        const last = engine.use('columnResize')!.resize('c', 150)!;
        expect(last.neighbor).toBeNull();
        expect(last.width).toBe(150);
    });

    it('resizeBy takes the width on screen, and Home and End go to the limits', () => {
        const engine = grid();
        const api = engine.use('columnResize')!;
        api.resizeBy('c', 8);
        expect(engine.columns.get('c')?.width).toBe(108);
        api.resizeToMin('c');
        expect(engine.columns.get('c')?.width).toBe(40);
        api.resizeToMax('c');
        expect(engine.columns.get('c')?.width).toBe(1000);
        expect(api.resizeToMax('b')?.width).toBeLessThanOrEqual(400);
    });

    it('a column that is not resizable, hidden or unknown does not resize', () => {
        const engine = grid();
        const api = engine.use('columnResize')!;
        expect(api.resize('g', 200)).toBeNull();
        expect(api.resize('zzz', 200)).toBeNull();
        expect(api.resize('a', 100)).toBeNull();
    });

    it('emits columnResizeEnd', () => {
        const engine = grid();
        const seen = vi.fn();
        engine.events.on('columnResizeEnd', seen);
        engine.use('columnResize')!.resize('a', 120);
        expect(seen).toHaveBeenCalledWith(expect.objectContaining({ field: 'a', columnIndex: engine.columns.visible().indexOf('a') }));
    });

    it('moveColumns moves several columns inside their group and emits columnReorder', () => {
        const engine = grid();
        const seen = vi.fn();
        engine.events.on('columnReorder', seen);
        expect(engine.moveColumns(['a'], 2)).toBe(true);
        expect(engine.columns.center()).toEqual(['b', 'c', 'a']);
        expect(engine.moveColumns(['b', 'c'], 1)).toBe(true);
        expect(engine.columns.center()).toEqual(['a', 'b', 'c']);
        expect(seen).toHaveBeenCalledTimes(2);
        expect(seen.mock.calls[1]?.[0]).toMatchObject({ field: 'b', fields: ['b', 'c'] });
        expect(engine.moveColumns(['a'], 0)).toBe(false);
    });

    it('nudge moves one place and announces a move that cannot happen', () => {
        const engine = grid();
        const api = engine.use('columnReorder')!;
        expect(api.nudge('a', 1)).toBe(true);
        expect(engine.columns.center()).toEqual(['b', 'a', 'c']);
        expect(api.nudge('c', 1)).toBe(false);
        expect(engine.drainAnnouncements().map((a) => a.text)).toEqual([`a moved to position ${engine.columns.visible().indexOf('a') + 1}`, 'c cannot move that way']);
    });

    it('columns narrower than the grid fill it in fit mode and keep their widths in expand mode, also after the mode changes', () => {
        const fit = createDataGridEngine({ data: [] });
        for (const field of ['a', 'b', 'c']) fit.registerColumn({ field, width: 90 });
        fit.setViewport({ width: 600, height: 300 });
        expect(fit.getColumnLayout().totalWidth).toBe(600);
        const expand = createDataGridEngine({ data: [], columnResizeMode: 'expand' });
        for (const field of ['a', 'b', 'c']) expand.registerColumn({ field, width: 90 });
        expand.setViewport({ width: 600, height: 300 });
        expect(expand.getColumnLayout().totalWidth).toBe(270);
        expand.setOptions({ columnResizeMode: 'fit' });
        expect(expand.getColumnLayout().totalWidth).toBe(600);
        expand.setOptions({ columnResizeMode: 'expand' });
        expect(expand.getColumnLayout().totalWidth).toBe(270);
    });

    it('hideBelow follows the width of the viewport', () => {
        const engine = createDataGridEngine({ data: [], plugins: [columnVisibilityPlugin()] });
        engine.registerColumn({ field: 'a' });
        engine.registerColumn({ field: 'b', hideBelow: 600 });
        engine.setViewport({ width: 500, height: 300 });
        expect(engine.columns.visible()).toEqual(['a']);
        engine.setViewport({ width: 900 });
        expect(engine.columns.visible()).toEqual(['a', 'b']);
        expect(engine.use('columnVisibility')!.getContainerWidth()).toBe(900);
    });
});

describe('columns as data', () => {
    it('are registered from the options and header registrations of the same field define nothing', () => {
        const engine = createDataGridEngine({
            columns: [
                { field: 'a', width: 50 },
                { field: 'b', width: 60 }
            ]
        });
        expect(engine.isDataColumn('a')).toBe(true);
        engine.registerColumn({ field: 'a', width: 999 });
        engine.registerColumn({ field: 'sel', width: 40 }, -1);
        expect(engine.columns.get('a')?.width).toBe(50);
        expect(engine.headerColumns()).toEqual(['a', 'b']);
        expect(engine.columns.visible()).toEqual(['sel', 'a', 'b']);
        expect(engine.isDataColumn('sel')).toBe(false);
    });

    it('a new array replaces the columns', () => {
        const engine = createDataGridEngine({ columns: [{ field: 'a' }] });
        engine.setOptions({ columns: [{ field: 'x' }, { field: 'y' }] });
        expect(engine.columns.fields()).toEqual(['x', 'y']);
        engine.setColumns(null);
        expect(engine.columns.fields()).toEqual([]);
    });

    it('handles thousands of columns', () => {
        const defs = Array.from({ length: 16384 }, (_, i) => ({ field: `c${i}`, width: 80 }));
        const engine = createDataGridEngine({ columns: defs });
        expect(engine.columns.visible()).toHaveLength(16384);
        engine.setViewport({ width: 800, height: 400 });
        const rendered = engine.renderedColumns();
        expect(rendered.length).toBeLessThan(30);
        expect(rendered[0]).toBe('c0');
    });

    it('columnList gives the columns with their titles and hidden flag', () => {
        const engine = createDataGridEngine({
            columns: [
                { field: 'a', header: 'Alpha' },
                { field: 'b', hidden: true }
            ]
        });
        expect(engine.columnList()).toEqual([
            { field: 'a', header: 'Alpha', hidden: false },
            { field: 'b', header: 'b', hidden: true }
        ]);
    });

    it("sizeColumnsToFit gives the widths in proportion and keeps them as the user's own", () => {
        const engine = createDataGridEngine({
            columns: [
                { field: 'a', width: 100 },
                { field: 'b', width: 300 }
            ]
        });
        engine.sizeColumnsToFit(800);
        expect([engine.columns.get('a')?.width, engine.columns.get('b')?.width]).toEqual([200, 600]);
        expect(engine.columns.isResized('a')).toBe(true);
    });
});
