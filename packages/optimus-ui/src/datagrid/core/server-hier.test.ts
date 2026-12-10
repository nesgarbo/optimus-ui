import { describe, expect, it } from 'vitest';
import type { DataGridBlockRequest, DataGridBlockResponse } from '@openng/optimus-ui/types/datagrid';
import { createDataGridEngine, type DataGridEngine } from './engine';
import { groupPlugin } from './group';
import { pluginEntry } from './plugin';
import { serverPlugin } from './server';
import { settle } from './server-testing';
import { treePlugin } from './tree';

interface Item {
    id: number;
    brand: string;
    category: string;
    price: number;
}

const ITEMS: Item[] = Array.from({ length: 60 }, (_, i) => ({ brand: i % 3 === 0 ? 'Aurora' : 'Borealis', category: i % 2 === 0 ? 'Audio' : 'Video', id: i + 1, price: 10 + i }));

function groupSource(requests: DataGridBlockRequest[]) {
    return {
        getRows: async (request: DataGridBlockRequest<AbortSignal>): Promise<DataGridBlockResponse> => {
            requests.push(request);
            const by = request.groupBy ?? [];
            const path = request.groupKeys ?? [];
            const rows = ITEMS.filter((item) => path.every((value, level) => (item as unknown as Record<string, unknown>)[by[level] as string] === value));
            if (path.length < by.length) {
                const field = by[path.length] as string;
                const groups = new Map<unknown, { count: number; price: number }>();
                for (const row of rows) {
                    const value = (row as unknown as Record<string, unknown>)[field];
                    const known = groups.get(value) ?? { count: 0, price: 0 };
                    known.count++;
                    known.price += row.price;
                    groups.set(value, known);
                }
                const headers = [...groups].sort(([a], [b]) => String(a).localeCompare(String(b))).map(([value, sums]) => ({ [field]: value, ...sums }));
                return { rowCount: headers.length, rows: headers.slice(request.start, request.end) };
            }
            return { rowCount: rows.length, rows: rows.slice(request.start, request.end) };
        }
    };
}

function groupGrid(requests: DataGridBlockRequest[], by = ['category', 'brand']): DataGridEngine {
    const engine = createDataGridEngine({
        dataKey: 'id',
        dataMode: 'server',
        plugins: [pluginEntry(serverPlugin(), { requestDelay: 0, schedule: (callback: () => void) => (callback(), () => undefined) } as never), groupPlugin({ aggregations: { price: 'sum' } })]
    });
    for (const field of ['category', 'brand', 'id', 'price']) engine.registerColumn({ field, dataType: field === 'id' || field === 'price' ? 'number' : 'string' });
    engine.setViewport({ height: 400, scrollLeft: 0, scrollTop: 0, width: 800 });
    engine.ready();
    engine.use('server')!.configure({ blockSize: 10, dataSource: groupSource(requests) as never });
    engine.use('group')!.setGroupBy(by);
    return engine;
}

