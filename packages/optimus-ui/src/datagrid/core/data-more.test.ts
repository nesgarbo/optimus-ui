import { describe, expect, it, vi } from 'vitest';
import { explainRow, gridAssistantAnswer, gridAssistantRequest } from './ai';
import { readArrowIpc } from './arrow';
import { writeArrow } from './arrow-testing';
import { createColumnarSource } from './columnar';
import { createDataGridEngine } from './engine';
import { flashPlugin } from './flash';
import { liveDataPlugin } from './live';
import { odataFilter } from './odata';
import { pluginEntry } from './plugin';
import { serverPlugin } from './server';
import { createMockServer, manualScheduler, settle } from './server-testing';
import { createInlineTransport, workerPlugin } from './worker';

function quotes(count: number) {
    return Array.from({ length: count }, (_, i) => ({ id: i + 1, last: 10 + ((i * 37) % 90), sector: ['Tech', 'Bank', 'Oil'][i % 3] as string, big: BigInt(i) * 10n }));
}

function liveGrid(count = 30, extra: Record<string, unknown> = {}) {
    const engine = createDataGridEngine({ data: quotes(count), dataKey: 'id', plugins: [liveDataPlugin(), flashPlugin()], ...extra });
    engine.registerColumn({ dataType: 'number', field: 'last' });
    engine.registerColumn({ field: 'sector' });
    engine.registerColumn({ dataType: 'bigint', field: 'big' });
    return engine;
}
const keys = (engine: ReturnType<typeof liveGrid>) => Array.from({ length: engine.getRowCount() }, (_, i) => engine.getKey(i) as number);

describe('live data with the other plugins', () => {
    it('keeps a filter and a sort right through a stream of transactions', () => {
        const engine = liveGrid(60);
        engine.setFilters({ sector: { matchMode: 'equals', value: 'Tech' } });
        engine.setSort([{ field: 'last', order: -1 }]);
        keys(engine);
        engine.applyTransaction({ update: [{ big: 0n, id: 2, last: 99, sector: 'Tech' }] });
        const view = keys(engine);
        expect(view[0]).toBe(2);
        expect(view.every((k) => engine.getValueOfKey(k, 'sector') === 'Tech')).toBe(true);
    });
    it('a row that stops matching the filter leaves, and the sort patch ignores it', () => {
        const engine = liveGrid(30);
        engine.setFilters({ sector: { matchMode: 'equals', value: 'Tech' } });
        engine.setSort([{ field: 'last', order: 1 }]);
        const before = keys(engine);
        const row = engine.getItemOfKey(before[0] as number) as { id: number };
        engine.applyTransaction({ update: [{ ...row, big: 0n, last: 5, sector: 'Bank' }] });
        expect(keys(engine)).not.toContain(row.id);
        expect(keys(engine)).toHaveLength(before.length - 1);
    });
    it('a row added that matches joins the filtered sorted view in place', () => {
        const engine = liveGrid(30);
        engine.setFilters({ sector: { matchMode: 'equals', value: 'Tech' } });
        engine.setSort([{ field: 'last', order: 1 }]);
        keys(engine);
        engine.applyTransaction({
            add: [
                { big: 0n, id: 500, last: 1, sector: 'Tech' },
                { big: 0n, id: 501, last: 1, sector: 'Oil' }
            ]
        });
        const view = keys(engine);
        expect(view[0]).toBe(500);
        expect(view).not.toContain(501);
    });
    it('flash reads a bigint change as a number that went up', () => {
        const engine = liveGrid(3);
        engine.applyTransaction({ update: [{ big: 999n, id: 1, last: 10, sector: 'Tech' }] });
        expect(engine.use('flash')!.take(10)).toContainEqual({ direction: 'up', field: 'big', key: 1 });
    });
    it('flash counts what it flagged and what it flashed', () => {
        const engine = liveGrid(5);
        engine.applyTransaction({ update: quotes(5).map((q) => ({ ...q, last: q.last + 1 })) });
        engine.use('flash')!.take(2);
        expect(engine.use('flash')!.stats()).toMatchObject({ flagged: 5, flashed: 2, skipped: 3 });
    });
    it('the live plugin reports the transactions and the cells it applied', () => {
        const engine = liveGrid(5);
        engine.applyTransaction({ update: [{ big: 0n, id: 1, last: 99, sector: 'Tech' }] });
        engine.applyTransaction({ remove: [2] });
        expect(engine.use('live')!.stats()).toEqual({ cells: expect.any(Number), pending: 0, transactions: 2 });
    });
    it('hears every transaction through onTransaction and stops after unsubscribe', () => {
        const engine = liveGrid(5);
        const seen = vi.fn();
        const stop = engine.use('live')!.onTransaction(seen);
        engine.applyTransaction({ remove: [1] });
        stop();
        engine.applyTransaction({ remove: [2] });
        expect(seen).toHaveBeenCalledTimes(1);
        expect(seen.mock.calls[0]![0]).toMatchObject({ flash: true });
    });
    it('keeps a selection by key while rows move in the sort', () => {
        const engine = liveGrid(10, { selectionMode: 'multiple' });
        engine.setSort([{ field: 'last', order: 1 }]);
        engine.setSelection({ all: false, keys: new Set([3]), ranges: [] });
        engine.applyTransaction({ update: [{ big: 0n, id: 3, last: 1000, sector: 'Tech' }] });
        expect(engine.isSelected(3)).toBe(true);
        expect(keys(engine)[9]).toBe(3);
    });
    it('an update with only a change in a field no column reads does not move rows', () => {
        const engine = liveGrid(10);
        engine.setSort([{ field: 'last', order: 1 }]);
        const before = keys(engine);
        engine.applyTransaction({ update: [{ ...(engine.getItemOfKey(4) as object), big: 12345n } as never] });
        expect(keys(engine)).toEqual(before);
    });
    it('a transaction applied while the pipeline has not been read since the data was set still gives the right rows', () => {
        const engine = liveGrid(10);
        engine.setData(quotes(10));
        engine.applyTransaction({ remove: [1, 2, 3] });
        expect(engine.getRowCount()).toBe(7);
        expect(keys(engine)).toEqual([4, 5, 6, 7, 8, 9, 10]);
    });
    it('explainRow finds the row after a transaction moved it', () => {
        const engine = liveGrid(10);
        engine.setFilters({ last: { matchMode: 'gt', value: 1000 } });
        engine.applyTransaction({ update: [{ big: 0n, id: 2, last: 5000, sector: 'Tech' }] });
        expect(explainRow(engine, 2).shown).toBe(true);
        expect(explainRow(engine, 3).reasons).toEqual([{ field: 'last', kind: 'columnFilter' }]);
    });
});

