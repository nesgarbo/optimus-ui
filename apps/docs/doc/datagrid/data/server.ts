import { signal } from '@angular/core';
import type { DataGridColumnFilterMeta, DataGridDataSource, DataGridFilterMeta, DataGridGlobalFilter, DataGridRowsRequest, DataGridSortMeta } from '@openng/optimus-ui/datagrid';

export interface MockServerStats {
    received: number;
    answered: number;
    cancelled: number;
    last: string;
}

export interface MockServerOptions {
    latency?: readonly [number, number];
    sum?: readonly string[];
    countRows?: boolean;
}

type Row = Record<string, unknown>;

const compare = (a: unknown, b: unknown): number => {
    if (a == null || b == null) return a == null && b == null ? 0 : a == null ? 1 : -1;

    if (typeof a === 'number' && typeof b === 'number') return a - b;

    return String(a).localeCompare(String(b));
};

function passes(value: unknown, mode: string, wanted: unknown): boolean {
    const text = String(value ?? '').toLowerCase();
    const needle = String(wanted ?? '').toLowerCase();

    switch (mode) {
        case 'contains':
            return text.includes(needle);
        case 'notContains':
            return !text.includes(needle);
        case 'startsWith':
            return text.startsWith(needle);
        case 'endsWith':
            return text.endsWith(needle);
        case 'equals':
            return typeof value === 'number' ? value === Number(wanted) : text === needle;
        case 'notEquals':
            return typeof value === 'number' ? value !== Number(wanted) : text !== needle;
        case 'lt':
            return Number(value) < Number(wanted);
        case 'lte':
            return Number(value) <= Number(wanted);
        case 'gt':
            return Number(value) > Number(wanted);
        case 'gte':
            return Number(value) >= Number(wanted);

        case 'between': {
            const [low, high] = wanted as [unknown, unknown];

            return Number(value) >= Number(low) && Number(value) <= Number(high);
        }

        default:
            return true;
    }
}

function constraintsOf(entry: unknown): { value: unknown; matchMode: string }[] {
    const filter: DataGridColumnFilterMeta = typeof entry === 'object' && entry !== null && !Array.isArray(entry) ? entry : { value: entry, matchMode: 'contains' };
    const list = filter.constraints ?? [{ value: filter.value, matchMode: filter.matchMode ?? 'contains' }];

    return list
        .filter(({ value, matchMode }) => matchMode === 'isEmpty' || matchMode === 'isNotEmpty' || (value !== undefined && value !== null && value !== '' && !(Array.isArray(value) && value.length === 0)))
        .map(({ value, matchMode }) => ({ value, matchMode }));
}

function filtered(rows: readonly Row[], filters: DataGridFilterMeta, global: DataGridGlobalFilter | undefined): Row[] {
    const fields = Object.entries(filters)
        .map(([field, entry]) => [field, (entry as DataGridColumnFilterMeta | null)?.operator ?? 'and', constraintsOf(entry)] as const)
        .filter(([, , rules]) => rules.length > 0);

    if (fields.length === 0 && !global) return [...rows];

    return rows.filter((row) => {
        for (const [field, operator, rules] of fields) {
            const results = rules.map((rule) => passes(row[field], rule.matchMode, rule.value));

            if (!(operator === 'or' ? results.some(Boolean) : results.every(Boolean))) return false;
        }

        return !global || global.fields.some((field) => passes(row[field], global.matchMode, global.value));
    });
}

const collator = new Intl.Collator(undefined, { numeric: true });

function sortKeys(rows: readonly Row[], field: string): Float64Array {
    const keys = new Float64Array(rows.length);
    const texts = new Map<string, number>();

    for (let i = 0; i < rows.length; i++) {
        const value = rows[i][field];

        if (value == null) keys[i] = Infinity;
        else if (typeof value === 'number') keys[i] = value;
        else texts.set(String(value), 0);
    }

    if (texts.size > 0) {
        const ranked = [...texts.keys()].sort(collator.compare);

        for (let rank = 0; rank < ranked.length; rank++) texts.set(ranked[rank], rank);

        for (let i = 0; i < rows.length; i++) {
            const value = rows[i][field];

            if (value != null && typeof value !== 'number') keys[i] = texts.get(String(value))!;
        }
    }

    return keys;
}

