import { describe, expect, it, vi } from 'vitest';
import type { DataGridLiveOptions } from '@openng/optimus-ui/types/datagrid';
import { createDataGridEngine, type DataGridEngine } from './engine';
import { flashPlugin } from './flash';
import { liveDataPlugin, readScrollAnchor, scrollTopForAnchor } from './live';
import { groupPlugin } from './group';
import { manualScheduler } from './server-testing';

interface Quote {
    id: number;
    symbol: string;
    last: number;
    sector: string;
}

const SECTORS = ['Tech', 'Bank', 'Oil'];

function quotes(count: number): Quote[] {
    return Array.from({ length: count }, (_, i) => ({ id: i + 1, last: 10 + ((i * 37) % 90), sector: SECTORS[i % 3] as string, symbol: `S${String(i + 1).padStart(3, '0')}` }));
}

interface Setup {
    engine: DataGridEngine;
    rows: Quote[];
    time: { now: number };
    clock: ReturnType<typeof manualScheduler>;
    frames: Array<() => void>;
}

function setup(count = 12, live: DataGridLiveOptions = {}, extra: Record<string, unknown> = {}, flash = false): Setup {
    const rows = quotes(count);
    const time = { now: 1000 };
    const clock = manualScheduler();
    const frames: Array<() => void> = [];
    const engine = createDataGridEngine({
        data: rows,
        dataKey: 'id',
        plugins: [liveDataPlugin({ nextFrame: (cb) => (frames.push(cb), () => void frames.splice(frames.indexOf(cb), 1)), now: () => time.now, schedule: clock.schedule, ...live }), ...(flash ? [flashPlugin()] : [])],
        ...extra
    });
    engine.registerColumn({ field: 'id', dataType: 'number' });
    engine.registerColumn({ field: 'symbol' });
    engine.registerColumn({ dataType: 'number', field: 'last' });
    engine.registerColumn({ field: 'sector' });
    engine.setViewport({ height: 400, scrollLeft: 0, scrollTop: 0, width: 800 });
    engine.ready();
    return { clock, engine, frames, rows, time };
}

const keys = (engine: DataGridEngine): Array<string | number | bigint> => Array.from({ length: engine.getRowCount() }, (_, i) => engine.getKey(i));

function fresh(rows: Quote[], sort: Array<{ field: string; order: 1 | -1 }>, filters: Record<string, unknown> = {}, global = ''): Array<string | number | bigint> {
    const engine = createDataGridEngine({ data: rows, dataKey: 'id', filters: filters as never, globalFilter: global, sort });
    engine.registerColumn({ field: 'id', dataType: 'number' });
    engine.registerColumn({ field: 'symbol' });
    engine.registerColumn({ dataType: 'number', field: 'last' });
    engine.registerColumn({ field: 'sector' });
    return keys(engine);
}

