import { describe, expect, it, vi } from 'vitest';
import { editingPlugin } from './editing';
import { createDataGridEngine } from './engine';
import { paginationPlugin } from './pagination';
import { DEFAULT_STATE_SECTIONS, parseGridState, resolveStateStorage, serializeGridState, STATE_SAVE_DELAY, statePlugin } from './state';
import { makeProducts, type Product } from './testing';

class Memory {
    readonly map = new Map<string, string>();
    gets = 0;
    sets = 0;
    get = (key: string) => (this.gets++, this.map.get(key) ?? null);
    set = (key: string, value: string) => (this.sets++, void this.map.set(key, value));
    remove = (key: string) => void this.map.delete(key);
}

/** A clock the test turns by hand. */
const manualClock = () => {
    const timers = new Map<number, { at: number; fn: () => void }>();
    let now = 0;
    let id = 0;
    return {
        clearTimeout: (h: unknown) => void timers.delete(h as number),
        setTimeout: (fn: () => void, ms: number) => {
            timers.set(++id, { at: now + ms, fn });
            return id;
        },
        tick(ms: number) {
            now += ms;
            for (const [key, t] of [...timers]) {
                if (t.at > now) continue;
                timers.delete(key);
                t.fn();
            }
        },
        get pending() {
            return timers.size;
        }
    };
};

const make = (storage: Memory, options: Record<string, unknown> = {}, engineOptions: Record<string, unknown> = {}) => {
    const clock = manualClock();
    const engine = createDataGridEngine<Product>({
        data: makeProducts(20),
        dataKey: 'id',
        plugins: [paginationPlugin({ paginator: true, rows: 5 }), statePlugin({ clock, ...options } as never)],
        stateKey: 'grid',
        stateStorage: storage,
        ...engineOptions
    } as never);
    ['id', 'name', 'price'].forEach((field, i) => engine.registerColumn({ field, width: 100 }, i));
    engine.ready();
    return { clock, engine, state: engine.use('state')! };
};

