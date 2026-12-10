import { describe, expect, it, vi } from 'vitest';
import type { ColumnVector, ComputeTransport } from '@openng/optimus-ui/types/datagrid';
import { createColumnarSource } from './columnar';
import { createDataGridEngine, type DataGridEngine } from './engine';
import { createInlineTransport, dataGridWorker, workerPlugin, buildKeyColumn } from './worker';
import { workerEntry, workerSource, type DataGridComputeScope } from './worker-core';

/** Runs the compute code with no slicing, as a worker thread does, and answers by message id. */
function direct() {
    const out: any[] = [];
    const scope: DataGridComputeScope = { onmessage: null, postMessage: (m) => void out.push(m) };
    workerEntry(scope);
    const call = (message: Record<string, unknown>): any => {
        scope.onmessage!({ data: message });
        return out.pop();
    };
    return { call, out, scope };
}

function reference(values: ArrayLike<number>, order: 1 | -1, empty: ArrayLike<number> | null = null, nullFirst = false): number[] {
    const positions = Array.from({ length: values.length }, (_, i) => i);
    const isEmpty = (i: number) => (empty !== null && empty[i] === 1) || Number.isNaN(values[i] as number);
    return positions.sort((a, b) => {
        const ea = isEmpty(a);
        const eb = isEmpty(b);
        if (ea || eb) {
            if (ea && eb) return a - b;
            const first = nullFirst && order === 1;
            return ea ? (first ? -1 : 1) : first ? 1 : -1;
        }
        const x = values[a] as number;
        const y = values[b] as number;
        const r = x < y ? -1 : x > y ? 1 : 0;
        return r !== 0 ? r * order : a - b;
    });
}

function sortWith(kind: 'f64' | 'i32', values: Float64Array | Int32Array, order: 1 | -1, empty: Uint8Array | null = null, nullOrder = 'last') {
    const { call } = direct();
    call({ columns: [{ empty, kind, values }], key: 'k', type: 'columns' });
    return Array.from(call({ id: 1, keys: ['k'], nullOrder, orders: [order], type: 'sort' }).order as Uint32Array);
}

describe('the compute code: radix sort', () => {
    it('sorts floats ascending and descending like a stable comparator sort', () => {
        const values = Float64Array.from([3.5, -1, 0, -0, 2, 2, 1e300, -1e300, 0.1, -0.1, 7, 7, Infinity, -Infinity]);
        expect(sortWith('f64', values, 1)).toEqual(reference(values, 1));
        expect(sortWith('f64', values, -1)).toEqual(reference(values, -1));
    });
    it('keeps ties in the order of the rows, descending too', () => {
        const values = Float64Array.from([1, 1, 1, 0, 0]);
        expect(sortWith('f64', values, -1)).toEqual([0, 1, 2, 3, 4]);
        expect(sortWith('f64', values, 1)).toEqual([3, 4, 0, 1, 2]);
    });
    it('treats minus zero and zero as equal', () => {
        const values = Float64Array.from([0, -0, 0, -0]);
        expect(sortWith('f64', values, 1)).toEqual([0, 1, 2, 3]);
    });
    it('puts NaN and empty rows last, or first for ascending with nullOrder first', () => {
        const values = Float64Array.from([5, Number.NaN, 1, 3, 9]);
        const empty = Uint8Array.from([0, 0, 0, 1, 0]);
        expect(sortWith('f64', values, 1, empty)).toEqual(reference(values, 1, empty));
        expect(sortWith('f64', values, -1, empty)).toEqual(reference(values, -1, empty));
        expect(sortWith('f64', values, 1, empty, 'first')).toEqual(reference(values, 1, empty, true));
        expect(sortWith('f64', values, -1, empty, 'first')).toEqual(reference(values, -1, empty, true));
    });
    it('sorts integer ranks', () => {
        const values = Int32Array.from([5, -3, 0, 5, 2147483647, -2147483648]);
        expect(sortWith('i32', values, 1)).toEqual(reference(values, 1));
        expect(sortWith('i32', values, -1)).toEqual(reference(values, -1));
    });
    it('matches the reference on 5,000 random rows with ties and empties', () => {
        let seed = 11;
        const next = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff);
        const values = Float64Array.from({ length: 5000 }, () => (next() % 200) / 4 - 20);
        const empty = Uint8Array.from({ length: 5000 }, () => (next() % 17 === 0 ? 1 : 0));
        expect(sortWith('f64', values, 1, empty)).toEqual(reference(values, 1, empty));
        expect(sortWith('f64', values, -1, empty)).toEqual(reference(values, -1, empty));
    });
    it('sorts an empty column and a single row', () => {
        expect(sortWith('f64', new Float64Array(0), 1)).toEqual([]);
        expect(sortWith('f64', Float64Array.from([4]), -1)).toEqual([0]);
    });
});