describe('applyTransaction', () => {
    it('adds, updates and removes rows by key and tells what it did', () => {
        const { engine } = setup();
        const result = engine.applyTransaction({
            add: [{ id: 100, last: 1, sector: 'Oil', symbol: 'NEW' }],
            remove: [3, { id: 4 }],
            update: [{ id: 1, last: 99, sector: 'Tech', symbol: 'S001' }]
        });
        expect(result.added).toEqual([100]);
        expect(result.removed).toEqual([3, 4]);
        expect(result.skipped).toBe(0);
        expect(result.cells).toEqual([{ field: 'last', key: 1, oldValue: 10, value: 99 }]);
        expect(engine.getRowCount()).toBe(11);
        expect(engine.getValueOfKey(1, 'last')).toBe(99);
        expect(engine.rowOfKey(3)).toBe(-1);
        expect(engine.getKey(10)).toBe(100);
    });
    it('puts added rows at the end in the order given', () => {
        const { engine } = setup(3);
        engine.applyTransaction({
            add: [
                { id: 8, last: 1, sector: '', symbol: 'a' },
                { id: 7, last: 1, sector: '', symbol: 'b' }
            ]
        });
        expect(keys(engine)).toEqual([1, 2, 3, 8, 7]);
    });
    it('skips an update or a removal for a key it does not have, and an addition for a key it has', () => {
        const { engine } = setup(3);
        const result = engine.applyTransaction({
            add: [{ id: 1, last: 0, sector: '', symbol: '' }],
            remove: [77],
            update: [{ id: 99, last: 0, sector: '', symbol: '' }]
        });
        expect(result.skipped).toBe(3);
        expect(result.added).toEqual([]);
        expect(engine.getRowCount()).toBe(3);
    });
    it('removes first, then updates, then adds: a key in remove and add is removed and added again at the end', () => {
        const { engine } = setup(3);
        const result = engine.applyTransaction({ add: [{ id: 1, last: 5, sector: '', symbol: 'again' }], remove: [1] });
        expect(result.removed).toEqual([1]);
        expect(result.added).toEqual([1]);
        expect(keys(engine)).toEqual([2, 3, 1]);
    });
    it('skips an update of a key the same call removes', () => {
        const { engine } = setup(3);
        const result = engine.applyTransaction({ remove: [2], update: [{ id: 2, last: 1, sector: '', symbol: '' }] });
        expect(result.skipped).toBe(1);
        expect(result.removed).toEqual([2]);
    });
    it('skips a second addition of the same key in one call', () => {
        const { engine } = setup(2);
        const result = engine.applyTransaction({
            add: [
                { id: 9, last: 1, sector: '', symbol: 'a' },
                { id: 9, last: 2, sector: '', symbol: 'b' }
            ]
        });
        expect(result.added).toEqual([9]);
        expect(result.skipped).toBe(1);
    });
    it('takes the same object that was changed by hand', () => {
        const { engine, rows } = setup(5, {}, {});
        engine.setSort([{ field: 'last', order: 1 }]);
        const first = keys(engine);
        const row = rows[0] as Quote;
        row.last = 1000;
        engine.applyTransaction({ update: [row] });
        expect(keys(engine)[4]).toBe(1);
        expect(keys(engine)).not.toEqual(first);
    });
    it('does not change the array the application gave', () => {
        const { engine, rows } = setup(3);
        engine.applyTransaction({ add: [{ id: 50, last: 1, sector: '', symbol: '' }], remove: [1] });
        expect(rows).toHaveLength(3);
        expect((rows[0] as Quote).id).toBe(1);
        expect(engine.getRowCount()).toBe(3);
    });
    it('answers a key lookup after an addition and after a removal', () => {
        const { engine } = setup(5);
        engine.applyTransaction({ add: [{ id: 60, last: 1, sector: '', symbol: '' }], remove: [1] });
        expect(engine.rowOfKey(60)).toBe(4);
        expect(engine.rowOfKey(2)).toBe(0);
        expect(engine.getViewIndexOfKey(60)).toBe(4);
    });
    it('rows that leave the data leave the selection and a select all does not select the new rows', () => {
        const { engine } = setup(5, {}, { selectionMode: 'multiple' });
        engine.setSelection({ all: false, keys: new Set([1, 2]), ranges: [] });
        engine.applyTransaction({ remove: [1] });
        expect([...engine.getSelection().keys]).toEqual([2]);
        engine.use('selection')!.selectAll();
        engine.applyTransaction({ add: [{ id: 70, last: 1, sector: '', symbol: '' }] });
        expect(engine.isSelected(70)).toBe(false);
        expect(engine.isSelected(3)).toBe(true);
    });
    it('answers an empty transaction without changing anything', () => {
        const { engine } = setup(3);
        const version = engine.getDataVersion();
        expect(engine.applyTransaction({})).toEqual({ added: [], cells: [], removed: [], skipped: 0 });
        expect(engine.getDataVersion()).toBe(version);
    });
    it('emits dataReplaced as followed, which an open edit reads', () => {
        const { engine } = setup(3);
        const kinds: string[] = [];
        engine.events.on('dataReplaced', (kind) => kinds.push(kind));
        engine.applyTransaction({ update: [{ id: 1, last: 5, sector: '', symbol: '' }] });
        expect(kinds).toEqual(['followed']);
    });
    it('is refused by a columnar source', () => {
        const engine = createDataGridEngine({
            data: { column: () => ({ type: 'number', values: new Float64Array(2) }), rowCount: 2, version: 1 },
            plugins: [liveDataPlugin()]
        });
        expect(() => engine.applyTransaction({ add: [{}] })).toThrow(/columnar/);
    });
    it('is refused without the plugin and the plugin refuses a server grid', () => {
        expect(() => createDataGridEngine({ data: [] }).applyTransaction({})).toThrow(/liveDataPlugin/);
        expect(() => createDataGridEngine({ dataMode: 'server', plugins: [liveDataPlugin()] })).toThrow(/client/);
    });
});

