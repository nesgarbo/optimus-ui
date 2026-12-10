import { describe, expect, it, vi } from 'vitest';
import { autosizeColumns, columnGroupsInView, DataGridColumnGroups, sampleRowsToMeasure } from './column-extras';
import { columnReorderPlugin, columnResizePlugin, columnVisibilityPlugin } from './column-plugins';
import { createDataGridEngine, type DataGridEngine } from './engine';
import { makeProducts, type Product } from './testing';

const FIELDS = ['a', 'b', 'c', 'd', 'e', 'f'];
const make = (defs: Record<string, object> = {}, options: Record<string, unknown> = {}): DataGridEngine => {
    const engine = createDataGridEngine<Product>({
        data: makeProducts(5),
        dataKey: 'id',
        plugins: [columnResizePlugin(), columnReorderPlugin(), columnVisibilityPlugin()],
        ...options
    } as never);
    FIELDS.forEach((field, i) => engine.registerColumn({ field, id: undefined, width: 100, ...(defs[field] ?? {}) } as never, i));
    engine.ready();
    return engine;
};
const events = (engine: DataGridEngine, name: 'columnResizeEnd' | 'columnReorder') => {
    const seen: any[] = [];
    engine.events.on(name, (e: unknown) => seen.push(e));
    return seen;
};

describe('sampleRowsToMeasure', () => {
    it('takes the rows in the window and up to the limit of others spread evenly', () => {
        const rows = sampleRowsToMeasure(10_000, { end: 30, start: 20 }, 100);
        expect(rows.slice(0, 0)).toEqual([]);
        expect(rows.filter((r) => r >= 20 && r < 30)).toHaveLength(10);
        expect(rows).toHaveLength(110);
        expect(rows).toEqual([...rows].sort((a, b) => a - b));
        expect(new Set(rows).size).toBe(rows.length);
    });

    it('spreads the other rows over the whole data', () => {
        const rows = sampleRowsToMeasure(10_000, { end: 10, start: 0 }, 50);
        expect(rows[rows.length - 1]).toBeGreaterThan(9_000);
        expect(rows.some((r) => r > 4_000 && r < 6_000)).toBe(true);
    });

    it('measures every row of a short list once', () => {
        expect(sampleRowsToMeasure(5, { end: 3, start: 1 })).toEqual([0, 1, 2, 3, 4]);
    });

    it('a window past the data is clamped, an empty list gives nothing', () => {
        expect(sampleRowsToMeasure(3, { end: 99, start: 1 })).toEqual([0, 1, 2]);
        expect(sampleRowsToMeasure(0, { end: 5, start: 0 })).toEqual([]);
    });

    it('a limit of 0 measures only the window', () => {
        expect(sampleRowsToMeasure(100, { end: 5, start: 2 }, 0)).toEqual([2, 3, 4]);
    });
});

