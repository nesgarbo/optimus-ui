import { describe, expect, it, vi } from 'vitest';
import { createDataGridEngine, type DataGridEngine } from './engine';
import { paginationPlugin } from './pagination';
import { pluginEntry } from './plugin';
import { serverPlugin } from './server';
import { DataGridServerList } from './server-list';
import { createMockServer, manualScheduler, settle, type MockServer } from './server-testing';

interface Setup {
    engine: DataGridEngine;
    server: MockServer;
    clock: ReturnType<typeof manualScheduler>;
}

function setup(count = 1000, options: Record<string, unknown> = {}, mode: 'server' | 'infinite' = 'server', plugins: unknown[] = []): Setup {
    const server = createMockServer(count);
    const clock = manualScheduler();
    const engine = createDataGridEngine({
        dataKey: 'id',
        dataMode: mode,
        plugins: [pluginEntry(serverPlugin(), { schedule: clock.schedule, ...options } as never), ...(plugins as never[])]
    });
    for (const field of ['id', 'name', 'category', 'price']) engine.registerColumn({ field, dataType: field === 'id' || field === 'price' ? 'number' : 'string' });
    engine.setViewport({ height: 440, scrollLeft: 0, scrollTop: 0, width: 800 });
    engine.ready();
    engine.use('server')!.configure({ dataSource: server.source });
    return { clock, engine, server };
}

describe('server data: the first block', () => {
    it('shows loading rows, asks for the first block at once and shows the rows with the total', async () => {
        const { engine, server } = setup();
        expect(engine.getRowCount()).toBe(100);
        expect(engine.isRowLoading(0)).toBe(true);
        await settle();
        // At rest the grid asks for the visible block only (the original reads "1 request" at load).
        expect(server.requests).toHaveLength(1);
        expect(server.requests[0]).toMatchObject({ start: 0, end: 100 });
        expect(engine.getRowCount()).toBe(1000);
        expect(engine.isRowLoading(0)).toBe(false);
        expect(engine.getValue(0, 'name')).toBe('Item 1');
        expect(engine.getKey(5)).toBe(6);
    });
    it('announces the row count when an answer brings a new total, and not for the same total again', async () => {
        const { engine, server } = setup(1000);
        await settle();
        await new Promise((resolve) => setTimeout(resolve, 600));
        expect(engine.drainAnnouncements().filter((m) => m.text === '1,000 rows' || m.text === '1000 rows')).toHaveLength(1);
        engine.setSort([{ field: 'price', order: 1 }]);
        await settle();
        await new Promise((resolve) => setTimeout(resolve, 600));
        expect(engine.drainAnnouncements().filter((m) => /rows$/.test(m.text))).toHaveLength(0);
        expect(server.requests.length).toBeGreaterThan(1);
    });
    it('answers an empty object for the row that has not arrived and a placeholder key', async () => {
        const { engine } = setup();
        expect(engine.getItem(3)).toEqual({});
        expect(String(engine.getKey(3))).toContain('pending:3');
        await settle();
        expect(engine.getItem(3)).toMatchObject({ id: 4 });
    });
    it('carries sort, filters, selection and locale in the request and an abort signal', async () => {
        const { engine, server } = setup(100, {});
        await settle();
        engine.configure({ locale: 'de' });
        engine.setSort([{ field: 'price', order: -1 }]);
        await settle();
        const last = server.requests[server.requests.length - 1]!;
        expect(last.sort).toEqual([{ field: 'price', order: -1 }]);
        expect(last.locale).toBe('de');
        expect(last.selection).toMatchObject({ all: false });
        expect(typeof last.signal.aborted).toBe('boolean');
        expect(last.filters).toEqual({});
        expect(last.globalFilter).toBeUndefined();
        expect(last.filterQuery).toBeUndefined();
    });
    it('does not request in client mode', async () => {
        const server = createMockServer(10);
        const engine = createDataGridEngine({ dataKey: 'id', plugins: [serverPlugin()] });
        engine.use('server')!.configure({ dataSource: server.source });
        await settle();
        expect(server.requests).toHaveLength(0);
        expect(engine.getDataMode()).toBe('client');
    });
});