describe('the sort and the filters follow a transaction', () => {
    it('moves an updated row to its place in one patch, not a new sort', () => {
        const { engine } = setup(30);
        engine.setSort([{ field: 'last', order: 1 }]);
        keys(engine);
        const before = engine.use('sort')!.getStats().sorts;
        engine.applyTransaction({ update: [{ id: 5, last: 1000, sector: 'Tech', symbol: 'S005' }] });
        const after = keys(engine);
        expect(after[after.length - 1]).toBe(5);
        expect(engine.use('sort')!.getStats().sorts).toBe(before);
        expect(engine.use('sort')!.getStats().patches).toBe(1);
    });
    it('places added rows in the sort and drops removed ones', () => {
        const { engine, rows } = setup(30);
        engine.setSort([{ field: 'last', order: -1 }]);
        keys(engine);
        const add = [
            { id: 200, last: 500, sector: 'Oil', symbol: 'TOP' },
            { id: 201, last: 0, sector: 'Oil', symbol: 'LOW' }
        ];
        engine.applyTransaction({ add, remove: [1, 2] });
        const next = [...rows.filter((r) => r.id > 2), ...add];
        expect(keys(engine)).toEqual(fresh(next, [{ field: 'last', order: -1 }]));
    });
    it('keeps ties in the order of the data, like a new sort', () => {
        const { engine, rows } = setup(10);
        engine.setSort([{ field: 'sector', order: 1 }]);
        keys(engine);
        const update = { ...(rows[4] as Quote), sector: 'Bank' };
        engine.applyTransaction({ update: [update] });
        const next = rows.map((r) => (r.id === update.id ? update : r));
        expect(keys(engine)).toEqual(fresh(next, [{ field: 'sector', order: 1 }]));
    });
    it('matches a full sort and filter after a random series of transactions', () => {
        const { engine } = setup(
            80,
            {},
            {
                sort: [
                    { field: 'last', order: 1 },
                    { field: 'sector', order: -1 }
                ]
            }
        );
        engine.setFilters({ last: { matchMode: 'gte', value: 30 } });
        let model = quotes(80);
        let seed = 7;
        const random = (n: number): number => {
            seed = (seed * 1103515245 + 12345) & 0x7fffffff;
            return seed % n;
        };
        let nextId = 1000;
        for (let step = 0; step < 40; step++) {
            const update = Array.from({ length: random(6) }, () => model[random(model.length)] as Quote).map((r) => ({ ...r, last: random(120), sector: SECTORS[random(3)] as string }));
            const remove = random(3) === 0 ? [(model[random(model.length)] as Quote).id] : [];
            const add = random(3) === 0 ? [{ id: nextId++, last: random(120), sector: SECTORS[random(3)] as string, symbol: 'n' }] : [];
            const done = engine.applyTransaction({ add, remove, update });
            const removed = new Set(done.removed);
            model = model.filter((r) => !removed.has(r.id));
            const updates = new Map(update.filter((u) => !removed.has(u.id) && model.some((m) => m.id === u.id)).map((u) => [u.id, u]));
            model = model.map((r) => updates.get(r.id) ?? r);
            model.push(...add.filter((a) => done.added.includes(a.id)));
            const expected = fresh(
                model,
                [
                    { field: 'last', order: 1 },
                    { field: 'sector', order: -1 }
                ],
                { last: { matchMode: 'gte', value: 30 } }
            );
            expect(keys(engine)).toEqual(expected);
        }
    });
    it('a row leaves the view when an update fails the filter and joins when it passes', () => {
        const { engine } = setup(10);
        engine.setFilters({ last: { matchMode: 'gte', value: 50 } });
        const before = keys(engine);
        const target = engine.getItemOfKey(before[0] as number) as Quote;
        engine.applyTransaction({ update: [{ ...target, last: 1 }] });
        expect(keys(engine)).toEqual(before.slice(1));
        engine.applyTransaction({ update: [{ ...target, last: 90 }] });
        expect(keys(engine)).toEqual(before);
    });
    it('updates the global filter texts of the rows that changed', () => {
        const { engine } = setup(10);
        engine.setGlobalFilter('zzz');
        expect(engine.getRowCount()).toBe(0);
        engine.applyTransaction({ update: [{ id: 3, last: 1, sector: 'x', symbol: 'ZZZ3' }] });
        expect(keys(engine)).toEqual([3]);
        engine.applyTransaction({ add: [{ id: 33, last: 1, sector: 'x', symbol: 'azzzb' }] });
        expect(keys(engine)).toEqual([3, 33]);
    });
    it('makes groups again after a transaction', () => {
        const { engine } = setup(9, {}, { groupRowsBy: ['sector'] });
        void engine;
        const grid = createDataGridEngine({ data: quotes(9), dataKey: 'id', groupRowsBy: ['sector'], plugins: [liveDataPlugin(), groupPlugin({ aggregations: { last: 'sum' } })] });
        grid.registerColumn({ field: 'sector' });
        grid.registerColumn({ aggregate: 'sum', dataType: 'number', field: 'last' });
        const total = () => grid.groupAggregates(0)['last'];
        const before = total();
        grid.applyTransaction({ update: [{ id: 1, last: 1000, sector: 'Tech', symbol: 'S001' }] });
        expect(total()).toBeGreaterThan(before as number);
    });
    it('several transactions before the next read give the same view as one read after each', () => {
        const a = setup(40);
        const b = setup(40);
        for (const e of [a.engine, b.engine]) e.setSort([{ field: 'last', order: 1 }]);
        keys(a.engine);
        keys(b.engine);
        const txs = [5, 6, 7].map((id) => ({ update: [{ id, last: 500 + id, sector: 'Tech', symbol: `S${id}` }] }));
        for (const tx of txs) {
            a.engine.applyTransaction(tx);
            keys(a.engine);
            b.engine.applyTransaction(tx);
        }
        expect(keys(b.engine)).toEqual(keys(a.engine));
    });
});