describe('autosize', () => {
    it('fits every visible column to what the callback measures, rounded up', () => {
        const engine = make();
        const api = engine.use('columnResize')!;
        const results = api.autosize(undefined, (field) => (field === 'a' ? 180.2 : 100));
        expect(results.map((r) => [r.field, r.width])).toEqual([['a', 181]]);
        expect(engine.columns.get('a')?.width).toBe(181);
    });

    it('fits only the named columns', () => {
        const engine = make();
        engine.use('columnResize')!.autosize(['b', 'c'], () => 250);
        expect(engine.columns.get('a')?.width).toBe(100);
        expect(engine.columns.get('b')?.width).toBe(250);
        expect(engine.columns.get('c')?.width).toBe(250);
    });

    it('holds the width within minWidth and maxWidth', () => {
        const engine = make({ a: { maxWidth: 200 }, b: { minWidth: 60 } });
        engine.use('columnResize')!.autosize(['a', 'b'], (field) => (field === 'a' ? 900 : 10));
        expect(engine.columns.get('a')?.width).toBe(200);
        expect(engine.columns.get('b')?.width).toBe(60);
    });

    it('each column reports columnResizeEnd and the original event rides along', () => {
        const engine = make();
        const seen = events(engine, 'columnResizeEnd');
        const originalEvent = {} as Event;
        engine.use('columnResize')!.autosize(['a', 'b'], () => 140, originalEvent);
        expect(seen).toHaveLength(2);
        expect(seen[0]).toMatchObject({ delta: 40, field: 'a', neighbor: null, previousWidth: 100, width: 140 });
        expect(seen[0].originalEvent).toBe(originalEvent);
    });

    it('a column whose header is not drawn keeps its width', () => {
        const engine = make();
        engine.use('columnResize')!.autosize(undefined, (field) => (field === 'a' ? null : 300));
        expect(engine.columns.get('a')?.width).toBe(100);
        expect(engine.columns.get('b')?.width).toBe(300);
    });

    it('skips columns that cannot resize, hidden columns and unknown names, and a NaN measure', () => {
        const engine = make({ a: { resizable: false } });
        engine.setColumnsHidden(['b'], true);
        const results = autosizeColumns(engine, ['a', 'b', 'nope', 'c'], (field) => (field === 'c' ? Number.NaN : 300));
        expect(results).toEqual([]);
    });

    it('a column that already has the width reports nothing', () => {
        const engine = make();
        const seen = events(engine, 'columnResizeEnd');
        engine.use('columnResize')!.autosize(['a'], () => 100);
        expect(seen).toEqual([]);
    });

    it('autosizeOnData fits once, on the first frame that draws rows', () => {
        const engine = make();
        const api = engine.use('columnResize')!;
        const measure = vi.fn(() => 220);
        expect(api.runAutosizeOnData(measure)).toBe(false);
        api.setAutosizeOnData(true);
        expect(api.runAutosizeOnData(measure)).toBe(true);
        expect(engine.columns.get('a')?.width).toBe(220);
        expect(api.runAutosizeOnData(measure)).toBe(false);
        expect(measure).toHaveBeenCalledTimes(FIELDS.length);
    });

    it('a column of the fit to content is a width the user keeps in the state', () => {
        const engine = make();
        engine.use('columnResize')!.autosize(['a'], () => 333);
        expect(engine.getState(['columns']).columns?.find((c) => c.field === 'a')?.width).toBe(333);
    });
});

describe('sizeColumnsToFit', () => {
    it('scales the widths so together they fill the grid', () => {
        const engine = make({}, { fillWidth: false });
        engine.sizeColumnsToFit(1200);
        const widths = FIELDS.map((f) => engine.columns.get(f)?.width as number);
        expect(Math.round(widths.reduce((a, b) => a + b, 0))).toBe(1200);
        expect(new Set(widths).size).toBe(1);
    });

    it('uses the width of the viewport when none is given and does nothing without one', () => {
        const engine = make({}, { fillWidth: false });
        engine.sizeColumnsToFit();
        expect(engine.columns.get('a')?.width).toBe(100);
        engine.setViewport({ height: 300, width: 900 });
        engine.sizeColumnsToFit();
        expect(Math.round(FIELDS.reduce((sum, f) => sum + (engine.columns.get(f)?.width as number), 0))).toBe(900);
    });

    it('keeps the proportions of different widths', () => {
        const engine = make({ a: { width: 200 } }, { fillWidth: false });
        engine.sizeColumnsToFit(700);
        expect(Math.round(engine.columns.get('a')?.width as number)).toBe(Math.round(2 * (engine.columns.get('b')?.width as number)));
    });
});