describe('the compute code: several columns, bigints, lookups', () => {
    it('sorts by two columns with the second as the tie break', () => {
        const { call } = direct();
        call({
            columns: [
                { empty: null, kind: 'i32', values: Int32Array.from([1, 0, 1, 0]) },
                { empty: null, kind: 'f64', values: Float64Array.from([5, 6, 7, 5]) }
            ],
            key: 'k',
            type: 'columns'
        });
        const order = Array.from(call({ id: 2, keys: ['k'], nullOrder: 'last', orders: [1, -1], type: 'sort' }).order as Uint32Array);
        expect(order).toEqual([1, 3, 2, 0]);
    });
    it('sorts a bigint column exactly past 2^53', () => {
        const { call } = direct();
        call({ columns: [{ empty: null, kind: 'big', values: BigInt64Array.from([2n ** 60n + 1n, 2n ** 60n, 7n]) }], key: 'k', type: 'columns' });
        expect(Array.from(call({ id: 3, keys: ['k'], nullOrder: 'last', orders: [1], type: 'sort' }).order as Uint32Array)).toEqual([2, 1, 0]);
    });
    it('answers an error for a sort over columns it does not hold', () => {
        const { call } = direct();
        const answer = call({ id: 4, keys: ['nope'], nullOrder: 'last', orders: [1], type: 'sort' });
        expect(answer.type).toBe('error');
        expect(answer.message).toContain('nope');
    });
    it('forgets the columns on release', () => {
        const { call } = direct();
        call({ columns: [{ empty: null, kind: 'f64', values: Float64Array.from([1]) }], key: 'k', type: 'columns' });
        call({ type: 'release' });
        expect(call({ id: 5, keys: ['k'], nullOrder: 'last', orders: [1], type: 'sort' }).type).toBe('error');
    });
    it('builds the lookup of keys: sorted keys need no order, others a permutation', () => {
        const { call } = direct();
        expect(call({ id: 6, kind: 'f64', type: 'lookup', values: Float64Array.from([1, 2, 5]) })).toMatchObject({ order: null, sorted: true });
        const random = call({ id: 7, kind: 'f64', type: 'lookup', values: Float64Array.from([9, 1, 5]) });
        expect(random.sorted).toBe(false);
        expect(Array.from(random.order as Uint32Array)).toEqual([1, 2, 0]);
        const big = call({ id: 8, kind: 'big', type: 'lookup', values: BigInt64Array.from([9n, 1n]) });
        expect(Array.from(big.order as Uint32Array)).toEqual([1, 0]);
    });
    it('answers a ping', () => {
        expect(direct().call({ type: 'ping' })).toEqual({ type: 'pong' });
    });
    it('can be started from its own source text, as the blob worker does', () => {
        const out: any[] = [];
        const scope: any = { onmessage: null, postMessage: (m: unknown) => void out.push(m) };
        new Function('self', workerSource())(scope);
        scope.onmessage({ data: { columns: [{ empty: null, kind: 'f64', values: Float64Array.from([3, 1, 2]) }], key: 'k', type: 'columns' } });
        scope.onmessage({ data: { id: 1, keys: ['k'], nullOrder: 'last', orders: [1], type: 'sort' } });
        expect(Array.from(out[0].order as Uint32Array)).toEqual([1, 2, 0]);
        expect(workerSource()).toContain('onmessage');
    });
});