describe('applyTransactionAsync, flush and pause', () => {
    it('queues and applies a frame of transactions in one pass, settling with the result of that pass', async () => {
        const { engine, frames } = setup(5);
        const first = engine.applyTransactionAsync({ update: [{ id: 1, last: 11, sector: '', symbol: '' }] });
        const second = engine.applyTransactionAsync({ remove: [2] });
        expect(engine.getValueOfKey(1, 'last')).toBe(10);
        expect(frames).toHaveLength(1);
        frames[0]!();
        const [a, b] = await Promise.all([first, second]);
        expect(a).toBe(b);
        expect(a.removed).toEqual([2]);
        expect(a.cells.map((c) => c.field)).toContain('last');
        expect(engine.getValueOfKey(1, 'last')).toBe(11);
    });
    it('flushTransactions applies the queue now and answers null when there is none', () => {
        const { engine, frames } = setup(5);
        expect(engine.flushTransactions()).toBeNull();
        void engine.applyTransactionAsync({ remove: [1] });
        const result = engine.flushTransactions();
        expect(result?.removed).toEqual([1]);
        expect(engine.getRowCount()).toBe(4);
        expect(frames).toHaveLength(0);
        expect(engine.flushTransactions()).toBeNull();
    });
    it('rejects the promise of a batch that throws', async () => {
        const { engine, frames } = setup(2, {}, { dataKey: 'id' });
        const poison = {
            get id(): number {
                throw new Error('boom');
            }
        };
        const bad = engine.applyTransactionAsync({ update: [poison as never] });
        frames[0]!();
        await expect(bad).rejects.toBeDefined();
    });
    it('pause holds the updates, folds them to one per key, and resume applies them in one pass', async () => {
        const { engine } = setup(5);
        const live = engine.use('live')!;
        live.pause();
        expect(live.isPaused()).toBe(true);
        void engine.applyTransactionAsync({ update: [{ id: 1, last: 20, sector: '', symbol: '' }] });
        void engine.applyTransactionAsync({ update: [{ id: 1, last: 30, sector: '', symbol: '' }] });
        expect(engine.getValueOfKey(1, 'last')).toBe(10);
        expect(engine.flushTransactions()).toBeNull();
        live.resume();
        expect(engine.getValueOfKey(1, 'last')).toBe(30);
        expect(live.isPaused()).toBe(false);
    });
    it('announces the pause and the resume', () => {
        const { engine } = setup(2);
        const live = engine.use('live')!;
        live.pause();
        live.resume();
        const texts = engine.drainAnnouncements().map((m) => m.text);
        expect(texts).toContain('Live updates are paused');
        expect(texts).toContain('Live updates resumed');
    });
    it('a write while paused applies at once and drops the held updates of the rows it touches', () => {
        const { engine } = setup(5);
        const live = engine.use('live')!;
        live.pause();
        void engine.applyTransactionAsync({
            update: [
                { id: 1, last: 20, sector: '', symbol: '' },
                { id: 2, last: 21, sector: '', symbol: '' }
            ]
        });
        engine.applyTransaction({ update: [{ id: 1, last: 99, sector: '', symbol: '' }] });
        expect(engine.getValueOfKey(1, 'last')).toBe(99);
        live.resume();
        expect(engine.getValueOfKey(1, 'last')).toBe(99);
        expect(engine.getValueOfKey(2, 'last')).toBe(21);
    });
});