describe('resize a group', () => {
    it('shares the new total by the widths the columns had', () => {
        const engine = make({ a: { width: 100 }, b: { width: 200 } }, { columnResizeMode: 'expand' });
        const results = engine.use('columnResize')!.resizeGroup(['a', 'b'], 600);
        expect(results.map((r) => [r.field, r.width])).toEqual([
            ['a', 200],
            ['b', 400]
        ]);
    });

    it('holds each column within its own limits and hands the rest to the others', () => {
        const engine = make({ a: { maxWidth: 120 }, b: { width: 100 } }, { columnResizeMode: 'expand' });
        engine.use('columnResize')!.resizeGroup(['a', 'b'], 500);
        expect(engine.columns.get('a')?.width).toBe(120);
        expect(engine.columns.get('b')?.width).toBe(380);
    });

    it('a total below the minimums is held to them', () => {
        const engine = make({ a: { minWidth: 80 }, b: { minWidth: 90 } }, { columnResizeMode: 'expand' });
        engine.use('columnResize')!.resizeGroup(['a', 'b'], 10);
        expect(engine.columns.get('a')?.width).toBe(80);
        expect(engine.columns.get('b')?.width).toBe(90);
    });

    it('in fit mode the column after the group gives or takes the difference', () => {
        const engine = make();
        const results = engine.use('columnResize')!.resizeGroup(['a', 'b'], 260);
        expect(results.every((r) => r.neighbor?.field === 'c')).toBe(true);
        expect(engine.columns.get('c')?.width).toBe(40);
        expect(engine.columns.get('a')?.width).toBe(130);
    });

    it('reports columnResizeEnd for each column that changed', () => {
        const engine = make({}, { columnResizeMode: 'expand' });
        const seen = events(engine, 'columnResizeEnd');
        engine.use('columnResize')!.resizeGroup(['a', 'b'], 400);
        expect(seen.map((e) => e.field)).toEqual(['a', 'b']);
        expect(seen[0]).toMatchObject({ delta: 100, width: 200 });
    });

    it('a group of hidden or fixed columns, or a bad width, resizes nothing', () => {
        const engine = make({ a: { resizable: false } });
        engine.setColumnsHidden(['b'], true);
        const api = engine.use('columnResize')!;
        expect(api.resizeGroup(['a', 'b'], 500)).toEqual([]);
        expect(api.resizeGroup(['c'], Number.NaN)).toEqual([]);
        expect(api.resizeGroup([], 500)).toEqual([]);
    });
});

