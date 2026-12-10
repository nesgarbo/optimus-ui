/**
 * Client pagination: the page and the rows per page, the stage that cuts the view into pages, and the row positions around it.
 * `paginationPlugin()` is a plugin of the stage `paginate`.
 */
import type { DataGridKey, DataGridPaginationApi, DataGridPaginationOptions, DataGridPaginationState, DataGridPlugin, RowIndex } from '@openng/optimus-ui/types/datagrid';
import type { DataGridEngine } from './engine';
import { defineDataGridPlugin, withPluginOptions } from './plugin';
import { deriveIndex } from './rows';
import { pageUnits, pagesByRoots, rootStarts } from './row-structure';
import { clamp, fillText } from './util';
import { pluralText } from './text';

/** Rows per page when nothing says otherwise. */
export const DEFAULT_ROWS_PER_PAGE = 10;

interface PaginationValue {
    readonly page: number;
    readonly paginator: boolean;
    readonly rows: number;
}

/** The page count for a number of rows: at least one page, even for an empty view. */
export function pageCountOf(total: number, rows: number): number {
    return Math.max(1, Math.ceil(total / Math.max(1, rows)));
}

/** The built in pagination plugin: pages cut from the view after the sort, the filters and the groups. */
export function paginationPlugin(options?: DataGridPaginationOptions): DataGridPlugin<DataGridPaginationOptions, DataGridPaginationApi> {
    const plugin = defineDataGridPlugin<DataGridPaginationOptions, DataGridPaginationApi>(
        'pagination',
        (context) => {
            const engine = context.engine as DataGridEngine;
            const initial = context.options ?? {};
            const state = context.defineState(
                {
                    pagination: {
                        page: Math.max(0, Math.trunc(initial.page ?? 0)),
                        paginator: initial.paginator === true,
                        rows: Math.max(1, Math.trunc(initial.rows ?? DEFAULT_ROWS_PER_PAGE))
                    } as PaginationValue
                },
                { core: true }
            );
            const cache = context.cache as { unpaged?: RowIndex | null; key?: string; result?: RowIndex };

            const unpaged = (): RowIndex | null => {
                engine.getRowIndex();
                return state.pagination.paginator ? (cache.unpaged ?? null) : null;
            };
            const effectivePage = (): number => {
                const p = state.pagination;
                const base = unpaged();
                const total = base ? pageUnits(base) : 0;
                return clamp(p.page, 0, pageCountOf(total, p.rows) - 1);
            };
            const text = (): { pageChanged: string } => ({ pageChanged: pluralText(engine.localeText().pageChanged, 1) });
            const announce = (): void => {
                const s = api.getState();
                engine.announce(fillText(text().pageChanged, { page: s.page + 1, pageCount: s.pageCount }));
            };

            const api: DataGridPaginationApi = {
                configure(next) {
                    const current = state.pagination;
                    const merged: PaginationValue = {
                        page: next.page === undefined ? current.page : Math.max(0, Math.trunc(next.page)),
                        paginator: next.paginator === undefined ? current.paginator : next.paginator,
                        rows: next.rows === undefined ? current.rows : Math.max(1, Math.trunc(next.rows))
                    };
                    if (merged.page === current.page && merged.paginator === current.paginator && merged.rows === current.rows) return;
                    state.pagination = merged;
                },
                getState(): DataGridPaginationState {
                    const p = state.pagination;
                    const index = engine.getRowIndex();
                    const base = unpaged();
                    const total = base ? pageUnits(base) : index.length;
                    if (!p.paginator) return { first: 0, page: 0, pageCount: 1, paginator: false, rows: p.rows, totalRecords: total, viewRows: index.length };
                    const pageCount = pageCountOf(total, p.rows);
                    const page = clamp(p.page, 0, pageCount - 1);
                    return { first: page * p.rows, page, pageCount, paginator: true, rows: p.rows, totalRecords: total, viewRows: total };
                },
                getUnpagedRows: unpaged,
                pageOfKey(key: DataGridKey) {
                    const base = unpaged();
                    if (!base) return -1;
                    const slot = engine.rowOfKey(key);
                    if (slot < 0) return -1;
                    for (let i = 0; i < base.length; i++) {
                        if (base.order[i] !== slot) continue;
                        if (!pagesByRoots(base)) return Math.floor(i / state.pagination.rows);
                        const starts = rootStarts(base);
                        let unit = 0;
                        while (unit + 1 < starts.length && (starts[unit + 1] as number) <= i) unit++;
                        return Math.floor(unit / state.pagination.rows);
                    }
                    return -1;
                },
                setPage(page) {
                    const p = state.pagination;
                    if (!p.paginator || !Number.isInteger(page)) return false;
                    const base = unpaged();
                    const count = pageCountOf(base ? pageUnits(base) : 0, p.rows);
                    if (page < 0 || page >= count || page === effectivePage()) return false;
                    state.pagination = { ...p, page };
                    engine.events.emit('pageChange', page);
                    announce();
                    return true;
                },
                setRows(rows) {
                    const p = state.pagination;
                    if (!Number.isInteger(rows) || rows < 1 || rows === p.rows) return false;
                    const pageBefore = effectivePage();
                    state.pagination = { ...p, page: 0, rows };
                    engine.events.emit('rowsChange', rows);
                    if (pageBefore !== 0) engine.events.emit('pageChange', 0);
                    if (p.paginator) announce();
                    return true;
                },
                viewOffset: () => (state.pagination.paginator ? effectivePage() * state.pagination.rows : 0),
                wantedRows: () => (state.pagination.paginator ? (effectivePage() + 1) * state.pagination.rows : 0)
            };

            context.defineStage('paginate', (ctx) => {
                const p = state.pagination;
                if (!p.paginator) {
                    cache.unpaged = null;
                    return ctx.input;
                }
                cache.unpaged = ctx.input;
                const byRoots = pagesByRoots(ctx.input);
                const pageCount = pageCountOf(pageUnits(ctx.input), p.rows);
                const page = clamp(p.page, 0, pageCount - 1);
                const key = `${ctx.input.version}/${page}/${p.rows}`;
                if (cache.key === key && cache.result) return cache.result;
                let first = page * p.rows;
                let end = Math.min(ctx.input.length, first + p.rows);
                if (byRoots) {
                    // A page holds its root nodes with their open descendants, so it can show more rows than `rows`.
                    const starts = rootStarts(ctx.input);
                    first = starts[page * p.rows] ?? ctx.input.length;
                    end = starts[(page + 1) * p.rows] ?? ctx.input.length;
                }
                const length = Math.max(0, end - first);
                const result = deriveIndex(ctx.input, ctx.input.order.slice(first, end), length, ctx.input.depths ? { depths: ctx.input.depths.slice(first, end) } : {});
                cache.key = key;
                cache.result = result;
                return result;
            });

            // A new sort or filter goes back to the first page, unless the same change set the page (a restored state does).
            const stop = engine.onChange((dirty) => {
                if (!(dirty.has('sort') || dirty.has('filters')) || dirty.has('pagination')) return;
                const p = state.pagination;
                if (!p.paginator || p.page === 0) return;
                state.pagination = { ...p, page: 0 };
                engine.events.emit('pageChange', 0);
            });
            context.onUnmounted(stop);
            return api;
        },
        { contributes: { stateKeys: ['page', 'rows'] }, modes: ['client', 'server', 'infinite'] }
    );
    return options ? withPluginOptions(plugin, options) : plugin;
}
