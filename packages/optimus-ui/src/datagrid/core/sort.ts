/**
 * Sorting: single and multi sort, removable sort, custom comparators, empty values and locale collation, and the text of its announcements.
 * `sortPlugin()` is built in: the engine installs it first in every grid.
 */
import type {
    ColumnVector,
    DataGridColumnDef,
    DataGridComparator,
    DataGridDataType,
    DataGridPlugin,
    DataGridProcessContext,
    DataGridSortApi,
    DataGridSortHeaderProps,
    DataGridSortMeta,
    DataGridSortOrder,
    DataGridSortStats,
    DataGridSortToggleOptions,
    RowIndex
} from '@openng/optimus-ui/types/datagrid';
import { vectorDataType } from './columnar';
import { patchSortedIndex } from './live-patch';
import { fastSortRowIndex, FAST_SORT_MIN_ROWS } from './worker';
import type { DataGridEngine } from './engine';
import { toTime } from './format';
import { defineDataGridPlugin } from './plugin';
import { createRowIndex } from './rows';
import { fillText, isEmptyValue } from './util';

/** Normalizes a sort: drops entries with no direction and repeated fields, and keeps one entry in `single` mode. */
export function normalizeSort(meta: readonly DataGridSortMeta[] | null | undefined, single = false): DataGridSortMeta[] {
    const out: DataGridSortMeta[] = [];
    const seen = new Set<string>();
    for (const item of meta ?? []) {
        if (!item || typeof item.field !== 'string' || (item.order !== 1 && item.order !== -1) || seen.has(item.field)) continue;
        seen.add(item.field);
        out.push({ field: item.field, order: item.order });
    }
    return single ? out.slice(0, 1) : out;
}

/** Whether two sorts order the rows the same way. */
export function sameSort(a: readonly DataGridSortMeta[], b: readonly DataGridSortMeta[]): boolean {
    if (a.length !== b.length) return false;
    return a.every((item, i) => item.field === (b[i] as DataGridSortMeta).field && item.order === (b[i] as DataGridSortMeta).order);
}

/**
 * The sort after a click on a column. A plain click sorts by that column alone, a modified one (`multiple`) adds it last or cycles it in
 * place. Order cycles ascending, descending, and with `removable` off the sort.
 */
export function toggleSortMeta(current: readonly DataGridSortMeta[], field: string, options: DataGridSortToggleOptions = {}): DataGridSortMeta[] {
    const existing = current.find((item) => item.field === field);
    const order = existing?.order ?? 0;
    const next: DataGridSortOrder = order === 0 ? 1 : order === 1 ? -1 : options.removable ? 0 : 1;
    if (!options.multiple) return next === 0 ? [] : [{ field, order: next }];
    if (!existing) return [...current, { field, order: 1 }];
    if (next === 0) return current.filter((item) => item.field !== field);
    return current.map((item) => (item.field === field ? { field, order: next } : item));
}

/** The announcement of a sort change: one message for every sorted column, joined with `sortJoin`, or the removal message. */
export function sortAnnouncement(
    texts: { sortedAscending: string; sortedDescending: string; sortRemoved: string; sortJoin: string },
    titleOf: (field: string) => string,
    before: readonly DataGridSortMeta[],
    after: readonly DataGridSortMeta[]
): string {
    const removed = before.filter((item) => !after.some((a) => a.field === item.field));
    if (removed.length > 0) return fillText(texts.sortRemoved, { field: titleOf((removed[0] as DataGridSortMeta).field) });
    return after.map((item) => fillText(item.order === 1 ? texts.sortedAscending : texts.sortedDescending, { field: titleOf(item.field) })).join(texts.sortJoin);
}

interface SortKeys {
    /** Position in the filtered list: true for an empty value. */
    readonly empty: Uint8Array;
    readonly compare: (i: number, j: number) => number;
}