function sorted(rows: Row[], sort: readonly DataGridSortMeta[]): Row[] {
    if (sort.length === 0) return rows;

    const keys = sort.map(({ field }) => sortKeys(rows, field));
    const order = Array.from({ length: rows.length }, (_, i) => i);

    order.sort((a, b) => {
        for (let k = 0; k < keys.length; k++) {
            const c = keys[k][a] - keys[k][b];

            if (c !== 0 && c === c) return c * sort[k].order;
        }

        return a - b;
    });

    return order.map((i) => rows[i]);
}

function wait(ms: number, signalToWatch: AbortSignal): Promise<void> {
    return new Promise((resolve, reject) => {
        const cancel = () => {
            clearTimeout(timer);
            reject(new DOMException('The request was cancelled.', 'AbortError'));
        };

        const timer = setTimeout(resolve, ms);

        if (signalToWatch.aborted) cancel();
        else signalToWatch.addEventListener('abort', cancel, { once: true });
    });
}

export function createMockServer<T extends object>(rows: readonly T[], options: MockServerOptions = {}) {
    const [min, max] = options.latency ?? [150, 400];
    const stats = signal<MockServerStats>({ received: 0, answered: 0, cancelled: 0, last: 'no request yet' });
    let memo: { key: string; rows: Row[] } | null = null;

    const query = (request: DataGridRowsRequest): Row[] => {
        const groupBy = request.groupBy ?? [];
        const path = request.groupKeys ?? [];
        const key = JSON.stringify([request.sort, request.filters, request.globalFilter, groupBy, path]);

        if (memo?.key === key) return memo.rows;

        let matching = filtered(rows as readonly Row[], request.filters, request.globalFilter);

        for (let level = 0; level < path.length; level++) matching = matching.filter((row) => row[groupBy[level]] === path[level]);

        const result = path.length < groupBy.length ? summaries(matching, groupBy[path.length], request.sort) : sorted(matching, request.sort);

        memo = { key, rows: result };

        return result;
    };

    const summaries = (matching: Row[], field: string, sort: readonly DataGridSortMeta[]): Row[] => {
        const groups = new Map<unknown, Row>();

        for (const row of matching) {
            const group = groups.get(row[field]) ?? { [field]: row[field], count: 0 };

            group['count'] = (group['count'] as number) + 1;

            for (const sum of options.sum ?? []) group[sum] = Math.round((((group[sum] as number) ?? 0) + (row[sum] as number)) * 100) / 100;

            groups.set(row[field], group);
        }

        const direction = sort.find((meta) => meta.field === field)?.order ?? 1;

        return [...groups.values()].sort((a, b) => compare(a[field], b[field]) * direction);
    };

    const dataSource: DataGridDataSource<T> = {
        async getRows(request) {
            stats.update((current) => ({ ...current, received: current.received + 1, last: `rows ${request.start} to ${request.end}${request.groupKeys?.length ? ` of ${request.groupKeys.join(' / ')}` : ''}` }));

            try {
                await wait(min + Math.random() * (max - min), request.signal);
            } catch (error) {
                stats.update((current) => ({ ...current, cancelled: current.cancelled + 1 }));

                throw error;
            }

            const all = query(request);

            stats.update((current) => ({ ...current, answered: current.answered + 1 }));

            const rows = all.slice(request.start, request.end) as unknown as T[];

            return options.countRows === false ? { rows, hasMore: request.end < all.length } : { rows, rowCount: all.length };
        }
    };

    return { dataSource, stats: stats.asReadonly() };
}