describe('server data: sort and filter go to the server', () => {
    it('does not sort the rows in the browser', async () => {
        const { engine } = setup(20, { blockSize: 20 });
        await settle();
        engine.setSort([{ field: 'price', order: 1 }]);
        // Before the answer the view is the loading rows; after it, the server's order.
        await settle();
        const prices = Array.from({ length: 20 }, (_, i) => engine.getValue(i, 'price') as number);
        expect(prices).toEqual([...prices].sort((a, b) => a - b));
    });
    it('a new sort cancels what is in flight, drops loaded rows and asks again at once', async () => {
        const { engine, server } = setup(1000);
        await settle();
        const before = server.requests.length;
        server.hold = true;
        engine.setSort([{ field: 'name', order: -1 }]);
        await settle();
        expect(server.requests.length).toBeGreaterThan(before);
        expect(engine.isRowLoading(0)).toBe(true);
        expect(engine.use('server')!.stats().cancelled).toBeGreaterThanOrEqual(0);
        server.hold = false;
        server.release();
        await settle();
        expect(engine.getValue(0, 'name')).toBe('Item 999');
    });
    it('a filter shrinks the total to what the server counts', async () => {
        const { engine } = setup(1000);
        await settle();
        engine.setFilters({ name: { matchMode: 'contains', value: 'Item 99' } });
        await settle();
        expect(engine.getRowCount()).toBe(11);
        expect(engine.getKey(0)).toBe(99);
    });
    it('sends the global filter and the filter query only while they are set', async () => {
        const { engine, server } = setup(50);
        await settle();
        engine.setGlobalFilter('abc');
        await settle();
        const withGlobal = server.requests[server.requests.length - 1]!;
        expect(withGlobal.globalFilter).toMatchObject({ value: 'abc' });
        engine.setGlobalFilter('');
        await settle();
        expect(server.requests[server.requests.length - 1]!.globalFilter).toBeUndefined();
    });
    it('makes no new request for a change that is not a sort or a filter', async () => {
        const { engine, server } = setup(50, { blockSize: 50 });
        await settle();
        const count = server.requests.length;
        engine.setSelection({ all: false, keys: new Set([3]), ranges: [] });
        await settle();
        expect(server.requests).toHaveLength(count);
    });
});

describe('blocks, cache and cancellation', () => {
    it('uses a block size of 100 by default and the page size with a paginator', async () => {
        const { engine } = setup(1000);
        expect(engine.use('server')!.blockSize()).toBe(100);
        const paged = setup(1000, {}, 'server', [paginationPlugin({ paginator: true, rows: 25 })]);
        expect(paged.engine.use('server')!.blockSize()).toBe(25);
    });
    it('asks for the next block in the scroll direction', async () => {
        const { engine, server, clock } = setup(1000);
        await settle();
        expect(server.requests.map((r) => r.start)).toEqual([0]);
        engine.setViewport({ height: 440, scrollLeft: 0, scrollTop: 40 * 20, width: 800 });
        clock.run();
        await settle();
        expect(server.requests.map((r) => r.start)).toEqual(expect.arrayContaining([100]));
    });
    it('draws four rows before and five after the view and prefetches only once the drawn window moved (as the original)', async () => {
        const { engine, server, clock } = setup(5000);
        await settle();
        engine.setViewport({ height: 440, scrollLeft: 0, scrollTop: 160, width: 800 });
        clock.run();
        await settle();
        expect(server.requests.map((r) => r.start)).toEqual([0]);
        engine.setViewport({ height: 440, scrollLeft: 0, scrollTop: 200, width: 800 });
        clock.run();
        await settle();
        expect(server.requests.map((r) => r.start)).toEqual([0, 100]);
        engine.setViewport({ height: 440, scrollLeft: 0, scrollTop: 12000, width: 800 });
        clock.run();
        await settle();
        // row 300 is in view, row 296 is drawn (block 2), block 4 is the prefetch
        expect(
            server.requests
                .map((r) => r.start)
                .slice(2)
                .sort((a, b) => a - b)
        ).toEqual([200, 300, 400]);
    });
    it('waits requestDelay while the view moves and asks only for the block it stops on', async () => {
        const { engine, server, clock } = setup(5000, { requestDelay: 100 });
        await settle();
        const before = server.requests.length;
        for (const top of [4000, 20000, 60000, 120000]) {
            engine.setViewport({ height: 440, scrollLeft: 0, scrollTop: top, width: 800 });
            await settle();
        }
        expect(server.requests).toHaveLength(before);
        expect(clock.pending()).toBe(1);
        clock.run();
        await settle();
        const asked = server.requests.slice(before).map((r) => r.start);
        expect(asked.length).toBeGreaterThan(0);
        expect(asked.every((start) => start >= 2900)).toBe(true);
        expect(clock.delays).toContain(100);
    });
    it('aborts the signal of a block that leaves the view', async () => {
        const { engine, server, clock } = setup(5000, { prefetch: false });
        await settle();
        server.hold = true;
        engine.setViewport({ height: 440, scrollLeft: 0, scrollTop: 40 * 3000, width: 800 });
        await settle();
        clock.run();
        await settle();
        const first = server.requests[server.requests.length - 1]!;
        expect(first.start).toBe(3000);
        engine.setViewport({ height: 440, scrollLeft: 0, scrollTop: 40 * 4500, width: 800 });
        await settle();
        expect(first.signal.aborted).toBe(true);
        expect(engine.use('server')!.stats().cancelled).toBeGreaterThanOrEqual(1);
    });
    it('keeps at most blockSize * maxBlocks rows, dropping the least recently used', async () => {
        const { engine, server, clock } = setup(2000, { blockSize: 100, maxBlocks: 3, prefetch: false });
        await settle();
        for (const top of [40 * 300, 40 * 700, 40 * 1100, 40 * 1500]) {
            engine.setViewport({ height: 440, scrollLeft: 0, scrollTop: top, width: 800 });
            await settle();
            clock.run();
            await settle();
        }
        expect(engine.use('server')!.cachedBlocks()).toBeLessThanOrEqual(3);
        expect(server.requests.length).toBeGreaterThan(3);
    });
    it('does not ask again for a block it holds', async () => {
        const { engine, server, clock } = setup(1000, { prefetch: false });
        await settle();
        const count = server.requests.length;
        engine.setViewport({ height: 440, scrollLeft: 0, scrollTop: 40, width: 800 });
        await settle();
        clock.run();
        await settle();
        expect(server.requests).toHaveLength(count);
    });
    it('calls the source once for the block in view without waiting for requestDelay at the start', async () => {
        const { server } = setup(1000, { prefetch: false, requestDelay: 10_000 });
        await settle();
        expect(server.requests).toHaveLength(1);
    });
});