describe('the inline transport', () => {
    it('runs the same code in the page and answers by message', async () => {
        const transport = createInlineTransport({ sliceMs: 1000 });
        const answers: any[] = [];
        transport.onmessage = (event) => answers.push(event.data);
        transport.postMessage({ columns: [{ empty: null, kind: 'f64', values: Float64Array.from([2, 1]) }], key: 'k', type: 'columns' });
        transport.postMessage({ id: 1, keys: ['k'], nullOrder: 'last', orders: [1], type: 'sort' });
        await vi.waitFor(() => expect(answers).toHaveLength(1));
        expect(Array.from(answers[0].order as Uint32Array)).toEqual([1, 0]);
        transport.terminate();
    });
    it('gives the thread back between slices of a long job', async () => {
        let clock = 0;
        const yields = vi.fn(() => Promise.resolve());
        const transport = createInlineTransport({
            now: () => (clock += 10),
            sliceMs: 5,
            yieldNow: yields
        });
        const answers: any[] = [];
        transport.onmessage = (event) => answers.push(event.data);
        const values = Float64Array.from({ length: 200_000 }, (_, i) => (i * 7919) % 1000);
        transport.postMessage({ columns: [{ empty: null, kind: 'f64', values }], key: 'k', type: 'columns' });
        transport.postMessage({ id: 1, keys: ['k'], nullOrder: 'last', orders: [1], type: 'sort' });
        await vi.waitFor(() => expect(answers).toHaveLength(1), { timeout: 5000 });
        expect(yields.mock.calls.length).toBeGreaterThan(3);
        expect(Array.from((answers[0].order as Uint32Array).subarray(0, 3))).toEqual(Array.from(reference(values, 1).slice(0, 3)));
    });
    it('gives a job up when it is cancelled', async () => {
        let clock = 0;
        const transport = createInlineTransport({ now: () => (clock += 10), sliceMs: 5, yieldNow: () => Promise.resolve() });
        const answers: any[] = [];
        transport.onmessage = (event) => answers.push(event.data);
        transport.postMessage({ columns: [{ empty: null, kind: 'f64', values: Float64Array.from({ length: 300_000 }, (_, i) => i % 97) }], key: 'k', type: 'columns' });
        transport.postMessage({ id: 1, keys: ['k'], nullOrder: 'last', orders: [1], type: 'sort' });
        transport.postMessage({ id: 1, type: 'cancel' });
        await vi.waitFor(() => expect(answers.length).toBeGreaterThan(0), { timeout: 5000 });
        expect(answers[0]).toEqual({ id: 1, type: 'cancelled' });
    });
    it('stops answering after terminate', async () => {
        const transport = createInlineTransport();
        const answers: unknown[] = [];
        transport.onmessage = (event) => answers.push(event.data);
        transport.terminate();
        transport.postMessage({ type: 'ping' });
        await new Promise((resolve) => setTimeout(resolve, 5));
        expect(answers).toEqual([]);
    });
});

function columnar(rows: number): ReturnType<typeof createColumnarSource> {
    const id = new Int32Array(rows);
    const price = new Float64Array(rows);
    const name = new Uint8Array(rows);
    for (let i = 0; i < rows; i++) {
        id[i] = i + 1;
        price[i] = (i * 7919) % 1000;
        name[i] = i % 5;
    }
    return createColumnarSource(rows, { id: { type: 'number', values: id }, name: { codes: name, dictionary: ['e', 'd', 'c', 'b', 'a'], type: 'string' }, price: { type: 'number', values: price } });
}

function engineOver(rows: number, options: Parameters<typeof workerPlugin>[0] = {}, extra: Record<string, unknown> = {}): DataGridEngine {
    const engine = createDataGridEngine({
        data: columnar(rows),
        dataKey: 'id',
        plugins: [workerPlugin({ sliceMs: 1000, workerThreshold: 50, yieldNow: () => Promise.resolve(), ...options })],
        ...extra
    });
    engine.registerColumn({ field: 'id', dataType: 'number' });
    engine.registerColumn({ field: 'name' });
    engine.registerColumn({ dataType: 'number', field: 'price' });
    return engine;
}

/** Reads the rows (which starts the jobs) and waits until the jobs are done and their answers are in the view. */
async function settled(engine: DataGridEngine): Promise<void> {
    for (let round = 0; round < 6; round++) {
        engine.getRowIndex();
        await engine.use('worker')!.idle();
        await new Promise((resolve) => setTimeout(resolve, 1));
        engine.getRowIndex();
        if (!engine.use('worker')!.busy()) return;
    }
}

const keysOf = (engine: DataGridEngine): number[] => Array.from({ length: engine.getRowCount() }, (_, i) => engine.getKey(i) as number);

