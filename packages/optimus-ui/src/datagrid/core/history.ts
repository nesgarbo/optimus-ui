/**
 * `historyPlugin()`: undo and redo of the changes `(cellEdit)` reports, one step for each change list (a paste is one step).
 * The steps live in a {@link DataGridHistory}; give one to several grids and they share their steps.
 */
import type { DataGridCellChange, DataGridEditOrigin, DataGridHistoryApi, DataGridHistoryEntry, DataGridHistoryOptions, DataGridHistoryState, DataGridLocaleText, DataGridPlugin } from '@openng/optimus-ui/types/datagrid';
import { emitCellChanges } from './changes';
import type { DataGridEngine } from './engine';
import { defineDataGridPlugin, withPluginOptions } from './plugin';
import { countText } from './text';
import { deepEqual } from './util';

/** Transactions a history keeps unless `historyLimit` says otherwise. */
export const DEFAULT_HISTORY_LIMIT = 100;
/** Cells a history keeps across all its transactions unless `cellLimit` says otherwise. */
export const DEFAULT_HISTORY_CELL_LIMIT = 1_000_000;

/** A step of a history: the entry of the contract with the number of cells it holds, for `cellLimit`. */
export interface DataGridHistoryStep extends Omit<DataGridHistoryEntry, 'undo' | 'redo'> {
    cells?: number;
    /** Returns false when nothing could be undone (every cell conflicted). */
    undo(): void | boolean;
    redo(): void | boolean;
}

interface Stored {
    cells: number;
    entry: DataGridHistoryStep;
}

/** The steps of one history, shared by every grid that is given it. */
export class DataGridHistory {
    #undo: Stored[] = [];
    #redo: Stored[] = [];
    readonly #listeners = new Set<() => void>();
    #limit = DEFAULT_HISTORY_LIMIT;
    #cellLimit = DEFAULT_HISTORY_CELL_LIMIT;
    #busy = false;

    /** True while an undo or a redo runs, so the changes it reports are not recorded. */
    get busy(): boolean {
        return this.#busy;
    }