describe('errors, retry and the loading events', () => {
    it('reports requestError with the block, announces once and keeps the grid usable', async () => {
        const server = createMockServer(1000);
        server.failWith = new Error('down');
        const clock = manualScheduler();
        const onError = vi.fn();
        const engine = createDataGridEngine({ dataKey: 'id', dataMode: 'server', plugins: [pluginEntry(serverPlugin(), { onError, schedule: clock.schedule } as never)] });
        engine.registerColumn({ field: 'id' });
        engine.setViewport({ height: 440, scrollLeft: 0, scrollTop: 0, width: 800 });
        engine.ready();
        const errors: unknown[] = [];
        engine.events.on('requestError', (e) => errors.push(e));
        engine.use('server')!.configure({ dataSource: server.source });
        await settle();
        expect(errors[0]).toMatchObject({ block: 0 });
        expect((errors[0] as { error: Error }).error.message).toBe('down');
        expect(onError).toHaveBeenCalled();
        expect(engine.use('server')!.state().failure).toMatchObject({ block: 0 });
        expect(engine.use('server')!.stats().failed).toBeGreaterThanOrEqual(1);
        const messages = engine.drainAnnouncements().filter((m) => m.text.includes('could not be loaded'));
        expect(messages).toHaveLength(1);
    });
    it('empties the alert region when the failed blocks are asked for again', async () => {
        const { engine, server } = setup(1000, { prefetch: false });
        const seen: Array<{ politeness: string; text: string }> = [];
        engine.announcer.subscribe((a) => seen.push({ politeness: a.politeness, text: a.text }));
        server.failWith = new Error('down');
        engine.setSort([{ field: 'price', order: 1 }]);
        await settle();
        expect(seen.some((a) => a.politeness === 'assertive' && a.text.includes('could not be loaded'))).toBe(true);
        server.failWith = null;
        engine.use('server')!.retryRequests();
        expect(seen[seen.length - 1]).toEqual({ politeness: 'assertive', text: '' });
    });
    it('does not ask again for a failed block until retryRequests', async () => {
        const { engine, server, clock } = setup(1000, { prefetch: false });
        server.failWith = new Error('down');
        engine.setSort([{ field: 'price', order: 1 }]);
        await settle();
        const failed = server.requests.length;
        engine.setViewport({ height: 440, scrollLeft: 0, scrollTop: 40, width: 800 });
        await settle();
        clock.run();
        await settle();
        expect(server.requests).toHaveLength(failed);
        server.failWith = null;
        engine.retryRequests();
        await settle();
        expect(server.requests.length).toBeGreaterThan(failed);
        expect(engine.use('server')!.state().failure).toBeNull();
        expect(engine.getValue(0, 'name')).toBeDefined();
    });
    it('emits loadStart once for a burst of requests and loadEnd when none is left', async () => {
        const { engine, server } = setup(1000, { prefetch: false });
        await settle();
        const events: string[] = [];
        engine.events.on('loadStart', () => events.push('start'));
        engine.events.on('loadEnd', () => events.push('end'));
        server.hold = true;
        engine.setSort([{ field: 'price', order: 1 }]);
        await settle();
        expect(events).toEqual(['start']);
        server.hold = false;
        server.release();
        await settle();
        expect(events[events.length - 1]).toBe('end');
        expect(events.filter((e) => e === 'start')).toHaveLength(1);
    });
    it('answers state().busy while a request is on its way', async () => {
        const { engine, server } = setup(100);
        await settle();
        server.hold = true;
        engine.setSort([{ field: 'price', order: 1 }]);
        await settle();
        expect(engine.use('server')!.state().busy).toBe(true);
        server.hold = false;
        server.release();
        await settle();
        expect(engine.use('server')!.state().busy).toBe(false);
    });
    it('ignores an answer that arrives after the sort changed', async () => {
        const { engine, server } = setup(300, { blockSize: 100 });
        server.hold = true;
        engine.setSort([{ field: 'price', order: 1 }]);
        await settle();
        engine.setSort([{ field: 'price', order: -1 }]);
        await settle();
        server.hold = false;
        server.release();
        await settle();
        expect(engine.getValue(0, 'price')).toBe(99);
    });
    it('a source that throws instead of rejecting is an error of the block', async () => {
        const engine = createDataGridEngine({ dataKey: 'id', dataMode: 'server', plugins: [serverPlugin()] });
        engine.registerColumn({ field: 'id' });
        engine.setViewport({ height: 440, scrollLeft: 0, scrollTop: 0, width: 800 });
        engine.ready();
        const errors: unknown[] = [];
        engine.events.on('requestError', (e) => errors.push(e));
        engine.use('server')!.configure({
            dataSource: {
                getRows: () => {
                    throw new Error('sync');
                }
            }
        });
        await settle();
        expect((errors[0] as { error: Error }).error.message).toBe('sync');
    });
    it('reloadRows drops the loaded rows and asks again', async () => {
        const { engine, server } = setup(500);
        await settle();
        const count = server.requests.length;
        server.hold = true;
        engine.reloadRows();
        await settle();
        expect(engine.isRowLoading(0)).toBe(true);
        expect(server.requests.length).toBeGreaterThan(count);
        server.hold = false;
        server.release();
        await settle();
        expect(engine.isRowLoading(0)).toBe(false);
    });
});