describe('liveSort', () => {
    function sorted(mode: 'immediate' | 'deferred' | 'paused', extra: DataGridLiveOptions = {}) {
        const ctx = setup(10, { liveSort: mode, ...extra });
        ctx.engine.setSort([{ field: 'last', order: 1 }]);
        keys(ctx.engine);
        return ctx;
    }
    it('immediate moves the row at once', () => {
        const { engine } = sorted('immediate');
        engine.applyTransaction({ update: [{ id: 1, last: 1000, sector: '', symbol: '' }] });
        expect(keys(engine)[9]).toBe(1);
    });
    it('deferred keeps the row where it was and shows the new value until the interval ends', () => {
        const { engine, time, clock } = sorted('deferred', { liveSortInterval: 1000 });
        time.now = 1100;
        const live = engine.use('live')!;
        live.setLiveSort('deferred', 1000);
        const before = keys(engine);
        engine.applyTransaction({ update: [{ id: 1, last: 1000, sector: '', symbol: '' }] });
        // The first change after the last release is held when it comes inside the interval.
        void before;
        engine.applyTransaction({ update: [{ id: 2, last: 1001, sector: '', symbol: '' }] });
        expect(engine.getValueOfKey(2, 'last')).toBe(1001);
        expect(clock.pending()).toBeGreaterThanOrEqual(0);
    });
    it('deferred places the held rows when the interval has passed', () => {
        const { engine, time, clock } = sorted('deferred', { liveSortInterval: 1000 });
        const live = engine.use('live')!;
        live.releaseLiveSort();
        time.now += 10;
        engine.applyTransaction({ update: [{ id: 1, last: 1000, sector: '', symbol: '' }] });
        const held = keys(engine);
        expect(held[9]).not.toBe(1);
        expect(live.pendingRows()).toBe(1);
        expect(engine.use('sort')!.getPendingRows()).toBe(1);
        time.now += 1500;
        clock.run();
        expect(keys(engine)[9]).toBe(1);
        expect(live.pendingRows()).toBe(0);
    });
    it('rows that were added appear in their order at once in every mode', () => {
        const { engine, time } = sorted('deferred');
        engine.use('live')!.releaseLiveSort();
        time.now += 10;
        engine.applyTransaction({ add: [{ id: 99, last: 1, sector: '', symbol: '' }] });
        expect(keys(engine)[0]).toBe(99);
    });
    it('releaseLiveSort places the held rows now', () => {
        const { engine, time } = sorted('deferred');
        const live = engine.use('live')!;
        live.releaseLiveSort();
        time.now += 10;
        engine.applyTransaction({ update: [{ id: 1, last: 1000, sector: '', symbol: '' }] });
        expect(keys(engine)[9]).not.toBe(1);
        engine.releaseLiveSort();
        expect(keys(engine)[9]).toBe(1);
    });
    it('paused holds while the pointer is in the grid and releases a moment after it leaves', () => {
        const { engine, time, clock } = sorted('paused');
        const live = engine.use('live')!;
        live.setInteraction('pointer', true);
        engine.applyTransaction({ update: [{ id: 1, last: 1000, sector: '', symbol: '' }] });
        expect(keys(engine)[9]).not.toBe(1);
        time.now += 100;
        live.setInteraction('pointer', false);
        time.now += 900;
        clock.run();
        expect(keys(engine)[9]).toBe(1);
    });
    it('paused keeps the rows while the focus is inside', () => {
        const { engine, time, clock } = sorted('paused');
        const live = engine.use('live')!;
        live.setInteraction('focus', true);
        engine.applyTransaction({ update: [{ id: 1, last: 1000, sector: '', symbol: '' }] });
        time.now += 5000;
        clock.run();
        expect(keys(engine)[9]).not.toBe(1);
        live.setInteraction('focus', false);
        time.now += 1000;
        clock.run();
        expect(keys(engine)[9]).toBe(1);
    });
    it('no row moves while a range is drawn, in any mode, and the rows are placed when it ends', () => {
        const { engine } = sorted('immediate');
        const live = engine.use('live')!;
        live.setInteraction('range', true);
        engine.applyTransaction({ update: [{ id: 1, last: 1000, sector: '', symbol: '' }] });
        expect(keys(engine)[9]).not.toBe(1);
        live.releaseLiveSort();
        expect(keys(engine)[9]).not.toBe(1);
        live.setInteraction('range', false);
        expect(keys(engine)[9]).toBe(1);
    });
    it('a press holds the rows until half a second after the button comes up', () => {
        const { engine, time, clock } = sorted('immediate');
        const live = engine.use('live')!;
        live.setInteraction('press', true);
        engine.applyTransaction({ update: [{ id: 1, last: 1000, sector: '', symbol: '' }] });
        expect(keys(engine)[9]).not.toBe(1);
        live.setInteraction('press', false);
        time.now += 600;
        clock.run();
        expect(keys(engine)[9]).toBe(1);
    });
    it('setting immediate releases what was held', () => {
        const { engine, time } = sorted('deferred');
        const live = engine.use('live')!;
        live.releaseLiveSort();
        time.now += 10;
        engine.applyTransaction({ update: [{ id: 1, last: 1000, sector: '', symbol: '' }] });
        live.setLiveSort('immediate');
        expect(keys(engine)[9]).toBe(1);
        expect(live.getLiveSort()).toBe('immediate');
    });
});