describe('server data: more of the request model', () => {
    function build(count = 500, options: Record<string, unknown> = {}) {
        const server = createMockServer(count);
        const clock = manualScheduler();
        const engine = createDataGridEngine({ dataKey: 'id', dataMode: 'server', plugins: [pluginEntry(serverPlugin(), { schedule: clock.schedule, ...options } as never)] });
        engine.registerColumn({ field: 'id' });
        engine.registerColumn({ field: 'name' });
        engine.setViewport({ height: 440, scrollLeft: 0, scrollTop: 0, width: 800 });
        engine.ready();
        engine.use('server')!.configure({ dataSource: server.source });
        return { clock, engine, server };
    }
    it('sends the filter query and the global filter as the grid holds them', async () => {
        const { engine, server } = build();
        await settle();
        engine.use('filter')!.setFilterQuery({ conditions: [{ field: 'name', matchMode: 'contains', value: 'x' }], operator: 'and' });
        await settle();
        expect(server.requests[server.requests.length - 1]!.filterQuery).toMatchObject({ operator: 'and' });
    });
    it('uses the locale of the grid', async () => {
        const { engine, server } = build();
        await settle();
        engine.configure({ locale: 'de' });
        engine.setSort([{ field: 'id', order: -1 }]);
        await settle();
        expect(server.requests[server.requests.length - 1]!.locale).toBe('de');
    });
    it('keeps the aria row count unknown only while the end is not known', async () => {
        const { engine, server } = build(250, { blockSize: 100 });
        server.withoutCount = true;
        engine.setSort([{ field: 'id', order: 1 }]);
        await settle();
        expect(engine.use('server')!.hasMoreRows()).toBe(true);
    });
    it('does not request beyond the total', async () => {
        const { engine, server, clock } = build(150, { blockSize: 100, prefetch: true });
        await settle();
        engine.setViewport({ height: 440, scrollLeft: 0, scrollTop: 40 * 140, width: 800 });
        await settle();
        clock.run();
        await settle();
        expect(Math.max(...server.requests.map((r) => r.start))).toBeLessThanOrEqual(100);
    });
    it('keeps requesting after an error once the user retries', async () => {
        const { engine, server } = build(500, { prefetch: false });
        server.failWith = new Error('x');
        engine.setSort([{ field: 'id', order: 1 }]);
        await settle();
        expect(engine.use('server')!.state().failure).not.toBeNull();
        server.failWith = null;
        engine.use('server')!.retryRequests();
        await settle();
        expect(engine.use('server')!.state().failure).toBeNull();
        expect(engine.getValue(0, 'id')).toBe(1);
    });
    it('stats count the requests, the answers and what was cancelled', async () => {
        const { engine, server } = build(500, { prefetch: false });
        await settle();
        server.hold = true;
        engine.setSort([{ field: 'id', order: -1 }]);
        await settle();
        engine.setSort([{ field: 'id', order: 1 }]);
        await settle();
        const stats = engine.use('server')!.stats();
        expect(stats.received).toBeGreaterThanOrEqual(3);
        expect(stats.cancelled).toBeGreaterThanOrEqual(1);
        expect(stats.last).toBe('rows 0 to 100');
    });
    it('serves the same rows to a second grid that has its own cache', async () => {
        const a = build(200);
        const b = build(200);
        await settle();
        expect(a.engine.getValue(5, 'id')).toBe(b.engine.getValue(5, 'id'));
        a.engine.destroy();
        expect(b.engine.getValue(5, 'id')).toBe(6);
    });
    it('stops asking after destroy', async () => {
        const { engine, server } = build(500);
        await settle();
        const count = server.requests.length;
        engine.destroy();
        engine.setViewport({ height: 440, scrollLeft: 0, scrollTop: 4000, width: 800 });
        await settle();
        expect(server.requests).toHaveLength(count);
    });
    it('a row template can tell a row that has not arrived by its item', async () => {
        const { engine } = build(500);
        expect(engine.getItem(0)).toEqual({});
        expect(engine.isRowLoading(0)).toBe(true);
        await settle();
        expect(engine.getItem(0)).toMatchObject({ id: 1 });
    });
    it('the odata filter helper sees the filters a server grid sends', async () => {
        const { engine, server } = build(100);
        await settle();
        engine.setFilters({ name: { matchMode: 'contains', value: 'Item 9' } });
        await settle();
        const request = server.requests[server.requests.length - 1]!;
        expect(odataFilter(request, ['name'])).toBe("contains(tolower(name),'item 9')");
    });
});

