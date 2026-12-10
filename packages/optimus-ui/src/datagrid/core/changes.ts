/**
 * Changes: the list a `(cellEdit)` carries, the functions that apply it to data (`applyCellChanges`, `applyColumnChanges`) and
 * `changesPlugin()`, which remembers the cells changed since the data was saved.
 */
import type { ColumnVector, DataGridCellChange, DataGridChangeTarget, DataGridChangesApi, DataGridColumnDef, DataGridDataKey, DataGridEditOrigin, DataGridKey, DataGridPlugin, DataGridTrackedChange } from '@openng/optimus-ui/types/datagrid';
import type { DataGridEngine } from './engine';
import { defineDataGridPlugin } from './plugin';
import { normalizeKey } from './rows';
import { countText } from './text';
import { deepEqual, readPath } from './util';

const SETTERS = Symbol('dataGridSetters');

type Setter = NonNullable<DataGridColumnDef['valueSetter']>;
type WithSetters = DataGridCellChange[] & { [SETTERS]?: ReadonlyMap<string, Setter> };

/** Makes the change list of an edit. The list carries the `valueSetter` of the changed columns, so a copy of it (a spread) does not. */
export function makeChangeList(changes: readonly DataGridCellChange[], defs?: (field: string) => DataGridColumnDef | undefined): DataGridCellChange[] {
    const list: WithSetters = [...changes];
    if (defs) {
        const setters = new Map<string, Setter>();
        for (const change of changes) {
            const setter = defs(change.field)?.valueSetter;
            if (setter) setters.set(change.field, setter);
        }
        if (setters.size > 0) Object.defineProperty(list, SETTERS, { enumerable: false, value: setters });
    }
    return list;
}

/** Emits a change list as `cellEdit` with its origin. Returns the list handed out, or null when there was nothing to change. */
export function emitCellChanges(engine: DataGridEngine, changes: readonly DataGridCellChange[], origin: DataGridEditOrigin): DataGridCellChange[] | null {
    if (changes.length === 0) return null;
    const list = makeChangeList(changes, (field) => engine.getColumnDef(field));
    engine.events.emit('cellEdit', { changes: list, origin });
    return list;
}

function copyRow<T>(row: T): T {
    if (row === null || typeof row !== 'object') return row;
    if (Array.isArray(row)) return [...row] as unknown as T;
    if (row instanceof Date) return new Date(row.getTime()) as unknown as T;
    return Object.assign(Object.create(Object.getPrototypeOf(row) as object | null) as object, row) as T;
}

function setPath(row: Record<string, unknown>, path: string, value: unknown): void {
    if (path in row || path.indexOf('.') < 0) {
        row[path] = value;
        return;
    }
    const parts = path.split('.');
    let target = row;
    for (let i = 0; i < parts.length - 1; i++) {
        const part = parts[i] as string;
        const next = target[part];
        const copy = next !== null && typeof next === 'object' ? copyRow(next) : {};
        target[part] = copy;
        target = copy as Record<string, unknown>;
    }
    target[parts[parts.length - 1] as string] = value;
}

/** Writes the changes of one row into a copy of it, calling the `valueSetter` of a changed column. Returns the new row. */
export function applyChangesToRow<T>(row: T, changes: readonly DataGridCellChange[]): T {
    const setters = (changes as WithSetters)[SETTERS];
    let result: T = copyRow(row);
    for (const change of changes) {
        const setter = setters?.get(change.field);
        if (setter) {
            const next = (setter as (row: unknown, value: unknown) => unknown)(result, change.value);
            if (next !== undefined && next !== null && typeof next === 'object') result = next as T;
        } else if (result !== null && typeof result === 'object') setPath(result as Record<string, unknown>, change.field, change.value);
    }
    return result;
}

/**
 * Applies the changes of a `(cellEdit)` to the data and returns a new array in which only the changed rows are new objects. A key that is
 * not in the data is ignored. Pass the grid's key lookup as `indexOf` on a large array.
 */
