/**
 * `rowDropPlugin()`: what drops of rows and of text do to a grid with `acceptDrop`, the drag payload that carries rows across grids and out of
 * the page, and the move of a row inside its own grid (`reorderRow`). The grid never writes its data: it emits `rowDrop`, `rowDragEnd` and
 * `rowReorder` with the new array, and the application applies it.
 *
 * A drag between two grids of one page keeps the real row objects in a module level slot, and the JSON of the payload names it; a payload read
 * without that slot comes from another window or page, so its rows are the key and the visible columns only, and the event says `external`.
 */
import type { DataGridKey, DataGridPlugin, DataGridRowDragEndEvent, DataGridRowDragPayload, DataGridRowDropApi, DataGridRowDropEvent, DataGridRowReorderEvent } from '@openng/optimus-ui/types/datagrid';
import type { DataGridEngine } from './engine';
import { defineDataGridPlugin } from './plugin';
import { normalizeKey } from './rows';
import { fillText } from './util';

interface ParsedDrop {
    readonly id?: number;
    readonly rows: ReadonlyArray<{ fields: Record<string, unknown>; key: DataGridKey }>;
}

/** The drag that is under way on this page: the grid it started in and the rows it carries. */
interface ActiveDrag {
    readonly engine: DataGridEngine;
    readonly id: number;
    readonly keys: readonly DataGridKey[];
    readonly rows: readonly unknown[];
}

let dragSeq = 0;
let activeDrag: ActiveDrag | null = null;

/** The marker the JSON of a payload carries, so a grid knows it is one of the grid. */
export const DATA_GRID_DRAG_FORMAT = 'datagrid-rows';

/** Forgets the drag under way (the UI calls it when a drag ends, whether or not it landed). */
export function clearActiveRowDrag(): void {
    activeDrag = null;
}

function dataOf(engine: DataGridEngine): unknown[] {
    const source = engine.getSource();
    return Array.from({ length: source.rowCount }, (_, i) => engine.getItemOfRow(i));
}

function textOfCell(value: unknown): string {
    return value === null || value === undefined ? '' : String(value).replace(/[\t\r\n]+/g, ' ');
}

/** Reads tab separated text into rows of cells. A trailing empty line is dropped. */
export function parseDropText(text: string): string[][] {
    const lines = text.replace(/\r\n?/g, '\n').split('\n');
    while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
    return lines.map((line) => line.split('\t'));
}

/** The index of data a row dropped by a target goes to: before the target, after it, or the end. */
function dropIndexOf(engine: DataGridEngine, targetKey: DataGridKey | null | undefined, position: 'before' | 'after'): number {
    const count = engine.getSource().rowCount;
    if (targetKey === null || targetKey === undefined) return count;
    const slot = engine.rowOfKey(targetKey);
    return slot < 0 ? count : position === 'before' ? slot : slot + 1;
}

/** Moves the rows of `slots` in `data` to `index` (an index of `data` before the move), as a drop of the own rows does. */
export function moveSlots<T>(data: readonly T[], slots: readonly number[], index: number): T[] {
    const set = new Set(slots);
    const moved = [...set].sort((a, b) => a - b).map((slot) => data[slot] as T);
    const rest = data.filter((_, i) => !set.has(i));
    let at = index;
    for (const slot of set) if (slot < index) at--;
    at = Math.max(0, Math.min(rest.length, at));
    return [...rest.slice(0, at), ...moved, ...rest.slice(at)];
}

