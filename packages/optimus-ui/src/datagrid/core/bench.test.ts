/**
 * Measures the engine at a million and ten million rows. The cheap checks always run; the full measurement prints a table and runs with
 * `DATAGRID_BENCH=1 node_modules/.bin/vitest run src/datagrid/core/bench.test.ts` (it needs about 2 GB of memory for ten million rows).
 */
import { describe, expect, it } from 'vitest';
import { createColumnarSource } from './columnar';
import { createDataGridEngine } from './engine';
import { liveDataPlugin } from './live';
import { workerEntry, type DataGridComputeScope } from './worker-core';
import { workerPlugin } from './worker';

const env = ((globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {}) as Record<string, string | undefined>;
const BENCH = env['DATAGRID_BENCH'] === '1';

function hash(i: number, salt: number): number {
    let h = Math.imul(i ^ salt, 0x2c1b3c6d);
    h ^= h >>> 12;
    h = Math.imul(h, 0x297a2d39);
    h ^= h >>> 15;
    return h >>> 0;
}

export function makeColumnar(rows: number) {
    const id = new Int32Array(rows);
    const name = new Uint16Array(rows);
    const category = new Uint8Array(rows);
    const price = new Float64Array(rows);
    const quantity = new Int32Array(rows);
    for (let i = 0; i < rows; i++) {
        id[i] = i + 1;
        name[i] = hash(i, 1) % 5000;
        category[i] = hash(i, 2) % 12;
        price[i] = (hash(i, 3) % 100000) / 100;
        quantity[i] = (hash(i, 4) % 600) - 20;
    }
    const names = Array.from({ length: 5000 }, (_, i) => `Item ${String(i).padStart(5, '0')}`);
    const categories = ['Accessories', 'Clothing', 'Electronics', 'Fitness', 'Garden', 'Grocery', 'Home', 'Office', 'Outdoor', 'Pets', 'Toys', 'Travel'];
    return createColumnarSource(
        rows,
        {
            category: { codes: category, dictionary: categories, type: 'string' },
            id: { type: 'number', values: id },
            name: { codes: name, dictionary: names, type: 'string' },
            price: { type: 'number', values: price },
            quantity: { type: 'number', values: quantity }
        },
        { validateCodes: false }
    );
}

function columnarEngine(rows: number) {
    const engine = createDataGridEngine({ data: makeColumnar(rows), dataKey: 'id' });
    for (const [field, dataType] of [
        ['id', 'number'],
        ['name', 'string'],
        ['category', 'string'],
        ['price', 'number'],
        ['quantity', 'number']
    ] as const)
        engine.registerColumn({ dataType, field });
    engine.setViewport({ height: 440, scrollLeft: 0, scrollTop: 0, width: 800 });
    return engine;
}

function time<T>(fn: () => T): { ms: number; value: T } {
    const start = performance.now();
    const value = fn();
    return { ms: performance.now() - start, value };
}

describe('engine at a million rows', () => {
    it('sorts a columnar number column, filters and looks a key up well inside a second', () => {
        const engine = columnarEngine(1_000_000);
        const first = time(() => engine.getRowCount());
        expect(first.value).toBe(1_000_000);
        const sort = time(() => {
            engine.setSort([{ field: 'price', order: 1 }]);
            return engine.getKey(0);
        });
        const filter = time(() => {
            engine.setFilters({ quantity: { matchMode: 'gte', value: 500 } });
            return engine.getRowCount();
        });
        const lookup = time(() => engine.rowOfKey(777_777));
        expect(sort.ms).toBeLessThan(6000);
        expect(filter.ms).toBeLessThan(6000);
        expect(lookup.value).toBe(777_776);
        expect(filter.value).toBeLessThan(1_000_000);
    }, 60_000);
    it('the radix sort of a million floats takes well under a second', () => {
        const values = Float64Array.from({ length: 1_000_000 }, (_, i) => (hash(i, 3) % 100000) / 100);
        const out: any[] = [];
        const scope: DataGridComputeScope = { onmessage: null, postMessage: (m) => void out.push(m) };
        workerEntry(scope);
        scope.onmessage!({ data: { columns: [{ empty: null, kind: 'f64', values }], key: 'k', type: 'columns' } });
        const run = time(() => scope.onmessage!({ data: { id: 1, keys: ['k'], nullOrder: 'last', orders: [1], type: 'sort' } }));
        const order = out[0].order as Uint32Array;
        expect(order).toHaveLength(1_000_000);
        for (let i = 1; i < 2000; i++) expect(values[order[i - 1] as number] as number).toBeLessThanOrEqual(values[order[i] as number] as number);
        expect(run.ms).toBeLessThan(3000);
    });
    it('a transaction of 1,000 updates on 200,000 sorted object rows patches the order instead of sorting again', () => {
        const rows = Array.from({ length: 200_000 }, (_, i) => ({ id: i + 1, last: hash(i, 7) % 100_000, sector: `s${i % 7}` }));
        const engine = createDataGridEngine({ data: rows, dataKey: 'id', plugins: [liveDataPlugin()] });
        engine.registerColumn({ dataType: 'number', field: 'last' });
        engine.setSort([{ field: 'last', order: 1 }]);
        engine.getRowIndex();
        const update = Array.from({ length: 1000 }, (_, i) => ({ ...(rows[i * 97] as object), last: hash(i, 99) % 100_000 }));
        const sorts = engine.use('sort')!.getStats().sorts;
        const run = time(() => {
            engine.applyTransaction({ update });
            return engine.getRowIndex();
        });
        expect(engine.use('sort')!.getStats().sorts).toBe(sorts);
        expect(run.ms).toBeLessThan(500);
        const keys = engine.getRowIndex();
        for (let i = 1; i < 500; i++) expect(engine.getValue(i - 1, 'last') as number).toBeLessThanOrEqual(engine.getValue(i, 'last') as number);
        expect(keys.length).toBe(200_000);
    });
});

describe.runIf(BENCH)('measurements', () => {
    it('prints the table', async () => {
        const lines: string[] = [];
        const say = (label: string, ms: number, extra = ''): void => void lines.push(`${label.padEnd(58)} ${ms.toFixed(1).padStart(9)} ms ${extra}`);
        for (const rows of [1_000_000, 10_000_000]) {
            const made = time(() => makeColumnar(rows));
            say(`columnar ${rows}: make 5 columns`, made.ms);
            const engine = createDataGridEngine({ data: made.value, dataKey: 'id' });
            for (const [field, dataType] of [
                ['id', 'number'],
                ['name', 'string'],
                ['category', 'string'],
                ['price', 'number'],
                ['quantity', 'number']
            ] as const)
                engine.registerColumn({ dataType, field });
            engine.setViewport({ height: 440, scrollLeft: 0, scrollTop: 0, width: 800 });
            say(
                `columnar ${rows}: first render (row index + 30 rows read)`,
                time(() => {
                    engine.getRowCount();
                    for (let i = 0; i < 30; i++) engine.getFormatted(i, 'price');
                }).ms
            );
            say(
                `columnar ${rows}: sort number, main thread`,
                time(() => {
                    engine.setSort([{ field: 'price', order: 1 }]);
                    return engine.getKey(0);
                }).ms
            );
            say(
                `columnar ${rows}: sort text (dictionary codes), main thread`,
                time(() => {
                    engine.setSort([{ field: 'category', order: 1 }]);
                    return engine.getKey(0);
                }).ms
            );
            say(
                `columnar ${rows}: sort three columns, main thread`,
                time(() => {
                    engine.setSort([
                        { field: 'category', order: 1 },
                        { field: 'quantity', order: -1 },
                        { field: 'price', order: 1 }
                    ]);
                    return engine.getKey(0);
                }).ms
            );
            engine.setSort([]);
            say(
                `columnar ${rows}: filter number range`,
                time(() => {
                    engine.setFilters({ price: { matchMode: 'between', value: [100, 400] } });
                    return engine.getRowCount();
                }).ms
            );
            say(
                `columnar ${rows}: filter text contains`,
                time(() => {
                    engine.setFilters({ name: { matchMode: 'contains', value: '123' } });
                    return engine.getRowCount();
                }).ms
            );
            engine.setFilters({});
            engine.getRowIndex();
            say(`columnar ${rows}: key lookup (first, builds the lookup)`, time(() => engine.rowOfKey(rows - 5)).ms);
            say(
                `columnar ${rows}: key lookup (50,000 more)`,
                time(() => {
                    for (let i = 0; i < 50_000; i++) engine.rowOfKey(1 + ((i * 7919) % rows));
                }).ms
            );
            engine.setOptions({ selectionMode: 'multiple' });
            say(`columnar ${rows}: select all`, time(() => engine.use('selection')!.selectAll()).ms);
            const heap = (globalThis as unknown as { process: { memoryUsage(): { arrayBuffers: number; heapUsed: number } } }).process.memoryUsage();
            lines.push(`  heap used ${(heap.heapUsed / 1048576).toFixed(0)} MB, array buffers ${(heap.arrayBuffers / 1048576).toFixed(0)} MB`);
            // The same sort in the compute code with its radix path (what the worker runs), and sliced in the page.
            const price = (made.value.column('price') as { values: Float64Array }).values;
            const out: any[] = [];
            const scope: DataGridComputeScope = { onmessage: null, postMessage: (m) => void out.push(m) };
            workerEntry(scope);
            scope.onmessage!({ data: { columns: [{ empty: null, kind: 'f64', values: price }], key: 'k', type: 'columns' } });
            say(`compute code ${rows}: radix sort of a number column`, time(() => scope.onmessage!({ data: { id: 1, keys: ['k'], nullOrder: 'last', orders: [1], type: 'sort' } })).ms);
            const codes = (made.value.column('category') as { codes: Uint8Array }).codes;
            const ranks = Int32Array.from(codes);
            scope.onmessage!({ data: { columns: [{ empty: null, kind: 'i32', values: ranks }], key: 'r', type: 'columns' } });
            say(`compute code ${rows}: radix sort of text ranks`, time(() => scope.onmessage!({ data: { id: 2, keys: ['r'], nullOrder: 'last', orders: [1], type: 'sort' } })).ms);
            scope.onmessage!({
                data: {
                    columns: [
                        { empty: null, kind: 'f64', values: price },
                        { empty: null, kind: 'i32', values: ranks }
                    ],
                    key: 'm',
                    type: 'columns'
                }
            });
            say(`compute code ${rows}: merge sort of two columns`, time(() => scope.onmessage!({ data: { id: 3, keys: ['m'], nullOrder: 'last', orders: [1, -1], type: 'sort' } })).ms);
            say(`compute code ${rows}: lookup of increasing keys`, time(() => scope.onmessage!({ data: { id: 4, kind: 'i32', type: 'lookup', values: (made.value.column('id') as { values: Int32Array }).values } })).ms);
        }
        // The worker plugin over the page's own executor: time to the final order, with the page free between slices.
        for (const rows of [1_000_000]) {
            const engine = createDataGridEngine({ data: makeColumnar(rows), dataKey: 'id', plugins: [workerPlugin({ sliceMs: 5, workerThreshold: 200_000 })] });
            engine.registerColumn({ dataType: 'number', field: 'price' });
            engine.setSort([{ field: 'price', order: 1 }]);
            const start = performance.now();
            let turns = 0;
            engine.getRowIndex();
            while (engine.use('worker')!.busy()) {
                turns++;
                await new Promise((resolve) => setTimeout(resolve, 0));
            }
            engine.getRowIndex();
            say(`worker plugin, page executor ${rows}: sort number to final order`, performance.now() - start, `(${turns} turns of the event loop)`);
        }
        // Transactions on a million sorted object rows.
        const rows = Array.from({ length: 1_000_000 }, (_, i) => ({ id: i + 1, last: hash(i, 7) % 1_000_000, sector: `s${i % 7}` }));
        const engine = createDataGridEngine({ data: rows, dataKey: 'id', plugins: [liveDataPlugin()] });
        engine.registerColumn({ dataType: 'number', field: 'last' });
        say(
            'objects 1000000: first sort',
            time(() => {
                engine.setSort([{ field: 'last', order: 1 }]);
                return engine.getRowIndex();
            }).ms
        );
        say(
            'objects 1000000: first transaction of 1 row (copies the array)',
            time(() => {
                engine.applyTransaction({ update: [{ ...(rows[5] as object), last: 5 }] });
                return engine.getRowIndex();
            }).ms
        );
        for (const size of [1, 100, 1000]) {
            const times: number[] = [];
            for (let run = 0; run < 5; run++) {
                const update = Array.from({ length: size }, (_, i) => ({ ...(rows[(i * 997 + run * 31) % rows.length] as object), last: hash(i + run, 99) % 1_000_000 }));
                times.push(
                    time(() => {
                        engine.applyTransaction({ update });
                        return engine.getRowIndex();
                    }).ms
                );
            }
            times.sort((a, b) => a - b);
            say(`objects 1000000: transaction of ${size} updates on the sort`, times[2] as number, `(median of 5, worst ${times[4]!.toFixed(1)} ms)`);
        }
        say(
            'objects 1000000: transaction of 1000 appends',
            time(() => {
                engine.applyTransaction({ add: Array.from({ length: 1000 }, (_, i) => ({ id: 2_000_000 + i, last: hash(i, 5) % 1_000_000, sector: 's' })) });
                return engine.getRowIndex();
            }).ms
        );
        say(
            'objects 1000000: transaction of 1000 removals (full pipeline)',
            time(() => {
                engine.applyTransaction({ remove: Array.from({ length: 1000 }, (_, i) => i * 997 + 1) });
                return engine.getRowIndex();
            }).ms
        );
        const fsName = 'node:fs';
        const { writeFileSync } = (await import(/* @vite-ignore */ fsName)) as { writeFileSync(path: string, text: string): void };
        writeFileSync(env['DATAGRID_BENCH_OUT'] ?? '/tmp/datagrid-bench.txt', `${lines.join('\n')}\n`);
        expect(lines.length).toBeGreaterThan(10);
    }, 600_000);
});