describe('move across the frozen boundary', () => {
    const frozenGrid = () => make({ a: { frozen: 'start' }, b: { frozen: 'start' }, f: { frozen: 'end' } });

    it('dropping a center column in the start zone freezes it there', () => {
        const engine = frozenGrid();
        const seen = events(engine, 'columnReorder');
        expect(engine.use('columnReorder')!.dropColumn('d', { index: 1, zone: 'start' })).toBe(true);
        expect(engine.columns.frozenStart()).toEqual(['a', 'd', 'b']);
        expect(seen[0]).toMatchObject({ dropIndex: 1, field: 'd', frozen: 'start' });
    });

    it('dropping it in the end zone freezes it at the end', () => {
        const engine = frozenGrid();
        engine.use('columnReorder')!.dropColumn('c', { index: 0, zone: 'end' });
        expect(engine.columns.frozenEnd()).toEqual(['c', 'f']);
    });

    it('dropping a frozen column in the center unfreezes it, and the event says false', () => {
        const engine = frozenGrid();
        const seen = events(engine, 'columnReorder');
        engine.use('columnReorder')!.dropColumn('a', { index: 2, zone: 'center' });
        expect(engine.columns.frozenStart()).toEqual(['b']);
        expect(engine.columns.center()).toEqual(['c', 'd', 'a', 'e']);
        expect(seen[0].frozen).toBe(false);
    });

    it('a drop inside the same zone is a plain move and does not set frozen', () => {
        const engine = frozenGrid();
        const seen = events(engine, 'columnReorder');
        engine.use('columnReorder')!.dropColumn('e', { index: 0, zone: 'center' });
        expect(engine.columns.center()).toEqual(['e', 'c', 'd']);
        expect(seen[0]).not.toHaveProperty('frozen');
    });

    it('with dragToPin off a column stays in its zone', () => {
        const engine = frozenGrid();
        const api = engine.use('columnReorder')!;
        expect(api.getDragToPin()).toBe(true);
        api.setDragToPin(false);
        expect(api.dropColumn('d', { index: 0, zone: 'start' })).toBe(false);
        expect(engine.columns.frozenStart()).toEqual(['a', 'b']);
        expect(api.dropColumn('e', { index: 0, zone: 'center' })).toBe(true);
    });

    it('a column that is not reorderable cannot be dropped', () => {
        const engine = make({ d: { reorderable: false }, a: { frozen: 'start' } });
        expect(engine.use('columnReorder')!.dropColumn('d', { index: 0, zone: 'start' })).toBe(false);
    });

    it('announces the move with the text for the zone, else the plain one', () => {
        const engine = frozenGrid();
        const spoken: string[] = [];
        engine.events.on('announcement', (a) => spoken.push(a.text));
        engine.use('columnReorder')!.dropColumn('d', { index: 0, zone: 'start' });
        engine.use('columnReorder')!.dropColumn('d', { index: 0, zone: 'center' });
        expect(spoken).toEqual(['d frozen at the start, position 1', 'd no longer frozen, position 3']);
    });

    it('counts the position and the event indexes over the visible columns of the whole grid, as the original does', () => {
        const engine = frozenGrid();
        const spoken: string[] = [];
        const events: Array<{ dragIndex: number; dropIndex: number; frozen?: unknown }> = [];
        engine.events.on('announcement', (a) => spoken.push(a.text));
        engine.events.on('columnReorder', (e) => events.push(e));
        const visible = () => [...engine.columns.visible()];
        const before = visible();
        // The last start column leaves the frozen zone: it stays at its place in the whole grid.
        expect(engine.use('columnReorder')!.nudge('b', 1)).toBe(true);
        expect(spoken.at(-1)).toBe(`b no longer frozen, position ${visible().indexOf('b') + 1}`);
        expect(events.at(-1)).toMatchObject({ dragIndex: before.indexOf('b'), dropIndex: visible().indexOf('b'), frozen: false });
        // A move inside the center counts the frozen columns in front of it.
        const from = visible().indexOf('c');
        expect(engine.use('columnReorder')!.nudge('c', 1)).toBe(true);
        expect(events.at(-1)).toMatchObject({ dragIndex: from, dropIndex: visible().indexOf('c') });
        expect(spoken.at(-1)).toBe(`c moved to position ${visible().indexOf('c') + 1}`);
    });

    it('Ctrl+Shift+Left on the first center column freezes it at the start of the grid', () => {
        const engine = frozenGrid();
        expect(engine.use('columnReorder')!.nudge('c', -1)).toBe(true);
        expect(engine.columns.frozenStart()).toEqual(['a', 'b', 'c']);
    });

    it('Ctrl+Shift+Right on the last start column unfreezes it as the first center column', () => {
        const engine = frozenGrid();
        expect(engine.use('columnReorder')!.nudge('b', 1)).toBe(true);
        expect(engine.columns.frozenStart()).toEqual(['a']);
        expect(engine.columns.center()[0]).toBe('b');
    });

    it('on the last center column it freezes at the end, and the first end column unfreezes as the last center', () => {
        const engine = frozenGrid();
        const api = engine.use('columnReorder')!;
        expect(api.nudge('e', 1)).toBe(true);
        expect(engine.columns.frozenEnd()).toEqual(['e', 'f']);
        expect(api.nudge('e', -1)).toBe(true);
        expect(engine.columns.center().slice(-1)).toEqual(['e']);
    });

    it('a key press never pins a column into a frozen zone that holds no column', () => {
        const engine = make();
        const api = engine.use('columnReorder')!;
        expect(api.nudge('a', -1)).toBe(false);
        expect(api.nudge('f', 1)).toBe(false);
        expect(engine.columns.frozenStart()).toEqual([]);
        expect(engine.columns.frozenEnd()).toEqual([]);
    });

    it('with dragToPin off the keys do not cross the boundary', () => {
        const engine = frozenGrid();
        const api = engine.use('columnReorder')!;
        api.setDragToPin(false);
        expect(api.nudge('c', -1)).toBe(false);
    });

    it('a column that is not reorderable still freezes and unfreezes with the keys', () => {
        const engine = make({ a: { frozen: 'start' }, b: { reorderable: false } });
        expect(engine.use('columnReorder')!.nudge('b', -1)).toBe(true);
        expect(engine.columns.frozenStart()).toEqual(['a', 'b']);
    });

    it('the frozen state and the position are part of the column state', () => {
        const engine = frozenGrid();
        engine.use('columnReorder')!.dropColumn('d', { index: 0, zone: 'start' });
        const state = engine.getState(['columns']).columns!;
        expect(state.find((c) => c.field === 'd')).toMatchObject({ frozen: 'start' });
    });

    it('setColumnFrozen freezes at either edge and releases with false', () => {
        const engine = make();
        engine.setColumnFrozen('c', 'end');
        expect(engine.columns.frozenEnd()).toEqual(['c']);
        engine.setColumnFrozen('c', false);
        expect(engine.columns.frozenEnd()).toEqual([]);
    });

    it('moveGroup moves the columns of a group together and announces one that cannot', () => {
        const engine = frozenGrid();
        const spoken: string[] = [];
        engine.events.on('announcement', (a) => spoken.push(a.text));
        expect(engine.use('columnReorder')!.moveGroup(['c', 'd'], 1)).toBe(true);
        expect(engine.columns.center()).toEqual(['e', 'c', 'd']);
        expect(engine.use('columnReorder')!.moveGroup(['b', 'c'], 0, 'Pricing')).toBe(false);
        expect(spoken).toContain('Pricing cannot move that way');
    });
});