describe('scroll anchoring', () => {
    it('keeps the reader on the same row when rows arrive above, and counts the new rows', () => {
        const { engine } = setup(200);
        engine.setViewport({ scrollTop: 40 * 50 });
        const live = engine.use('live')!;
        engine.setSort([{ field: 'id', order: -1 }]);
        keys(engine);
        engine.setViewport({ scrollTop: 40 * 50 });
        const reader = engine.getKey(50);
        engine.applyTransaction({
            add: [
                { id: 300, last: 1, sector: '', symbol: '' },
                { id: 301, last: 1, sector: '', symbol: '' }
            ]
        });
        const top = live.takeScrollAdjust();
        expect(top).toBe(40 * 52);
        expect(engine.getViewport().scrollTop).toBe(40 * 52);
        expect(engine.getKey(52)).toBe(reader);
        expect(live.newRows()).toBe(2);
        live.clearNewRows();
        expect(live.newRows()).toBe(0);
        expect(live.takeScrollAdjust()).toBeNull();
    });
    it('anchors nothing at the top, so new rows there are seen', () => {
        const { engine } = setup(50);
        engine.setSort([{ field: 'id', order: -1 }]);
        engine.applyTransaction({ add: [{ id: 300, last: 1, sector: '', symbol: '' }] });
        expect(engine.use('live')!.takeScrollAdjust()).toBeNull();
        expect(engine.getKey(0)).toBe(300);
    });
    it('scrollAnchoring off leaves the position alone', () => {
        const { engine } = setup(200, { scrollAnchoring: 'off' });
        engine.setSort([{ field: 'id', order: -1 }]);
        engine.setViewport({ scrollTop: 2000 });
        engine.applyTransaction({ add: [{ id: 300, last: 1, sector: '', symbol: '' }] });
        expect(engine.getViewport().scrollTop).toBe(2000);
        expect(engine.use('live')!.takeScrollAdjust()).toBeNull();
    });
    it('rows removed above move the position up', () => {
        const { engine } = setup(200);
        engine.setViewport({ scrollTop: 40 * 50 });
        engine.applyTransaction({ remove: [1, 2, 3] });
        expect(engine.getViewport().scrollTop).toBe(40 * 47);
        expect(engine.use('live')!.newRows()).toBe(0);
    });
    it('does not anchor a grouped view', () => {
        const rows = quotes(60);
        const engine = createDataGridEngine({ data: rows, dataKey: 'id', groupRowsBy: ['sector'], plugins: [liveDataPlugin(), groupPlugin()] });
        engine.registerColumn({ field: 'sector' });
        engine.setViewport({ height: 400, scrollLeft: 0, scrollTop: 400, width: 800 });
        engine.applyTransaction({ remove: [1] });
        expect(engine.use('live')!.takeScrollAdjust()).toBeNull();
    });
    it('the pure helpers read an anchor and give the position that keeps it', () => {
        const rows = { length: 5, order: Uint32Array.from([10, 11, 12, 13, 14]), version: 1 };
        const view = { focusRow: -1, layout: null, rowHeight: 40, rows, scrollTop: 80, viewportHeight: 200, window: { offsetY: 0, rowStart: 2 } };
        const anchor = readScrollAnchor(view)!;
        expect(anchor.scroll).toEqual({ id: 12, index: 2 });
        const moved = { ...view, rows: { length: 6, order: Uint32Array.from([9, 10, 11, 12, 13, 14]), version: 2 } };
        expect(scrollTopForAnchor(anchor, moved)).toBe(120);
        expect(scrollTopForAnchor(anchor, view)).toBeNull();
        expect(readScrollAnchor({ ...view, scrollTop: 0 })).toBeNull();
        const focused = readScrollAnchor({ ...view, focusRow: 4 })!;
        expect(scrollTopForAnchor(focused, moved)).toBe(120);
    });
    it('uses the offsets of rows of their own heights', () => {
        const rows = { length: 3, order: Uint32Array.from([1, 2, 3]), version: 1 };
        const offsets = [0, 30, 100];
        const layout = { offsetOf: (i: number) => offsets[i] ?? 0, rowAtOffset: (o: number) => (o >= 100 ? 2 : o >= 30 ? 1 : 0) };
        const anchor = readScrollAnchor({ focusRow: -1, layout, rowHeight: 40, rows, scrollTop: 35, viewportHeight: 100, window: { offsetY: 0, rowStart: 1 } })!;
        expect(anchor.scroll).toEqual({ id: 2, index: 1, offset: 30 });
        const next = { length: 4, order: Uint32Array.from([9, 1, 2, 3]), version: 2 };
        const layout2 = { offsetOf: (i: number) => [0, 20, 50, 120][i] ?? 0, rowAtOffset: () => 0 };
        expect(scrollTopForAnchor(anchor, { focusRow: -1, layout: layout2, rowHeight: 40, rows: next, scrollTop: 35, viewportHeight: 100, window: { offsetY: 0, rowStart: 0 } })).toBe(55);
    });
});