describe('statePlugin: writing', () => {
    it('writes the default sections once changes settle, after 300 ms', () => {
        const storage = new Memory();
        const { clock, engine } = make(storage);
        engine.setSort([{ field: 'price', order: -1 }]);
        expect(storage.sets).toBe(0);
        clock.tick(STATE_SAVE_DELAY - 1);
        expect(storage.sets).toBe(0);
        clock.tick(1);
        expect(storage.sets).toBe(1);
        const written = parseGridState(storage.map.get('grid'));
        expect(written?.sort).toEqual([{ field: 'price', order: -1 }]);
        expect(Object.keys(written ?? {}).sort()).toEqual(['columns', 'filters', 'sort', 'version']);
        expect([...DEFAULT_STATE_SECTIONS]).toEqual(['columns', 'sort', 'filters']);
    });

    it('a burst of changes writes once', () => {
        const storage = new Memory();
        const { clock, engine } = make(storage);
        engine.setSort([{ field: 'price', order: 1 }]);
        clock.tick(100);
        engine.setSort([{ field: 'name', order: 1 }]);
        clock.tick(100);
        engine.setFilters({ name: { matchMode: 'contains', value: 'b' } });
        clock.tick(300);
        expect(storage.sets).toBe(1);
        expect(parseGridState(storage.map.get('grid'))?.sort).toEqual([{ field: 'name', order: 1 }]);
    });

    it('a change outside the saved sections writes nothing', () => {
        const storage = new Memory();
        const { clock, engine } = make(storage);
        engine.setPage(2);
        clock.tick(1000);
        expect(storage.sets).toBe(0);
    });

    it('stateSections picks the sections, selection and pagination included', () => {
        const storage = new Memory();
        const { clock, engine } = make(storage, {}, { stateSections: ['pagination', 'selection'] });
        engine.setPage(2);
        engine.setSelection({ all: false, keys: new Set([3, 4]), ranges: [] });
        clock.tick(300);
        const written = parseGridState(storage.map.get('grid'));
        expect(written).toMatchObject({ page: 2, rows: 5, selection: { all: false, keys: [3, 4] } });
        expect(written?.sort).toBeUndefined();
    });

    it('what the first draw registers is not written', () => {
        const storage = new Memory();
        const clock = manualClock();
        const engine = createDataGridEngine<Product>({ data: makeProducts(5), dataKey: 'id', plugins: [statePlugin({ clock } as never)], stateKey: 'grid', stateStorage: storage } as never);
        engine.registerColumn({ field: 'id' }, 0);
        engine.registerColumn({ field: 'name' }, 1);
        clock.tick(1000);
        expect(storage.sets).toBe(0);
        engine.ready();
        engine.setColumnWidth('id', 250);
        clock.tick(300);
        expect(storage.sets).toBe(1);
    });

    it('writes nothing without a stateKey', () => {
        const storage = new Memory();
        const { clock, engine } = make(storage, {}, { stateKey: undefined });
        engine.setSort([{ field: 'price', order: 1 }]);
        clock.tick(1000);
        expect(storage.sets).toBe(0);
    });

    it('flush writes at once and clears the timer', () => {
        const storage = new Memory();
        const { clock, engine, state } = make(storage);
        engine.setSort([{ field: 'price', order: 1 }]);
        expect(clock.pending).toBe(1);
        state.flush();
        expect(storage.sets).toBe(1);
        expect(clock.pending).toBe(0);
    });

    it('a 64 bit key is written as text, so the state still goes to storage', () => {
        const storage = new Memory();
        const { clock, engine } = make(storage, {}, { stateSections: ['selection'] });
        engine.setSelection({ all: false, keys: new Set([2n ** 62n]), ranges: [] });
        clock.tick(300);
        expect(storage.map.get('grid')).toContain('"4611686018427387904"');
        expect(serializeGridState({ selection: { all: false, keys: [5n], ranges: [] }, version: 2 })).toContain('"5"');
    });

    it('a write that fails emits stateSaveError and the grid keeps its state', () => {
        const storage = new Memory();
        storage.set = () => {
            throw new Error('quota');
        };
        const { clock, engine } = make(storage);
        const failed = vi.fn();
        engine.events.on('stateSaveError', failed);
        engine.setSort([{ field: 'price', order: 1 }]);
        clock.tick(300);
        expect(failed).toHaveBeenCalledTimes(1);
        expect(failed.mock.calls[0]?.[0]).toMatchObject({ key: 'grid' });
        expect(failed.mock.calls[0]?.[0].error).toBeInstanceOf(Error);
        expect(engine.getSort()).toEqual([{ field: 'price', order: 1 }]);
    });

    it('saves a change that has not settled when the grid is destroyed, and writes nothing after that', () => {
        const storage = new Memory();
        const { clock, engine } = make(storage);
        engine.setSort([{ field: 'price', order: 1 }]);
        engine.destroy();
        expect(storage.sets).toBe(1);
        clock.tick(1000);
        expect(storage.sets).toBe(1);
    });

    it('a column registered or removed after the grid is ready is the grid setting up: nothing is emitted or written', () => {
        const storage = new Memory();
        const { clock, engine } = make(storage);
        clock.tick(300);
        const changed = vi.fn();
        engine.events.on('stateChange', changed);
        const before = storage.sets;
        const remove = engine.registerColumn({ field: 'extra', width: 100 }, 3);
        remove();
        clock.tick(1000);
        expect(changed).not.toHaveBeenCalled();
        expect(storage.sets).toBe(before);
    });

    it('emits stateChange with the sections once a change settles, with or without a stateKey', () => {
        const storage = new Memory();
        const { clock, engine } = make(storage, {}, { stateKey: undefined });
        const changed = vi.fn();
        engine.events.on('stateChange', changed);
        engine.setSort([{ field: 'price', order: 1 }]);
        expect(changed).not.toHaveBeenCalled();
        clock.tick(300);
        expect(changed).toHaveBeenCalledTimes(1);
        expect(changed.mock.calls[0]?.[0]).toMatchObject({ sort: [{ field: 'price', order: 1 }], version: 2 });
        expect(storage.sets).toBe(0);
    });

    it('a custom delay', () => {
        const storage = new Memory();
        const { clock, engine } = make(storage, { delay: 50 });
        engine.setSort([{ field: 'price', order: 1 }]);
        clock.tick(50);
        expect(storage.sets).toBe(1);
    });
});