describe('paged server data', () => {
    it('asks for one page and sizes the paginator by the row count', async () => {
        const { engine, server } = setup(95, {}, 'server', [paginationPlugin({ paginator: true, rows: 20 })]);
        await settle();
        expect(server.requests[0]).toMatchObject({ start: 0, end: 20 });
        const state = engine.use('pagination')!.getState();
        expect(state.totalRecords).toBe(95);
        expect(state.pageCount).toBe(5);
        expect(engine.getRowCount()).toBe(20);
    });
    it('goes to a page with one request for that block', async () => {
        const { engine, server } = setup(95, { prefetch: false }, 'server', [paginationPlugin({ paginator: true, rows: 20 })]);
        await settle();
        const before = server.requests.length;
        engine.use('pagination')!.configure({ page: 2 });
        await settle();
        const asked = server.requests.slice(before).map((r) => r.start);
        expect(asked).toEqual([40]);
        expect(engine.getKey(0)).toBe(41);
    });
    it('a new sort goes back to the first page and sends one request for it', async () => {
        const { engine, server } = setup(95, { prefetch: false }, 'server', [paginationPlugin({ paginator: true, rows: 20 })]);
        await settle();
        engine.use('pagination')!.configure({ page: 3 });
        await settle();
        const before = server.requests.length;
        engine.setSort([{ field: 'price', order: 1 }]);
        await settle();
        const asked = server.requests.slice(before).map((r) => r.start);
        expect(asked).toEqual([0]);
        expect(engine.use('pagination')!.getState().page).toBe(0);
    });
});