    /** How many steps can be undone and redone. */
    get state(): DataGridHistoryState {
        return { redo: this.#redo.length, undo: this.#undo.length };
    }

    /** Sets the limits. A smaller limit drops the oldest steps at once. */
    configure(limits: { cellLimit?: number; historyLimit?: number }): void {
        if (limits.historyLimit !== undefined) this.#limit = Math.max(1, Math.trunc(limits.historyLimit));
        if (limits.cellLimit !== undefined) this.#cellLimit = Math.max(1, Math.trunc(limits.cellLimit));
        this.#trim();
        this.#notify();
    }

    push(entry: DataGridHistoryStep): void {
        if (this.#busy) return;
        this.#undo.push({ cells: entry.cells ?? 1, entry });
        this.#redo = [];
        this.#trim();
        this.#notify();
    }

    undo(): boolean {
        return this.#run(this.#undo, this.#redo, 'undo');
    }

    redo(): boolean {
        return this.#run(this.#redo, this.#undo, 'redo');
    }

    clear(): void {
        if (this.#undo.length === 0 && this.#redo.length === 0) return;
        this.#undo = [];
        this.#redo = [];
        this.#notify();
    }

    /** Drops the steps a grid made, when that grid goes away. */
    forget(owner: object): void {
        const keep = (item: Stored): boolean => item.entry.owner !== owner;
        this.#undo = this.#undo.filter(keep);
        this.#redo = this.#redo.filter(keep);
        this.#notify();
    }

    subscribe(listener: () => void): () => void {
        this.#listeners.add(listener);
        return () => this.#listeners.delete(listener);
    }

    #run(from: Stored[], to: Stored[], direction: 'undo' | 'redo'): boolean {
        const item = from.pop();
        if (!item) return false;
        this.#busy = true;
        let result: void | boolean;
        try {
            result = direction === 'undo' ? item.entry.undo() : item.entry.redo();
        } finally {
            this.#busy = false;
        }
        if (result !== false) to.push(item);
        this.#notify();
        return result !== false;
    }

    #trim(): void {
        while (this.#undo.length > this.#limit) this.#undo.shift();
        while (this.#redo.length > this.#limit) this.#redo.shift();
        let cells = this.#undo.reduce((sum, item) => sum + item.cells, 0);
        while (this.#undo.length > 1 && cells > this.#cellLimit) cells -= (this.#undo.shift() as Stored).cells;
    }

    #notify(): void {
        for (const listener of [...this.#listeners]) listener();
    }
}

/** The origins whose changes are new work, not the replay of a step. */
const RECORDED: ReadonlySet<DataGridEditOrigin> = new Set(['edit', 'paste', 'fill', 'replace', 'api', 'revert']);

/** Merges the changes of several lists into one: a cell changed twice keeps its first old value and its last value. */
export function mergeChanges(lists: ReadonlyArray<readonly DataGridCellChange[]>): DataGridCellChange[] {
    const merged = new Map<string, DataGridCellChange>();
    for (const list of lists) {
        for (const change of list) {
            const id = `${typeof change.key}:${String(change.key)}\u0000${change.field}`;
            const before = merged.get(id);
            merged.set(id, before ? { field: change.field, key: change.key, oldValue: before.oldValue, value: change.value } : { ...change });
        }
    }
    return [...merged.values()].filter((change) => !deepEqual(change.oldValue, change.value));
}

type HistoryOptions = DataGridHistoryOptions & { history?: DataGridHistory };

/** The history plugin. */
export function historyPlugin(options?: HistoryOptions): DataGridPlugin<HistoryOptions, DataGridHistoryApi> {
    const plugin = defineDataGridPlugin<HistoryOptions, DataGridHistoryApi>(
        'history',
        (context) => {
            const engine = context.engine as DataGridEngine;
            const state = context.defineState({ history: 0 }, { affectsRows: false, core: true });
            const initial = (context.options ?? {}) as HistoryOptions;
            let own: DataGridHistory | null = initial.history ?? null;
            const local = new DataGridHistory();
            const store = (): DataGridHistory => own ?? local;
            let conflicts: 'skip' | 'overwrite' = initial.conflicts ?? 'skip';
            const listeners = new Set<(changes: readonly DataGridCellChange[], direction: 'undo' | 'redo') => void>();
            if (initial.onConflict) listeners.add(initial.onConflict);
            const owner = {};
            let group: DataGridCellChange[][] | null = null;
            let unsubscribe: () => void = () => undefined;

            const applyLimits = (o: HistoryOptions): void => {
                const limits: { cellLimit?: number; historyLimit?: number } = {};
                if (o.historyLimit !== undefined) limits.historyLimit = o.historyLimit;
                if (o.cellLimit !== undefined) limits.cellLimit = o.cellLimit;
                if (own === null) store().configure(limits);
            };
            applyLimits(initial);

            const watch = (): void => {
                unsubscribe();
                unsubscribe = store().subscribe(() => {
                    state.history = state.history + 1;
                });
            };
            watch();

            const replay = (changes: readonly DataGridCellChange[], direction: 'undo' | 'redo'): boolean => {
                const writes: DataGridCellChange[] = [];
                const left: DataGridCellChange[] = [];
                for (const change of changes) {
                    // The cell must hold what the step left there; a newer value is a conflict.
                    const expected = direction === 'undo' ? change.value : change.oldValue;
                    const target = direction === 'undo' ? change.oldValue : change.value;
                    const current = engine.getValueOfKey(change.key, change.field);
                    const missing = engine.rowOfKey(change.key) < 0;
                    if (missing) {
                        left.push(change);
                        continue;
                    }
                    if (conflicts === 'skip' && !deepEqual(normalizeEmpty(current), normalizeEmpty(expected))) {
                        left.push(change);
                        continue;
                    }
                    writes.push({ field: change.field, key: change.key, oldValue: current, value: target });
                }
                if (writes.length) emitCellChanges(engine, writes, direction);
                if (left.length) {
                    for (const listener of [...listeners]) listener(left, direction);
                    const label = engine.localeText().undoConflict;
                    if (label) engine.announce(countText(label, left.length, engine.getLocale()));
                } else engine.announce(direction === 'undo' ? engine.localeText().undone : engine.localeText().redone);
                return writes.length > 0;
            };

            const record = (changes: readonly DataGridCellChange[]): void => {
                const list = changes.filter((change) => !deepEqual(change.oldValue, change.value));
                if (list.length === 0) return;
                const kept = list.map((change) => ({ ...change }));
                store().push({
                    cells: kept.length,
                    owner,
                    redo: () => replay(kept, 'redo'),
                    undo: () => replay(kept, 'undo')
                });
            };

            const stopEdit = engine.events.on('cellEdit', (event) => {
                if (store().busy || !RECORDED.has(event.origin)) return;
                if (group) group.push([...event.changes]);
                else record(event.changes);
            });
            context.onUnmounted(() => {
                stopEdit();
                unsubscribe();
                store().forget(owner);
            });

            const api: DataGridHistoryApi = {
                canRedo: () => store().state.redo > 0,
                canUndo: () => store().state.undo > 0,
                clear: () => store().clear(),
                configure(next) {
                    const shared = (next as HistoryOptions).history;
                    if (shared && shared !== own) {
                        store().forget(owner);
                        own = shared;
                        watch();
                    }
                    if (next.conflicts) conflicts = next.conflicts;
                    if (next.onConflict) listeners.add(next.onConflict);
                    applyLimits(next as HistoryOptions);
                },
                getState: () => store().state,
                group<T>(fn: () => T): T {
                    if (group) return fn();
                    group = [];
                    try {
                        return fn();
                    } finally {
                        const lists = group;
                        group = null;
                        record(mergeChanges(lists));
                    }
                },
                onConflict(listener) {
                    listeners.add(listener);
                    return () => listeners.delete(listener);
                },
                redo: () => store().redo(),
                undo: () => store().undo()
            };

            context.registerCommand('history.undo', () => api.undo(), { description: 'Take back the last change.' });
            context.registerCommand('history.redo', () => api.redo(), { description: 'Put back the change undo took back.' });
            return api;
        },
        {
            contributes: {
                commands: ['history.undo', 'history.redo'],
                keymap: { body: { 'Mod+Z': 'history.undo', 'Mod+Shift+Z': 'history.redo', 'Mod+Y': 'history.redo' } }
            },
            modes: ['client', 'server', 'infinite']
        }
    );
    return options ? withPluginOptions(plugin, options) : plugin;
}

function normalizeEmpty(value: unknown): unknown {
    return value === undefined || value === '' ? null : value;
}

/** The announcement that an undo or a redo left cells as they are because they changed since the step. */
export function describeUndoConflict(labels: DataGridLocaleText, count: number, locale?: string): string {
    return countText(labels.undoConflict, count, locale);
}
