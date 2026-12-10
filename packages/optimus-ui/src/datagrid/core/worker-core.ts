/**
 * The compute side of `dataGridWorker()`: what a web worker runs, and what the same code runs in the page when there is no worker. It is one
 * self-contained function (`workerEntry`) with no import, so its source text can start a worker from a blob URL, and the `.worker.ts` file
 * of the package can start the very same code from a file the application hosts.
 *
 * The protocol (messages posted to the worker, answers posted back):
 *
 * - `{ type: 'columns', key, columns: [{ kind: 'f64' | 'i32' | 'big', values, empty }] }`: keeps the key columns of a sort, gathered in the
 *   order of the rows the sort takes, under `key`. The worker holds them until `release`, so a sort that turns around reuses them.
 * - `{ type: 'sort', id, keys, orders, nullOrder }`: sorts the positions `0..n-1` by the columns named in `keys`; answers
 *   `{ type: 'sorted', id, order }` (a `Uint32Array` of positions) or `{ type: 'cancelled', id }`.
 * - `{ type: 'lookup', id, kind, values }`: builds the lookup of rows by key: answers `{ type: 'lookup', id, sorted, order }`, where `order`
 *   lists the rows by ascending key (absent when the keys already ascend, so a binary search over the column is enough).
 * - `{ type: 'filter', id, n, columns, root }`: tests the positions `0..n-1` against a tree of tests (`and`, `or`, `table`: a truth table over the codes of
 *   a column, `range`: comparisons of a number column) and answers `{ type: 'filtered', id, positions }`, the positions that pass, ascending.
 * - `{ type: 'ids', id, keys }`: for the held columns (outermost first) answers `{ type: 'ids', id, ids }`, per column the dense id, in order of first
 *   appearance, of the group each position belongs to at that level (a group is the values of this column and the ones before it).
 * - `{ type: 'release' }`: forgets the columns. `{ type: 'cancel', id }`: gives a job up. `{ type: 'ping' }` answers `{ type: 'pong' }`.
 *
 * Every job runs as a generator that yields every few tens of thousands of steps; in a worker the loop is exhausted at once, in the page
 * (`scope.slice` is set) it runs for `ms` milliseconds and then gives the thread back, so the page keeps painting.
 */

/** What the compute code needs of its scope: a worker's `self`, or the object the page makes in its place. */
export interface DataGridComputeScope {
    onmessage: ((event: { data: any }) => void) | null;
    postMessage(message: unknown, transfer?: unknown[]): void;
    /** Set in the page only: the budget of a slice, the clock and the way to give the thread back. */
    slice?: { defer(callback: () => void): void; ms: number; now(): number };
}

