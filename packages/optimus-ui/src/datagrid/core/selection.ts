/**
 * Selection: single and multiple row selection, checkbox select all, cell and range selection, column selection, the clicks and keys that
 * drive them, and the shapes of the selection value. `selectionPlugin()` is built in.
 *
 * The selection holds row keys, never positions. `all: true` means every row is selected except the keys it lists.
 */
import type {
    DataGridCellRange,
    DataGridKey,
    DataGridPlugin,
    DataGridSelectedRow,
    DataGridSelection,
    DataGridSelectionApi,
    DataGridSelectionDelta,
    DataGridSelectionModifiers,
    DataGridSelectionOptions,
    DataGridRowSelectable,
    RowIndex
} from '@openng/optimus-ui/types/datagrid';
import type { DataGridEngine } from './engine';
import { isDataRowId } from './row-structure';
import { defineDataGridPlugin, withPluginOptions } from './plugin';
import { normalizeKey, sameKey } from './rows';
import { sameSet } from './util';

/** The selection with no rows and no cell ranges. */
export const EMPTY_SELECTION: DataGridSelection = Object.freeze({ all: false, keys: new Set<DataGridKey>(), ranges: Object.freeze([]) as readonly DataGridCellRange[] });

/** Makes a selection value, copying the keys into a new set. */
export function createSelection(parts: { all?: boolean; keys?: Iterable<DataGridKey>; ranges?: readonly DataGridCellRange[] } = {}): DataGridSelection {
    return { all: parts.all === true, keys: new Set([...(parts.keys ?? [])].map(normalizeKey)), ranges: parts.ranges ?? [] };
}

/** Whether a key is selected by the value: in `keys` when `all` is false, out of `keys` when it is true. */
export function isKeySelected(selection: DataGridSelection, key: DataGridKey): boolean {
    const listed = selection.keys.has(normalizeKey(key));
    return selection.all ? !listed : listed;
}

/** Whether two selections hold the same rows and ranges. */
export function sameSelection(a: DataGridSelection, b: DataGridSelection): boolean {
    if (a === b) return true;
    return a.all === b.all && sameSet(a.keys, b.keys) && sameRanges(a.ranges, b.ranges);
}

function sameRanges(a: readonly DataGridCellRange[], b: readonly DataGridCellRange[]): boolean {
    if (a.length !== b.length) return false;
    return a.every((range, i) => {
        const other = b[i] as DataGridCellRange;
        return (
            range.start.field === other.start.field &&
            range.end.field === other.end.field &&
            sameKey(range.start.rowKey, other.start.rowKey) &&
            sameKey(range.end.rowKey, other.end.rowKey) &&
            range.start.pinned === other.start.pinned &&
            range.end.pinned === other.end.pinned
        );
    });
}

/** How many rows a selection holds out of `rowCount` data rows, counting a select all with exceptions too. */
export function selectedCount(selection: DataGridSelection, rowCount: number): number {
    return selection.all ? Math.max(0, rowCount - selection.keys.size) : selection.keys.size;
}

/** The rows that went in and out of the selection between two values, by key. With `all` set, `selected` and `unselected` list the exceptions. */
export function selectionDelta(before: DataGridSelection, after: DataGridSelection): DataGridSelectionDelta {
    const selected: DataGridKey[] = [];
    const unselected: DataGridKey[] = [];
    if (!before.all && !after.all) {
        for (const key of after.keys) if (!before.keys.has(key)) selected.push(key);
        for (const key of before.keys) if (!after.keys.has(key)) unselected.push(key);
        return { all: false, selected, unselected };
    }
    if (before.all && after.all) {
        // Exceptions are the rows left out: one that left the list is selected now, one that joined it is cleared.
        for (const key of before.keys) if (!after.keys.has(key)) selected.push(key);
        for (const key of after.keys) if (!before.keys.has(key)) unselected.push(key);
        return { all: false, selected, unselected };
    }
    if (after.all) return { all: 'selected', selected: [], unselected: [...after.keys] };
    return { all: 'cleared', selected: [...after.keys], unselected: [] };
}

/** Whether a cell lies inside a resolved range. */
export interface DataGridResolvedRange {
    readonly colEnd: number;
    readonly colStart: number;
    readonly rowEnd: number;
    readonly rowStart: number;
    readonly source: DataGridCellRange;
}