function buildKeys(ctx: DataGridProcessContext, input: RowIndex, field: string, def: DataGridColumnDef | undefined, dataType: DataGridDataType): SortKeys {
    const n = input.length;
    const empty = new Uint8Array(n);
    const order = input.order;
    const read = (i: number): unknown => ctx.source.getValue(order[i] as number, field);
    const vector = def?.comparator || def?.valueGetter ? undefined : ctx.source.vector?.(field);
    if (vector && vectorDataType(vector) === dataType) return vectorKeys(ctx, input, vector);
    if (def?.comparator) {
        const values = new Array<unknown>(n);
        for (let i = 0; i < n; i++) {
            const value = read(i);
            values[i] = value;
            if (isEmptyValue(value)) empty[i] = 1;
        }
        const custom = def.comparator as DataGridComparator;
        return { empty, compare: (i, j) => custom(values[i], values[j]) };
    }
    switch (dataType) {
        case 'number':
        case 'date':
        case 'boolean': {
            const keys = new Float64Array(n);
            for (let i = 0; i < n; i++) {
                const value = read(i);
                let key: number;
                if (isEmptyValue(value)) key = Number.NaN;
                else if (dataType === 'date') key = toTime(value);
                else if (dataType === 'boolean') key = value ? 1 : 0;
                else key = typeof value === 'number' ? value : Number(value);
                if (Number.isNaN(key)) empty[i] = 1;
                keys[i] = key;
            }
            return { empty, compare: (i, j) => ((keys[i] as number) < (keys[j] as number) ? -1 : (keys[i] as number) > (keys[j] as number) ? 1 : 0) };
        }
        case 'bigint': {
            const keys = new Array<bigint>(n);
            for (let i = 0; i < n; i++) {
                const value = read(i);
                if (isEmptyValue(value)) {
                    empty[i] = 1;
                    keys[i] = 0n;
                } else {
                    try {
                        keys[i] = typeof value === 'bigint' ? value : BigInt(value as number);
                    } catch {
                        empty[i] = 1;
                        keys[i] = 0n;
                    }
                }
            }
            return { empty, compare: (i, j) => ((keys[i] as bigint) < (keys[j] as bigint) ? -1 : (keys[i] as bigint) > (keys[j] as bigint) ? 1 : 0) };
        }
        default: {
            // Text is ranked once per column and locale, so a comparison is two integer reads and never calls the collator.
            const texts = new Array<string>(n);
            const distinct = new Set<string>();
            for (let i = 0; i < n; i++) {
                const value = read(i);
                if (isEmptyValue(value)) {
                    empty[i] = 1;
                    texts[i] = '';
                    continue;
                }
                const text = value instanceof Date ? String(value.getTime()) : String(value);
                texts[i] = text;
                distinct.add(text);
            }
            const sorted = [...distinct].sort(ctx.collation.compare);
            const rank = new Map<string, number>();
            sorted.forEach((text, index) => rank.set(text, index));
            const ranks = new Int32Array(n);
            for (let i = 0; i < n; i++) ranks[i] = empty[i] ? 0 : (rank.get(texts[i] as string) as number);
            return { empty, compare: (i, j) => (ranks[i] as number) - (ranks[j] as number) };
        }
    }
}

/** The sort keys of a column read straight from its typed vector: no row object and no value read through the engine. */
function vectorKeys(ctx: DataGridProcessContext, input: RowIndex, vector: ColumnVector): SortKeys {
    const n = input.length;
    const order = input.order;
    const empty = new Uint8Array(n);
    const nulls = vector.nulls;
    if (vector.type === 'string') {
        const { codes, dictionary } = vector;
        const byCode = Array.from({ length: dictionary.length }, (_, code) => code).sort((a, b) => ctx.collation.compare(dictionary[a] as string, dictionary[b] as string));
        const rankOfCode = new Int32Array(dictionary.length);
        let rank = 0;
        for (let i = 0; i < byCode.length; i++) {
            if (i > 0 && dictionary[byCode[i] as number] !== dictionary[byCode[i - 1] as number]) rank++;
            rankOfCode[byCode[i] as number] = rank;
        }
        const ranks = new Int32Array(n);
        for (let i = 0; i < n; i++) {
            const row = order[i] as number;
            const code = codes[row] as number;
            if ((nulls !== undefined && ((nulls[row >>> 5] as number) >>> (row & 31)) % 2 === 1) || dictionary[code] === '') empty[i] = 1;
            else ranks[i] = rankOfCode[code] as number;
        }
        return { compare: (i, j) => (ranks[i] as number) - (ranks[j] as number), empty };
    }
    if (vector.type === 'bigint') {
        const values = vector.values;
        const keys = new Array<bigint>(n);
        for (let i = 0; i < n; i++) {
            const row = order[i] as number;
            if (nulls !== undefined && ((nulls[row >>> 5] as number) >>> (row & 31)) % 2 === 1) {
                empty[i] = 1;
                keys[i] = 0n;
            } else keys[i] = values[row] as bigint;
        }
        return { compare: (i, j) => ((keys[i] as bigint) < (keys[j] as bigint) ? -1 : (keys[i] as bigint) > (keys[j] as bigint) ? 1 : 0), empty };
    }
    const values = vector.values as ArrayLike<number>;
    const keys = new Float64Array(n);
    for (let i = 0; i < n; i++) {
        const row = order[i] as number;
        const key = values[row] as number;
        if ((nulls !== undefined && ((nulls[row >>> 5] as number) >>> (row & 31)) % 2 === 1) || Number.isNaN(key)) empty[i] = 1;
        keys[i] = key;
    }
    return { compare: (i, j) => ((keys[i] as number) < (keys[j] as number) ? -1 : (keys[i] as number) > (keys[j] as number) ? 1 : 0), empty };
}

