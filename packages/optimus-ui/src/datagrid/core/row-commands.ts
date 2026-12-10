/**
 * `rowCommandsPlugin()`: add, copy and remove rows from code and from the Insert and Delete keys. The grid never changes `data`: it emits
 * `rowsAdd` and `rowsRemove` with the new array, and the application applies it.
 */
import type { DataGridKey, DataGridPlugin, DataGridRowCommandsApi } from '@openng/optimus-ui/types/datagrid';
import type { DataGridEngine } from './engine';
import { defineDataGridPlugin } from './plugin';
import { normalizeKey } from './rows';
import { fillText, readPath } from './util';

function shallowCopy(source: unknown): unknown {
    return source !== null && typeof source === 'object' ? (Array.isArray(source) ? [...source] : { ...(source as object) }) : source;
}

/** The row commands plugin. */
export function rowCommandsPlugin(): DataGridPlugin<undefined, DataGridRowCommandsApi> {
    return defineDataGridPlugin<undefined, DataGridRowCommandsApi>(
        'rowCommands',
        (context) => {
            const engine = context.engine as DataGridEngine;
            let factory: ((source: unknown) => unknown) | undefined;

            /** The rows are made by `setNewRow`, else by the root's `newRow` input, else an empty row for an insert and a copy for a duplicate. */
            const makeRow = (source: unknown | null, duplicate: boolean): unknown => {
                const make = factory ?? (engine.options.newRow as ((source: unknown) => unknown) | undefined);
                if (make) return make(source);
                return duplicate ? shallowCopy(source) : {};
            };
            const keyOfRow = (row: unknown): DataGridKey | undefined => {
                const dataKey = engine.getDataKey();
                const key = typeof dataKey === 'function' ? (dataKey as (row: unknown) => unknown)(row) : dataKey === undefined || dataKey === '' ? undefined : readPath(row, dataKey as string);
                return typeof key === 'string' || typeof key === 'number' || typeof key === 'bigint' ? key : undefined;
            };
            /** Opens the first editable cell of a row once the data holds it, for `insertRow(..., { edit: true })`. */
            const editWhenAdded = (row: unknown): void => {
                const key = keyOfRow(row);
                if (key === undefined) return;
                const id = normalizeKey(key);
                const stop = engine.onRowsChanged(({ added }) => {
                    if (![...added].some((added2) => normalizeKey(added2) === id)) return;
                    stop();
                    const editing = engine.use('editing');
                    const field = engine.columns.visible().find((candidate) => editing?.isEditable(candidate, key));
                    if (editing && field !== undefined) editing.startEdit(key, field);
                });
            };
            const data = (): unknown[] => {
                const rows = engine.getSource();
                return Array.from({ length: rows.rowCount }, (_, i) => rows.getItem(i));
            };
            /** The keys a command works on when it is given none: the selected rows, else the active row. */
            const targets = (keys?: readonly DataGridKey[]): DataGridKey[] => {
                if (keys) return [...keys];
                const selected = [...engine.getSelectedRows()].map((row) => row.key);
                if (selected.length) return selected;
                const active = engine.getActiveCell();
                return active ? [active.key] : [];
            };

            const api: DataGridRowCommandsApi = {
                duplicateRows(keys, originalEvent) {
                    const found = targets(keys).filter((key) => engine.rowOfKey(key) >= 0);
                    if (found.length === 0) return false;
                    const slots = found.map((key) => engine.rowOfKey(key)).sort((a, b) => a - b);
                    const rows = slots.map((slot) => makeRow(engine.getItemOfRow(slot), true));
                    const index = (slots[slots.length - 1] as number) + 1;
                    const value = data();
                    value.splice(index, 0, ...rows);
                    engine.events.emit('rowsAdd', { index, origin: 'duplicate', ...(originalEvent ? { originalEvent } : {}), rows, value });
                    return true;
                },
                insertRow(position = 'after', key, originalEvent, insertOptions) {
                    const reference = key ?? engine.getActiveCell()?.key;
                    const slot = reference === undefined ? -1 : engine.rowOfKey(reference);
                    const source = slot < 0 ? null : engine.getItemOfRow(slot);
                    const row = makeRow(source, false);
                    const index = slot < 0 ? (position === 'before' ? 0 : engine.getSource().rowCount) : position === 'before' ? slot : slot + 1;
                    const value = data();
                    value.splice(index, 0, row);
                    if (insertOptions?.edit) editWhenAdded(row);
                    engine.events.emit('rowsAdd', { index, origin: 'insert', ...(originalEvent ? { originalEvent } : {}), rows: [row], value });
                    engine.announce(fillText(engine.localeText().rowInserted ?? 'Inserted row {position}', { position: index + 1 }));
                    return true;
                },
                removeRows(keys, originalEvent) {
                    const found = targets(keys).filter((key) => engine.rowOfKey(key) >= 0);
                    if (found.length === 0) return false;
                    const slots = new Set(found.map((key) => engine.rowOfKey(key)));
                    const rows = [...slots].sort((a, b) => a - b).map((slot) => engine.getItemOfRow(slot));
                    const value = data().filter((_, slot) => !slots.has(slot));
                    engine.events.emit('rowsRemove', { keys: found, ...(originalEvent ? { originalEvent } : {}), rows, value });
                    const text = engine.localeText().rowsRemoved;
                    if (text) engine.announce(fillText(typeof text === 'string' ? text : found.length === 1 ? (text.one ?? text.other) : text.other, { count: found.length }));
                    return true;
                },
                setNewRow(next) {
                    factory = next;
                }
            };

            context.registerCommand(
                'rowCommands.insert',
                ({ args, originalEvent }) => api.insertRow(args?.['position'] === 'before' ? 'before' : 'after', args?.['key'] as DataGridKey | undefined, originalEvent as Event | undefined, args?.['edit'] === true ? { edit: true } : undefined),
                {
                    args: { 'edit?': 'boolean: open the first editable cell of the new row', 'key?': 'key: the row next to which the new row goes', 'position?': "string: 'after' or 'before'" },
                    description: 'Add a new row next to a row.'
                }
            );
            context.registerCommand('rowCommands.duplicate', ({ args, originalEvent }) => api.duplicateRows(args?.['keys'] as DataGridKey[] | undefined, originalEvent as Event | undefined), {
                args: { 'keys?': 'keys: the rows to copy, the selected ones when omitted' },
                description: 'Copy the selected rows, or the given ones.'
            });
            context.registerCommand('rowCommands.remove', ({ args, originalEvent }) => api.removeRows(args?.['keys'] as DataGridKey[] | undefined, originalEvent as Event | undefined), {
                args: { 'keys?': 'keys: the rows to remove, the selected ones when omitted' },
                description: 'Remove the selected rows, or the given ones.'
            });
            return api;
        },
        {
            contributes: {
                commands: ['rowCommands.insert', 'rowCommands.duplicate', 'rowCommands.remove'],
                keymap: { body: { Insert: 'rowCommands.insert', Delete: 'rowCommands.remove' } },
                // The Delete key clears cells first when an editing plugin is there, and removes rows when that cleared nothing.
                sharedKeys: ['Delete']
            },
            modes: ['client', 'server', 'infinite']
        }
    );
}