describe('the worker plugin: sorting', () => {
    it('keeps the old order on screen while the job runs, then shows the new one', async () => {
        const engine = engineOver(300);
        const worker = engine.use('worker')!;
        const before = keysOf(engine);
        engine.setSort([{ field: 'price', order: 1 }]);
        expect(keysOf(engine)).toEqual(before);
        expect(worker.busy()).toBe(true);
        await settled(engine);
        const after = keysOf(engine);
        expect(after).not.toEqual(before);
        const prices = after.map((k) => engine.getValueOfKey(k, 'price') as number);
        expect(prices).toEqual([...prices].sort((a, b) => a - b));
        expect(worker.busy()).toBe(false);
        expect(worker.stats()).toMatchObject({ executor: 'inline', jobs: 1 });
    });
    it('gives the same order as a sort on the main thread, ties included', async () => {
        const plain = createDataGridEngine({ data: columnar(300), dataKey: 'id' });
        const engine = engineOver(300);
        for (const sort of [
            [{ field: 'name', order: 1 as const }],
            [{ field: 'price', order: -1 as const }],
            [
                { field: 'name', order: -1 as const },
                { field: 'price', order: 1 as const }
            ]
        ]) {
            plain.setSort(sort);
            engine.setSort(sort);
            await settled(engine);
            expect(keysOf(engine)).toEqual(keysOf(plain));
        }
    });
    it('does not use the worker below the threshold', () => {
        const engine = engineOver(30);
        engine.setSort([{ field: 'price', order: 1 }]);
        engine.getRowIndex();
        expect(engine.use('worker')!.busy()).toBe(false);
        expect(engine.use('worker')!.stats().jobs).toBe(0);
        expect(engine.use('sort')!.getStats().sorts).toBe(1);
    });
    it('a new request cancels the running job and only the last one is used', async () => {
        const engine = engineOver(300);
        const worker = engine.use('worker')!;
        engine.setSort([{ field: 'price', order: 1 }]);
        keysOf(engine);
        engine.setSort([{ field: 'price', order: -1 }]);
        keysOf(engine);
        await settled(engine);
        await new Promise((resolve) => setTimeout(resolve, 5));
        expect(worker.stats().cancelled).toBeGreaterThanOrEqual(1);
        expect(worker.stats().jobs).toBe(1);
        expect(engine.getValueOfKey(engine.getKey(0), 'price')).toBe(Math.max(...Array.from({ length: 300 }, (_, i) => (i * 7919) % 1000)));
    });
    it('sorts a column with a comparator on the main thread, in slices', async () => {
        const engine = engineOver(300);
        engine.registerColumn({ comparator: (a, b) => (b as number) - (a as number), dataType: 'number', field: 'price' });
        engine.setSort([{ field: 'price', order: 1 }]);
        await settled(engine);
        expect(engine.getValueOfKey(engine.getKey(0), 'price')).toBe(996);
    });
    it('sorts rows that are objects through typed columns', async () => {
        const rows = Array.from({ length: 300 }, (_, i) => ({ id: i + 1, name: `n${(i * 7) % 13}`, price: (i * 31) % 101 }));
        const engine = createDataGridEngine({ data: rows, dataKey: 'id', plugins: [workerPlugin({ workerThreshold: 50, yieldNow: () => Promise.resolve() })] });
        const plain = createDataGridEngine({ data: rows, dataKey: 'id' });
        for (const e of [engine, plain]) {
            e.registerColumn({ field: 'name' });
            e.registerColumn({ dataType: 'number', field: 'price' });
            e.setSort([
                { field: 'name', order: 1 },
                { field: 'price', order: -1 }
            ]);
        }
        await settled(engine);
        expect(keysOf(engine)).toEqual(keysOf(plain));
    });
    it('reuses the columns the worker holds when the sort turns around', async () => {
        const posted: any[] = [];
        const inner = createInlineTransport({ yieldNow: () => Promise.resolve() });
        const spy: ComputeTransport = {
            get onerror() {
                return inner.onerror;
            },
            set onerror(v) {
                inner.onerror = v;
            },
            get onmessage() {
                return inner.onmessage;
            },
            set onmessage(v) {
                inner.onmessage = v;
            },
            postMessage: (m, t) => {
                posted.push(m);
                inner.postMessage(m, t);
            },
            terminate: () => inner.terminate()
        };
        const engine = engineOver(300, { createWorker: () => spy });
        engine.setSort([{ field: 'price', order: 1 }]);
        await settled(engine);
        engine.setSort([{ field: 'price', order: -1 }]);
        await settled(engine);
        expect(posted.filter((m) => m.type === 'columns')).toHaveLength(1);
        expect(posted.filter((m) => m.type === 'sort')).toHaveLength(2);
        expect(engine.use('worker')!.stats().executor).toBe('worker');
    });
    it('releases what the worker holds after retainMs', async () => {
        vi.useFakeTimers();
        try {
            const posted: any[] = [];
            const inner = createInlineTransport({ yieldNow: () => Promise.resolve() });
            const spy: ComputeTransport = {
                get onerror() {
                    return inner.onerror;
                },
                set onerror(v) {
                    inner.onerror = v;
                },
                get onmessage() {
                    return inner.onmessage;
                },
                set onmessage(v) {
                    inner.onmessage = v;
                },
                postMessage: (m, t) => {
                    posted.push(m);
                    inner.postMessage(m, t);
                },
                terminate: () => inner.terminate()
            };
            const engine = engineOver(300, { createWorker: () => spy, retainMs: 500 });
            engine.setSort([{ field: 'price', order: 1 }]);
            engine.getRowIndex();
            await vi.advanceTimersByTimeAsync(10);
            await vi.advanceTimersByTimeAsync(600);
            expect(posted.some((m) => m.type === 'release')).toBe(true);
        } finally {
            vi.useRealTimers();
        }
    });
    it('setThreshold changes the row count from which the work leaves the main thread', async () => {
        const engine = engineOver(300, { workerThreshold: 10_000 });
        engine.setSort([{ field: 'price', order: 1 }]);
        expect(engine.use('worker')!.stats().jobs).toBe(0);
        engine.use('worker')!.setThreshold(100);
        engine.setSort([{ field: 'price', order: -1 }]);
        await settled(engine);
        expect(engine.use('worker')!.stats()).toMatchObject({ jobs: 1, threshold: 100 });
    });
});