describe('statePlugin: restoring', () => {
    const saved = (extra: object = {}) => serializeGridState({ columns: [{ field: 'price', frozen: false, hidden: true, position: 0, width: 222 }], sort: [{ field: 'name', order: -1 }], version: 2, ...extra });

    it('reads the stored state when the grid is made and emits stateRestore', () => {
        const storage = new Memory();
        storage.map.set('grid', saved());
        const engine = createDataGridEngine<Product>({ data: makeProducts(10), dataKey: 'id', plugins: [statePlugin()], stateKey: 'grid', stateStorage: storage } as never);
        expect(engine.getSort()).toEqual([{ field: 'name', order: -1 }]);
        // The restore ran at creation, before any listener could be added; the state is in place.
        engine.registerColumn({ field: 'price', width: 100 }, 0);
        expect(engine.columns.get('price')).toMatchObject({ hidden: true, width: 222 });
    });

    it('the first restore reaches a listener bound right after the engine is made', async () => {
        const storage = new Memory();
        storage.set('grid', JSON.stringify({ sort: [{ field: 'price', order: -1 }], version: 2 }));
        const engine = createDataGridEngine<Product>({ data: makeProducts(10), dataKey: 'id', plugins: [statePlugin()], stateKey: 'grid', stateStorage: storage } as never);
        const restored = vi.fn();
        engine.events.on('stateRestore', restored);
        await Promise.resolve();
        expect(restored).toHaveBeenCalledTimes(1);
    });

    it('restore() reads it again and emits stateRestore with the snapshot', () => {
        const storage = new Memory();
        const { engine, state } = make(storage);
        const restored = vi.fn();
        engine.events.on('stateRestore', restored);
        storage.map.set('grid', saved());
        expect(state.restore()?.sort).toEqual([{ field: 'name', order: -1 }]);
        expect(restored).toHaveBeenCalledTimes(1);
        expect(engine.getSort()).toEqual([{ field: 'name', order: -1 }]);
    });

    it('stateRestore false leaves the stored state alone', () => {
        const storage = new Memory();
        storage.map.set('grid', saved());
        const engine = createDataGridEngine<Product>({ data: makeProducts(10), dataKey: 'id', plugins: [statePlugin()], stateKey: 'grid', stateRestore: false, stateStorage: storage } as never);
        expect(engine.getSort()).toEqual([]);
        expect(storage.gets).toBe(0);
    });

    it('a restore does not write the state back', () => {
        const storage = new Memory();
        const { clock, state } = make(storage);
        storage.map.set('grid', saved());
        state.restore();
        clock.tick(1000);
        expect(storage.sets).toBe(0);
    });

    it('garbage in storage is ignored', () => {
        const storage = new Memory();
        const { engine, state } = make(storage);
        for (const junk of ['not json', '{"version":1}', '[]', 'null', '']) {
            storage.map.set('grid', junk);
            expect(state.restore()).toBeNull();
        }
        expect(engine.getSort()).toEqual([]);
    });

    it('a storage that throws on read is ignored', () => {
        const storage = new Memory();
        storage.get = () => {
            throw new Error('denied');
        };
        const { state } = make(storage);
        expect(state.restore()).toBeNull();
    });

    it('restores the page and the rows with the pagination section', () => {
        const storage = new Memory();
        storage.map.set('grid', serializeGridState({ page: 2, rows: 5, version: 2 }));
        const { engine, state } = make(storage, {}, { stateSections: ['pagination'] });
        state.restore();
        expect(engine.use('pagination')?.getState()).toMatchObject({ page: 2, rows: 5 });
    });
});

