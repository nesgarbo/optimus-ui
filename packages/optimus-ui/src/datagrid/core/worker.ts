/**
 * `dataGridWorker(settings)`: sorting, filtering and the lookup of rows by key off the main thread from `workerThreshold` rows (200,000 by
 * default). The sort runs in a web worker on typed key columns; what cannot move to a worker (a comparator, a `valueGetter` over objects, a
 * custom filter function, a `rowFilter`) runs on the main thread in slices of `sliceMs`. While a job runs the previous order stays on screen
 * and the table is `aria-busy`; a new request cancels the running one. With no `Worker`, with `worker: false`, or when the worker fails
 * (a content security policy), the same code runs in the page in slices, and the plugin says so once.
 */
import type {
    ComputeTransport,
    DataGridColumnDef,
    DataGridDataType,
    DataGridFilterPlan,
    DataGridKey,
    DataGridPlugin,
    DataGridProcessContext,
    DataGridSortMeta,
    DataGridWorkerApi,
    DataGridWorkerOptions,
    DataGridWorkerSettings,
    DataGridWorkerStats,
    RowIndex
} from '@openng/optimus-ui/types/datagrid';
import { DataGridColumnarStore, vectorDataType, isNullAt } from './columnar';
import type { DataGridEngine } from './engine';
import { makeRowComparator, type PatchSortField } from './live-patch';
import { defineDataGridPlugin } from './plugin';
import { createRowIndex } from './rows';
import { toTime } from './format';
import { isEmptyValue } from './util';
import { workerEntry, workerSource, type DataGridComputeScope } from './worker-core';

export const DEFAULT_WORKER_THRESHOLD = 200_000;
export const DEFAULT_SLICE_MS = 5;
export const DEFAULT_RETAIN_MS = 10_000;

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Transports                                                                                                                           */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** Gives the thread back so the page can paint and take input: a scheduler yield, a message turn or a timeout. */
export function defaultYield(): Promise<void> {
    const scheduler = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
    if (scheduler && typeof scheduler.yield === 'function') return scheduler.yield();
    if (typeof MessageChannel === 'function') {
        return new Promise((resolve) => {
            const channel = new MessageChannel();
            channel.port1.onmessage = () => {
                channel.port1.close();
                resolve();
            };
            channel.port2.postMessage(0);
        });
    }
    return new Promise((resolve) => setTimeout(resolve, 0));
}

/** The transport that runs the compute code in the page, in slices of `sliceMs`. */
export function createInlineTransport(settings: { now?: () => number; sliceMs?: number; yieldNow?: () => Promise<void> } = {}): ComputeTransport {
    const now = settings.now ?? (() => (typeof performance !== 'undefined' ? performance.now() : Date.now()));
    const yieldNow = settings.yieldNow ?? defaultYield;
    let alive = true;
    const transport: ComputeTransport = {
        onerror: null,
        onmessage: null,
        postMessage(message) {
            // Delivered in a later turn, as a worker would.
            void Promise.resolve().then(() => {
                if (alive) scope.onmessage?.({ data: message });
            });
        },
        terminate() {
            alive = false;
        }
    };
    const scope: DataGridComputeScope = {
        onmessage: null,
        postMessage(message) {
            if (alive) transport.onmessage?.({ data: message });
        },
        slice: { defer: (callback) => void yieldNow().then(() => alive && callback()), ms: settings.sliceMs ?? DEFAULT_SLICE_MS, now }
    };
    workerEntry(scope);
    return transport;
}