/** The row drop plugin. */
export function rowDropPlugin(): DataGridPlugin<undefined, DataGridRowDropApi> {
    return defineDataGridPlugin<undefined, DataGridRowDropApi>(
        'rowDrop',
        (context) => {
            const engine = context.engine as DataGridEngine;
            let accept = false;

            const dragKeys = (key: DataGridKey): DataGridKey[] => {
                const id = normalizeKey(key);
                const selection = engine.getSelection();
                const selected = selection.all ? !selection.keys.has(id) : selection.keys.has(id);
                if (!selected || selection.all || selection.keys.size < 2) return [id];
                const slots = [...selection.keys]
                    .map((k) => engine.rowOfKey(k))
                    .filter((slot) => slot >= 0)
                    .sort((a, b) => a - b);
                return slots.map((slot) => normalizeKey(engine.getSource().getKey(slot)));
            };

            const api: DataGridRowDropApi = {
                createPayload(key) {
                    const keys = dragKeys(key);
                    const slots = keys.map((k) => engine.rowOfKey(k)).filter((slot) => slot >= 0);
                    const fields = engine.columns.visible();
                    const rows = slots.map((slot) => engine.getItemOfRow(slot));
                    const id = ++dragSeq;
                    activeDrag = { engine, id, keys, rows };
                    const json = JSON.stringify({
                        format: DATA_GRID_DRAG_FORMAT,
                        id,
                        rows: slots.map((slot) => {
                            const row: Record<string, unknown> = {};
                            for (const field of fields) row[field] = engine.getValueOfRow(slot, field);
                            return { fields: row, key: engine.getSource().getKey(slot) };
                        })
                    });
                    const text = slots.map((slot) => fields.map((field) => textOfCell(engine.getFormattedOfRow(slot, field))).join('\t')).join('\n');
                    return { json, text } satisfies DataGridRowDragPayload;
                },
                drop(input) {
                    if (!accept) return null;
                    const position = input.position ?? 'after';
                    const dropEffect = input.dropEffect ?? 'move';
                    let parsed: ParsedDrop | null = null as ParsedDrop | null;
                    if (input.json) {
                        try {
                            const value = JSON.parse(input.json) as { format?: string; id?: number; rows?: unknown };
                            if (value && value.format === DATA_GRID_DRAG_FORMAT && Array.isArray(value.rows)) parsed = value as unknown as ParsedDrop;
                        } catch {
                            parsed = null;
                        }
                    }
                    const text = input.text ?? '';
                    const index = dropIndexOf(engine, input.targetKey, position);
                    const targetKey = input.targetKey === undefined || input.targetKey === null ? null : normalizeKey(input.targetKey);
                    const data = dataOf(engine);
                    let event: DataGridRowDropEvent;
                    if (parsed) {
                        const own = activeDrag !== null && activeDrag.id === parsed.id ? activeDrag : null;
                        const self = own !== null && own.engine === engine && input.self !== false;
                        const keys = parsed.rows.map((row) => normalizeKey(row.key));
                        const rows: unknown[] = own ? [...own.rows] : parsed.rows.map((row) => row.fields);
                        let value: unknown[];
                        if (self)
                            value = moveSlots(
                                data,
                                keys.map((k) => engine.rowOfKey(k)).filter((slot) => slot >= 0),
                                index
                            );
                        else value = [...data.slice(0, index), ...rows, ...data.slice(index)];
                        event = { dropEffect, external: own === null, index, keys, originalEvent: input.originalEvent, position, rows, source: self ? 'self' : 'grid', targetKey, text, value };
                    } else {
                        event = { dropEffect, external: true, index, keys: [], originalEvent: input.originalEvent, position, rows: parseDropText(text), source: 'text', targetKey, text, value: data };
                    }
                    engine.events.emit('rowDrop', event);
                    if (event.source === 'self') {
                        const t = engine.localeText();
                        const first = event.keys[0] === undefined ? -1 : engine.rowOfKey(event.keys[0]);
                        if (first >= 0) engine.announce(fillText(t.rowMoved, { from: first + 1, to: Math.min(index, data.length) + 1 }));
                    }
                    return event;
                },
                dragEnd(keys, dropEffect, originalEvent) {
                    const slots = keys.map((k) => engine.rowOfKey(k)).filter((slot) => slot >= 0);
                    const set = new Set(slots);
                    const data = dataOf(engine);
                    const own = activeDrag && activeDrag.engine === engine ? activeDrag : null;
                    activeDrag = null;
                    const event: DataGridRowDragEndEvent = {
                        dropEffect,
                        keys: keys.map(normalizeKey),
                        originalEvent,
                        rows: own && own.keys.length === keys.length ? [...own.rows] : slots.map((slot) => data[slot]),
                        value: data.filter((_, i) => !set.has(i))
                    };
                    engine.events.emit('rowDragEnd', event);
                    return event;
                },
                dragKeys,
                enabled: true,
                getAcceptDrop: () => accept,
                setAcceptDrop(next) {
                    accept = next === true;
                }
            };
            return api;
        },
        { interactsWith: ['selection', 'sort', 'filter', 'pagination', 'frozen'], modes: ['client', 'server', 'infinite'] }
    );
}

/**
 * Moves one row of the grid before or after another, as a drag of its handle does. Emits `rowReorder` with the data and returns whether it
 * did: it needs `reorderableRows`, a view that is the data in its order, and two rows of the data.
 */
export function reorderRow(engine: DataGridEngine, key: DataGridKey, targetKey: DataGridKey, position: 'before' | 'after', originalEvent: Event): boolean {
    if (!engine.options.reorderableRows) return false;
    const block = engine.getRowReorderBlock();
    if (block !== null) {
        const text = engine.localeText();
        engine.announce(fillText(text.reorderUnavailable, { reason: text.reorderBlocked[block] ?? block }));
        return false;
    }
    const from = engine.rowOfKey(key);
    const to = engine.rowOfKey(targetKey);
    if (from < 0 || to < 0 || from === to) return false;
    const index = position === 'before' ? to : to + 1;
    const value = moveSlots(dataOf(engine), [from], index);
    const dropIndex = index > from ? index - 1 : index;
    if (dropIndex === from) return false;
    const event: DataGridRowReorderEvent = { dragIndex: from, dropIndex, key: normalizeKey(key), originalEvent, value };
    engine.events.emit('rowReorder', event);
    engine.announce(fillText(engine.localeText().rowMoved, { from: from + 1, to: dropIndex + 1 }));
    return true;
}