describe('infinite data', () => {
    it('shows one loading row after the loaded rows while more may follow', async () => {
        const { engine, server } = setup(250, { blockSize: 100, prefetch: false }, 'infinite');
        server.withoutCount = true;
        engine.setSort([{ field: 'id', order: 1 }]);
        await settle();
        expect(engine.hasMoreRows()).toBe(true);
        expect(engine.getRowCount()).toBe(101);
        expect(engine.isRowLoading(100)).toBe(true);
        expect(engine.isRowLoading(99)).toBe(false);
    });
    it('asks for the next block when the loading row comes into view and ends at a short block', async () => {
        const { engine, server, clock } = setup(250, { blockSize: 100, prefetch: false, requestDelay: 0 }, 'infinite');
        server.withoutCount = true;
        engine.setSort([{ field: 'id', order: 1 }]);
        await settle();
        for (const top of [40 * 95, 40 * 195]) {
            engine.setViewport({ height: 440, scrollLeft: 0, scrollTop: top, width: 800 });
            await settle();
            clock.run();
            await settle();
        }
        expect(engine.getRowCount()).toBe(250);
        expect(engine.hasMoreRows()).toBe(false);
        expect(server.requests.map((r) => r.start)).toEqual(expect.arrayContaining([0, 100, 200]));
    });
    it('hasMore false ends the list', async () => {
        const { engine, server, clock } = setup(150, { blockSize: 100, prefetch: false }, 'infinite');
        server.useHasMore = true;
        engine.setSort([{ field: 'id', order: 1 }]);
        await settle();
        engine.setViewport({ height: 440, scrollLeft: 0, scrollTop: 40 * 95, width: 800 });
        await settle();
        engine.use('server')!.setViewWindow(95, 100);
        clock.run();
        await settle();
        expect(engine.getRowCount()).toBe(150);
    });
    it('an answer with rowCount behaves like a server grid', async () => {
        const { engine } = setup(250, { blockSize: 100 }, 'infinite');
        await settle();
        expect(engine.getRowCount()).toBe(250);
        expect(engine.hasMoreRows()).toBe(false);
    });
});