describe('the worker plugin: filtering', () => {
    it('tests the rows in slices and keeps the rows on screen until it is done', async () => {
        const engine = engineOver(300);
        const worker = engine.use('worker')!;
        const before = keysOf(engine);
        engine.setFilters({ price: { matchMode: 'lt', value: 100 } });
        expect(keysOf(engine)).toEqual(before);
        expect(worker.busy()).toBe(true);
        await settled(engine);
        const after = keysOf(engine);
        expect(after.length).toBeLessThan(before.length);
        expect(after.every((k) => (engine.getValueOfKey(k, 'price') as number) < 100)).toBe(true);
    });
    it('gives the same rows as a filter on the main thread', async () => {
        const plain = createDataGridEngine({ data: columnar(300), dataKey: 'id' });
        const engine = engineOver(300);
        engine.setFilters({ price: { matchMode: 'gte', value: 500 } });
        plain.setFilters({ price: { matchMode: 'gte', value: 500 } });
        await settled(engine);
        expect(keysOf(engine)).toEqual(keysOf(plain));
    });
    it('a global filter moves to the worker when rows times columns reach eight times the threshold', async () => {
        const engine = engineOver(300, { workerThreshold: 100 });
        engine.setGlobalFilter('a');
        engine.getRowIndex();
        // 300 rows * 3 columns = 900 >= 800
        expect(engine.use('worker')!.busy()).toBe(true);
        await settled(engine);
        const small = engineOver(300, { workerThreshold: 200 });
        await small.use('worker')!.keysReady();
        small.setGlobalFilter('a');
        small.getRowIndex();
        expect(small.use('worker')!.busy()).toBe(false);
    });
    it('sort and filter together settle on the right rows', async () => {
        const plain = createDataGridEngine({ data: columnar(300), dataKey: 'id' });
        const engine = engineOver(300);
        for (const e of [plain, engine]) {
            e.setFilters({ price: { matchMode: 'gte', value: 300 } });
            e.setSort([{ field: 'price', order: -1 }]);
        }
        await settled(engine);
        await settled(engine);
        expect(keysOf(engine)).toEqual(keysOf(plain));
    });
});

