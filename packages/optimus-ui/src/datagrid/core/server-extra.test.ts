import { describe, expect, it, vi } from 'vitest';
import { createDataGridEngine } from './engine';
import { exportPlugin } from './export';
import { flashPlugin } from './flash';
import { frozenPlugin } from './frozen';
import { groupPlugin } from './group';
import { liveDataPlugin } from './live';
import { paginationPlugin } from './pagination';
import { pivotPlugin } from './pivot';
import { pluginEntry } from './plugin';
import { searchPlugin } from './search';
import { serverPlugin } from './server';
import { createMockServer, manualScheduler, settle } from './server-testing';
import { treePlugin } from './tree';

async function exporting(count: number, extra: Record<string, unknown> = {}, plugins: unknown[] = []) {
    const server = createMockServer(count);
    const clock = manualScheduler();
    const engine = createDataGridEngine({
        dataKey: 'id',
        dataMode: 'server',
        plugins: [pluginEntry(serverPlugin(), { schedule: clock.schedule } as never), exportPlugin(), ...(plugins as never[])],
        ...extra
    });
    engine.registerColumn({ dataType: 'number', field: 'id', header: 'Id' });
    engine.registerColumn({ field: 'name', header: 'Name' });
    engine.registerColumn({ field: 'price', dataType: 'number', header: 'Price' });
    engine.setViewport({ height: 440, scrollLeft: 0, scrollTop: 0, width: 800 });
    engine.ready();
    engine.use('server')!.configure({ dataSource: server.source });
    await settle();
    return { clock, engine, server };
}

async function textOf(result: { blob: Blob } | null): Promise<string> {
    return result ? await result.blob.text() : '';
}

describe('export of server data', () => {
    it("reads every row through getRows in requests of 5,000 and writes the file with this grid's columns", async () => {
        const { engine, server } = await exporting(12_000);
        server.requests.length = 0;
        const result = await engine.use('export')!.run('csv', { fileName: 'orders' });
        expect(result?.rows).toBe(12_000);
        expect(result?.fileName).toBe('orders.csv');
        expect(server.requests.map((r) => [r.start, r.end])).toEqual([
            [0, 5000],
            [5000, 10000],
            [10000, 15000]
        ]);
        const text = await textOf(result);
        expect(text.split('\r\n')[0]).toContain('Id');
        expect(text).toContain('Item 12000');
    });
    it('sends the sort and the filters the grid holds', async () => {
        const { engine, server } = await exporting(300);
        engine.setSort([{ field: 'price', order: -1 }]);
        engine.setFilters({ name: { matchMode: 'contains', value: 'Item 29' } });
        await settle();
        server.requests.length = 0;
        const result = await engine.use('export')!.run('csv');
        expect(server.requests[0]!.sort).toEqual([{ field: 'price', order: -1 }]);
        expect(server.requests[0]!.filters).toMatchObject({ name: { value: 'Item 29' } });
        expect(result?.rows).toBe(11);
    });
    it('past exportLimit it emits exportRequest instead, so the server can export', async () => {
        const { engine, server } = await exporting(300, { exportLimit: 100 });
        const events: unknown[] = [];
        engine.events.on('exportRequest', (e) => events.push(e));
        server.requests.length = 0;
        const result = await engine.use('export')!.run('xlsx');
        expect(result).toBeNull();
        expect(events).toEqual([expect.objectContaining({ format: 'xlsx', limit: 100, rows: 300, scope: 'view' })]);
        expect(server.requests).toHaveLength(0);
    });
    it('the selection scope fetches the selected keys in one request, skipping a key the server no longer has', async () => {
        const { engine, server } = await exporting(300, { selectionMode: 'multiple' });
        engine.setSelection({ all: false, keys: new Set([3, 250, 9999]), ranges: [] });
        server.requests.length = 0;
        server.rows = server.rows.filter((row) => row.id !== 250);
        const mine = server.source.getRows;
        server.source.getRows = async (request) => {
            const answer = await mine(request);
            return request.keys ? { rows: answer.rows.filter((row) => request.keys!.includes((row as { id: number }).id)).map((row) => row) } : answer;
        };
        const result = await engine.use('export')!.run('csv', { scope: 'selection' });
        expect(server.requests[0]!.keys).toEqual([3, 250, 9999]);
        expect(result?.rows).toBe(1);
    });
    it('with select all it writes every row except the ones that were deselected', async () => {
        const { engine } = await exporting(50, { selectionMode: 'multiple' });
        engine.use('selection')!.selectAll();
        engine.use('selection')!.toggle(4, 'multiple');
        const result = await engine.use('export')!.run('csv', { scope: 'selection' });
        expect(result?.rows).toBe(49);
        expect(await textOf(result)).not.toContain('Item 4\r');
    });
    it('the page scope writes the rows of the page', async () => {
        const { engine } = await exporting(95, {}, [paginationPlugin({ paginator: true, rows: 20 })]);
        engine.use('pagination')!.configure({ page: 1 });
        await settle();
        const result = await engine.use('export')!.run('csv', { scope: 'page' });
        expect(result?.rows).toBe(20);
        const text = await textOf(result);
        expect(text).toContain('Item 21');
        expect(text).not.toContain('Item 41');
    });
    it('hands the rows to exportFunction when there is one', async () => {
        const { engine } = await exporting(30);
        const exportFunction = vi.fn();
        expect(await engine.use('export')!.run('csv', { exportFunction })).toBeNull();
        expect(exportFunction.mock.calls[0]![0].data).toHaveLength(30);
        expect(exportFunction.mock.calls[0]![0].fields).toEqual(['id', 'name', 'price']);
    });
    it('writes an Excel workbook and an HTML document too', async () => {
        const { engine } = await exporting(30);
        const xlsx = await engine.use('export')!.run('xlsx');
        expect(xlsx?.rows).toBe(30);
        expect(xlsx?.blob.size).toBeGreaterThan(200);
        const html = await engine.use('export')!.run('html');
        expect(await textOf(html)).toContain('<table');
    });
    it('answers null for no rows and without serverPlugin', async () => {
        const { engine } = await exporting(0);
        expect(await engine.use('export')!.run('csv')).toBeNull();
        const bare = createDataGridEngine({ dataMode: 'server', plugins: [exportPlugin()] });
        expect(await bare.use('export')!.run('csv')).toBeNull();
    });
});