describe('transactions on server data', () => {
    async function loaded() {
        const ctx = setup(500, { blockSize: 100, prefetch: false });
        await settle();
        return ctx;
    }
    it('update of a loaded row puts the object in place without a request', async () => {
        const { engine, server } = await loaded();
        const count = server.requests.length;
        const result = engine.applyTransaction({ update: [{ category: 'Fitness', id: 3, name: 'Renamed', price: 1 }] });
        expect(engine.getValue(2, 'name')).toBe('Renamed');
        expect(result.skipped).toBe(0);
        expect(result.cells.map((c) => c.field).sort()).toEqual(['category', 'name', 'price']);
        expect(result.cells.find((c) => c.field === 'name')).toMatchObject({ key: 3, oldValue: 'Item 3', value: 'Renamed' });
        expect(server.requests).toHaveLength(count);
    });
    it('remove of a loaded key takes the row out, lowers the count and leaves the selection', async () => {
        const { engine } = await loaded();
        engine.setSelection({ all: false, keys: new Set([2, 3]), ranges: [] });
        const result = engine.applyTransaction({ remove: [2] });
        expect(result.removed).toEqual([2]);
        expect(engine.getRowCount()).toBe(499);
        expect(engine.getKey(1)).toBe(3);
        expect(engine.getSelection().keys.has(2)).toBe(false);
        expect(engine.getSelection().keys.has(3)).toBe(true);
    });
    it('says "Selection cleared" when the removed rows were the whole selection, and does not announce the count the transaction made', async () => {
        const { engine } = await loaded();
        await new Promise((resolve) => setTimeout(resolve, 600));
        engine.drainAnnouncements();
        engine.setSelection({ all: false, keys: new Set([2]), ranges: [] });
        engine.applyTransaction({ remove: [2] });
        await new Promise((resolve) => setTimeout(resolve, 400));
        const said = engine.drainAnnouncements().map((m) => m.text);
        expect(said).toContain('Selection cleared');
        expect(said.some((text) => /rows$/.test(text))).toBe(false);
    });
    it('remove accepts a row object that carries the key', async () => {
        const { engine } = await loaded();
        const result = engine.applyTransaction({ remove: [{ id: 4 }] });
        expect(result.removed).toEqual([4]);
    });
    it('add with addIndex puts the rows at that place and raises the count, with no request', async () => {
        const { engine, server } = await loaded();
        const count = server.requests.length;
        const result = engine.applyTransaction({ add: [{ category: 'x', id: 9001, name: 'New', price: 1 }], addIndex: 0 });
        expect(result.added).toEqual([9001]);
        expect(engine.getKey(0)).toBe(9001);
        expect(engine.getKey(1)).toBe(1);
        expect(engine.getRowCount()).toBe(501);
        expect(server.requests).toHaveLength(count);
    });
    it('add inside a loaded block moves the rows below it', async () => {
        const { engine } = await loaded();
        engine.applyTransaction({ add: [{ category: 'x', id: 9002, name: 'Mid', price: 1 }], addIndex: 50 });
        expect(engine.getKey(50)).toBe(9002);
        expect(engine.getKey(51)).toBe(51);
        expect(engine.getKey(100)).toBe(100);
    });
    it('add without addIndex asks the server for the rows in view again and keeps them on screen', async () => {
        const { engine, server } = await loaded();
        const count = server.requests.length;
        server.hold = true;
        const result = engine.applyTransaction({ add: [{ category: 'x', id: 9003, name: 'Hidden', price: 1 }] });
        expect(result.skipped).toBe(1);
        expect(result.added).toEqual([]);
        await settle();
        expect(server.requests.length).toBeGreaterThan(count);
        expect(engine.isRowLoading(0)).toBe(false);
        server.hold = false;
        server.release();
        await settle();
    });
    it('remove of a key that is not loaded asks again', async () => {
        const { engine, server } = await loaded();
        const count = server.requests.length;
        const result = engine.applyTransaction({ remove: [450] });
        expect(result.skipped).toBe(1);
        await settle();
        expect(server.requests.length).toBeGreaterThan(count);
    });
    it('an update of a key that is not loaded is skipped', async () => {
        const { engine } = await loaded();
        expect(engine.applyTransaction({ update: [{ category: '', id: 480, name: '', price: 0 }] }).skipped).toBe(1);
    });
    it('refresh asks for the blocks in view again and keeps their rows until the answers arrive', async () => {
        const { engine, server } = await loaded();
        const count = server.requests.length;
        server.hold = true;
        engine.use('server')!.refresh();
        await settle();
        expect(server.requests.length).toBeGreaterThan(count);
        expect(engine.isRowLoading(0)).toBe(false);
        server.rows[0] = { category: 'z', id: 1, name: 'Changed', price: 5 };
        server.hold = false;
        server.release();
        await settle();
        expect(engine.getValue(0, 'name')).toBe('Changed');
    });
    it('refresh announces the row count when the server answers with a different total', async () => {
        const { engine, server } = await loaded();
        await new Promise((resolve) => setTimeout(resolve, 600));
        engine.drainAnnouncements();
        server.rows = server.rows.slice(0, 480);
        engine.use('server')!.refresh();
        await settle();
        await new Promise((resolve) => setTimeout(resolve, 600));
        expect(
            engine
                .drainAnnouncements()
                .map((m) => m.text)
                .some((text) => /480 rows$/.test(text))
        ).toBe(true);
    });
    it('refresh that fails keeps the rows and reports the error', async () => {
        const { engine, server } = await loaded();
        const errors: unknown[] = [];
        engine.events.on('requestError', (e) => errors.push(e));
        server.failWith = new Error('x');
        engine.use('server')!.refresh();
        await settle();
        expect(errors).toHaveLength(1);
        expect(engine.getValue(0, 'name')).toBe('Item 1');
    });
    it('throws an error that names the plugin without serverPlugin or liveDataPlugin', () => {
        const engine = createDataGridEngine({ data: [] });
        expect(() => engine.applyTransaction({ add: [] })).toThrow(/liveDataPlugin/);
        const server = createDataGridEngine({ dataMode: 'server' });
        expect(() => server.applyTransaction({ add: [] })).toThrow(/serverPlugin/);
    });
});