describe('the worker plugin: fallback', () => {
    it('falls back to the page and says so once when the worker cannot start', async () => {
        const onFallback = vi.fn();
        const engine = engineOver(300, {
            createWorker: () => {
                throw new Error('worker-src blob: refused');
            },
            onFallback
        });
        engine.setSort([{ field: 'price', order: 1 }]);
        await settled(engine);
        expect(onFallback).toHaveBeenCalledTimes(1);
        expect(String(onFallback.mock.calls[0]![0])).toContain('refused');
        expect(engine.use('worker')!.stats()).toMatchObject({ executor: 'inline', fallbacks: 1, jobs: 1 });
        engine.setSort([{ field: 'price', order: -1 }]);
        await settled(engine);
        expect(onFallback).toHaveBeenCalledTimes(1);
    });
    it('moves the job to the page when the worker fails while it runs', async () => {
        const onFallback = vi.fn();
        let transport!: ComputeTransport;
        const engine = engineOver(300, {
            createWorker: () => {
                transport = { onerror: null, onmessage: null, postMessage: () => undefined, terminate: () => undefined };
                return transport;
            },
            onFallback
        });
        engine.setSort([{ field: 'price', order: 1 }]);
        await new Promise((resolve) => setTimeout(resolve, 2));
        transport.onerror?.({ message: 'crashed' });
        await settled(engine);
        expect(onFallback).toHaveBeenCalledTimes(1);
        expect(engine.use('worker')!.stats()).toMatchObject({ executor: 'inline', fallbacks: 1, jobs: 1 });
        const prices = keysOf(engine).map((k) => engine.getValueOfKey(k, 'price') as number);
        expect(prices).toEqual([...prices].sort((a, b) => a - b));
    });
    it('on the server (ssr) opens no worker and no message channel, and sorts and filters in the same pass, without requestAnimationFrame', async () => {
        const create = vi.fn(() => {
            throw new Error('a worker on the server');
        });
        const channel = vi.fn();
        vi.stubGlobal('MessageChannel', channel);
        vi.stubGlobal('requestAnimationFrame', undefined);
        vi.stubGlobal('cancelAnimationFrame', undefined);
        try {
            const rows = Array.from({ length: 300 }, (_, i) => ({ id: i + 1, name: `n${i % 7}`, price: (i * 31) % 101 }));
            const engine = createDataGridEngine({ data: rows, dataKey: 'id', plugins: [workerPlugin({ createWorker: create, workerThreshold: 50 })], ssr: true });
            engine.registerColumn({ field: 'name' });
            engine.registerColumn({ dataType: 'number', field: 'price' });
            engine.setSort([{ field: 'price', order: 1 }]);
            const prices = Array.from({ length: engine.getRowCount() }, (_, i) => engine.getValue(i, 'price') as number);
            expect(prices).toEqual([...prices].sort((a, b) => a - b));
            expect(engine.getRowCount()).toBe(300);
            expect(create).not.toHaveBeenCalled();
            expect(channel).not.toHaveBeenCalled();
            expect(engine.use('worker')!.busy()).toBe(false);
            expect(engine.use('worker')!.stats()).toMatchObject({ executor: 'none', jobs: 0 });
            engine.destroy();
        } finally {
            vi.unstubAllGlobals();
        }
    });
    it('worker: false keeps the work in the page without a message', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        const engine = createDataGridEngine({ data: columnar(300), dataKey: 'id', plugins: [dataGridWorker({ worker: false, workerThreshold: 50 })] });
        engine.registerColumn({ dataType: 'number', field: 'price' });
        engine.setSort([{ field: 'price', order: 1 }]);
        await settled(engine);
        expect(engine.use('worker')!.stats().executor).toBe('inline');
        expect(warn).not.toHaveBeenCalled();
    });
    it('dataGridWorker says once in the console why the work stays on the main thread when there is no Worker', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        const saved = (globalThis as { Worker?: unknown }).Worker;
        delete (globalThis as { Worker?: unknown }).Worker;
        try {
            const engine = createDataGridEngine({ data: columnar(300), dataKey: 'id', plugins: [dataGridWorker({ workerThreshold: 50 })] });
            engine.registerColumn({ dataType: 'number', field: 'price' });
            engine.setSort([{ field: 'price', order: 1 }]);
            await settled(engine);
            engine.setSort([{ field: 'price', order: -1 }]);
            await settled(engine);
            expect(warn).toHaveBeenCalledTimes(1);
            expect(String(warn.mock.calls[0]![0])).toContain('no Worker');
        } finally {
            if (saved) (globalThis as { Worker?: unknown }).Worker = saved;
        }
    });
    it('dataGridWorker starts a worker from a blob URL, or from workerUrl, when there is a Worker', async () => {
        const urls: Array<string | URL> = [];
        const saved = (globalThis as { Worker?: unknown }).Worker;
        (globalThis as { Worker?: unknown }).Worker = class {
            onmessage: unknown = null;
            onerror: unknown = null;
            constructor(url: string | URL) {
                urls.push(url);
            }
            postMessage(): void {}
            terminate(): void {}
        };
        const create = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:fake');
        vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
        try {
            const engine = createDataGridEngine({ data: columnar(300), dataKey: 'id', plugins: [dataGridWorker({ workerThreshold: 50 })] });
            engine.registerColumn({ dataType: 'number', field: 'price' });
            engine.setSort([{ field: 'price', order: 1 }]);
            await new Promise((resolve) => setTimeout(resolve, 2));
            expect(urls[0]).toBe('blob:fake');
            expect(create).toHaveBeenCalled();
            const hosted = createDataGridEngine({ data: columnar(300), dataKey: 'id', plugins: [dataGridWorker({ workerThreshold: 50, workerUrl: '/assets/datagrid-worker.mjs' })] });
            hosted.registerColumn({ dataType: 'number', field: 'price' });
            hosted.setSort([{ field: 'price', order: 1 }]);
            await new Promise((resolve) => setTimeout(resolve, 2));
            expect(urls[1]).toBe('/assets/datagrid-worker.mjs');
        } finally {
            (globalThis as { Worker?: unknown }).Worker = saved;
        }
    });
});