describe('grouping on the server', () => {
    it('announces the row count once the first list of groups arrives (a grouped grid says "No rows" at first, as the original)', async () => {
        const requests: DataGridBlockRequest[] = [];
        const engine = groupGrid(requests);
        await settle();
        await new Promise((resolve) => setTimeout(resolve, 600));
        expect(
            engine
                .drainAnnouncements()
                .map((m) => m.text)
                .filter((text) => /rows?$/i.test(text))
        ).toHaveLength(1);
    });
    it('asks for the top level first with groupBy and an empty groupKeys, and shows the headers', async () => {
        const requests: DataGridBlockRequest[] = [];
        const engine = groupGrid(requests);
        await settle(20);
        expect(requests[0]).toMatchObject({ groupBy: ['category', 'brand'], groupKeys: [], start: 0 });
        expect(engine.getRowCount()).toBe(2);
        expect(engine.getRowKind(0)).toBe('group');
        expect(engine.use('group')!.describe(0)).toMatchObject({ count: 30, expanded: false, field: 'category', level: 1, value: 'Audio' });
        expect(engine.use('group')!.aggregate(0, 'price')).toBe(ITEMS.filter((i) => i.category === 'Audio').reduce((n, i) => n + i.price, 0));
    });

    it('asks for what is below a group only when it opens, with the path in groupKeys', async () => {
        const requests: DataGridBlockRequest[] = [];
        const engine = groupGrid(requests);
        await settle(20);
        const before = requests.length;
        expect(engine.use('group')!.toggle(0)).toBe(true);
        await settle(30);
        expect(requests.slice(before)).toHaveLength(1);
        expect(requests[before]).toMatchObject({ groupKeys: ['Audio'] });
        expect(engine.getRowCount()).toBe(4);
        expect(engine.getRowKind(1)).toBe('group');
        expect(engine.use('group')!.describe(1)).toMatchObject({ field: 'brand', level: 2 });
    });

    it('loads the rows of an open last level group by blocks and shows loading rows until they arrive', async () => {
        const requests: DataGridBlockRequest[] = [];
        const engine = groupGrid(requests);
        await settle(20);
        engine.use('group')!.toggle(0);
        await settle(30);
        // Open the first brand under Audio: the rows are known (the header says 15) and drawn as loading rows.
        engine.use('group')!.toggle(1);
        expect(engine.getRowCount()).toBeGreaterThan(4);
        await settle(40);
        const rowRequests = requests.filter((r) => r.groupKeys?.length === 2);
        expect(rowRequests[0]).toMatchObject({ groupBy: ['category', 'brand'], groupKeys: ['Audio', 'Aurora'], start: 0, end: 10 });
        const first = engine.getRowIndex();
        expect(first.length).toBe(2 + 2 + 10 + (engine.use('group')!.describe(1)?.count ?? 0) - 10);
        expect(engine.getValue(2, 'brand')).toBe('Aurora');
        expect(engine.isRowLoading(2)).toBe(false);
    });

    it('sends a new request with the sort and keeps open groups open', async () => {
        const requests: DataGridBlockRequest[] = [];
        const engine = groupGrid(requests);
        await settle(20);
        engine.use('group')!.toggle(0);
        await settle(30);
        const open = engine.use('group')!.getExpandedKeys();
        expect(open).toHaveLength(1);
        engine.setSort([{ field: 'category', order: -1 }]);
        await settle(40);
        expect(requests[requests.length - 1]!.sort).toEqual([{ field: 'category', order: -1 }]);
        expect(engine.use('group')!.getExpandedKeys()).toEqual(open);
        expect(requests.filter((r) => r.groupKeys?.[0] === 'Audio').length).toBeGreaterThan(1);
    });

    it('throws for expandAll and leaves collapseAll working', async () => {
        const engine = groupGrid([]);
        await settle(20);
        expect(() => engine.use('group')!.expandAll()).toThrow(/server groups/);
        engine.use('group')!.toggle(0);
        await settle(20);
        engine.use('group')!.collapseAll();
        expect(engine.getRowCount()).toBe(2);
    });

    it('goes back to flat rows when the grouping is removed', async () => {
        const requests: DataGridBlockRequest[] = [];
        const engine = groupGrid(requests);
        await settle(20);
        engine.use('group')!.setGroupBy([]);
        await settle(30);
        expect(requests[requests.length - 1]!.groupBy).toBeUndefined();
        expect(engine.getRowCount()).toBe(60);
    });
});

interface Entry {
    id: number;
    folder: boolean;
    kids: number;
    parent: number | null;
}

const ENTRIES: Entry[] = [
    { folder: true, id: 1, kids: 3, parent: null },
    { folder: true, id: 2, kids: 2, parent: null },
    { folder: false, id: 3, kids: 0, parent: null },
    { folder: false, id: 11, kids: 0, parent: 1 },
    { folder: true, id: 12, kids: 1, parent: 1 },
    { folder: false, id: 13, kids: 0, parent: 1 },
    { folder: false, id: 121, kids: 0, parent: 12 },
    { folder: false, id: 21, kids: 0, parent: 2 },
    { folder: false, id: 22, kids: 0, parent: 2 }
];