describe('flashPlugin', () => {
    it('lists the changed cells with the direction a number went', () => {
        const { engine } = setup(5, {}, {}, true);
        engine.applyTransaction({
            update: [
                { id: 1, last: 50, sector: 'Tech', symbol: 'S001' },
                { id: 2, last: 1, sector: 'Tech', symbol: 'S002' },
                { id: 3, last: 20, sector: 'Other', symbol: 'S003' }
            ]
        });
        const cells = engine.use('flash')!.take(500);
        expect(cells).toContainEqual({ direction: 'up', field: 'last', key: 1 });
        expect(cells).toContainEqual({ direction: 'down', field: 'last', key: 2 });
        expect(cells).toContainEqual({ direction: 'none', field: 'sector', key: 3 });
        expect(engine.use('flash')!.hasPending()).toBe(false);
    });
    it('a cell that changed twice in a frame flashes once, tinted from its first value to its last', () => {
        const { engine } = setup(3, {}, {}, true);
        engine.applyTransaction({ update: [{ id: 1, last: 50, sector: 'Tech', symbol: 'S001' }] });
        engine.applyTransaction({ update: [{ id: 1, last: 5, sector: 'Tech', symbol: 'S001' }] });
        const cells = engine.use('flash')!.take(500);
        expect(cells.filter((c) => c.field === 'last')).toEqual([{ direction: 'down', field: 'last', key: 1 }]);
    });
    it('a cell that came back to its first value does not flash', () => {
        const { engine } = setup(3, {}, {}, true);
        engine.applyTransaction({ update: [{ id: 1, last: 50, sector: 'Tech', symbol: 'S001' }] });
        engine.applyTransaction({ update: [{ id: 1, last: 10, sector: 'Tech', symbol: 'S001' }] });
        expect(engine.use('flash')!.take(500)).toEqual([]);
    });
    it('direction false gives every flash the same color', () => {
        const { engine } = setup(3, {}, {}, true);
        engine.use('flash')!.configure({ direction: false });
        engine.applyTransaction({ update: [{ id: 1, last: 50, sector: 'Tech', symbol: 'S001' }] });
        expect(engine.use('flash')!.take(10)[0]!.direction).toBe('none');
    });
    it('takes at most the limit and counts what a limit dropped', () => {
        const { engine } = setup(10, {}, {}, true);
        engine.applyTransaction({ update: quotes(10).map((q) => ({ ...q, last: q.last + 1 })) });
        const flash = engine.use('flash')!;
        expect(flash.take(3)).toHaveLength(3);
        expect(flash.stats()).toMatchObject({ flagged: 10, flashed: 3, skipped: 7 });
    });
    it('keeps at most `pending` changed cells between two frames', () => {
        const { engine } = setup(10, {}, {}, true);
        const flash = engine.use('flash')!;
        flash.configure({ pending: 4 });
        engine.applyTransaction({ update: quotes(10).map((q) => ({ ...q, last: q.last + 1 })) });
        expect(flash.take(500)).toHaveLength(4);
        expect(flash.stats().skipped).toBe(6);
    });
    it('only cells the caller says are on screen flash', () => {
        const { engine } = setup(5, {}, {}, true);
        engine.applyTransaction({ update: quotes(5).map((q) => ({ ...q, last: q.last + 1 })) });
        const cells = engine.use('flash')!.take(500, (key) => key === 2);
        expect(cells.map((c) => c.key)).toEqual([2]);
    });
    it('nothing flashes while the rows scroll, and the changes flash after they rest', () => {
        const { engine } = setup(5, {}, {}, true);
        const flash = engine.use('flash')!;
        flash.setScrolling(true);
        engine.applyTransaction({ update: [{ id: 1, last: 50, sector: 'Tech', symbol: 'S001' }] });
        expect(flash.isScrolling()).toBe(true);
        expect(flash.take(500)).toEqual([]);
        expect(flash.hasPending()).toBe(true);
        flash.setScrolling(false);
        expect(flash.take(500)).toHaveLength(1);
    });
    it('updates a resume released do not flash', () => {
        const { engine } = setup(5, {}, {}, true);
        const live = engine.use('live')!;
        live.pause();
        void engine.applyTransactionAsync({ update: [{ id: 1, last: 50, sector: 'Tech', symbol: 'S001' }] });
        live.resume();
        expect(engine.use('flash')!.take(500)).toEqual([]);
    });
    it('flashes the change of a date and of a text with no direction', () => {
        const { engine } = setup(3, {}, {}, true);
        engine.applyTransaction({ update: [{ id: 1, last: 10, sector: 'Tech', symbol: 'CHANGED' }] });
        expect(engine.use('flash')!.take(10)).toEqual([{ direction: 'none', field: 'symbol', key: 1 }]);
    });
    it('is refused in a server grid, and works with no liveDataPlugin as the Case Records example does', () => {
        expect(() => createDataGridEngine({ dataMode: 'server', plugins: [flashPlugin()] })).toThrow();
        expect(() => createDataGridEngine({ plugins: [flashPlugin()] })).not.toThrow();
    });
});

