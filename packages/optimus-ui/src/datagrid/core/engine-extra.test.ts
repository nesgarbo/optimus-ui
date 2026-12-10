import { describe, expect, it, vi } from 'vitest';
import { createDataGridEngine, DataGridEngine } from './engine';
import { defineDataGridPlugin } from './plugin';
import { paginationPlugin } from './pagination';
import { keysOf, makeEngine, makeProducts, type Product } from './testing';

describe('engine odds and ends', () => {
    it('reportError receives the problems instead of the console', () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const reports: string[] = [];
        const engine = createDataGridEngine({ data: makeProducts(2), reportError: (_e, m) => reports.push(m) });
        engine.registerColumn({
            field: 'x',
            valueGetter: () => {
                throw new Error('x');
            }
        });
        engine.getValue(0, 'x');
        expect(reports).toHaveLength(1);
        expect(spy).not.toHaveBeenCalled();
        spy.mockRestore();
    });

    it('setLocaleText replaces single texts of the announcements', () => {
        const engine = makeEngine({}, 3);
        engine.setLocaleText({ sortedDescending: 'Orden descendente por {field}' });
        engine.toggleSort('price');
        engine.toggleSort('price');
        expect(engine.drainAnnouncements().map((a) => a.text)).toEqual(['Sorted by price, ascending', 'Orden descendente por price']);
        expect(engine.localeText().empty).toBe('No rows to show');
    });

    it('the row count announcement uses the translated plural forms', () => {
        vi.useFakeTimers();
        try {
            const engine = makeEngine({ localeText: { rowCount: { one: '1 fila', other: '{count} filas' } } }, 2000);
            engine.setFilters({ id: { value: 1500, matchMode: 'gt' } });
            vi.advanceTimersByTime(600);
            expect(engine.drainAnnouncements().map((a) => a.text)).toEqual(['500 filas']);
            engine.configure({ locale: 'en-US' });
            engine.setFilters({ id: { value: 1, matchMode: 'gt' } });
            vi.advanceTimersByTime(600);
            expect(engine.drainAnnouncements().map((a) => a.text)).toEqual(['1,999 filas']);
        } finally {
            vi.useRealTimers();
        }
    });

    it('executeCommand gives a command the active cell', () => {
        const seen: unknown[] = [];
        const plugin = defineDataGridPlugin('cmd', (ctx) => (ctx.registerCommand('cmd.go', (c) => seen.push(c), { description: 'go' }), {}));
        const engine = createDataGridEngine({ data: makeProducts(3), dataKey: 'id', plugins: [plugin] });
        engine.registerColumn({ field: 'id' });
        engine.focusCell(2, 'id');
        engine.executeCommand('cmd.go', { n: 1 });
        engine.executeCommand('cmd.go', { originalEvent: 'e' });
        expect(seen).toEqual([
            { args: { n: 1 }, cell: { field: 'id', key: 2 } },
            { cell: { field: 'id', key: 2 }, originalEvent: 'e' }
        ]);
    });

    it('getPluginCache reaches the cache of a plugin that has a stage', () => {
        const engine = makeEngine({ plugins: [paginationPlugin({ paginator: true, rows: 5 })] }, 12);
        engine.getRowIndex();
        expect(engine.getPluginCache('pagination')?.['unpaged']).toBeDefined();
        expect(engine.getPluginCache('nope')).toBeUndefined();
    });

    it('selectAll in cell mode selects every cell as one range', () => {
        const engine = makeEngine({ selectionMode: 'multiple', selectionUnit: 'cell' }, 5);
        engine.selectAll();
        expect(engine.getSelection().ranges).toHaveLength(1);
        expect(engine.getSelection().ranges[0]).toEqual({ end: { field: 'vendor.name', rowKey: 5 }, start: { field: 'id', rowKey: 1 } });
    });

    it('listens to getVersion per slice and for the whole grid', () => {
        const engine = makeEngine({}, 4);
        const total = engine.getVersion();
        engine.setSort([{ field: 'id', order: -1 }]);
        expect(engine.getVersion()).toBeGreaterThan(total);
        expect(engine.getVersion('sort')).toBeGreaterThan(0);
        expect(engine.getVersion('pagination')).toBe(0);
    });

    it('keeps working after destroy without throwing', () => {
        const engine = makeEngine({}, 4);
        engine.destroy();
        expect(() => {
            engine.setSort([{ field: 'id', order: -1 }]);
            engine.setFilters({ id: 1 });
            engine.announce('x');
        }).not.toThrow();
    });

    it('applyState with a partial snapshot touches only its sections', () => {
        const engine = makeEngine({}, 4);
        engine.setSort([{ field: 'id', order: -1 }]);
        engine.applyState({ filters: { id: { value: 1, matchMode: 'gt' } }, version: 2 });
        expect(engine.getSort()).toEqual([{ field: 'id', order: -1 }]);
        expect(keysOf(engine)).toEqual([4, 3, 2]);
        engine.applyState({ filterQuery: undefined, globalFilter: 'bracelet', version: 2 });
        expect(engine.getFilterQuery()).toBeNull();
    });

    it('getFormatterVersion changes with the locale', () => {
        const engine = makeEngine({}, 2);
        const v = engine.getFormatterVersion();
        engine.configure({ locale: 'de' });
        expect(engine.getFormatterVersion()).toBeGreaterThan(v);
    });

    it('configure can change boolean texts and the time zone', () => {
        const engine = makeEngine({ locale: 'en-US' }, 2);
        engine.configure({ booleanText: ['Si', 'No'], timeZone: 'UTC' });
        expect(engine.getFormatted(1, 'stock')).toBe('Si');
        engine.configure({ booleanText: null });
        expect(engine.getFormatted(1, 'stock')).toBe('Yes');
    });

    it('static helpers re-export the sort and text helpers', () => {
        expect(DataGridEngine.toggleSortMeta([], 'a')).toEqual([{ field: 'a', order: 1 }]);
        expect(DataGridEngine.normalizeSort([{ field: 'a', order: 1 }])).toEqual([{ field: 'a', order: 1 }]);
        expect(DataGridEngine.fillText('{x}', { x: 2 })).toBe('2');
        expect(DataGridEngine.sameSelection({ all: false, keys: new Set(), ranges: [] }, { all: false, keys: new Set(), ranges: [] })).toBe(true);
    });

    it('data given as the same rows with new objects keeps selection and filters', () => {
        const engine = makeEngine({ selectionMode: 'multiple' }, 6);
        engine.setFilters({ id: { value: 2, matchMode: 'gt' } });
        engine.selectFromClick(4, 'id');
        engine.setData(makeProducts(6).map((p) => ({ ...p, price: 1 })));
        expect(keysOf(engine)).toEqual([3, 4, 5, 6]);
        expect(engine.isSelected(4)).toBe(true);
        expect(engine.getValue(0, 'price')).toBe(1);
    });

    it('a transaction-like update of one cell value is read after refresh', () => {
        const data = makeProducts(3);
        const engine = createDataGridEngine<Product>({ data, dataKey: 'id' });
        engine.registerColumn({ field: 'price', dataType: 'number' });
        engine.setSort([{ field: 'price', order: 1 }]);
        const first = engine.getKey(0);
        data.forEach((row) => {
            row.price = 100 - row.id;
        });
        engine.refresh();
        expect(engine.getKey(0)).toBe(3);
        expect(first).not.toBe(3);
    });

    it('invalidateField through a plugin makes sort read a derived value again', () => {
        let factor = 1;
        const plugin = defineDataGridPlugin('derive', (ctx) => ({
            bump: () => {
                factor = -1;
                ctx.invalidateField('score');
            }
        }));
        const engine = createDataGridEngine({ data: makeProducts(4), dataKey: 'id', plugins: [plugin] });
        engine.registerColumn({ field: 'score', dataType: 'number', valueGetter: (row) => (row as Product).id * factor });
        engine.setSort([{ field: 'score', order: 1 }]);
        expect(keysOf(engine)).toEqual([1, 2, 3, 4]);
        engine.use(plugin)!.bump();
        expect(keysOf(engine)).toEqual([4, 3, 2, 1]);
    });

    it('a viewport with no size draws rows by the overscan alone and does not throw', () => {
        const engine = makeEngine({ overscan: 2 }, 10);
        expect(() => engine.getWindow()).not.toThrow();
        expect(engine.getRowWindow()).not.toBeNull();
        expect(makeEngine({}, 0).getRowWindow()).toBeNull();
    });

    it('columns declared with hideBelow need the visibility plugin only for the viewport width', () => {
        const engine = makeEngine({}, 2);
        engine.registerColumn({ field: 'extra', hideBelow: 5000 });
        engine.setViewport({ width: 800, height: 400 });
        expect(engine.columns.visible()).toContain('extra');
    });
});