describe('the worker plugin with a page executor, more', () => {
    function build(rows: number) {
        const id = Int32Array.from({ length: rows }, (_, i) => i + 1);
        const price = Float64Array.from({ length: rows }, (_, i) => (i * 7919) % 1000);
        const source = createColumnarSource(rows, { id: { type: 'number', values: id }, price: { type: 'number', values: price } });
        const engine = createDataGridEngine({ data: source, dataKey: 'id', plugins: [workerPlugin({ createWorker: () => createInlineTransport({ yieldNow: () => Promise.resolve() }), workerThreshold: 50, yieldNow: () => Promise.resolve() })] });
        engine.registerColumn({ dataType: 'number', field: 'price' });
        return engine;
    }
    async function settled(engine: ReturnType<typeof build>) {
        for (let i = 0; i < 6; i++) {
            engine.getRowIndex();
            await engine.use('worker')!.idle();
            await new Promise((resolve) => setTimeout(resolve, 1));
        }
        engine.getRowIndex();
    }
    it('sorts again for the same request after the data changes', async () => {
        const engine = build(300);
        engine.setSort([{ field: 'price', order: 1 }]);
        await settled(engine);
        const first = engine.getKey(0);
        const next = createColumnarSource(300, { id: { type: 'number', values: Int32Array.from({ length: 300 }, (_, i) => i + 1) }, price: { type: 'number', values: Float64Array.from({ length: 300 }, (_, i) => 300 - i) } });
        engine.setData(next);
        await settled(engine);
        expect(engine.getKey(0)).toBe(300);
        expect(first).not.toBe(300);
    });
    it('follows a column update of the source with a new sort job', async () => {
        const id = Int32Array.from({ length: 300 }, (_, i) => i + 1);
        const source = createColumnarSource(300, { id: { type: 'number', values: id }, price: { type: 'number', values: Float64Array.from({ length: 300 }, (_, i) => i) } });
        const engine = createDataGridEngine({ data: source, dataKey: 'id', plugins: [workerPlugin({ createWorker: () => createInlineTransport({ yieldNow: () => Promise.resolve() }), workerThreshold: 50, yieldNow: () => Promise.resolve() })] });
        engine.registerColumn({ dataType: 'number', field: 'price' });
        engine.setSort([{ field: 'price', order: 1 }]);
        await settled(engine as never);
        expect(engine.getKey(0)).toBe(1);
        source.update('price', { type: 'number', values: Float64Array.from({ length: 300 }, (_, i) => 300 - i) });
        await settled(engine as never);
        expect(engine.getKey(0)).toBe(300);
    });
    it('reports its busy state through the slice a part can subscribe to', async () => {
        const engine = build(300);
        const seen = vi.fn();
        engine.subscribe('worker.busy' as never, seen);
        engine.setSort([{ field: 'price', order: 1 }]);
        await settled(engine);
        expect(seen).toHaveBeenCalled();
    });
    it('keeps the server state computing flag while a job runs', async () => {
        const server = createMockServer(100);
        const engine = createDataGridEngine({ dataKey: 'id', dataMode: 'server', plugins: [serverPlugin(), workerPlugin({ workerThreshold: 10 })] });
        engine.registerColumn({ field: 'id' });
        engine.use('server')!.setBusy(true, true);
        expect(engine.use('server')!.state().computing).toBe(true);
        engine.use('server')!.setBusy(false, false);
        expect(engine.use('server')!.state().computing).toBe(false);
        void server;
    });
});