export function applyCellChanges<T>(data: readonly T[], changes: readonly DataGridCellChange[], dataKey: DataGridDataKey<T>, indexOf?: (key: DataGridKey) => number): T[] {
    const keyOf = (row: T): unknown => (typeof dataKey === 'function' ? (dataKey as (row: T) => unknown)(row) : readPath(row, dataKey as string));
    const byRow = new Map<number, DataGridCellChange[]>();
    let lookup: Map<unknown, number> | undefined;
    for (const change of changes) {
        let index: number;
        if (indexOf) index = indexOf(change.key);
        else {
            if (!lookup) {
                lookup = new Map();
                for (let i = 0; i < data.length; i++) {
                    const key = keyOf(data[i] as T);
                    const normal = typeof key === 'bigint' ? normalizeKey(key) : key;
                    if (!lookup.has(normal)) lookup.set(normal, i);
                }
            }
            index = lookup.get(normalizeKey(change.key)) ?? -1;
        }
        if (index < 0 || index >= data.length) continue;
        const list = byRow.get(index);
        if (list) list.push(change);
        else byRow.set(index, [change]);
    }
    const result = [...data];
    const setters = (changes as WithSetters)[SETTERS];
    for (const [index, rowChanges] of byRow) {
        const list: WithSetters = rowChanges;
        if (setters) Object.defineProperty(list, SETTERS, { enumerable: false, value: setters });
        result[index] = applyChangesToRow(data[index] as T, list);
    }
    return result;
}

/** What `applyColumnChanges` writes into: a store of column vectors, or a columnar source (a store that reads `column` and takes the new `ColumnVector` through `update`). */
export type DataGridUpdatable =
    | {
          /** The vector of a field, read to copy it. */
          getVector(field: string): ArrayLike<unknown> | undefined;
          update(field: string, vector: ArrayLike<unknown>): void;
      }
    | {
          column(field: string): ColumnVector | undefined;
          update(field: string, vector: ColumnVector): void;
      };

/** A copy of a column vector with some rows replaced. A text column adds the words it has not seen to its dictionary. */
function patchVector(vector: ColumnVector, items: ReadonlyArray<{ row: number; value: unknown }>): ColumnVector {
    if (vector.type === 'string') {
        const dictionary = [...vector.dictionary];
        const index = new Map(dictionary.map((word, at) => [word, at] as const));
        const codes = Uint32Array.from(vector.codes);
        for (const item of items) {
            const word = String(item.value ?? '');
            let at = index.get(word);
            if (at === undefined) {
                at = dictionary.length;
                dictionary.push(word);
                index.set(word, at);
            }
            codes[item.row] = at;
        }
        return { ...vector, codes, dictionary };
    }
    const values = (vector.values as unknown as { slice(): Record<number, unknown> }).slice();
    for (const item of items) {
        const raw = item.value;
        values[item.row] = vector.type === 'boolean' ? (raw ? 1 : 0) : vector.type === 'date' ? (raw instanceof Date ? raw.getTime() : Number(raw)) : vector.type === 'bigint' ? BigInt(raw as never) : Number(raw);
    }
    return { ...vector, values } as ColumnVector;
}

/** Applies the changes of a `(cellEdit)` to a columnar store: copies the vector of each changed field with the new values and hands it to `update`. */
export function applyColumnChanges(source: DataGridUpdatable, changes: readonly DataGridCellChange[], rowOf: (key: DataGridKey) => number): void {
    const byField = new Map<string, Array<{ row: number; value: unknown }>>();
    for (const change of changes) {
        const row = rowOf(change.key);
        if (row < 0) continue;
        const list = byField.get(change.field);
        if (list) list.push({ row, value: change.value });
        else byField.set(change.field, [{ row, value: change.value }]);
    }
    for (const [field, items] of byField) {
        if ('column' in source) {
            const vector = source.column(field);
            if (vector) source.update(field, patchVector(vector, items));
            continue;
        }
        const vector = source.getVector(field);
        if (!vector) continue;
        const copy = Array.prototype.slice.call(vector) as unknown[];
        for (const item of items) copy[item.row] = item.value;
        source.update(field, copy);
    }
}

interface Tracked {
    originalValue: unknown;
    value: unknown;
}