describe('plugins and options in server data modes', () => {
    it.each(['server', 'infinite'] as const)('refuses frozen rows, live data, search and flash in %s mode with an error that names the plugin', (mode) => {
        expect(() => createDataGridEngine({ dataMode: mode, plugins: [frozenPlugin()] })).toThrow(/frozen/);
        expect(() => createDataGridEngine({ dataMode: mode, plugins: [searchPlugin()] })).toThrow(/search/);
        expect(() => createDataGridEngine({ dataMode: mode, plugins: [liveDataPlugin()] })).toThrow(/live/);
        expect(() => createDataGridEngine({ dataMode: mode, plugins: [flashPlugin()] })).toThrow(/flash|live/);
    });
    it('shows the list of groups when grouping is on in server mode', async () => {
        const server = createMockServer(50);
        const engine = createDataGridEngine({
            dataKey: 'id',
            dataMode: 'server',
            groupRowsBy: ['category'],
            plugins: [serverPlugin(), groupPlugin(), treePlugin({ hasChildrenKey: 'folder' }) as never, pivotPlugin() as never].filter((p) => p.name !== 'tree'),
            pivotMode: true
        });
        engine.registerColumn({ field: 'id' });
        engine.setViewport({ height: 440, scrollLeft: 0, scrollTop: 0, width: 800 });
        engine.use('server')!.configure({ dataSource: server.source });
        await settle();
        // Server grouping is built (server-hier.ts): the first answer is the list of groups, not the flat rows.
        expect(engine.getRowCount()).toBe(1);
        expect(engine.getRowKind(0)).toBe('group');
    });
    it('forwards dataSource, blockSize, maxBlocks and requestDelay from the root options', async () => {
        const server = createMockServer(1000);
        const clock = manualScheduler();
        const engine = createDataGridEngine({ dataKey: 'id', dataMode: 'server', plugins: [pluginEntry(serverPlugin(), { schedule: clock.schedule } as never)] });
        engine.registerColumn({ field: 'id' });
        engine.setViewport({ height: 440, scrollLeft: 0, scrollTop: 0, width: 800 });
        engine.setOptions({ blockSize: 40, dataSource: server.source, maxBlocks: '7', requestDelay: 250 });
        await settle();
        expect(engine.use('server')!.blockSize()).toBe(40);
        expect(server.requests[0]).toMatchObject({ end: 40, start: 0 });
        engine.setViewport({ height: 440, scrollLeft: 0, scrollTop: 40 * 500, width: 800 });
        await settle();
        expect(clock.delays).toContain(250);
    });
    it('a new dataSource starts again and null gives the rows back to data', async () => {
        const first = createMockServer(100);
        const second = createMockServer(30);
        const engine = createDataGridEngine({ dataKey: 'id', dataMode: 'server', plugins: [serverPlugin()] });
        engine.registerColumn({ field: 'id' });
        engine.setViewport({ height: 440, scrollLeft: 0, scrollTop: 0, width: 800 });
        engine.setOptions({ dataSource: first.source });
        await settle();
        expect(engine.getRowCount()).toBe(100);
        engine.setOptions({ dataSource: second.source });
        await settle();
        expect(engine.getRowCount()).toBe(30);
        engine.setOptions({ dataSource: null, data: [{ id: 7 }] });
        await settle();
        expect(engine.getExternalStore()).toBeNull();
        expect(engine.getRowCount()).toBe(1);
        expect(engine.getKey(0)).toBe(7);
    });
    it('does not let data replace the rows while the server holds them', async () => {
        const server = createMockServer(20);
        const engine = createDataGridEngine({ dataKey: 'id', dataMode: 'server', plugins: [serverPlugin()] });
        engine.registerColumn({ field: 'id' });
        engine.setViewport({ height: 440, scrollLeft: 0, scrollTop: 0, width: 800 });
        engine.use('server')!.configure({ dataSource: server.source });
        await settle();
        engine.setData([{ id: 1 }]);
        expect(engine.getRowCount()).toBe(20);
    });
    it('logs one error naming serverPlugin when dataSource is set without it', () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const engine = createDataGridEngine({ dataMode: 'server' });
        engine.setOptions({ dataSource: createMockServer(1).source });
        engine.setOptions({ dataSource: createMockServer(2).source });
        expect(spy).toHaveBeenCalledTimes(1);
        expect(String(spy.mock.calls[0]![0])).toContain('serverPlugin');
    });
    it('create gives the block cache and request model of a connection', () => {
        const engine = createDataGridEngine({ dataMode: 'server', plugins: [serverPlugin()] });
        const tree = engine.use('server')!.create({ changed: () => undefined, options: { blockSize: 10 }, request: () => ({ filters: {}, sort: [] }), source: createMockServer(1).source as never });
        expect(tree.rowCount).toBe(10);
        expect(tree.hasMore).toBe(true);
        tree.dispose();
    });
    it('exposes isRowLoaded, hasMoreRows and the failure of the plugin through the engine', async () => {
        const server = createMockServer(300);
        const engine = createDataGridEngine({ dataKey: 'id', dataMode: 'infinite', plugins: [serverPlugin()] });
        engine.registerColumn({ field: 'id' });
        engine.setViewport({ height: 440, scrollLeft: 0, scrollTop: 0, width: 800 });
        engine.use('server')!.configure({ blockSize: 100, dataSource: server.source });
        expect(engine.isRowLoaded(0)).toBe(false);
        await settle();
        expect(engine.isRowLoaded(0)).toBe(true);
        expect(engine.hasMoreRows()).toBe(false);
        expect(createDataGridEngine({}).hasMoreRows()).toBe(false);
        expect(createDataGridEngine({ data: [{ id: 1 }] }).isRowLoaded(0)).toBe(true);
    });
    it('the engine selection of a server grid counts the rows the server has', async () => {
        const { engine } = await exporting(1000, { selectionMode: 'multiple' });
        engine.use('selection')!.selectAll();
        expect(engine.use('selection')!.getState()).toBe('all');
        engine.use('selection')!.toggle(5, 'multiple');
        expect(engine.use('selection')!.getState()).toBe('some');
        engine.use('selection')!.clearSelection();
        expect(engine.use('selection')!.getState()).toBe('none');
    });
});