function treeGrid(requests: DataGridBlockRequest[], options: { childCountKey?: string } = {}): DataGridEngine {
    const source = {
        getRows: async (request: DataGridBlockRequest<AbortSignal>): Promise<DataGridBlockResponse> => {
            requests.push(request);
            const parent = request.parentKeys?.length ? (request.parentKeys[request.parentKeys.length - 1] as number) : null;
            const rows = ENTRIES.filter((entry) => entry.parent === parent);
            return { rowCount: rows.length, rows: rows.slice(request.start, request.end) };
        }
    };
    const engine = createDataGridEngine({
        dataKey: 'id',
        dataMode: 'server',
        plugins: [pluginEntry(serverPlugin(), { requestDelay: 0, schedule: (callback: () => void) => (callback(), () => undefined) } as never), treePlugin({ hasChildrenKey: 'folder', ...options })]
    });
    for (const field of ['id', 'folder']) engine.registerColumn({ field });
    engine.setViewport({ height: 400, scrollLeft: 0, scrollTop: 0, width: 800 });
    engine.ready();
    engine.use('server')!.configure({ blockSize: 10, dataSource: source as never });
    return engine;
}

describe('a tree on the server', () => {
    it('asks for the roots with an empty parentKeys and shows them closed', async () => {
        const requests: DataGridBlockRequest[] = [];
        const engine = treeGrid(requests);
        await settle(20);
        expect(requests[0]).toMatchObject({ parentKeys: [], start: 0 });
        expect(engine.getRowCount()).toBe(3);
        expect(engine.use('tree')!.describe(0)).toMatchObject({ expanded: false, level: 1 });
    });

    it('asks for the children of a row when it opens, with the keys of its ancestors in parentKeys', async () => {
        const requests: DataGridBlockRequest[] = [];
        const engine = treeGrid(requests);
        await settle(20);
        expect(engine.use('tree')!.toggle(0)).toBe(true);
        await settle(30);
        expect(requests[requests.length - 1]).toMatchObject({ parentKeys: [1] });
        expect(engine.getRowCount()).toBe(6);
        expect(engine.getKey(1)).toBe(11);
        expect(engine.use('tree')!.describe(1)).toMatchObject({ level: 2 });
        // The folder inside opens too.
        engine.use('tree')!.toggle(2);
        await settle(30);
        expect(requests[requests.length - 1]).toMatchObject({ parentKeys: [1, 12] });
        expect(engine.getKey(3)).toBe(121);
        expect(engine.use('tree')!.describe(3)).toMatchObject({ level: 3 });
    });

    it('asks again from the top after a sort and reopens each open row as its parent arrives', async () => {
        const requests: DataGridBlockRequest[] = [];
        const engine = treeGrid(requests);
        await settle(20);
        engine.use('tree')!.toggle(0);
        await settle(30);
        engine.use('tree')!.toggle(2);
        await settle(30);
        const keys = engine.use('tree')!.getExpandedKeys();
        engine.setSort([{ field: 'id', order: -1 }]);
        await settle(60);
        expect(engine.use('tree')!.getExpandedKeys()).toEqual(keys);
        expect(requests.filter((r) => r.sort?.length).map((r) => JSON.stringify(r.parentKeys))).toEqual(expect.arrayContaining(['[]', '[1]', '[1,12]']));
        expect(engine.getRowCount()).toBe(7);
    });

    it('draws one loading row for each child while the count is known (childCountKey)', async () => {
        const requests: DataGridBlockRequest[] = [];
        const engine = treeGrid(requests, { childCountKey: 'kids' });
        await settle(20);
        engine.use('tree')!.toggle(0);
        expect(engine.getRowCount()).toBe(6);
        expect(engine.isRowLoading(1)).toBe(true);
        await settle(30);
        expect(engine.isRowLoading(1)).toBe(false);
    });

    it('throws for expandAll, returns false for expandTo and collapseAll works', async () => {
        const engine = treeGrid([]);
        await settle(20);
        expect(() => engine.use('tree')!.expandAll()).toThrow(/server/);
        expect(engine.use('tree')!.expandTo(11)).toBe(false);
        engine.use('tree')!.toggle(0);
        await settle(30);
        engine.use('tree')!.collapseAll();
        expect(engine.getRowCount()).toBe(3);
    });
});