/**
 * Sorts the rows of an index by a sort. Stable: rows that tie keep the order they had. Empty values (`null`, `undefined`, `''`, NaN) are
 * placed by `nullOrder` and never reach a custom comparator.
 */
export function sortRowIndex(ctx: DataGridProcessContext, input: RowIndex, sort: readonly DataGridSortMeta[], dataTypeOf: (field: string) => DataGridSortDataType): RowIndex {
    const n = input.length;
    // Big sorts: typed key columns and the radix sort of the compute code, whatever thread this is.
    if (n >= FAST_SORT_MIN_ROWS) {
        const fast = fastSortRowIndex(ctx, input, sort, dataTypeOf);
        if (fast) return fast;
    }
    const fields = sort.map((item) => {
        const info = dataTypeOf(item.field);
        return { ...buildKeys(ctx, input, item.field, info.def, info.dataType), order: item.order };
    });
    const nullOrder = ctx.nullOrder;
    const positions = new Uint32Array(n);
    for (let i = 0; i < n; i++) positions[i] = i;
    const compare = (a: number, b: number): number => {
        for (const field of fields) {
            const ea = field.empty[a] as number;
            const eb = field.empty[b] as number;
            let result: number;
            if (ea || eb) {
                if (ea && eb) continue;
                const emptyFirst = nullOrder === 'first' && field.order === 1;
                result = ea ? (emptyFirst ? -1 : 1) : emptyFirst ? 1 : -1;
            } else {
                result = field.compare(a, b);
                if (field.order === -1) result = -result;
            }
            if (result !== 0) return result;
        }
        return a - b;
    };
    positions.sort(compare);
    const out = new Uint32Array(input.order.length);
    for (let k = 0; k < n; k++) out[k] = input.order[positions[k] as number] as number;
    return createRowIndex(out, n);
}

/** What the sort needs to know about a field: its definition and its data type. */
export interface DataGridSortDataType {
    readonly dataType: DataGridDataType;
    readonly def: DataGridColumnDef | undefined;
}