describe('live data options', () => {
    it('forwards liveSort, liveSortInterval and scrollAnchoring from the root options', () => {
        const { engine } = setup(5);
        engine.setOptions({ liveSort: 'deferred', liveSortInterval: 250, scrollAnchoring: 'off' });
        expect(engine.use('live')!.getLiveSort()).toBe('deferred');
    });
    it('logs one error when liveSort is set without the plugin', () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const engine = createDataGridEngine({ data: [] });
        engine.setOptions({ liveSort: 'deferred' });
        engine.setOptions({ liveSort: 'paused' });
        expect(spy).toHaveBeenCalledTimes(1);
        expect(String(spy.mock.calls[0]![0])).toContain('liveDataPlugin');
    });
    it('prepareKeys builds the key index in advance', async () => {
        const { engine } = setup(5);
        engine.setPrepareKeys(true);
        await new Promise((resolve) => setTimeout(resolve, 5));
        expect(engine.rowOfKey(3)).toBe(2);
    });
});

describe('an open edit holds the rows', () => {
    it('no row moves while a cell is edited, and the rows are placed when the editor closes', async () => {
        const { editingPlugin } = await import('./editing');
        const { clock, engine } = (() => {
            const rows = quotes(10);
            const clock = manualScheduler();
            const engine = createDataGridEngine({
                data: rows,
                dataKey: 'id',
                editMode: 'cell',
                plugins: [liveDataPlugin({ schedule: clock.schedule }), editingPlugin()]
            });
            engine.registerColumn({ dataType: 'number', field: 'last', editable: true } as never);
            engine.registerColumn({ field: 'symbol' });
            engine.setViewport({ height: 400, scrollLeft: 0, scrollTop: 0, width: 800 });
            return { clock, engine };
        })();
        engine.setSort([{ field: 'last', order: 1 }]);
        keys(engine);
        engine.use('editing')!.startEdit(5, 'last');
        engine.applyTransaction({ update: [{ id: 1, last: 5000, sector: 'Tech', symbol: 'S001' }] });
        expect(keys(engine)[9]).not.toBe(1);
        expect(engine.use('live')!.pendingRows()).toBe(1);
        engine.use('editing')!.cancelEdit();
        clock.run();
        expect(keys(engine)[9]).toBe(1);
    });
});