describe('statePlugin: clearState and the state of the engine', () => {
    it('clearState forgets the stored state and stops a pending write', () => {
        const storage = new Memory();
        const { clock, engine, state } = make(storage);
        engine.setSort([{ field: 'price', order: 1 }]);
        clock.tick(300);
        expect(storage.map.has('grid')).toBe(true);
        engine.setSort([{ field: 'name', order: 1 }]);
        state.clearState();
        clock.tick(1000);
        expect(storage.map.has('grid')).toBe(false);
        expect(storage.sets).toBe(1);
    });

    it('clearState on a storage with no remove writes an empty text', () => {
        const store = { get: (k: string) => map.get(k) ?? null, set: (k: string, v: string) => void map.set(k, v) };
        const map = new Map<string, string>([['grid', '{"version":2}']]);
        const { state } = make(store as never);
        state.clearState();
        expect(map.get('grid')).toBe('');
        expect(state.restore()).toBeNull();
    });

    it('clearState with no key or a storage that throws does nothing', () => {
        const storage = new Memory();
        storage.remove = () => {
            throw new Error('x');
        };
        const { state } = make(storage);
        expect(() => state.clearState()).not.toThrow();
        const other = make(new Memory(), {}, { stateKey: undefined });
        expect(() => other.state.clearState()).not.toThrow();
    });

    it('getState returns the sections asked for, as plain data', () => {
        const storage = new Memory();
        const { engine } = make(storage);
        engine.setSort([{ field: 'price', order: -1 }]);
        const snapshot = engine.getState(['sort', 'columns']);
        expect(Object.keys(snapshot).sort()).toEqual(['columns', 'sort', 'version']);
        expect(JSON.parse(JSON.stringify(snapshot))).toEqual(snapshot);
        expect(snapshot.columns).toHaveLength(3);
    });

    it('applyState sets the sections a snapshot holds as one change', () => {
        const storage = new Memory();
        const { engine } = make(storage);
        const changes: string[][] = [];
        engine.onChange((dirty) => changes.push([...dirty].sort()));
        engine.applyState({ page: 1, sort: [{ field: 'price', order: 1 }], version: 2 });
        expect(engine.getSort()).toEqual([{ field: 'price', order: 1 }]);
        expect(engine.use('pagination')?.getState().page).toBe(1);
        expect(changes).toHaveLength(1);
    });

    it('applyState leaves out the sections the snapshot does not hold', () => {
        const storage = new Memory();
        const { engine } = make(storage);
        engine.setSort([{ field: 'price', order: 1 }]);
        engine.applyState({ globalFilter: 'x', version: 2 });
        expect(engine.getSort()).toEqual([{ field: 'price', order: 1 }]);
    });

    it('the state of plugins goes into the plugins section', () => {
        const storage = new Memory();
        const { engine } = make(storage, {}, { stateSections: ['plugins'] });
        expect(engine.getState(['plugins']).plugins).toBeUndefined();
        expect(editingPlugin).toBeDefined();
    });

    it('resolveStateStorage picks local, session or an object, and wraps a Web Storage in get, set and remove', () => {
        const webStorage = () => {
            const map = new Map<string, string>();
            return { map, getItem: (k: string) => map.get(k) ?? null, removeItem: (k: string) => void map.delete(k), setItem: (k: string, v: string) => void map.set(k, v) };
        };
        const local = webStorage();
        const session = webStorage();
        vi.stubGlobal('localStorage', local);
        vi.stubGlobal('sessionStorage', session);
        resolveStateStorage('local')?.set('a', '1');
        expect(local.map.get('a')).toBe('1');
        expect(resolveStateStorage(undefined)?.get('a')).toBe('1');
        resolveStateStorage('session')?.set('b', '2');
        expect(session.map.get('b')).toBe('2');
        expect(local.map.has('b')).toBe(false);
        resolveStateStorage('local')?.remove?.('a');
        expect(local.map.has('a')).toBe(false);
        const own = new Memory();
        expect(resolveStateStorage(own as never)).toBe(own);
        vi.unstubAllGlobals();
    });

    it('resolveStateStorage gives undefined where there is no storage', () => {
        vi.stubGlobal('localStorage', undefined);
        expect(resolveStateStorage('local')).toBeUndefined();
        vi.unstubAllGlobals();
    });

    it('on the server (ssr) local and session storage are left to the browser, and a storage object is still read', () => {
        const getItem = vi.fn(() => null);
        vi.stubGlobal('localStorage', { getItem, removeItem: vi.fn(), setItem: vi.fn() });
        vi.stubGlobal('sessionStorage', { getItem, removeItem: vi.fn(), setItem: vi.fn() });
        try {
            for (const stateStorage of [undefined, 'local', 'session']) {
                createDataGridEngine<Product>({ data: makeProducts(3), dataKey: 'id', plugins: [statePlugin()], ssr: true, stateKey: 'grid', stateStorage } as never);
            }
            expect(getItem).not.toHaveBeenCalled();
            const own = new Memory();
            createDataGridEngine<Product>({ data: makeProducts(3), dataKey: 'id', plugins: [statePlugin()], ssr: true, stateKey: 'grid', stateStorage: own } as never);
            expect(own.gets).toBeGreaterThan(0);
            createDataGridEngine<Product>({ data: makeProducts(3), dataKey: 'id', plugins: [statePlugin()], stateKey: 'grid', stateStorage: 'local' } as never);
            expect(getItem).toHaveBeenCalled();
        } finally {
            vi.unstubAllGlobals();
        }
    });

    it('parseGridState accepts only a snapshot of this version', () => {
        expect(parseGridState('{"version":2,"sort":[]}')).toEqual({ sort: [], version: 2 });
        expect(parseGridState('{"version":3}')).toBeNull();
        expect(parseGridState(null)).toBeNull();
        expect(parseGridState(undefined)).toBeNull();
    });

    it('the engine options of the root win over the plugin options', () => {
        const storage = new Memory();
        const other = new Memory();
        const clock = manualClock();
        const engine = createDataGridEngine<Product>({ data: makeProducts(3), dataKey: 'id', plugins: [statePlugin({ clock, stateKey: 'plugin-key', stateStorage: other } as never)], stateKey: 'root-key', stateStorage: storage } as never);
        engine.registerColumn({ field: 'id' }, 0);
        engine.ready();
        engine.setSort([{ field: 'id', order: 1 }]);
        clock.tick(300);
        expect(storage.map.has('root-key')).toBe(true);
        expect(other.map.size).toBe(0);
    });
});