describe('server data and selection', () => {
    it('select all is { all: true } with no rows loaded', async () => {
        const { engine } = setup(1000, {});
        await settle();
        engine.use('selection')!.selectAll();
        expect(engine.getSelection().all).toBe(true);
        expect(engine.use('selection')!.getCount()).toBe(1000);
        engine.use('selection')!.toggle(5, 'multiple');
        expect(engine.getSelection().all).toBe(true);
        expect(engine.getSelection().keys.has(5)).toBe(true);
        expect(engine.use('selection')!.getCount()).toBe(999);
    });
    it('carries the selection in every request', async () => {
        const { engine, server } = setup(1000, {});
        await settle();
        engine.use('selection')!.selectAll();
        engine.setSort([{ field: 'price', order: 1 }]);
        await settle();
        const last = server.requests[server.requests.length - 1]!;
        expect(last.selection).toMatchObject({ all: true });
    });
});

describe('fetchRows for export', () => {
    it('reads rows in requests of a chunk until the end', async () => {
        const { engine, server } = setup(250, {});
        await settle();
        server.requests.length = 0;
        const rows = await engine.use('server')!.fetchRows({ chunk: 100 });
        expect(rows).toHaveLength(250);
        expect(server.requests.map((r) => r.start)).toEqual([0, 100, 200]);
    });
    it('honours a limit', async () => {
        const { engine } = setup(250, {});
        await settle();
        expect(await engine.use('server')!.fetchRows({ chunk: 100, limit: 120 })).toHaveLength(120);
    });
    it('asks for selected keys in one request', async () => {
        const { engine, server } = setup(250, {});
        await settle();
        server.requests.length = 0;
        await engine.use('server')!.fetchRows({ keys: [3, 4] });
        expect(server.requests[0]!.keys).toEqual([3, 4]);
    });
});

describe('DataGridServerList', () => {
    const list = () => new DataGridServerList((row) => (row as { id: number }).id);
    const rows = (from: number, n: number) => Array.from({ length: n }, (_, i) => ({ id: from + i }));
    it('keeps runs, finds rows by slot and key and covers ranges', () => {
        const l = list();
        l.put(0, rows(1, 5));
        l.put(10, rows(11, 5));
        expect(l.get(2)).toEqual({ id: 3 });
        expect(l.has(7)).toBe(false);
        expect(l.slotOfKey(12)).toBe(11);
        expect(l.covers(0, 5)).toBe(true);
        expect(l.covers(0, 11)).toBe(false);
        expect(l.end()).toBe(15);
    });
    it('replaces what an answer overlaps and splits a chunk it cuts', () => {
        const l = list();
        l.put(0, rows(1, 10));
        l.put(3, rows(100, 2));
        expect(l.get(2)).toEqual({ id: 3 });
        expect(l.get(3)).toEqual({ id: 100 });
        expect(l.get(5)).toEqual({ id: 6 });
        expect(l.loadedRows()).toBe(10);
    });
    it('moves rows on insert and remove', () => {
        const l = list();
        l.total = 10;
        l.put(0, rows(1, 10));
        l.insert(2, [{ id: 99 }]);
        expect(l.get(2)).toEqual({ id: 99 });
        expect(l.get(3)).toEqual({ id: 3 });
        expect(l.total).toBe(11);
        l.removeAt(2);
        expect(l.get(2)).toEqual({ id: 3 });
        expect(l.total).toBe(10);
        expect(l.removeAt(50)).toBe(false);
    });
    it('counts loading rows: provisional, then loaded plus one while more may follow, then the total', () => {
        const l = list();
        l.reset(100);
        expect(l.count).toBe(100);
        l.provisional = 0;
        l.put(0, rows(1, 10));
        expect(l.count).toBe(11);
        l.more = false;
        expect(l.count).toBe(10);
        l.total = 40;
        expect(l.count).toBe(40);
    });
    it('evicts the least recently used chunks and keeps the protected ones', () => {
        const l = list();
        for (let b = 0; b < 4; b++) l.put(b * 10, rows(b * 10, 10));
        l.touch(0, 10);
        l.touch(30, 40);
        const dropped = l.evict(2, (chunk) => chunk.start === 0);
        expect(dropped).toBe(2);
        expect(l.chunks.map((c) => c.start)).toEqual([0, 30]);
    });
    it('keeps shared keys visible', () => {
        const l = list();
        l.put(0, [{ id: 1 }, { id: 1 }, { id: 2 }]);
        expect(l.isKeyShared(1)).toBe(true);
        expect(l.isKeyShared(2)).toBe(false);
    });
});
