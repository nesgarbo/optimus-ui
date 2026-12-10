/**
 * `statePlugin()`: keeps the state of the grid across visits. With a `stateKey` it reads the stored state when the grid is made and writes it
 * back once changes settle. `getState()` and `applyState()` of the engine do the same as data, with no storage.
 */
import type { DataGridPlugin, DataGridStateOptionsOfPlugin, DataGridStatePersistenceApi, DataGridStateSection, DataGridStateSnapshot, DataGridStateStorage, DataGridStateStorageOption } from '@openng/optimus-ui/types/datagrid';
import type { DataGridClock } from './announce';
import type { DataGridEngine } from './engine';
import { defineDataGridPlugin, withPluginOptions } from './plugin';

/** The sections a `stateKey` saves when `stateSections` is not set. */
export const DEFAULT_STATE_SECTIONS: readonly DataGridStateSection[] = ['columns', 'sort', 'filters'];

/** Milliseconds a change waits before it is written. */
export const STATE_SAVE_DELAY = 300;

/** The slices a state section reads, so a change to one of them schedules a write. */
const SECTION_SLICES: Readonly<Record<DataGridStateSection, readonly string[]>> = {
    columns: ['columns'],
    density: ['viewport'],
    expansion: ['detail', 'group', 'tree.rev'],
    filters: ['filters'],
    globalFilter: ['filters'],
    grouping: ['group', 'pivot'],
    pagination: ['pagination'],
    plugins: ['plugins.state'],
    selection: ['selection'],
    sort: ['sort']
};

/** Resolves where a state is kept. Undefined while no storage exists, for example on the server. */
export function resolveStateStorage(option: DataGridStateStorageOption | undefined): DataGridStateStorage | undefined {
    if (option !== null && typeof option === 'object') return option;
    try {
        const g = globalThis as unknown as { localStorage?: Storage; sessionStorage?: Storage };
        const store = option === 'session' ? g.sessionStorage : g.localStorage;
        if (!store) return undefined;
        return { get: (key) => store.getItem(key), remove: (key) => store.removeItem(key), set: (key, value) => store.setItem(key, value) };
    } catch {
        return undefined;
    }
}

/** Reads a snapshot from text. Anything that is not a snapshot of this version gives null. */
export function parseGridState(text: string | null | undefined): DataGridStateSnapshot | null {
    if (!text) return null;
    try {
        const value = JSON.parse(text) as DataGridStateSnapshot;
        return value && typeof value === 'object' && value.version === 2 ? value : null;
    } catch {
        return null;
    }
}

/** Writes a snapshot as text. Bigint keys are written as text, so a state with a 64 bit id still goes to storage. */
export function serializeGridState(snapshot: DataGridStateSnapshot): string {
    return JSON.stringify(snapshot, (_key, value: unknown) => (typeof value === 'bigint' ? value.toString() : value));
}

/** The state plugin. `stateKey`, `stateSections`, `stateStorage` and `stateRestore` are its options. */
export function statePlugin(options?: DataGridStateOptionsOfPlugin & { clock?: DataGridClock; delay?: number }): DataGridPlugin<DataGridStateOptionsOfPlugin & { clock?: DataGridClock; delay?: number }, DataGridStatePersistenceApi> {
    const plugin = defineDataGridPlugin<DataGridStateOptionsOfPlugin & { clock?: DataGridClock; delay?: number }, DataGridStatePersistenceApi>('state', (context) => {
        const engine = context.engine as DataGridEngine;
        // The inputs of the root win over the options of the plugin.
        const base = context.options ?? {};
        const opts = {
            ...base,
            ...(engine.options.stateKey !== undefined ? { stateKey: engine.options.stateKey } : {}),
            ...(engine.options.stateSections !== undefined ? { stateSections: engine.options.stateSections } : {}),
            ...(engine.options.stateStorage !== undefined ? { stateStorage: engine.options.stateStorage } : {}),
            ...(engine.options.stateRestore === false ? { stateRestore: false } : {})
        };
        const sections = opts.stateSections ?? DEFAULT_STATE_SECTIONS;
        // `'local'` and `'session'` storage are read in the browser only; a storage object with a synchronous `get` is read on the server too.
        const storage = (): DataGridStateStorage | undefined => (engine.options.ssr && (opts.stateStorage === undefined || typeof opts.stateStorage !== 'object') ? undefined : resolveStateStorage(opts.stateStorage));
        const clock: DataGridClock = opts.clock ?? { clearTimeout: (h) => clearTimeout(h as ReturnType<typeof setTimeout>), setTimeout: (fn, ms) => setTimeout(fn, ms) };
        let timer: unknown;
        let restoring = false;

        const write = (destroying = false): void => {
            timer = undefined;
            const key = opts.stateKey;
            const store = key ? storage() : undefined;
            let snapshot: DataGridStateSnapshot;
            try {
                snapshot = engine.getState(sections);
            } catch (error) {
                if (key) engine.events.emit('stateSaveError', { error, key });
                return;
            }
            if (!destroying) engine.events.emit('stateChange', snapshot);
            if (!key || !store) return;
            try {
                store.set(key, serializeGridState(snapshot));
            } catch (error) {
                engine.events.emit('stateSaveError', { error, key });
            }
        };

        const restore = (defer = false): DataGridStateSnapshot | null => {
            const key = opts.stateKey;
            const store = storage();
            if (!key || !store) return null;
            let snapshot: DataGridStateSnapshot | null;
            try {
                snapshot = parseGridState(store.get(key));
            } catch {
                return null;
            }
            if (!snapshot) return null;
            restoring = true;
            try {
                engine.applyState(snapshot);
            } finally {
                restoring = false;
            }
            // After the caller has bound its listeners: the plugin runs while the engine is made, before the root forwards the events.
            if (defer) queueMicrotask(() => engine.events.emit('stateRestore', snapshot));
            else engine.events.emit('stateRestore', snapshot);
            return snapshot;
        };

        const wanted = new Set(sections.flatMap((section) => SECTION_SLICES[section] ?? []));
        const stop = engine.onChange((dirty) => {
            // What the first draw registers (columns, a page) is the grid setting itself up, not a change worth saving.
            if (restoring || !engine.isReady || engine.columns.registering) return;
            if (![...dirty].some((slice) => wanted.has(slice))) return;
            if (timer !== undefined) clock.clearTimeout(timer);
            timer = clock.setTimeout(() => write(), opts.delay ?? STATE_SAVE_DELAY);
        });
        context.onUnmounted(() => {
            stop();
            // A change that has not settled yet is still saved: the user leaves the page or the grid goes away within the delay.
            if (timer !== undefined) {
                clock.clearTimeout(timer);
                write(true);
            }
        });

        if (opts.stateKey && opts.stateRestore !== false) restore(true);

        return {
            clearState() {
                if (timer !== undefined) clock.clearTimeout(timer);
                timer = undefined;
                const key = opts.stateKey;
                const store = storage();
                if (key && store) {
                    try {
                        if (store.remove) store.remove(key);
                        else store.set(key, '');
                    } catch {
                        /* a storage that refuses to forget keeps the old state */
                    }
                }
            },
            flush() {
                if (timer !== undefined) clock.clearTimeout(timer);
                write();
            },
            restore: () => restore()
        };
    });
    return options ? withPluginOptions(plugin, options) : plugin;
}