/** `changesPlugin()`: the cells changed since the data was saved. It writes nothing to the data. */
export function changesPlugin(): DataGridPlugin<undefined, DataGridChangesApi> {
    return defineDataGridPlugin<undefined, DataGridChangesApi>(
        'changes',
        (context) => {
            const engine = context.engine as DataGridEngine;
            const state = context.defineState({ changes: 0 }, { affectsRows: false, core: true });
            const tracked = new Map<DataGridKey, Map<string, Tracked>>();
            const bump = (): void => {
                state.changes = state.changes + 1;
            };

            const record = (key: DataGridKey, field: string, oldValue: unknown, value: unknown): void => {
                const id = normalizeKey(key);
                let fields = tracked.get(id);
                const entry = fields?.get(field);
                if (entry) {
                    if (deepEqual(entry.originalValue, value)) {
                        fields?.delete(field);
                        if (fields?.size === 0) tracked.delete(id);
                    } else entry.value = value;
                    return;
                }
                if (deepEqual(oldValue, value)) return;
                if (!fields) tracked.set(id, (fields = new Map()));
                fields.set(field, { originalValue: oldValue, value });
            };

            const stopEdit = engine.events.on('cellEdit', (event) => {
                for (const change of event.changes) record(change.key, change.field, change.oldValue, change.value);
                bump();
            });
            const stopRows = engine.onRowsChanged(({ removed }) => {
                let changed = false;
                for (const key of removed) changed = tracked.delete(normalizeKey(key)) || changed;
                if (changed) bump();
            });
            context.onUnmounted(() => {
                stopEdit();
                stopRows();
            });

            const select = (targets?: readonly DataGridChangeTarget[]): DataGridTrackedChange[] => {
                const all = api.getChanges();
                if (!targets) return all;
                return all.filter((change) => targets.some((target) => normalizeKey(target.key) === normalizeKey(change.key) && (target.field === undefined || target.field === change.field)));
            };

            const api: DataGridChangesApi = {
                accept(targets) {
                    const chosen = select(targets);
                    for (const change of chosen) {
                        const id = normalizeKey(change.key);
                        const fields = tracked.get(id);
                        fields?.delete(change.field);
                        if (fields?.size === 0) tracked.delete(id);
                    }
                    if (chosen.length) bump();
                    return chosen.length;
                },
                fieldsOf(key) {
                    const fields = tracked.get(normalizeKey(key));
                    return fields && fields.size > 0 ? new Set(fields.keys()) : undefined;
                },
                getChangedKeys() {
                    return [...tracked.keys()];
                },
                getChanges() {
                    const out: DataGridTrackedChange[] = [];
                    for (const [key, fields] of tracked) for (const [field, item] of fields) out.push({ field, key, originalValue: item.originalValue, value: item.value });
                    return out;
                },
                getState() {
                    let cells = 0;
                    for (const fields of tracked.values()) cells += fields.size;
                    return { cells, rows: tracked.size };
                },
                isModified(key, field) {
                    const fields = tracked.get(normalizeKey(key));
                    if (!fields || fields.size === 0) return false;
                    return field === undefined ? true : fields.has(field);
                },
                revert(targets) {
                    const chosen = select(targets);
                    if (chosen.length === 0) return 0;
                    emitCellChanges(
                        engine,
                        chosen.map((change) => ({ field: change.field, key: change.key, oldValue: change.value, value: change.originalValue })),
                        'revert'
                    );
                    engine.announce(countText(engine.localeText().cellsReverted, chosen.length, engine.getLocale()));
                    return chosen.length;
                }
            };

            context.registerCommand('changes.accept', ({ args }) => api.accept(args?.['targets'] as DataGridChangeTarget[] | undefined), {
                args: { 'targets?': 'array: the cells to accept, every changed cell when omitted' },
                description: 'Forget the unsaved changes of the cells, after a save.'
            });
            context.registerCommand('changes.revert', ({ args }) => api.revert(args?.['targets'] as DataGridChangeTarget[] | undefined), {
                args: { 'targets?': 'array: the cells to revert, every changed cell when omitted' },
                description: 'Ask for the original values of the changed cells back.'
            });
            return api;
        },
        { contributes: { commands: ['changes.accept', 'changes.revert'] }, modes: ['client', 'server', 'infinite'] }
    );
}
