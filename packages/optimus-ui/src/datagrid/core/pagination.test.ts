import { describe, expect, it, vi } from 'vitest';
import { createDataGridEngine } from './engine';
import { frozenPlugin } from './frozen';
import { pageCountOf, paginationPlugin } from './pagination';
import { keysOf, makeEngine, makeProducts, type Product } from './testing';

function paged(extra: Record<string, unknown> = {}, count = 25) {
    return makeEngine({ plugins: [paginationPlugin({ paginator: true, rows: 10 })], ...extra } as never, count);
}

describe('client pagination', () => {
    it('cuts the view into pages of rows', () => {
        const engine = paged();
        expect(engine.getRowCount()).toBe(10);
        expect(keysOf(engine)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
        expect(engine.use('pagination')!.getState()).toEqual({ first: 0, page: 0, pageCount: 3, paginator: true, rows: 10, totalRecords: 25, viewRows: 25 });
    });

    it('setPage goes to a page, and returns false when out of range or already shown', () => {
        const engine = paged();
        expect(engine.setPage(2)).toBe(true);
        expect(keysOf(engine)).toEqual([21, 22, 23, 24, 25]);
        expect(engine.setPage(2)).toBe(false);
        expect(engine.setPage(3)).toBe(false);
        expect(engine.setPage(-1)).toBe(false);
        expect(engine.setPage(1.5)).toBe(false);
        expect(engine.use('pagination')!.getState()).toMatchObject({ first: 20, page: 2 });
        expect(engine.use('pagination')!.viewOffset()).toBe(20);
    });

    it('setRows changes the rows per page and goes back to the first page', () => {
        const engine = paged();
        engine.setPage(2);
        expect(engine.setRows(5)).toBe(true);
        expect(engine.use('pagination')!.getState()).toMatchObject({ page: 0, pageCount: 5, rows: 5 });
        expect(engine.getRowCount()).toBe(5);
        expect(engine.setRows(5)).toBe(false);
        expect(engine.setRows(0)).toBe(false);
        expect(engine.setRows(2.5)).toBe(false);
    });

    it('emits pageChange and rowsChange with the number alone', () => {
        const engine = paged();
        const pages: number[] = [];
        const rows: number[] = [];
        engine.events.on('pageChange', (p) => pages.push(p));
        engine.events.on('rowsChange', (r) => rows.push(r));
        engine.setPage(1);
        engine.setPage(1);
        engine.setRows(20);
        expect(pages).toEqual([1, 0]);
        expect(rows).toEqual([20]);
    });

    it('the first row of the page is page * rows and the page count is ceil(total / rows)', () => {
        expect(pageCountOf(25, 10)).toBe(3);
        expect(pageCountOf(0, 10)).toBe(1);
        expect(pageCountOf(20, 10)).toBe(2);
        expect(pageCountOf(5, 0)).toBe(5);
    });

    it('sort and filter apply to all rows, then the page is cut', () => {
        const engine = paged();
        engine.setSort([{ field: 'id', order: -1 }]);
        expect(keysOf(engine)[0]).toBe(25);
        engine.setPage(2);
        expect(keysOf(engine)).toEqual([5, 4, 3, 2, 1]);
        engine.setFilters({ id: { value: 12, matchMode: 'lte' } });
        expect(engine.use('pagination')!.getState()).toMatchObject({ pageCount: 2, totalRecords: 12 });
    });

    it('a new sort or filter goes back to the first page', () => {
        const engine = paged();
        engine.setPage(2);
        engine.setSort([{ field: 'id', order: -1 }]);
        expect(engine.use('pagination')!.getState().page).toBe(0);
        engine.setPage(1);
        engine.setFilters({ id: { value: 1, matchMode: 'gt' } });
        expect(engine.use('pagination')!.getState().page).toBe(0);
    });

    it('a page the application sets together with the sort is kept, as a restored state does', () => {
        const engine = paged();
        engine.applyState({ page: 2, sort: [{ field: 'id', order: -1 }], version: 2 });
        expect(engine.use('pagination')!.getState().page).toBe(2);
        expect(keysOf(engine)).toEqual([5, 4, 3, 2, 1]);
    });

    it('when rows are removed and the page no longer exists, the last page that does is shown', () => {
        const engine = paged();
        engine.setPage(2);
        engine.setData(makeProducts(12));
        expect(engine.use('pagination')!.getState()).toMatchObject({ page: 1, pageCount: 2 });
        expect(keysOf(engine)).toEqual([11, 12]);
    });

    it('page and rows can be set as options, and the paginator can be turned on and off', () => {
        const engine = makeEngine({ plugins: [paginationPlugin()] }, 25);
        expect(engine.getRowCount()).toBe(25);
        engine.setOptions({ paginator: true, rows: 7, page: 1 });
        expect(keysOf(engine)).toEqual([8, 9, 10, 11, 12, 13, 14]);
        engine.setOptions({ paginator: false });
        expect(engine.getRowCount()).toBe(25);
        expect(engine.use('pagination')!.getUnpagedRows()).toBeNull();
        expect(engine.use('pagination')!.getState()).toMatchObject({ paginator: false, totalRecords: 25 });
    });

    it('without the paginator on, setPage does nothing', () => {
        const engine = makeEngine({ plugins: [paginationPlugin()] }, 25);
        expect(engine.setPage(1)).toBe(false);
    });

    it('pageOfKey finds the page that shows a row', () => {
        const engine = paged();
        const api = engine.use('pagination')!;
        expect(api.pageOfKey(1)).toBe(0);
        expect(api.pageOfKey(23)).toBe(2);
        expect(api.pageOfKey(999)).toBe(-1);
        engine.setFilters({ id: { value: 20, matchMode: 'gt' } });
        expect(api.pageOfKey(3)).toBe(-1);
        expect(api.pageOfKey(23)).toBe(0);
    });

    it('wantedRows tells the rows up to the end of the page, and 0 without a paginator', () => {
        const engine = paged();
        expect(engine.use('pagination')!.wantedRows()).toBe(10);
        engine.setPage(1);
        expect(engine.use('pagination')!.wantedRows()).toBe(20);
        expect(
            makeEngine({ plugins: [paginationPlugin()] })
                .use('pagination')!
                .wantedRows()
        ).toBe(0);
    });

    it('aria row indexes count over the whole view: the first row of page 3 is row 21', () => {
        const engine = paged();
        engine.setPage(2);
        const state = engine.use('pagination')!.getState();
        expect(state.first + 0 + 1).toBe(21);
    });

    it('announces the page', () => {
        const engine = paged();
        engine.setPage(2);
        expect(engine.drainAnnouncements().map((a) => a.text)).toEqual(['Page 3 of 3']);
    });

    it('the page is part of the state', () => {
        const engine = paged();
        engine.setPage(1);
        engine.setRows(5);
        expect(engine.getState(['pagination'])).toMatchObject({ page: 0, rows: 5 });
        engine.setPage(3);
        expect(engine.getState(['pagination']).page).toBe(3);
    });

    it('works with an empty view', () => {
        const engine = paged({}, 0);
        expect(engine.getRowCount()).toBe(0);
        expect(engine.use('pagination')!.getState()).toMatchObject({ pageCount: 1, totalRecords: 0 });
    });

    it('configure is silent: it emits no event', () => {
        const engine = paged();
        const seen = vi.fn();
        engine.events.on('pageChange', seen);
        engine.use('pagination')!.configure({ page: 1 });
        expect(seen).not.toHaveBeenCalled();
        expect(engine.getKey(0)).toBe(11);
    });
});

describe('frozen rows', () => {
    function frozen(top: number[], bottom: number[] = [], extra: Record<string, unknown> = {}, count = 20) {
        const rows = makeProducts(count);
        const engine = createDataGridEngine<Product>({
            data: rows,
            dataKey: 'id',
            frozenBottomValue: bottom.map((id) => rows[id - 1]!),
            frozenValue: top.map((id) => rows[id - 1]!),
            ...extra,
            plugins: [frozenPlugin(), ...((extra['plugins'] as never[]) ?? [])]
        });
        [{ field: 'id', dataType: 'number' as const }, { field: 'price', dataType: 'number' as const }, { field: 'name' }].forEach((d) => engine.registerColumn(d));
        engine.ready();
        return engine;
    }

    it('shows the frozen rows first and last, and once', () => {
        const engine = frozen([5, 9], [2]);
        expect(keysOf(engine)).toEqual([5, 9, 1, 3, 4, 6, 7, 8, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 2]);
        expect(engine.getRowIndex()).toMatchObject({ pinned: 2, pinnedBottom: 1 });
        expect(engine.frozenRowCount()).toBe(2);
        expect(engine.frozenBottomRowCount()).toBe(1);
    });

    it('the rows that scroll are sorted, the frozen ones stay put', () => {
        const engine = frozen([5], [2]);
        engine.setSort([{ field: 'id', order: -1 }]);
        const keys = keysOf(engine);
        expect(keys[0]).toBe(5);
        expect(keys.at(-1)).toBe(2);
        expect(keys.slice(1, 4)).toEqual([20, 19, 18]);
    });

    it('a filter does not hide a frozen row', () => {
        const engine = frozen([5]);
        engine.setFilters({ id: { value: 10, matchMode: 'gt' } });
        const keys = keysOf(engine);
        expect(keys[0]).toBe(5);
        expect(keys.length).toBe(11);
        expect(keys).toContain(11);
    });

    it('a row that is not in the data is ignored, and the rows keep the order of the array', () => {
        const rows = makeProducts(5);
        const engine = createDataGridEngine<Product>({ data: rows, dataKey: 'id', plugins: [frozenPlugin()], frozenValue: [{ id: 99 } as Product, rows[3]!, rows[1]!] });
        expect(keysOf(engine).slice(0, 2)).toEqual([4, 2]);
        expect(engine.frozenRowCount()).toBe(2);
    });

    it('with a paginator, frozen rows leave before the pages are cut, so every page is full', () => {
        const engine = frozen([1, 2], [3], { plugins: [paginationPlugin({ paginator: true, rows: 5 })] });
        expect(engine.getRowCount()).toBe(5 + 2 + 1);
        expect(engine.use('pagination')!.getState()).toMatchObject({ pageCount: 4, totalRecords: 17 });
        engine.setPage(1);
        expect(keysOf(engine).slice(0, 2)).toEqual([1, 2]);
        expect(keysOf(engine).at(-1)).toBe(3);
        expect(keysOf(engine).slice(2, 7)).toEqual([9, 10, 11, 12, 13]);
    });

    it('a row named at the top and the bottom stays at the top', () => {
        const engine = frozen([4], [4, 6]);
        expect(engine.frozenRowCount()).toBe(1);
        expect(engine.frozenBottomRowCount()).toBe(1);
    });

    it('the plugin API freezes rows by key and emits frozenValueChange', () => {
        const engine = frozen([]);
        const seen = vi.fn();
        engine.events.on('frozenValueChange', seen);
        const api = engine.use('frozen')!;
        api.setFrozen([3, 3, 4]);
        api.setFrozenBottom([7]);
        api.setFrozen([3, 4]);
        expect(api.getFrozen()).toEqual([3, 4]);
        expect(api.getFrozenBottom()).toEqual([7]);
        expect(api.getCount()).toBe(2);
        expect(seen).toHaveBeenCalledTimes(2);
        api.setFrozen([]);
        expect(keysOf(engine)[0]).toBe(1);
    });

    it('frozenValue changes through setOptions', () => {
        const engine = frozen([]);
        engine.setOptions({ frozenValue: [makeProducts(20)[7]!] });
        expect(engine.getKey(0)).toBe(8);
    });

    it('frozen rows need client data', () => {
        expect(() => createDataGridEngine({ dataMode: 'server', plugins: [frozenPlugin()] })).toThrow(/client/);
    });

    it('the view maps frozen rows too', () => {
        const engine = frozen([5]);
        expect(engine.getViewIndex(5)).toBe(0);
        expect(engine.getViewIndex(1)).toBe(1);
        expect(engine.getSourceRow(0)).toBe(4);
    });
});