describe('the worker plugin: lookup by key', () => {
    it('builds the lookup of a big columnar source in the worker and answers key lookups from it', async () => {
        const rows = 300;
        const id = Int32Array.from({ length: rows }, (_, i) => ((i * 7) % 300) + 1000);
        const source = createColumnarSource(rows, { id: { type: 'number', values: id }, price: { type: 'number', values: new Float64Array(rows) } });
        const engine = createDataGridEngine({ data: source, dataKey: 'id', plugins: [workerPlugin({ workerThreshold: 50, yieldNow: () => Promise.resolve() })] });
        await engine.use('worker')!.keysReady();
        expect(engine.use('worker')!.stats().keys).toBe('permutation');
        expect(engine.rowOfKey(1000 + 21)).toBe(3);
        expect(engine.use('worker')!.slotOfKey(1000 + 21)).toBe(3);
        expect(engine.rowOfKey(5)).toBe(-1);
    });
    it('increasing keys need no extra memory', async () => {
        const engine = engineOver(300);
        await engine.use('worker')!.keysReady();
        expect(engine.use('worker')!.stats().keys).toBe('sorted');
        expect(engine.rowOfKey(250)).toBe(249);
    });
    it('text keys keep the first row of every text', () => {
        const source = createColumnarSource(3, { id: { codes: Uint8Array.from([1, 0, 1]), dictionary: ['a', 'b'], type: 'string' } });
        const engine = createDataGridEngine({ data: source, dataKey: 'id', plugins: [workerPlugin({ workerThreshold: 1 })] });
        expect(engine.use('worker')!.stats().keys).toBe('codes');
        expect(engine.rowOfKey('b')).toBe(0);
    });
    it('a small source builds its lookup in the page', () => {
        const engine = engineOver(30);
        expect(engine.use('worker')!.stats().keys).toBe('sorted');
    });
});

describe('buildKeyColumn', () => {
    it('shares the vector of a Float64 column when the input is the identity and nothing is null', () => {
        const source = columnar(10);
        const engine = createDataGridEngine({ data: source, dataKey: 'id' });
        const ctx = engine.createProcessContext(engine.getSourceRows());
        const column = buildKeyColumn(ctx, 'price', undefined, 'number')!;
        expect(column.kind).toBe('f64');
        expect(column.values).toBe((source.column('price') as Extract<ColumnVector, { type: 'number' }>).values);
        expect(buildKeyColumn(ctx, 'price', { comparator: () => 0, field: 'price' } as never, 'number')).toBeNull();
    });
    it('ranks a dictionary column by the collation and marks nulls as empty', () => {
        const nulls = new Uint32Array(1);
        nulls[0] = 1 << 1;
        const source = createColumnarSource(3, { name: { codes: Uint8Array.from([0, 1, 2]), dictionary: ['b', 'c', 'a'], nulls, type: 'string' } });
        const engine = createDataGridEngine({ data: source });
        const ctx = engine.createProcessContext(engine.getSourceRows());
        const column = buildKeyColumn(ctx, 'name', undefined, 'string')!;
        expect(Array.from(column.values as Int32Array)).toEqual([1, 0, 0]);
        expect(Array.from(column.empty!)).toEqual([0, 1, 0]);
    });
});
