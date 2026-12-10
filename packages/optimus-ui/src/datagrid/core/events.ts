/**
 * The event bus of the engine. Its event names and payloads are the `emits` of the contract (`DataGridEmits`); the Angular layer
 * subscribes to the ones it exposes as outputs and forwards them.
 */
import type { DataGridEmits } from '@openng/optimus-ui/types/datagrid';

export type DataGridEventName = keyof DataGridEmits;
export type DataGridEventListener<K extends DataGridEventName> = (payload: DataGridEmits[K]) => void;

/** Names of every event the engine can emit, for tests and for layers that forward all of them. */
export const DATA_GRID_EVENT_NAMES: readonly DataGridEventName[] = [
    'activeCellChange',
    'cellEdit',
    'cellEditCancel',
    'cellEditComplete',
    'cellEditInit',
    'cellsPaste',
    'cellsRefused',
    'columnReorder',
    'columnResizeEnd',
    'copyRequest',
    'densityChange',
    'editingKeysChange',
    'endReached',
    'expandedGroupsChange',
    'expandedKeysChange',
    'expandedRowsChange',
    'exportRequest',
    'filter',
    'filterQueryChange',
    'filtersChange',
    'globalFilterChange',
    'groupRowsByChange',
    'loadEnd',
    'loadStart',
    'pageChange',
    'pivotColumnsChange',
    'pivotModeChange',
    'pivotRowsChange',
    'pivotValuesChange',
    'pluginError',
    'printRequest',
    'ready',
    'requestError',
    'rowClick',
    'rowCollapse',
    'rowContextMenu',
    'rowDoubleClick',
    'rowDragEnd',
    'rowDrop',
    'rowEditCancel',
    'rowEditInit',
    'rowEditSave',
    'rowExpand',
    'rowMove',
    'rowReorder',
    'rowsAdd',
    'rowsChange',
    'rowsRemove',
    'rowWindowChange',
    'selectionEvent',
    'sortEvent',
    'stateChange',
    'stateRestore',
    'stateSaveError',
    'sortChange',
    'selectionChange',
    'columnStateChange',
    'frozenValueChange',
    'announcement',
    'pluginErrorChange',
    'stageErrorChange',
    'dataReplaced'
];

/** A small synchronous, typed event bus. A listener that throws does not stop the others; the error goes to `onError`. */
export class DataGridEventBus {
    readonly #listeners = new Map<DataGridEventName, Set<(payload: never) => void>>();
    readonly #onError: (error: unknown, name: DataGridEventName) => void;
    #muted = 0;

    constructor(onError?: (error: unknown, name: DataGridEventName) => void) {
        this.#onError =
            onError ??
            ((error, name) => {
                console.error(`DataGrid: a listener of "${name}" threw`, error);
            });
    }

    /** Subscribes to an event and returns the function that unsubscribes. */
    on<K extends DataGridEventName>(name: K, listener: DataGridEventListener<K>): () => void {
        let set = this.#listeners.get(name);
        if (!set) this.#listeners.set(name, (set = new Set()));
        set.add(listener as (payload: never) => void);
        return () => this.off(name, listener);
    }

    /** Subscribes to the next emit of an event only. */
    once<K extends DataGridEventName>(name: K, listener: DataGridEventListener<K>): () => void {
        const off = this.on(name, (payload) => {
            off();
            listener(payload);
        });
        return off;
    }

    off<K extends DataGridEventName>(name: K, listener: DataGridEventListener<K>): void {
        this.#listeners.get(name)?.delete(listener as (payload: never) => void);
    }

    /** Calls every listener of an event with the payload. Returns the number of listeners called. */
    emit<K extends DataGridEventName>(name: K, ...args: DataGridEmits[K] extends void ? [] : [payload: DataGridEmits[K]]): number {
        const set = this.#listeners.get(name);
        if (this.#muted > 0 || !set || set.size === 0) return 0;
        const payload = args[0] as DataGridEmits[K];
        let called = 0;
        for (const listener of [...set]) {
            called++;
            try {
                (listener as (payload: DataGridEmits[K]) => void)(payload);
            } catch (error) {
                this.#onError(error, name);
            }
        }
        return called;
    }

    /** Runs `fn` with emits switched off, for state that is set at creation and must not look like a change. Returns what `fn` returns. */
    mute<T>(fn: () => T): T {
        this.#muted++;
        try {
            return fn();
        } finally {
            this.#muted--;
        }
    }

    /** How many listeners an event has. */
    listenerCount(name: DataGridEventName): number {
        return this.#listeners.get(name)?.size ?? 0;
    }

    /** Removes every listener. */
    clear(): void {
        this.#listeners.clear();
    }
}