/** Starts the module worker: from the file the application hosts (`workerUrl`), or from a blob URL made of the compute code. */
export function createDataGridWorker(settings: Pick<DataGridWorkerSettings, 'workerUrl'> = {}): ComputeTransport {
    const Ctor = (globalThis as { Worker?: new (url: string | URL, options?: { type?: string }) => ComputeTransport }).Worker;
    if (typeof Ctor !== 'function') throw new Error('this browser has no Worker');
    if (settings.workerUrl) return new Ctor(settings.workerUrl, { type: 'module' });
    const blob = new Blob([workerSource()], { type: 'text/javascript' });
    const url = URL.createObjectURL(blob);
    try {
        return new Ctor(url);
    } finally {
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
    }
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Key columns                                                                                                                          */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

interface ColumnPayload {
    empty: Uint8Array | null;
    kind: 'f64' | 'i32' | 'big';
    values: Float64Array | Int32Array | BigInt64Array;
}

/** The key column of one field, gathered in the order of the input rows; null for a column the worker cannot sort (a comparator). */
export function buildKeyColumn(ctx: DataGridProcessContext, field: string, def: DataGridColumnDef | undefined, dataType: DataGridDataType): ColumnPayload | null {
    if (def?.comparator) return null;
    const input = ctx.input;
    const n = input.length;
    const order = input.order;
    const vector = def?.valueGetter ? undefined : ctx.source.vector?.(field);
    const identity = input === ctx.identity;
    const read = (row: number): unknown => ctx.source.getValue(row, field);
    if (vector && vectorDataType(vector) === dataType) {
        if (vector.type === 'string') {
            const { codes, dictionary } = vector;
            const byCode = Array.from({ length: dictionary.length }, (_, code) => code).sort((a, b) => ctx.collation.compare(dictionary[a] as string, dictionary[b] as string));
            const rankOfCode = new Int32Array(dictionary.length);
            let rank = 0;
            for (let i = 0; i < byCode.length; i++) {
                if (i > 0 && dictionary[byCode[i] as number] !== dictionary[byCode[i - 1] as number]) rank++;
                rankOfCode[byCode[i] as number] = rank;
            }
            const values = new Int32Array(n);
            let empty: Uint8Array | null = null;
            for (let i = 0; i < n; i++) {
                const row = order[i] as number;
                const code = codes[row] as number;
                if (isNullAt(vector, row) || dictionary[code] === '') (empty ??= new Uint8Array(n))[i] = 1;
                else values[i] = rankOfCode[code] as number;
            }
            return { empty, kind: 'i32', values };
        }
        if (vector.type === 'bigint') {
            const values = new BigInt64Array(n);
            let empty: Uint8Array | null = null;
            for (let i = 0; i < n; i++) {
                const row = order[i] as number;
                if (isNullAt(vector, row)) (empty ??= new Uint8Array(n))[i] = 1;
                else values[i] = vector.values[row] as bigint;
            }
            return { empty, kind: 'big', values };
        }
        const source = vector.values as ArrayLike<number>;
        if (identity && vector.nulls === undefined && vector.type === 'number' && source instanceof Float64Array) return { empty: null, kind: 'f64', values: source };
        const values = new Float64Array(n);
        let empty: Uint8Array | null = null;
        for (let i = 0; i < n; i++) {
            const row = order[i] as number;
            if (isNullAt(vector, row)) (empty ??= new Uint8Array(n))[i] = 1;
            else values[i] = source[row] as number;
        }
        return { empty, kind: 'f64', values };
    }
    switch (dataType) {
        case 'number':
        case 'date':
        case 'boolean': {
            const values = new Float64Array(n);
            let empty: Uint8Array | null = null;
            for (let i = 0; i < n; i++) {
                const value = read(order[i] as number);
                const key = isEmptyValue(value) ? Number.NaN : dataType === 'date' ? toTime(value) : dataType === 'boolean' ? (value ? 1 : 0) : typeof value === 'number' ? value : Number(value);
                if (Number.isNaN(key)) (empty ??= new Uint8Array(n))[i] = 1;
                values[i] = key;
            }
            return { empty, kind: 'f64', values };
        }
        case 'bigint': {
            const values = new BigInt64Array(n);
            let empty: Uint8Array | null = null;
            for (let i = 0; i < n; i++) {
                const value = read(order[i] as number);
                try {
                    if (isEmptyValue(value)) (empty ??= new Uint8Array(n))[i] = 1;
                    else values[i] = typeof value === 'bigint' ? value : BigInt(value as number);
                } catch {
                    (empty ??= new Uint8Array(n))[i] = 1;
                }
            }
            return { empty, kind: 'big', values };
        }
        default: {
            const texts = new Array<string>(n);
            const distinct = new Set<string>();
            let empty: Uint8Array | null = null;
            for (let i = 0; i < n; i++) {
                const value = read(order[i] as number);
                if (isEmptyValue(value)) {
                    (empty ??= new Uint8Array(n))[i] = 1;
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
            const values = new Int32Array(n);
            for (let i = 0; i < n; i++) if (!empty || !empty[i]) values[i] = rank.get(texts[i] as string) as number;
            return { empty, kind: 'i32', values };
        }
    }
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* The plugin                                                                                                                           */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

interface Job {
    readonly id: number;
    readonly key: string;
    cancelled?: boolean;
    ended?: boolean;
    /** The answer of a grouping job: the group id of every row at each level. */
    ids?: readonly Int32Array[] | null;
    result: RowIndex | null;
    stop?: () => void;
}

/** The worker plugin with its parts given: a transport, a clock, a way to yield. `dataGridWorker` fills them with the browser's. */
export function workerPlugin(options?: DataGridWorkerOptions): DataGridPlugin<DataGridWorkerOptions, DataGridWorkerApi> {
    return defineDataGridPlugin<DataGridWorkerOptions, DataGridWorkerApi>(
        'worker',
        (context) => {
            const engine = context.engine as DataGridEngine;
            const opts: DataGridWorkerOptions = { ...(options ?? {}), ...(context.options ?? {}) };
            let threshold = Math.max(1, opts.workerThreshold ?? DEFAULT_WORKER_THRESHOLD);
            const sliceMs = Math.max(1, opts.sliceMs ?? DEFAULT_SLICE_MS);
            const retainMs = opts.retainMs ?? DEFAULT_RETAIN_MS;
            const now = opts.now ?? (() => (typeof performance !== 'undefined' ? performance.now() : Date.now()));
            const yieldNow = opts.yieldNow ?? defaultYield;
            const stats: DataGridWorkerStats = { cancelled: 0, executor: 'none', fallbacks: 0, jobs: 0, keys: null, stale: 0, threshold };
            let transport: ComputeTransport | null = null;
            let nextId = 1;
            const waiting = new Map<number, { fail: (error: unknown) => void; ok: (message: any) => void }>();
            const held = new Set<string>();
            const idle: Array<() => void> = [];
            let sortJob: Job | null = null;
            let filterJob: Job | null = null;
            let keysJobs: Job[] = [];
            let running = 0;
            let retainTimer: ReturnType<typeof setTimeout> | null = null;
            let fellBack = false;
            let destroyed = false;
            let lookupPromise: Promise<void> = Promise.resolve();
            let lookupFind: ((key: DataGridKey) => number) | null = null;
            const resend = new Map<string, ColumnPayload[]>();

            const busyChanged = (): void => {
                engine.use('server')?.setBusy(running > 0, running > 0);
                context.touch('worker.busy' as never);
                if (running === 0) for (const resolve of idle.splice(0)) resolve();
            };
            const begin = (): void => {
                running++;
                if (running === 1) busyChanged();
            };
            const end = (): void => {
                running = Math.max(0, running - 1);
                if (running === 0) busyChanged();
            };

            const fallback = (error: unknown): void => {
                if (!fellBack) {
                    fellBack = true;
                    try {
                        (opts.onFallback ?? (() => undefined))(error);
                    } catch {
                        /* a failing callback does not break the grid */
                    }
                }
                stats.fallbacks++;
                transport?.terminate();
                transport = null;
                held.clear();
                stats.executor = 'inline';
                const next = createInlineTransport({ now, sliceMs, yieldNow });
                attach(next);
                transport = next;
                // The columns the lost worker held go to the page's copy of the compute code, and the jobs waiting start again.
                for (const [key, columns] of resend) {
                    next.postMessage({ columns, key, type: 'columns' });
                    held.add(key);
                }
                for (const entry of [...waiting.values()]) entry.fail(new WorkerLost());
            };

            class WorkerLost extends Error {}

            const attach = (target: ComputeTransport): void => {
                target.onmessage = (event) => {
                    const message = event.data as { id?: number; type: string; message?: string };
                    if (message.id === undefined) return;
                    const entry = waiting.get(message.id);
                    if (!entry) return;
                    waiting.delete(message.id);
                    if (message.type === 'error') entry.fail(new Error(message.message));
                    else entry.ok(message);
                };
                target.onerror = (event) => {
                    if (target !== transport) return;
                    fallback(event.error ?? new Error(event.message ?? 'the worker failed'));
                };
            };

            const open = (): ComputeTransport => {
                if (transport) return transport;
                let made: ComputeTransport | null = null;
                if (opts.createWorker) {
                    try {
                        made = opts.createWorker();
                        stats.executor = 'worker';
                    } catch (error) {
                        fellBack = true;
                        stats.fallbacks++;
                        try {
                            (opts.onFallback ?? (() => undefined))(error);
                        } catch {
                            /* see above */
                        }
                    }
                }
                if (!made) {
                    made = createInlineTransport({ now, sliceMs, yieldNow });
                    stats.executor = 'inline';
                }
                attach(made);
                return (transport = made);
            };

            const send = (message: Record<string, unknown>, transfer?: Transferable[]): Promise<any> =>
                new Promise((resolve, reject) => {
                    const id = nextId++;
                    waiting.set(id, { fail: reject, ok: resolve });
                    try {
                        open().postMessage({ ...message, id }, transfer);
                    } catch (error) {
                        waiting.delete(id);
                        reject(error);
                    }
                });

            const scheduleRelease = (): void => {
                if (retainTimer) clearTimeout(retainTimer);
                retainTimer = setTimeout(() => {
                    retainTimer = null;
                    if (running > 0 || destroyed) return;
                    held.clear();
                    resend.clear();
                    transport?.postMessage({ type: 'release' });
                }, retainMs);
            };

            const report = (error: unknown): void => {
                try {
                    opts.onError?.(error);
                } catch {
                    /* ignore */
                }
            };

            /** Runs a generator on the main thread in slices; returns how to stop it. */
            const slices = (gen: Generator<void, RowIndex, void>, done: (result: RowIndex) => void): (() => void) => {
                let stopped = false;
                const turn = (): void => {
                    if (stopped || destroyed) return;
                    const started = now();
                    let step = gen.next();
                    while (!step.done) {
                        if (now() - started >= sliceMs) {
                            void yieldNow().then(turn);
                            return;
                        }
                        step = gen.next();
                    }
                    done(step.value);
                };
                void yieldNow().then(turn);
                return () => {
                    stopped = true;
                };
            };

            /** Ends the busy count of a job, once. */
            const endJob = (job: Job): void => {
                if (job.ended) return;
                job.ended = true;
                end();
            };

            const cancelJob = (job: Job | null): void => {
                if (!job) return;
                if (job.cancelled) return;
                job.cancelled = true;
                job.stop?.();
                if (!job.result && !job.ids) stats.cancelled++;
                endJob(job);
            };

            /* ----- sort ----- */

            const sortHook = (ctx: DataGridProcessContext, sort: readonly DataGridSortMeta[], infoOf: (field: string) => PatchSortField, key: string): RowIndex | null | undefined => {
                if (engine.options.ssr) return undefined;
                if (ctx.input.length < threshold) return undefined;
                if (sortJob && sortJob.key === key) return sortJob.result;
                cancelJob(sortJob);
                const input = ctx.input;
                const job: Job = { id: nextId++, key, result: null };
                sortJob = job;
                const finish = (order: Uint32Array | null, slots: boolean): void => {
                    endJob(job);
                    if (sortJob !== job || destroyed) {
                        if (!job.cancelled) stats.stale++;
                        return;
                    }
                    if (!order) return;
                    let out = order;
                    if (!slots) {
                        out = new Uint32Array(order.length);
                        for (let k = 0; k < out.length; k++) out[k] = input.order[order[k] as number] as number;
                    }
                    job.result = createRowIndex(out, out.length);
                    stats.jobs++;
                    scheduleRelease();
                    engine.invalidateStages();
                };
                begin();
                const columns: ColumnPayload[] = [];
                let offload = true;
                for (const item of sort) {
                    const info = infoOf(item.field);
                    const column = buildKeyColumn(ctx, item.field, info.def, info.dataType);
                    if (!column) {
                        offload = false;
                        break;
                    }
                    columns.push(column);
                }
                if (!offload) {
                    // A comparator is a function: it stays in the page, in slices.
                    const compare = makeRowComparator(ctx, sort, infoOf);
                    const positions = new Uint32Array(input.length);
                    for (let i = 0; i < positions.length; i++) positions[i] = input.order[i] as number;
                    job.stop = slices(mergeSliced(positions, compare), (result) => finish(result.order, true));
                    return null;
                }
                const colKey = [sort.map((s) => `${s.field}:${infoOf(s.field).dataType}`).join(','), ctx.dataVersion, ctx.rowsVersion, ctx.input.version, ctx.collation.locale, ...sort.map((s) => ctx.fieldVersion(s.field))].join('|');
                const orders = sort.map((s) => s.order);
                const post = async (): Promise<void> => {
                    if (!held.has(colKey)) {
                        resend.clear();
                        resend.set(colKey, columns);
                        held.clear();
                        open().postMessage({ columns, key: colKey, type: 'columns' });
                        held.add(colKey);
                    }
                    const answer = await send({ keys: [colKey], nullOrder: ctx.nullOrder, orders, type: 'sort' });
                    finish(answer.order as Uint32Array, false);
                };
                const attempt = (): void => {
                    post().catch((error: unknown) => {
                        if (error instanceof WorkerLost && sortJob === job) {
                            attempt();
                            return;
                        }
                        endJob(job);
                        report(error);
                        // The job failed: sort in the page, the way a grid without the plugin does.
                        if (sortJob === job) sortJob = null;
                        stats.fallbacks++;
                    });
                };
                // A worker cannot be interrupted in the middle of a loop; its answer is dropped when it arrives.
                attempt();
                return null;
            };

            /* ----- filter ----- */

            /** The plan of a filter as columns and a tree of tests for the compute code, or null when a column or a rule cannot be sent. */
            const filterPayload = (ctx: DataGridProcessContext, input: RowIndex, plan: DataGridFilterPlan): { columns: ColumnPayload[]; root: Record<string, unknown> } | null => {
                const n = input.length;
                const own: DataGridProcessContext = { ...ctx, input };
                const columns: ColumnPayload[] = [];
                const RANGE_MODES: Record<string, string> = { between: 'between', equals: 'eq', gt: 'gt', gte: 'gte', lt: 'lt', lte: 'lte', notEquals: 'ne' };
                const limit = Math.max(1024, n >> 1);
                const codesOf = (read: (row: number) => unknown): { codes: Int32Array; reps: unknown[] } | null => {
                    const codes = new Int32Array(n);
                    const reps: unknown[] = [];
                    let nothing = -1;
                    const texts = new Map<string, number>();
                    const numbers = new Map<number, number>();
                    const others = new Map<unknown, number>();
                    for (let i = 0; i < n; i++) {
                        const cell = read(input.order[i] as number);
                        let code: number | undefined;
                        if (cell === null || cell === undefined) {
                            if (nothing < 0) {
                                nothing = reps.length;
                                reps.push(cell);
                            }
                            code = nothing;
                        } else if (typeof cell === 'string') {
                            code = texts.get(cell);
                            if (code === undefined) texts.set(cell, (code = reps.push(cell) - 1));
                        } else if (typeof cell === 'number') {
                            code = numbers.get(cell);
                            if (code === undefined) numbers.set(cell, (code = reps.push(cell) - 1));
                        } else if (typeof cell === 'boolean' || typeof cell === 'bigint') {
                            code = others.get(cell);
                            if (code === undefined) others.set(cell, (code = reps.push(cell) - 1));
                        } else if (cell instanceof Date) {
                            const stamp = `date:${cell.getTime()}`;
                            code = others.get(stamp);
                            if (code === undefined) others.set(stamp, (code = reps.push(cell) - 1));
                        } else return null;
                        codes[i] = code;
                        if (reps.length > limit) return null;
                    }
                    return { codes, reps };
                };
                const tableNode = (found: { codes: Int32Array; reps: unknown[] }, accept: (rep: unknown) => boolean): Record<string, unknown> => {
                    const table = new Uint8Array(found.reps.length);
                    for (let code = 0; code < table.length; code++) table[code] = accept(found.reps[code]) ? 1 : 0;
                    columns.push({ empty: null, kind: 'i32', values: found.codes });
                    return { col: columns.length - 1, t: 'table', table };
                };
                const visit = (node: DataGridFilterPlan): Record<string, unknown> | null => {
                    if (node.kind === 'and' || node.kind === 'or') {
                        const kids: Record<string, unknown>[] = [];
                        for (const child of node.children) {
                            const made = visit(child);
                            if (!made) return null;
                            kids.push(made);
                        }
                        return { c: kids, t: node.kind };
                    }
                    if (node.kind === 'text') {
                        const joined = new Map<string, number>();
                        const reps: string[][] = [];
                        const codes = new Int32Array(n);
                        for (let i = 0; i < n; i++) {
                            const parts = node.texts(input.order[i] as number);
                            const text = parts.join('\u0001');
                            let code = joined.get(text);
                            if (code === undefined) joined.set(text, (code = reps.push([...parts]) - 1));
                            codes[i] = code;
                            if (reps.length > limit) return null;
                        }
                        return tableNode({ codes, reps }, (rep) => (rep as string[]).some((part) => node.match(part)));
                    }
                    const def = engine.getColumnDef(node.field);
                    // Comparisons of a number or date column go as numbers; every other rule goes as a table over the distinct values.
                    if ((node.dataType === 'number' || node.dataType === 'date') && !def?.comparator) {
                        const rules: Array<{ a: number; b: number; m: string }> = [];
                        for (const rule of node.rules) {
                            const m = RANGE_MODES[rule.matchMode];
                            const dateOk = node.dataType === 'date' && (m === 'lt' || m === 'lte' || m === 'gt' || m === 'gte');
                            const numberOk = node.dataType === 'number' && m !== undefined;
                            const pair = Array.isArray(rule.value) ? rule.value : [rule.value, 0];
                            const a = node.dataType === 'date' ? toTime(pair[0]) : typeof pair[0] === 'number' ? pair[0] : Number.NaN;
                            const b = typeof pair[1] === 'number' ? pair[1] : Number.NaN;
                            if (!(dateOk || numberOk) || Number.isNaN(a) || (m === 'between' && Number.isNaN(b))) {
                                rules.length = 0;
                                break;
                            }
                            rules.push({ a, b, m: m as string });
                        }
                        if (rules.length === node.rules.length && rules.length > 0) {
                            const column = buildKeyColumn(own, node.field, def, node.dataType);
                            if (column && column.kind === 'f64') {
                                columns.push(column);
                                return { col: columns.length - 1, or: node.operator === 'or', rules, t: 'range' };
                            }
                        }
                    }
                    const found = codesOf((row) => ctx.source.getValue(row, node.field));
                    return found ? tableNode(found, node.test) : null;
                };
                const root = visit(plan);
                return root ? { columns, root } : null;
            };

            const filterHook = (ctx: DataGridProcessContext, input: RowIndex, test: (row: number) => boolean, key: string, weight: number, plan?: DataGridFilterPlan): RowIndex | null | undefined => {
                if (engine.options.ssr) return undefined;
                const heavy = weight > 1 ? input.length * weight >= 8 * threshold : input.length >= threshold;
                if (!heavy) return undefined;
                if (filterJob && filterJob.key === key) return filterJob.result;
                cancelJob(filterJob);
                const job: Job = { id: nextId++, key, result: null };
                filterJob = job;
                begin();
                const done = (result: RowIndex): void => {
                    endJob(job);
                    if (filterJob !== job || destroyed) {
                        if (!job.cancelled) stats.stale++;
                        return;
                    }
                    job.result = result;
                    stats.jobs++;
                    engine.invalidateStages();
                };
                function* walk(): Generator<void, RowIndex, void> {
                    const out = new Uint32Array(input.length);
                    let count = 0;
                    for (let i = 0; i < input.length; i++) {
                        const row = input.order[i] as number;
                        if (test(row)) out[count++] = row;
                        if ((i & 0x3fff) === 0x3fff) yield;
                    }
                    return createRowIndex(out, count);
                }
                const inPage = (): void => {
                    job.stop = slices(walk(), done);
                };
                const payload = plan ? filterPayload(ctx, input, plan) : null;
                if (!payload) {
                    // A function is in the test (or a column has too many distinct values): the rows are tested in slices in the page.
                    inPage();
                    return null;
                }
                const attempt = (): void => {
                    send({ columns: payload.columns, n: input.length, root: payload.root, type: 'filter' }).then(
                        (answer: { positions: Uint32Array }) => {
                            const positions = answer.positions;
                            const out = new Uint32Array(positions.length);
                            for (let k = 0; k < out.length; k++) out[k] = input.order[positions[k] as number] as number;
                            scheduleRelease();
                            done(createRowIndex(out, out.length));
                        },
                        (error: unknown) => {
                            if (error instanceof WorkerLost && filterJob === job && !job.cancelled) {
                                attempt();
                                return;
                            }
                            if (filterJob !== job || job.cancelled) return;
                            report(error);
                            stats.fallbacks++;
                            inPage();
                        }
                    );
                };
                attempt();
                return null;
            };

            /* ----- group and pivot keys ----- */

            const keysHook = (
                ctx: DataGridProcessContext,
                input: RowIndex,
                fields: readonly string[],
                infoOf: (field: string) => { readonly dataType: DataGridDataType; readonly def: DataGridColumnDef | undefined },
                key: string
            ): readonly Int32Array[] | null | undefined => {
                if (engine.options.ssr) return undefined;
                if (input.length < threshold || fields.length === 0) return undefined;
                const known = keysJobs.find((job) => job.key === key);
                if (known) return known.cancelled ? undefined : known.ids === undefined ? null : known.ids;
                // A grouping and a pivot run side by side; only the latest few are kept.
                while (keysJobs.length >= 4) cancelJob(keysJobs.shift() as Job);
                const own: DataGridProcessContext = { ...ctx, input };
                const columns: ColumnPayload[] = [];
                for (const field of fields) {
                    const info = infoOf(field);
                    const column = buildKeyColumn(own, field, info.def?.comparator ? { ...info.def, comparator: undefined } : info.def, info.dataType);
                    if (!column) return undefined;
                    columns.push(column);
                }
                const job: Job = { id: nextId++, key, result: null };
                keysJobs.push(job);
                begin();
                const colKey = ['keys', fields.map((f) => `${f}:${infoOf(f).dataType}`).join(','), ctx.dataVersion, ctx.rowsVersion, input.version, ctx.collation.locale, ...fields.map((f) => ctx.fieldVersion(f))].join('|');
                const post = async (): Promise<void> => {
                    if (!held.has(colKey)) {
                        resend.set(colKey, columns);
                        open().postMessage({ columns, key: colKey, type: 'columns' });
                        held.add(colKey);
                    }
                    const answer = await send({ keys: [colKey], type: 'ids' });
                    endJob(job);
                    if (destroyed || job.cancelled || !keysJobs.includes(job)) return;
                    job.ids = answer.ids as Int32Array[];
                    stats.jobs++;
                    scheduleRelease();
                    engine.invalidateStages();
                };
                const attempt = (): void => {
                    post().catch((error: unknown) => {
                        if (error instanceof WorkerLost && !job.cancelled && keysJobs.includes(job)) {
                            attempt();
                            return;
                        }
                        endJob(job);
                        report(error);
                        stats.fallbacks++;
                        // The job failed: the step groups in the page.
                        job.cancelled = true;
                        engine.invalidateStages();
                    });
                };
                attempt();
                return null;
            };

            engine.setComputeHooks({
                filter: filterHook,
                keys: keysHook,
                sort: sortHook,
                threshold: () => threshold
            });

            /* ----- lookup by key of a columnar source ----- */

            context.columnar(() => {
                lookupFind = null;
                stats.keys = null;
                const store = engine.getSource();
                if (!(store instanceof DataGridColumnarStore)) return;
                // The server renders a frame: no worker, no job that outlives the render.
                if (engine.options.ssr) return;
                const dataKey = engine.getDataKey();
                const vector = typeof dataKey === 'string' ? store.vector(dataKey) : undefined;
                if (!vector) return;
                if (store.rowCount < threshold || vector.type === 'string' || vector.type === 'boolean') {
                    const lookup = store.lookup();
                    stats.keys = lookup ? (lookup.kind === 'hash' ? null : lookup.kind) : null;
                    return;
                }
                const values = vector.type === 'bigint' ? vector.values : (vector.values as unknown as Float64Array | Int32Array);
                const kind = vector.type === 'bigint' ? 'big' : values instanceof Int32Array ? 'i32' : 'f64';
                const payload = kind === 'f64' && !(values instanceof Float64Array) ? Float64Array.from(values as ArrayLike<number>) : values;
                begin();
                lookupPromise = send({ kind, type: 'lookup', values: payload })
                    .then((answer: { order: Uint32Array | null; sorted: boolean }) => {
                        end();
                        if (destroyed || engine.getSource() !== store) return;
                        const order = answer.order;
                        const get = (row: number): number | bigint => (vector as { values: ArrayLike<number | bigint> }).values[row] as number | bigint;
                        const find = (key: DataGridKey): number => {
                            const wanted = typeof key === 'bigint' && vector.type !== 'bigint' ? Number(key) : typeof key === 'number' && vector.type === 'bigint' ? (Number.isInteger(key) ? BigInt(key) : null) : key;
                            if (wanted === null || typeof wanted === 'string') return -1;
                            let low = 0;
                            let high = store.rowCount - 1;
                            let found = -1;
                            while (low <= high) {
                                const middle = (low + high) >>> 1;
                                const row = order ? (order[middle] as number) : middle;
                                const value = get(row);
                                if (value === wanted) {
                                    found = row;
                                    high = middle - 1;
                                } else if (value < (wanted as number)) low = middle + 1;
                                else high = middle - 1;
                            }
                            return found;
                        };
                        store.setLookup({ bytes: order ? order.byteLength : 0, find, kind: answer.sorted ? 'sorted' : 'permutation' });
                        lookupFind = find;
                        stats.keys = answer.sorted ? 'sorted' : 'permutation';
                        scheduleRelease();
                    })
                    .catch((error: unknown) => {
                        end();
                        report(error);
                        const lookup = store.lookup();
                        stats.keys = lookup ? (lookup.kind === 'hash' ? null : lookup.kind) : null;
                    });
            });

            context.onUnmounted(() => {
                destroyed = true;
                engine.setComputeHooks(null);
                if (retainTimer) clearTimeout(retainTimer);
                cancelJob(sortJob);
                cancelJob(filterJob);
                for (const job of keysJobs) cancelJob(job);
                keysJobs = [];
                transport?.terminate();
                transport = null;
                for (const resolve of idle.splice(0)) resolve();
            });

            return {
                busy: () => running > 0,
                idle: () => (running === 0 ? Promise.resolve() : new Promise<void>((resolve) => idle.push(resolve))),
                keysReady: () => lookupPromise,
                setThreshold(rows) {
                    threshold = Math.max(1, Math.floor(rows));
                    stats.threshold = threshold;
                    engine.invalidateStages();
                },
                slotOfKey: (key) => (lookupFind ? lookupFind(key) : engine.rowOfKey(key)),
                stats: () => ({ ...stats, threshold })
            };
        },
        { modes: ['client', 'server', 'infinite'] }
    );
}

/** A stable merge sort of rows by a comparator that gives the thread back between slices. */
function* mergeSliced(rows: Uint32Array, compare: (a: number, b: number) => number): Generator<void, RowIndex, void> {
    const n = rows.length;
    let src = rows as Uint32Array<ArrayBuffer>;
    let dst = new Uint32Array(n);
    let work = 0;
    for (let width = 1; width < n; width *= 2) {
        for (let start = 0; start < n; start += 2 * width) {
            const middle = Math.min(start + width, n);
            const end = Math.min(start + 2 * width, n);
            let i = start;
            let j = middle;
            let k = start;
            while (i < middle && j < end) dst[k++] = compare(src[i] as number, src[j] as number) <= 0 ? (src[i++] as number) : (src[j++] as number);
            while (i < middle) dst[k++] = src[i++] as number;
            while (j < end) dst[k++] = src[j++] as number;
            work += end - start;
            if (work >= 4096) {
                work = 0;
                yield;
            }
        }
        const swap = src;
        src = dst;
        dst = swap;
    }
    return createRowIndex(src, n);
}

/** The worker plugin with the browser's parts filled in: the worker, the clock, the yield and two console messages. */
export function dataGridWorker(settings: DataGridWorkerSettings = {}): DataGridPlugin<DataGridWorkerOptions, DataGridWorkerApi> {
    let announced = false;
    return workerPlugin({
        ...(settings.retainMs !== undefined ? { retainMs: settings.retainMs } : {}),
        ...(settings.sliceMs !== undefined ? { sliceMs: settings.sliceMs } : {}),
        ...(settings.workerThreshold !== undefined ? { workerThreshold: settings.workerThreshold } : {}),
        // `worker: false` keeps the work in the page on purpose; otherwise a browser with no Worker, or a policy that refuses it, says why once.
        createWorker: settings.worker === false ? null : () => createDataGridWorker(settings.workerUrl ? { workerUrl: settings.workerUrl } : {}),
        now: () => (typeof performance !== 'undefined' ? performance.now() : Date.now()),
        onError: (error) => console.error('DataGrid: a job of the worker failed, so the work stays on the main thread.', error),
        onFallback: (error) => {
            if (announced) return;
            announced = true;
            console.warn(`DataGrid: sorting and filtering run on the main thread, in slices (${error instanceof Error ? error.message : String(error)}).`);
        },
        yieldNow: defaultYield
    });
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* The same sort, in the page, with no slicing                                                                                          */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

let syncCompute: ((message: Record<string, unknown>) => any) | null = null;

function compute(message: Record<string, unknown>): any {
    if (!syncCompute) {
        const out: any[] = [];
        const scope: DataGridComputeScope = { onmessage: null, postMessage: (reply) => void out.push(reply) };
        workerEntry(scope);
        syncCompute = (next) => {
            scope.onmessage?.({ data: next });
            return out.pop();
        };
    }
    return syncCompute(message);
}

/** Rows from which the sort step uses the typed key columns and the radix sort of the compute code, with no worker. */
export const FAST_SORT_MIN_ROWS = 50_000;

/**
 * Sorts the rows of an index by typed key columns with the compute code, on the calling thread: a radix sort for one column and a merge sort for
 * several. Returns null when a column cannot be made typed (a comparator), and the caller sorts with its comparators.
 */
export function fastSortRowIndex(ctx: DataGridProcessContext, input: RowIndex, sort: readonly DataGridSortMeta[], infoOf: (field: string) => { readonly dataType: DataGridDataType; readonly def: DataGridColumnDef | undefined }): RowIndex | null {
    const columns: ColumnPayload[] = [];
    for (const item of sort) {
        const info = infoOf(item.field);
        const column = buildKeyColumn(ctx, item.field, info.def, info.dataType);
        if (!column) return null;
        columns.push(column);
    }
    compute({ columns, key: 'fast', type: 'columns' });
    const answer = compute({ id: 0, keys: ['fast'], nullOrder: ctx.nullOrder, orders: sort.map((item) => item.order), type: 'sort' });
    compute({ type: 'release' });
    if (answer?.type !== 'sorted') return null;
    const positions = answer.order as Uint32Array;
    const out = new Uint32Array(positions.length);
    for (let k = 0; k < out.length; k++) out[k] = input.order[positions[k] as number] as number;
    return createRowIndex(out, out.length);
}