/**
 * Resolves cell ranges to positions of the view: rows by the place of their key, columns by the visible order. A range whose start or end row
 * is not in the view, or whose columns are all hidden, is let go. A range clipped by hidden columns keeps the visible ones between.
 */
export function resolveRanges(engine: DataGridEngine, ranges: readonly DataGridCellRange[]): DataGridResolvedRange[] {
    const visible = engine.columns.visible();
    const order = new Map(engine.columns.fields().map((field, index) => [field, index] as const));
    const out: DataGridResolvedRange[] = [];
    for (const range of ranges) {
        const r1 = engine.getViewIndexOfKey(range.start.rowKey);
        const r2 = engine.getViewIndexOfKey(range.end.rowKey);
        const a = order.get(range.start.field);
        const b = order.get(range.end.field);
        if (r1 < 0 || r2 < 0 || a === undefined || b === undefined) continue;
        const lo = Math.min(a, b);
        const hi = Math.max(a, b);
        const cols = visible.map((field, index) => ({ index, at: order.get(field) as number })).filter((c) => c.at >= lo && c.at <= hi);
        if (cols.length === 0) continue;
        out.push({
            colEnd: Math.max(...cols.map((c) => c.index)),
            colStart: Math.min(...cols.map((c) => c.index)),
            rowEnd: Math.max(r1, r2),
            rowStart: Math.min(r1, r2),
            source: range
        });
    }
    return out;
}

/** The options of the built in plugin. */
export type { DataGridSelectionOptions };