describe('assistant and arrow, more', () => {
    const options = { allow: ['sort', 'filters'] as const, columns: [{ dataType: 'number' as const, field: 'price' }, { field: 'name' }] };
    it('the request lists none when no section is allowed', () => {
        expect(gridAssistantRequest('x', { allow: [], columns: options.columns }).system).toContain('You may change these sections: none.');
    });
    it('an answer for a column given as bigint accepts a whole number', () => {
        const result = gridAssistantAnswer({ outcome: 'changed', reply: 'ok', state: { filters: [{ field: 'big', matchMode: 'gt', operator: 'and', value: 5, values: [] }] } }, { allow: ['filters'], columns: [{ dataType: 'bigint', field: 'big' }] });
        expect(result!.state.filters).toEqual({ big: { matchMode: 'gt', value: 5 } });
        const bad = gridAssistantAnswer({ outcome: 'changed', reply: 'ok', state: { filters: [{ field: 'big', matchMode: 'gt', operator: 'and', value: 5.5, values: [] }] } }, { allow: ['filters'], columns: [{ dataType: 'bigint', field: 'big' }] });
        expect(bad!.state.filters).toEqual({});
    });
    it('a numeric value in a text column becomes text', () => {
        const result = gridAssistantAnswer({ outcome: 'changed', reply: 'ok', state: { filters: [{ field: 'name', matchMode: 'equals', operator: 'and', value: 42, values: [] }] } }, { allow: ['filters'], columns: options.columns });
        expect(result!.state.filters).toEqual({ name: { matchMode: 'equals', value: '42' } });
    });
    it('reads an Arrow table with several columns into a source the grid sorts', () => {
        const { source, fields } = readArrowIpc(
            writeArrow([
                { name: 'id', type: 'int32', values: [3, 1, 2] },
                { name: 'label', type: 'utf8', values: ['c', 'a', 'b'] }
            ])
        );
        const engine = createDataGridEngine({ data: source, dataKey: 'id' });
        for (const field of fields) engine.registerColumn({ dataType: field.dataType, field: field.name });
        engine.setSort([{ field: 'label', order: 1 }]);
        expect([0, 1, 2].map((i) => engine.getKey(i))).toEqual([1, 2, 3]);
    });
    it('an Arrow source updates one column and the grid follows', () => {
        const { source } = readArrowIpc(
            writeArrow([
                { name: 'id', type: 'int32', values: [1, 2] },
                { name: 'n', type: 'float64', values: [5, 6] }
            ])
        );
        const engine = createDataGridEngine({ data: source, dataKey: 'id' });
        engine.registerColumn({ dataType: 'number', field: 'n' });
        expect(engine.getValue(0, 'n')).toBe(5);
        source.update('n', { type: 'number', values: Float64Array.from([50, 60]) });
        engine.getRowIndex();
        expect(engine.getValue(0, 'n')).toBe(50);
    });
});