/** The compute code. Keep it free of imports and outer names: its source text is run in a worker. */
export function workerEntry(scope: DataGridComputeScope): void {
    type Column = { empty: Uint8Array | null; kind: string; values: any };
    const held = new Map<string, Column[]>();
    const cancelled = new Set<number>();
    const STEP = 1 << 16;

    const run = (gen: Generator<void, any, void>, id: number, done: (value: any) => void): void => {
        const slice = scope.slice;
        const finish = (value: any): void => {
            if (cancelled.delete(id)) scope.postMessage({ id, type: 'cancelled' });
            else done(value);
        };
        if (!slice) {
            let step = gen.next();
            while (!step.done) step = gen.next();
            finish(step.value);
            return;
        }
        const turn = (): void => {
            if (cancelled.has(id)) {
                cancelled.delete(id);
                scope.postMessage({ id, type: 'cancelled' });
                return;
            }
            const started = slice.now();
            let step = gen.next();
            while (!step.done) {
                if (slice.now() - started >= slice.ms) {
                    slice.defer(turn);
                    return;
                }
                step = gen.next();
            }
            finish(step.value);
        };
        slice.defer(turn);
    };

    /** The position order of one numeric column: a stable radix sort on the bits of the keys. */
    function* radix(column: Column, desc: boolean, emptyFirst: boolean): Generator<void, Uint32Array, void> {
        const values = column.values;
        const n = values.length;
        const empty = column.empty;
        const isFloat = column.kind === 'f64';
        const bits = isFloat ? new Uint32Array(values.buffer, values.byteOffset, n * 2) : null;
        let a = new Uint32Array(n);
        let b = new Uint32Array(n);
        const blanks: number[] = [];
        let m = 0;
        for (let i = 0; i < n; i++) {
            if ((empty !== null && empty[i] === 1) || (isFloat && values[i] !== values[i])) blanks.push(i);
            else a[m++] = i;
            if ((i & (STEP - 1)) === STEP - 1) yield;
        }
        const keyHi = (position: number): number => {
            if (!isFloat) {
                const key = ((values[position] as number) ^ 0x80000000) >>> 0;
                return desc ? ~key >>> 0 : key;
            }
            let hi = (bits as Uint32Array)[2 * position + 1] as number;
            let lo = (bits as Uint32Array)[2 * position] as number;
            if (hi === 0x80000000 && lo === 0) hi = 0;
            hi = hi & 0x80000000 ? ~hi >>> 0 : (hi ^ 0x80000000) >>> 0;
            return desc ? ~hi >>> 0 : hi;
        };
        const keyLo = (position: number): number => {
            let hi = (bits as Uint32Array)[2 * position + 1] as number;
            let lo = (bits as Uint32Array)[2 * position] as number;
            if (hi === 0x80000000 && lo === 0) hi = 0;
            if (hi & 0x80000000) lo = ~lo >>> 0;
            return desc ? ~lo >>> 0 : lo;
        };
        const passes = isFloat ? 4 : 2;
        const counts = new Uint32Array(65537);
        for (let pass = 0; pass < passes; pass++) {
            const digit = (position: number): number => {
                if (isFloat) {
                    switch (pass) {
                        case 0:
                            return keyLo(position) & 0xffff;
                        case 1:
                            return keyLo(position) >>> 16;
                        case 2:
                            return keyHi(position) & 0xffff;
                        default:
                            return keyHi(position) >>> 16;
                    }
                }
                const key = keyHi(position);
                return pass === 0 ? key & 0xffff : key >>> 16;
            };
            counts.fill(0);
            for (let i = 0; i < m; i++) {
                const slot = digit(a[i] as number) + 1;
                counts[slot] = (counts[slot] as number) + 1;
                if ((i & (STEP - 1)) === STEP - 1) yield;
            }
            for (let d = 0; d < 65536; d++) counts[d + 1] = (counts[d + 1] as number) + (counts[d] as number);
            for (let i = 0; i < m; i++) {
                const position = a[i] as number;
                const d = digit(position);
                b[counts[d] as number] = position;
                counts[d] = (counts[d] as number) + 1;
                if ((i & (STEP - 1)) === STEP - 1) yield;
            }
            const swap = a;
            a = b;
            b = swap;
        }
        const out = new Uint32Array(n);
        if (emptyFirst) {
            for (let i = 0; i < blanks.length; i++) out[i] = blanks[i] as number;
            out.set(a.subarray(0, m), blanks.length);
        } else {
            out.set(a.subarray(0, m), 0);
            for (let i = 0; i < blanks.length; i++) out[m + i] = blanks[i] as number;
        }
        return out;
    }

    /** A stable merge sort of the positions by a comparator over several columns. */
    function* merge(columns: Column[], orders: number[], nullOrder: string): Generator<void, Uint32Array, void> {
        const n = (columns[0] as Column).values.length;
        const compare = (x: number, y: number): number => {
            for (let c = 0; c < columns.length; c++) {
                const column = columns[c] as Column;
                const order = orders[c] as number;
                const ex = column.empty !== null && column.empty[x] === 1;
                const ey = column.empty !== null && column.empty[y] === 1;
                let result: number;
                if (ex || ey) {
                    if (ex && ey) continue;
                    const emptyFirst = nullOrder === 'first' && order === 1;
                    result = ex ? (emptyFirst ? -1 : 1) : emptyFirst ? 1 : -1;
                    if (result !== 0) return result;
                    continue;
                }
                const u = column.values[x];
                const v = column.values[y];
                result = u < v ? -1 : u > v ? 1 : 0;
                if (order === -1) result = -result;
                if (result !== 0) return result;
            }
            return x - y;
        };
        let src = new Uint32Array(n);
        let dst = new Uint32Array(n);
        for (let i = 0; i < n; i++) src[i] = i;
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
                if (work >= STEP) {
                    work = 0;
                    yield;
                }
            }
            const swap = src;
            src = dst;
            dst = swap;
        }
        return src;
    }

    function* sortJob(keys: string[], orders: number[], nullOrder: string): Generator<void, Uint32Array, void> {
        const columns: Column[] = [];
        for (const key of keys) {
            const found = held.get(key);
            if (!found) throw new Error('the columns of the sort are not held: ' + key);
            columns.push(...found);
        }
        const first = columns[0] as Column;
        if (columns.length === 1 && first.kind !== 'big') {
            const order = orders[0] as number;
            return yield* radix(first, order === -1, nullOrder === 'first' && order === 1);
        }
        return yield* merge(columns, orders, nullOrder);
    }

    type Node = { c?: Node[]; col?: number; m?: string; or?: boolean; rules?: Array<{ a: number; b: number; m: string }>; t: string; table?: Uint8Array };

    /** Compiles a node of a filter into a test of a position. */
    const compileNode = (node: Node, columns: Column[]): ((i: number) => boolean) => {
        if (node.t === 'and' || node.t === 'or') {
            const kids = (node.c as Node[]).map((child) => compileNode(child, columns));
            if (kids.length === 0) return () => true;
            if (node.t === 'and') {
                return (i) => {
                    for (let k = 0; k < kids.length; k++) if (!(kids[k] as (i: number) => boolean)(i)) return false;
                    return true;
                };
            }
            return (i) => {
                for (let k = 0; k < kids.length; k++) if ((kids[k] as (i: number) => boolean)(i)) return true;
                return false;
            };
        }
        const column = columns[node.col as number] as Column;
        if (node.t === 'table') {
            const codes = column.values;
            const table = node.table as Uint8Array;
            return (i) => table[codes[i]] === 1;
        }
        const values = column.values;
        const empty = column.empty;
        const rules = node.rules as Array<{ a: number; b: number; m: string }>;
        const or = node.or === true;
        const one = (rule: { a: number; b: number; m: string }, n: number): boolean => {
            switch (rule.m) {
                case 'lt':
                    return n < rule.a;
                case 'lte':
                    return n <= rule.a;
                case 'gt':
                    return n > rule.a;
                case 'gte':
                    return n >= rule.a;
                case 'between':
                    return n >= rule.a && n <= rule.b;
                case 'eq':
                    return n === rule.a;
                default:
                    return n !== rule.a;
            }
        };
        return (i) => {
            const blank = empty !== null && empty[i] === 1;
            for (let r = 0; r < rules.length; r++) {
                const rule = rules[r] as { a: number; b: number; m: string };
                const pass = blank ? rule.m === 'ne' : one(rule, values[i] as number);
                if (or ? pass : !pass) return or;
            }
            return !or;
        };
    };

    function* filterJob(n: number, columns: Column[], root: Node): Generator<void, Uint32Array, void> {
        const test = compileNode(root, columns);
        const out = new Uint32Array(n);
        let count = 0;
        for (let i = 0; i < n; i++) {
            if (test(i)) out[count++] = i;
            if ((i & (STEP - 1)) === STEP - 1) yield;
        }
        return out.slice(0, count);
    }

    function* idsJob(keys: string[]): Generator<void, Int32Array[], void> {
        const columns: Column[] = [];
        for (const key of keys) {
            const found = held.get(key);
            if (!found) throw new Error('the columns of the grouping are not held: ' + key);
            columns.push(...found);
        }
        const n = columns.length === 0 ? 0 : (columns[0] as Column).values.length;
        const out = columns.map(() => new Int32Array(n));
        const maps: Array<Map<number, Map<any, number>>> = columns.map(() => new Map());
        const counts = new Array<number>(columns.length).fill(0);
        for (let i = 0; i < n; i++) {
            let parent = 0;
            for (let level = 0; level < columns.length; level++) {
                const column = columns[level] as Column;
                const key = column.empty !== null && column.empty[i] === 1 ? Number.NaN : column.values[i];
                const byParent = maps[level] as Map<number, Map<any, number>>;
                let inner = byParent.get(parent);
                if (!inner) byParent.set(parent, (inner = new Map()));
                let id = inner.get(key);
                if (id === undefined) {
                    id = counts[level] as number;
                    counts[level] = id + 1;
                    inner.set(key, id);
                }
                (out[level] as Int32Array)[i] = id;
                parent = id;
            }
            if ((i & (STEP - 1)) === STEP - 1) yield;
        }
        return out;
    }

    function* lookupJob(kind: string, values: any): Generator<void, { order: Uint32Array | null; sorted: boolean }, void> {
        const n = values.length as number;
        let ascending = true;
        for (let i = 1; i < n; i++) {
            if (!(values[i] > values[i - 1])) {
                ascending = false;
                break;
            }
            if ((i & (STEP - 1)) === 0) yield;
        }
        if (ascending) return { order: null, sorted: true };
        if (kind === 'big') {
            const columns: Column[] = [{ empty: null, kind: 'big', values }];
            return { order: yield* merge(columns, [1], 'last'), sorted: false };
        }
        return { order: yield* radix({ empty: null, kind: kind === 'i32' ? 'i32' : 'f64', values }, false, false), sorted: false };
    }

    scope.onmessage = (event): void => {
        const message = event.data;
        switch (message.type) {
            case 'columns':
                held.set(message.key, message.columns as Column[]);
                break;
            case 'sort': {
                const id = message.id as number;
                try {
                    run(sortJob(message.keys, message.orders, message.nullOrder), id, (order) => scope.postMessage({ id, order, type: 'sorted' }, [order.buffer]));
                } catch (error) {
                    scope.postMessage({ id, message: String((error as Error)?.message ?? error), type: 'error' });
                }
                break;
            }
            case 'filter': {
                const id = message.id as number;
                try {
                    run(filterJob(message.n, message.columns as Column[], message.root as Node), id, (positions) => scope.postMessage({ id, positions, type: 'filtered' }, [positions.buffer]));
                } catch (error) {
                    scope.postMessage({ id, message: String((error as Error)?.message ?? error), type: 'error' });
                }
                break;
            }
            case 'ids': {
                const id = message.id as number;
                try {
                    run(idsJob(message.keys), id, (ids) =>
                        scope.postMessage(
                            { id, ids, type: 'ids' },
                            ids.map((one) => one.buffer)
                        )
                    );
                } catch (error) {
                    scope.postMessage({ id, message: String((error as Error)?.message ?? error), type: 'error' });
                }
                break;
            }
            case 'lookup': {
                const id = message.id as number;
                try {
                    run(lookupJob(message.kind, message.values), id, (result) => scope.postMessage({ id, order: result.order, sorted: result.sorted, type: 'lookup' }, result.order ? [result.order.buffer] : []));
                } catch (error) {
                    scope.postMessage({ id, message: String((error as Error)?.message ?? error), type: 'error' });
                }
                break;
            }
            case 'cancel':
                cancelled.add(message.id);
                break;
            case 'release':
                held.clear();
                break;
            case 'ping':
                scope.postMessage({ type: 'pong' });
                break;
        }
    };
}

/** The source text of a module worker that runs `workerEntry`. */
export function workerSource(): string {
    return `(${workerEntry.toString()})(self);`;
}