describe('column groups', () => {
    const grouped = (defs: Record<string, object> = {}) => {
        const engine = make(defs);
        const api = engine.use('columnVisibility')!;
        return { api, engine };
    };

    it('a group covers colSpan columns from its first one', () => {
        const { engine } = grouped();
        const groups = new DataGridColumnGroups(engine);
        groups.register({ colSpan: 3, id: 'g', startField: 'b' });
        expect(groups.covered('g')).toEqual(['b', 'c', 'd']);
        expect(groups.segments()).toEqual([{ colSpan: 3, fields: ['b', 'c', 'd'], group: 'g', segment: 0, startField: 'b' }]);
    });

    it('a hidden column leaves the span and a group with no visible column has no segment', () => {
        const { api, engine } = grouped();
        api.registerGroup({ colSpan: 2, id: 'g', startField: 'a' });
        engine.setColumnsHidden(['b'], true);
        expect(api.getGroupSegments()[0]).toMatchObject({ colSpan: 1, fields: ['a'] });
        engine.setColumnsHidden(['a'], true);
        expect(api.getGroupSegments()).toEqual([]);
    });

    it('a group the frozen boundary separates has one segment per run', () => {
        const { api, engine } = grouped();
        api.registerGroup({ colSpan: 3, id: 'g', startField: 'b' });
        engine.setColumnFrozen('b', 'start');
        const segments = api.getGroupSegments();
        expect(segments.map((s) => [s.segment, s.fields])).toEqual([
            [0, ['b']],
            [1, ['c', 'd']]
        ]);
        expect(segments.every((s) => s.group === 'g')).toBe(true);
    });

    it('a reorder that separates the columns splits the group', () => {
        const { api, engine } = grouped();
        api.registerGroup({ colSpan: 3, id: 'g', startField: 'a' });
        engine.use('columnReorder')!.moveColumns(['b'], 4);
        expect(engine.columns.center()).toEqual(['a', 'c', 'd', 'e', 'b', 'f']);
        expect(api.getGroupSegments().map((s) => s.fields)).toEqual([['a', 'c'], ['b']]);
    });

    it('groupShow open shows a column only while the group is expanded, closed only while it is collapsed', () => {
        const { api, engine } = grouped({ b: { groupShow: 'open' }, c: { groupShow: 'closed' } });
        api.registerGroup({ collapsible: true, colSpan: 3, id: 'g', startField: 'a' });
        expect(engine.columns.visible()).toEqual(['a', 'b', 'd', 'e', 'f']);
        api.setGroupExpanded('g', false);
        expect(api.isGroupExpanded('g')).toBe(false);
        expect(engine.columns.visible()).toEqual(['a', 'c', 'd', 'e', 'f']);
        api.setGroupExpanded('g', true);
        expect(engine.columns.visible()).toEqual(['a', 'b', 'd', 'e', 'f']);
    });

    it('a group that starts closed collapses at once', () => {
        const { api, engine } = grouped({ b: { groupShow: 'open' } });
        api.registerGroup({ collapsible: true, colSpan: 2, expanded: false, id: 'g', startField: 'a' });
        expect(engine.columns.visible()).not.toContain('b');
        expect(api.isGroupExpanded('g')).toBe(false);
    });

    it('a group that is not collapsible ignores groupShow', () => {
        const { api, engine } = grouped({ b: { groupShow: 'open' } });
        api.registerGroup({ colSpan: 2, expanded: false, id: 'g', startField: 'a' });
        expect(engine.columns.visible()).toContain('b');
    });

    it('removing a group gives its columns back', () => {
        const { api, engine } = grouped({ b: { groupShow: 'open' } });
        const remove = api.registerGroup({ collapsible: true, colSpan: 2, expanded: false, id: 'g', startField: 'a' });
        expect(engine.columns.visible()).not.toContain('b');
        remove();
        expect(engine.columns.visible()).toContain('b');
    });

    it('the group can carry the groupShow for its columns', () => {
        const { api, engine } = grouped();
        api.registerGroup({ collapsible: true, colSpan: 2, groupShow: 'closed', id: 'g', startField: 'a' });
        expect(engine.columns.visible()).not.toContain('a');
    });

    it('collapsed columns are not part of the saved column state as hidden', () => {
        const { api, engine } = grouped({ b: { groupShow: 'open' } });
        api.registerGroup({ collapsible: true, colSpan: 2, expanded: false, id: 'g', startField: 'a' });
        expect(engine.getState(['columns']).columns?.find((c) => c.field === 'b')?.hidden).toBe(false);
    });

    it('an unknown group answers as open and an unknown start covers nothing', () => {
        const { api, engine } = grouped();
        const groups = new DataGridColumnGroups(engine);
        expect(api.isGroupExpanded('nope')).toBe(true);
        groups.register({ id: 'x', startField: 'nope' });
        expect(groups.covered('x')).toEqual([]);
        expect(groups.covered('missing')).toEqual([]);
        expect(groups.segments()).toEqual([]);
    });
});