/** The built in sort plugin. A `sortPlugin()` later in the plugin list replaces it. */
export function sortPlugin(): DataGridPlugin<undefined, DataGridSortApi> {
    return defineDataGridPlugin<undefined, DataGridSortApi, DataGridSortApi>(
        'sort',
        (context) => {
            const engine = context.engine as DataGridEngine;
            const state = context.defineState({ sort: [] as readonly DataGridSortMeta[] }, { core: true });
            const stats: DataGridSortStats = { sorts: 0 };

            const api: DataGridSortApi = {
                clearSort: () => context.self.setSort([]),
                getComparator: (column) => (column.comparator ? (column.comparator as DataGridComparator) : null),
                getHeaderProps(field, options): DataGridSortHeaderProps {
                    const current = state.sort;
                    const index = current.findIndex((item) => item.field === field);
                    const order: DataGridSortOrder = index >= 0 ? (current[index] as DataGridSortMeta).order : 0;
                    const sortable = engine.getColumnDef(field)?.sortable !== false;
                    const priority = current.length > 1 && index >= 0 ? index + 1 : null;
                    void options;
                    return {
                        ariaSort: sortable ? (order === 1 ? 'ascending' : order === -1 ? 'descending' : 'none') : undefined,
                        description: priority === null ? null : fillText(engine.localeText().sortPriority, { position: priority }),
                        order,
                        priority,
                        sortable
                    };
                },
                getPendingRows: () => engine.getLivePending(),
                getSort: () => state.sort,
                getStats: () => stats,
                setSort(meta) {
                    const next = normalizeSort(meta, engine.options.sortMode === 'single');
                    if (sameSort(state.sort, next)) return;
                    state.sort = next;
                    engine.events.emit('sortChange', next);
                },
                toggle(field, options = {}) {
                    const column = engine.getColumnDef(field);
                    if (column?.sortable === false) return;
                    const multiple = engine.options.sortMode !== 'single' && options.multiple === true;
                    const removable = options.removable ?? engine.options.removableSort;
                    context.self.setSort(toggleSortMeta(state.sort, field, { multiple, removable }));
                }
            };

            context.defineStage('sort', (ctx) => {
                // Server and infinite data: the server sorts, so the rows stay in the order they arrived.
                if (ctx.dataMode !== 'client') return ctx.input;
                const sort = ctx.sort.filter((item) => item.order !== 0 && !ctx.derives(item.field));
                if (sort.length === 0) return ctx.input;
                const types = new Map<string, DataGridSortDataType>(sort.map((item) => [item.field, { dataType: engine.getDataType(item.field), def: engine.getColumnDef(item.field) }]));
                const key = [
                    ctx.input.version,
                    ctx.dataVersion,
                    ctx.rowsVersion,
                    ctx.nullOrder,
                    ctx.collation.locale,
                    (ctx.columns as { structureVersion?: number }).structureVersion ?? 0,
                    sort.map((item) => `${item.field}:${item.order}:${ctx.fieldVersion(item.field)}:${types.get(item.field)?.dataType}`).join('|')
                ].join('/');
                const cache = ctx.cache as { base?: string; key?: string; result?: RowIndex; rowState?: number };
                if (cache.key === key && cache.result) return cache.result;
                const base = [ctx.nullOrder, ctx.collation.locale, (ctx.columns as { structureVersion?: number }).structureVersion ?? 0, sort.map((item) => `${item.field}:${item.order}:${types.get(item.field)?.dataType}`).join('|')].join('/');
                // Rows changed in place (a transaction): patch the order kept from before instead of sorting every row again.
                const delta = cache.result && cache.base === base && cache.rowState !== undefined ? ctx.deltaSince?.(cache.rowState) : undefined;
                if (delta && cache.result) {
                    const patch = patchSortedIndex(ctx, cache.result, sort, (field) => types.get(field) as DataGridSortDataType, delta);
                    if (patch) {
                        stats.patches = (stats.patches ?? 0) + 1;
                        cache.key = key;
                        cache.result = patch.result;
                        cache.rowState = ctx.rowState ?? 0;
                        return patch.result;
                    }
                }
                // Big sorts (`dataGridWorker()`): the job runs elsewhere and the order on screen stays until it is done.
                if (ctx.compute) {
                    const job = ctx.compute.sort(ctx, sort, (field) => types.get(field) as DataGridSortDataType, key);
                    if (job === null) return cache.result && cache.result.length === ctx.input.length ? cache.result : ctx.input;
                    if (job) {
                        cache.key = key;
                        cache.base = base;
                        cache.rowState = ctx.rowState ?? 0;
                        cache.result = job;
                        return job;
                    }
                }
                stats.sorts++;
                const result = sortRowIndex(ctx, ctx.input, sort, (field) => types.get(field) as DataGridSortDataType);
                cache.key = key;
                cache.base = base;
                cache.rowState = ctx.rowState ?? 0;
                cache.result = result;
                return result;
            });

            return api;
        },
        { contributes: { dataTypes: ['string', 'number', 'date', 'boolean', 'bigint'] }, modes: ['client', 'server', 'infinite'] }
    );
}