/** The built in selection plugin. `selectionPlugin({ groupSelectsChildren })` later in the list replaces it. */
export function selectionPlugin(options?: DataGridSelectionOptions): DataGridPlugin<DataGridSelectionOptions, DataGridSelectionApi> {
    const plugin = defineDataGridPlugin<DataGridSelectionOptions, DataGridSelectionApi, DataGridSelectionApi>(
        'selection',
        (context) => {
            const engine = context.engine as DataGridEngine;
            const state = context.defineState({ selection: EMPTY_SELECTION as DataGridSelection }, { affectsRows: false, core: true });
            let rule: DataGridRowSelectable | undefined = engine.options.rowSelectable;

            const emit = (before: DataGridSelection, after: DataGridSelection): void => {
                if (sameSelection(before, after)) return;
                engine.events.emit('selectionChange', after);
            };
            const write = (next: DataGridSelection): void => {
                const before = state.selection;
                if (sameSelection(before, next)) return;
                state.selection = next;
                emit(before, next);
            };
            const selectable = (key: DataGridKey): boolean => {
                if (!rule) return true;
                const slot = engine.rowOfKey(key);
                if (slot < 0) return true;
                return rule({ data: engine.getItemOfRow(slot), index: slot });
            };
            /** The rows `selectAll` and the header checkbox cover: the page, or the rows the filters keep. */
            const scopeRows = (): RowIndex => {
                if (engine.options.selectionPageOnly && engine.use('pagination')?.getState().paginator) return engine.getRowIndex();
                const filtered = engine.use('filter')?.getFilteredRows();
                return filtered ?? engine.getSourceRows();
            };
            const scopeKeys = (): DataGridKey[] => {
                const rows = scopeRows();
                const keys: DataGridKey[] = [];
                for (let i = 0; i < rows.length; i++) {
                    const slot = rows.order[i] as number;
                    if (!isDataRowId(slot)) continue;
                    const key = engine.getSource().getKey(slot);
                    if (selectable(key)) keys.push(key);
                }
                return keys;
            };

            /** Whether a group header selects the data rows below it: the option, a group plugin and rows on the client. */
            const groupsOn = (): boolean => context.options?.groupSelectsChildren === true && engine.getDataMode() === 'client' && engine.use('group') !== undefined && engine.use('pivot')?.isActive() !== true;
            const groupKeys = (viewIndex: number): DataGridKey[] => (groupsOn() ? (engine.use('group')?.keysOf(viewIndex) ?? []).filter(selectable) : []);
            const groupState = (viewIndex: number): 'none' | 'some' | 'all' => {
                const keys = groupKeys(viewIndex);
                if (keys.length === 0 || engine.getRowKind(viewIndex) !== 'group' || engine.use('group')?.isFooter(viewIndex)) return 'none';
                let count = 0;
                for (const key of keys) if (isKeySelected(state.selection, key)) count++;
                return count === 0 ? 'none' : count === keys.length ? 'all' : 'some';
            };

            const api: DataGridSelectionApi = {
                clearSelection: () => context.self.setSelection(EMPTY_SELECTION),
                getCount() {
                    const selection = state.selection;
                    const total = engine.getSource().rowCount;
                    if (!selection.all) {
                        let count = 0;
                        for (const key of selection.keys) if (engine.rowOfKey(key) >= 0) count++;
                        return count;
                    }
                    let excluded = 0;
                    for (const key of selection.keys) if (engine.rowOfKey(key) >= 0) excluded++;
                    return Math.max(0, total - excluded);
                },
                getGroupState: groupState,
                getSelection: () => state.selection,
                getState() {
                    if (engine.getDataMode() !== 'client') {
                        const picked = state.selection;
                        return picked.all ? (picked.keys.size === 0 ? 'all' : 'some') : picked.keys.size > 0 ? 'some' : 'none';
                    }
                    const keys = scopeKeys();
                    if (keys.length === 0) return 'none';
                    const selection = state.selection;
                    let count = 0;
                    for (const key of keys) if (isKeySelected(selection, key)) count++;
                    return count === 0 ? 'none' : count === keys.length ? 'all' : 'some';
                },
                isSelectable: (key) => selectable(key),
                isSelected: (key) => isKeySelected(state.selection, key),
                selectAll() {
                    const current = state.selection;
                    const pageOnly = engine.options.selectionPageOnly && engine.use('pagination')?.getState().paginator;
                    // Server and infinite data hold only some rows: select all is `{ all: true }`, whatever the filters are.
                    if (engine.getDataMode() !== 'client' && !rule) {
                        write({ all: true, keys: new Set(), ranges: [] });
                        return;
                    }
                    if (!pageOnly && !rule && !engine.use('filter')?.isFiltered()) {
                        write({ all: true, keys: new Set(), ranges: [] });
                        return;
                    }
                    const keys = scopeKeys();
                    if (current.all) {
                        const kept = new Set(current.keys);
                        for (const key of keys) kept.delete(key);
                        write({ all: true, keys: kept, ranges: current.ranges });
                        return;
                    }
                    const next = new Set(current.keys);
                    for (const key of keys) next.add(key);
                    write({ all: false, keys: next, ranges: pageOnly ? current.ranges : [] });
                },
                selectGroup(viewIndex, selected) {
                    const keys = groupKeys(viewIndex);
                    if (keys.length === 0 || engine.use('group')?.isFooter(viewIndex)) return false;
                    const before = state.selection;
                    api.selectKeys(keys, selected);
                    return !sameSelection(before, state.selection);
                },
                selectKeys(keys, selected) {
                    const current = state.selection;
                    const next = new Set(current.keys);
                    for (const raw of keys) {
                        const key = normalizeKey(raw);
                        if (selected && !selectable(key)) continue;
                        if (selected === !current.all) next.add(key);
                        else next.delete(key);
                    }
                    write({ all: current.all, keys: next, ranges: current.ranges });
                },
                selectOnly(key) {
                    if (!selectable(key)) return;
                    write({ all: false, keys: new Set([normalizeKey(key)]), ranges: [] });
                },
                selectsGroups: groupsOn,
                setRanges(ranges) {
                    const current = state.selection;
                    write({ all: current.all, keys: current.keys, ranges: [...ranges] });
                },
                setRowSelectable(next) {
                    rule = next;
                },
                setSelection(selection) {
                    write({ all: selection.all === true, keys: new Set([...selection.keys].map(normalizeKey)), ranges: [...(selection.ranges ?? [])] });
                },
                toggle(key, mode) {
                    const normalized = normalizeKey(key);
                    const current = state.selection;
                    const selected = isKeySelected(current, normalized);
                    if (!selected && !selectable(normalized)) return;
                    if (mode === 'single') {
                        write(selected ? { all: false, keys: new Set(), ranges: [] } : { all: false, keys: new Set([normalized]), ranges: [] });
                        return;
                    }
                    const next = new Set(current.keys);
                    if (next.has(normalized)) next.delete(normalized);
                    else next.add(normalized);
                    write({ all: current.all, keys: next, ranges: current.ranges });
                },
                toggleGroup: (viewIndex) => api.selectGroup(viewIndex, groupState(viewIndex) !== 'all')
            };

            // Rows that leave the data leave the selection; rows that arrive after a select all join its exceptions, so they are not selected.
            const stop = engine.onRowsChanged(({ added, removed }) => {
                const current = state.selection;
                const next = new Set(current.keys);
                let changed = false;
                for (const key of removed) if (next.delete(key)) changed = true;
                if (current.all) {
                    for (const key of added) {
                        if (!next.has(key)) {
                            next.add(key);
                            changed = true;
                        }
                    }
                }
                if (changed) write({ all: current.all, keys: next, ranges: current.ranges });
            });
            context.onUnmounted(stop);
            return api;
        },
        { contributes: { stateKeys: ['selection'] }, modes: ['client', 'server', 'infinite'] }
    );
    return options ? withPluginOptions(plugin, options) : plugin;
}