describe('hideBelow and the column window', () => {
    it('a column hides while the grid is narrower than its hideBelow, following the viewport', () => {
        const engine = make({ d: { hideBelow: 800 }, e: { hideBelow: 500 } });
        engine.setViewport({ height: 300, width: 700 });
        expect(engine.columns.visible()).toEqual(['a', 'b', 'c', 'e', 'f']);
        engine.setViewport({ width: 400 });
        expect(engine.columns.visible()).toEqual(['a', 'b', 'c', 'f']);
        engine.setViewport({ width: 900 });
        expect(engine.columns.visible()).toEqual(FIELDS);
    });

    it('a column hidden by hideBelow is saved as shown', () => {
        const engine = make({ d: { hideBelow: 800 } });
        engine.setViewport({ height: 300, width: 500 });
        expect(engine.columns.visible()).not.toContain('d');
        expect(engine.getState(['columns']).columns?.find((c) => c.field === 'd')?.hidden).toBe(false);
    });

    it('setContainerWidth works without a viewport and 0 stops hiding', () => {
        const engine = make({ d: { hideBelow: 800 } });
        const api = engine.use('columnVisibility')!;
        api.setContainerWidth(600);
        expect(api.getContainerWidth()).toBe(600);
        expect(engine.columns.visible()).not.toContain('d');
        api.setContainerWidth(0);
        expect(api.getContainerWidth()).toBeNull();
        expect(engine.columns.visible()).toContain('d');
    });

    it('columnGroupsInView keeps the groups that overlap the drawn columns or start in a frozen one', () => {
        const engine = createDataGridEngine<Product>({ data: makeProducts(3), dataKey: 'id', overscanColumns: 0, plugins: [columnVisibilityPlugin()] } as never);
        const fields = Array.from({ length: 40 }, (_, i) => `c${i}`);
        fields.forEach((field, i) => engine.registerColumn({ field, frozen: i === 0 ? 'start' : undefined, width: 100 } as never, i));
        engine.setViewport({ height: 200, scrollLeft: 0, width: 300 });
        const items = [
            { at: 'c0', n: 2 },
            { at: 'c1', n: 2 },
            { at: 'c20', n: 5 },
            { at: 'c30', n: 5 },
            { at: undefined, n: 1 },
            { at: 'zzz', n: 1 }
        ];
        const near = columnGroupsInView(
            engine,
            items,
            (g) => g.at,
            (g) => g.n
        );
        expect(near.map((g) => g.at)).toEqual(['c0', 'c1']);
        engine.setViewport({ scrollLeft: 3000 });
        const far = columnGroupsInView(
            engine,
            items,
            (g) => g.at,
            (g) => g.n
        );
        expect(far.map((g) => g.at)).toContain('c0');
        expect(far.map((g) => g.at)).toContain('c30');
        expect(far.map((g) => g.at)).not.toContain('c1');
    });
});