/** Reads the rows a selection holds with their row objects, one at a time. After a select all it yields every row but the exceptions. */
export function* selectedRows<T = unknown>(engine: DataGridEngine): Generator<DataGridSelectedRow<T>, void, undefined> {
    const selection = engine.getSelection();
    const source = engine.getSource();
    if (!selection.all) {
        // Data order, so the result does not depend on the order the keys were selected in.
        const slots: number[] = [];
        for (const key of selection.keys) {
            const slot = engine.rowOfKey(key);
            if (slot >= 0) slots.push(slot);
        }
        slots.sort((a, b) => a - b);
        for (const slot of slots) yield { item: source.getItem(slot) as T | undefined, key: source.getKey(slot) };
        return;
    }
    for (let slot = 0; slot < source.rowCount; slot++) {
        const key = source.getKey(slot);
        if (selection.keys.has(normalizeKey(key))) continue;
        yield { item: source.getItem(slot) as T | undefined, key };
    }
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Clicks and keys                                                                                                                      */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** The view rows between two keys, inclusive, as keys of the rows that can be selected. */
function keysBetween(engine: DataGridEngine, a: DataGridKey, b: DataGridKey): DataGridKey[] {
    const from = engine.getViewIndexOfKey(a);
    const to = engine.getViewIndexOfKey(b);
    if (from < 0 || to < 0) return [];
    const keys: DataGridKey[] = [];
    for (let i = Math.min(from, to); i <= Math.max(from, to); i++) {
        if (engine.getRowKind(i) !== 'data') continue;
        const key = engine.getKey(i);
        if (engine.use('selection')?.isSelectable(key)) keys.push(key);
    }
    return keys;
}

function cellRange(rowA: DataGridKey, fieldA: string, rowB: DataGridKey, fieldB: string): DataGridCellRange {
    return { end: { field: fieldB, rowKey: rowB }, start: { field: fieldA, rowKey: rowA } };
}

/** What a click on a cell did to the selection. */
export interface DataGridClickResult {
    readonly changed: boolean;
    readonly type: 'row' | 'checkbox' | 'radio' | 'all';
}

/**
 * Applies a click on a row or cell to the selection by the rules of `selectionMode`, `selectionUnit` and `metaKeySelection`: a click toggles
 * a row, Shift selects the span from the last clicked row, Ctrl or Cmd adds or removes, a cell or range click selects cells. Returns whether
 * the selection changed.
 */
export function selectionClick(engine: DataGridEngine, key: DataGridKey, field: string | null, modifiers: DataGridSelectionModifiers = {}, type: 'row' | 'checkbox' | 'radio' = 'row'): boolean {
    const mode = engine.options.selectionMode;
    const api = engine.use('selection');
    if (!mode || !api) return false;
    // A group header, a footer or a detail panel is not a row of data: a click on it selects nothing.
    const at = engine.getViewIndexOfKey(key);
    if (at >= 0 && engine.getRowKind(at) !== 'data') return false;
    const unit = engine.options.selectionUnit;
    const before = api.getSelection();
    const additive = modifiers.ctrlKey === true || modifiers.metaKey === true;
    const anchor = engine.selectionAnchor;
    if (unit === 'row' || field === null) {
        if (mode === 'single') {
            if (modifiers.double && api.isSelected(key)) return false;
            api.toggle(key, 'single');
        } else if (modifiers.shiftKey && anchor) {
            const span = keysBetween(engine, anchor.key, key);
            if (additive) api.selectKeys(span, true);
            else api.setSelection({ all: false, keys: new Set(span.map(normalizeKey)), ranges: [] });
        } else if (engine.options.metaKeySelection) {
            if (additive) {
                if (!(modifiers.double && api.isSelected(key))) api.toggle(key, 'multiple');
            } else api.selectOnly(key);
        } else if (modifiers.double && api.isSelected(key)) return false;
        else api.toggle(key, 'multiple');
        if (!modifiers.shiftKey || !anchor) engine.selectionAnchor = { field: field ?? engine.columns.visible()[0] ?? '', key };
    } else {
        if (!api.isSelectable(key)) return false;
        const cell = cellRange(key, field, key, field);
        if (modifiers.shiftKey && anchor && mode === 'multiple') {
            const range = cellRange(anchor.key, anchor.field, key, field);
            api.setSelection({ all: false, keys: new Set(), ranges: additive ? [...before.ranges.slice(0, -1), range] : [range] });
        } else if (additive && mode === 'multiple') api.setSelection({ all: false, keys: new Set(), ranges: [...before.ranges, cell] });
        else api.setSelection({ all: false, keys: new Set(), ranges: [cell] });
        if (!modifiers.shiftKey || !anchor) engine.selectionAnchor = { field, key };
    }
    const after = api.getSelection();
    if (sameSelection(before, after)) return false;
    engine.notifySelectionByUser(type);
    return true;
}

/** Extends the last range to a cell, for a drag in `range` mode. */
export function extendRangeTo(engine: DataGridEngine, key: DataGridKey, field: string): boolean {
    const api = engine.use('selection');
    if (!api || engine.options.selectionUnit !== 'range' || !engine.options.selectionMode) return false;
    const before = api.getSelection();
    const last = before.ranges[before.ranges.length - 1];
    const anchor = engine.selectionAnchor;
    const start = last?.start ?? (anchor ? { field: anchor.field, rowKey: anchor.key } : { field, rowKey: key });
    const range = cellRange(start.rowKey, start.field, key, field);
    api.setSelection({ all: false, keys: new Set(), ranges: [...before.ranges.slice(0, Math.max(0, before.ranges.length - (last ? 1 : 0))), range] });
    engine.notifySelectionByUser('row');
    return !sameSelection(before, api.getSelection());
}

/**
 * Selects every data row of the given fields as cell ranges: adjacent columns make one range, columns that are apart make one each.
 * With `add` the ranges already selected stay. Returns false when it selects nothing.
 */
export function selectColumns(engine: DataGridEngine, fields: readonly string[], add = false): boolean {
    const api = engine.use('selection');
    if (!api) return false;
    const visible = engine.columns.visible();
    const wanted = fields.filter((field) => visible.includes(field)).sort((a, b) => visible.indexOf(a) - visible.indexOf(b));
    const rows = engine.getUnpagedRowIndex();
    let first: DataGridKey | undefined;
    let last: DataGridKey | undefined;
    for (let i = 0; i < rows.length; i++) {
        const slot = rows.order[i] as number;
        if (!isDataRowId(slot)) continue;
        const key = engine.getSource().getKey(slot);
        if (first === undefined) first = key;
        last = key;
    }
    if (wanted.length === 0 || first === undefined || last === undefined) return false;
    const groups: string[][] = [];
    for (const field of wanted) {
        const group = groups[groups.length - 1];
        if (group && visible.indexOf(field) === visible.indexOf(group[group.length - 1] as string) + 1) group.push(field);
        else groups.push([field]);
    }
    const ranges = groups.map((group) => cellRange(first as DataGridKey, group[0] as string, last as DataGridKey, group[group.length - 1] as string));
    const current = api.getSelection();
    api.setSelection({ all: false, keys: new Set(), ranges: add ? [...current.ranges, ...ranges] : ranges });
    return true;
}

/** The number of cells a selection of ranges covers, locked rows left out. Used for the "N selected" announcement of cells and ranges. */
export function countSelectedCells(engine: DataGridEngine, ranges: readonly DataGridCellRange[]): number {
    const seen = new Set<string>();
    const visible = engine.columns.visible();
    for (const range of resolveRanges(engine, ranges)) {
        for (let r = range.rowStart; r <= range.rowEnd; r++) {
            if (engine.getRowKind(r) !== 'data') continue;
            const key = engine.getKey(r);
            if (!engine.use('selection')?.isSelectable(key)) continue;
            for (let c = range.colStart; c <= range.colEnd; c++) seen.add(`${r}:${visible[c]}`);
        }
    }
    return seen.size;
}
