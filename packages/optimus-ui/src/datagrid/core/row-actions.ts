/**
 * What the root's row methods do (`toggleRow`, `setRowExpanded`, `expandAllRows`, `groupInfo`, `moveRow`...) and the keys of rows that open and
 * close. The engine's methods of the same names call these, so the Angular layer only forwards. Every function works with the plugin that
 * owns the row (group, tree, pivot, detail) and answers its empty result when the plugin is missing.
 */
import type { DataGridGroupInfo, DataGridKey, DataGridKeyInput, DataGridKeyResult, DataGridRowReorderBlock, DataGridRowReorderEvent } from '@openng/optimus-ui/types/datagrid';
import type { DataGridEngine } from './engine';
import { countText } from './text';
import { fillText } from './util';

/** Which structure a row toggle asks for. */
export type DataGridRowToggleTarget = 'detail' | 'node';

/** The text a row is announced by: the label of a group, else the first column of the row. */
export function rowLabel(engine: DataGridEngine, viewIndex: number): string {
    const kind = engine.getRowKind(viewIndex);
    if (kind === 'group') {
        const info = engine.groupInfo(viewIndex);
        if (info) return engine.formatValue(info.field, info.value, 'label') || info.key;
        return String(engine.getKey(viewIndex));
    }
    const field = engine.columns.visible()[0];
    return field === undefined ? String(engine.getKey(viewIndex)) : engine.getFormatted(viewIndex, field);
}

function announceToggle(engine: DataGridEngine, viewIndex: number, expanded: boolean): void {
    const text = engine.localeText();
    const value = rowLabel(engine, viewIndex);
    // An open group says how many rows it holds.
    const info = expanded && engine.getRowKind(viewIndex) === 'group' ? engine.groupInfo(viewIndex) : null;
    if (info) {
        engine.announce(countText(text.groupExpanded, info.count, engine.getLocale(), { value }));
        return;
    }
    engine.announce(fillText(expanded ? text.rowExpanded : text.rowCollapsed, { value }));
}

/** The plugin that opens and closes the row at a view index, for a target (`node` first when the row has both). */
function ownerOf(engine: DataGridEngine, viewIndex: number, target?: DataGridRowToggleTarget): 'group' | 'pivot' | 'tree' | 'detail' | null {
    const kind = engine.getRowKind(viewIndex);
    if (kind === 'group') return engine.use('pivot')?.isActive() ? 'pivot' : engine.use('group') ? 'group' : null;
    if (kind !== 'data') return null;
    if (target === 'detail') return engine.use('detail') ? 'detail' : null;
    const tree = engine.use('tree');
    if (target === 'node' || (target === undefined && tree)) {
        if (tree && tree.describe(viewIndex) && (tree.describe(viewIndex)?.childCount ?? 0) + (tree.describe(viewIndex)?.lazy ? 1 : 0) > 0) return 'tree';
        if (target === 'node') return null;
    }
    return engine.use('detail') ? 'detail' : null;
}

/** Opens or closes the group, tree node or detail panel of the row at a view index. Returns whether something changed. */
export function setRowExpanded(engine: DataGridEngine, viewIndex: number, expanded: boolean, target?: DataGridRowToggleTarget, announce = false): boolean {
    const owner = ownerOf(engine, viewIndex, target);
    let changed = false;
    if (owner === 'group') changed = engine.use('group')?.setExpanded(viewIndex, expanded) ?? false;
    else if (owner === 'pivot') changed = engine.use('pivot')?.setExpanded(viewIndex, expanded) ?? false;
    else if (owner === 'tree') changed = engine.use('tree')?.setExpanded(viewIndex, expanded) ?? false;
    else if (owner === 'detail') changed = engine.use('detail')?.setOpen(viewIndex, expanded) ?? false;
    if (changed && announce) announceToggle(engine, viewIndex, expanded);
    return changed;
}

/** Opens a closed row and closes an open one. */
export function toggleRow(engine: DataGridEngine, viewIndex: number, target?: DataGridRowToggleTarget, announce = false): boolean {
    const owner = ownerOf(engine, viewIndex, target);
    if (owner === null) return false;
    const structure = engine.getRowStructure(viewIndex);
    let open: boolean;
    if (owner === 'detail') open = engine.use('detail')?.isOpen(engine.getKey(viewIndex)) ?? false;
    else open = structure?.expanded === true;
    return setRowExpanded(engine, viewIndex, !open, owner === 'detail' ? 'detail' : target, announce);
}

/** Opens every group, every node of a tree, or every group of the pivot. */
export function expandAllRows(engine: DataGridEngine): void {
    if (engine.use('pivot')?.isActive()) engine.use('pivot')?.expandAll();
    else {
        engine.use('group')?.expandAll();
        engine.use('tree')?.expandAll();
    }
}

/** Closes every group, every node of a tree, or every group of the pivot. */
export function collapseAllRows(engine: DataGridEngine): void {
    if (engine.use('pivot')?.isActive()) engine.use('pivot')?.collapseAll();
    else {
        engine.use('group')?.collapseAll();
        engine.use('tree')?.collapseAll();
    }
}

/** Opens every ancestor of a node, or of every node of a list. */
export function expandTo(engine: DataGridEngine, key: DataGridKey | readonly DataGridKey[]): boolean {
    const tree = engine.use('tree');
    if (tree) return tree.expandTo(key);
    const group = engine.use('group');
    if (group) {
        const list = Array.isArray(key) ? (key as readonly DataGridKey[]) : [key as DataGridKey];
        let found = false;
        for (const k of list) if (group.expandTo(k)) found = true;
        return found;
    }
    engine.warnMissingPlugin('tree', 'treePlugin', 'expandTo');
    return false;
}

/** Whether the group or tree node at a view index is open, null for a row that has no children. */
export function nodeExpanded(engine: DataGridEngine, viewIndex: number): boolean | null {
    const structure = engine.getRowStructure(viewIndex);
    return structure && (structure.kind === 'group' || structure.kind === 'data') ? structure.expanded : null;
}

/** The group the row at a view index heads, null for a row that is no group. */
export function groupInfo(engine: DataGridEngine, viewIndex: number): DataGridGroupInfo | null {
    const pivot = engine.use('pivot');
    if (pivot?.isActive()) return pivot.describe(viewIndex);
    return engine.use('group')?.describe(viewIndex) ?? null;
}

/** The aggregates of the group row (or tree parent) at a view index, by field. */
export function groupAggregates(engine: DataGridEngine, viewIndex: number): Readonly<Record<string, unknown>> {
    const pivot = engine.use('pivot');
    if (pivot?.isActive()) return pivot.aggregates(viewIndex);
    const group = engine.use('group');
    if (group && engine.getRowKind(viewIndex) === 'group') return group.isFooter(viewIndex) ? group.footerAggregates(viewIndex) : group.aggregates(viewIndex);
    const tree = engine.use('tree');
    const structure = engine.getRowIndex().structure;
    if (tree && structure?.rollsUp && engine.getRowKind(viewIndex) === 'data') {
        const out: Record<string, unknown> = {};
        for (const field of engine.columns.visible()) {
            const value = structure.aggregateAt(viewIndex, field);
            if (value !== undefined) out[field] = value;
        }
        return out;
    }
    return {};
}

/** Groups the rows by the fields. Needs `groupPlugin()`. */
export function setGroupBy(engine: DataGridEngine, fields: readonly string[]): boolean {
    const group = engine.use('group');
    if (!group) {
        engine.warnMissingPlugin('group', 'groupPlugin', 'setGroupBy');
        return false;
    }
    if (group.isPaused()) return false;
    group.setGroupBy(fields);
    return true;
}

/** The names of the aggregations a pivot value can take. */
export function pivotAggregations(engine: DataGridEngine): readonly string[] {
    const pivot = engine.use('pivot');
    if (!pivot) {
        engine.warnMissingPlugin('pivot', 'pivotPlugin', 'pivotAggregations');
        return [];
    }
    return pivot.aggregationNames();
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Moving rows                                                                                                                          */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** Why the rows cannot be reordered now, or null: the view must be the data in its order. */
export function rowReorderBlock(engine: DataGridEngine): DataGridRowReorderBlock | null {
    if (engine.getDataMode() !== 'client') return 'server';
    if (engine.getSort().some((item) => item.order !== 0)) return 'sorted';
    if (engine.use('filter')?.isFiltered()) return 'filtered';
    const group = engine.use('group');
    if ((group && !group.isPaused() && group.getGroupBy().length > 0) || engine.use('pivot')?.isActive()) return 'grouped';
    if (engine.use('pagination')?.getState().paginator) return 'paged';
    if (engine.frozenRowCount() > 0 || engine.frozenBottomRowCount() > 0) return 'frozen';
    return null;
}

/** Moves the row at a view index one place up (-1) or down (1). A tree moves the node as a sibling instead. Returns false when it cannot. */
export function moveRow(engine: DataGridEngine, viewIndex: number, direction: 1 | -1, originalEvent: Event): boolean {
    if (!engine.options.reorderableRows) return false;
    const tree = engine.use('tree');
    if (tree) return tree.move(viewIndex, direction === -1 ? 'up' : 'down', originalEvent);
    const text = engine.localeText();
    const block = rowReorderBlock(engine);
    if (block !== null || engine.getRowKind(viewIndex) !== 'data') {
        if (block !== null) engine.announce(fillText(text.reorderUnavailable, { reason: text.reorderBlocked[block] ?? block }));
        return false;
    }
    const index = engine.getRowIndex();
    const slot = engine.getSourceRow(viewIndex);
    // The row it passes: the next data row of the view in that direction (a detail panel in between does not count).
    let at = viewIndex + direction;
    while (at >= 0 && at < index.length && engine.getRowKind(at) !== 'data') at += direction;
    if (at < 0 || at >= index.length || slot < 0) return false;
    const other = engine.getSourceRow(at);
    const rows = Array.from({ length: engine.getSource().rowCount }, (_, i) => engine.getItemOfRow(i));
    const [moved] = rows.splice(slot, 1);
    rows.splice(other, 0, moved);
    const event: DataGridRowReorderEvent = { dragIndex: slot, dropIndex: other, key: engine.getKey(viewIndex), originalEvent, value: rows };
    engine.events.emit('rowReorder', event);
    engine.announce(fillText(text.rowMoved, { from: slot + 1, to: other + 1 }));
    return true;
}

/** Moves the tree node at a view index. Needs `treePlugin()`. */
export function moveNode(engine: DataGridEngine, viewIndex: number, direction: 'in' | 'up' | 'down' | 'out', originalEvent: Event): boolean {
    const tree = engine.use('tree');
    if (!tree) {
        engine.warnMissingPlugin('tree', 'treePlugin', 'moveNode');
        return false;
    }
    return tree.move(viewIndex, direction, originalEvent);
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Keys                                                                                                                                 */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/**
 * The keys of rows that open and close: Alt with Right or Left on any cell, Right and Left on the first cell (the arrows swap in a right to
 * left grid), Enter and Space on a group row, and Left on a detail panel back to its row. Returns null when the key is not one of them.
 */
export function handleRowStructureKey(engine: DataGridEngine, input: DataGridKeyInput, position: { readonly col: number; readonly row: number }): DataGridKeyResult | null {
    const row = position.row;
    if (row < 0 || row >= engine.getRowCount()) return null;
    const kind = engine.getRowKind(row);
    const rtl = engine.options.rtl;
    const opening = input.key === (rtl ? 'ArrowLeft' : 'ArrowRight');
    const closing = input.key === (rtl ? 'ArrowRight' : 'ArrowLeft');
    const mod = input.ctrlKey || input.metaKey;
    if (kind === 'detail') {
        if (closing && !input.altKey && !mod && !input.shiftKey) return { handled: true, moved: engine.moveActiveCell(-1, 0) };
        return null;
    }
    if (kind === 'loading') return null;
    const structure = engine.getRowStructure(row);
    const expandable = structure !== null && structure.expanded !== null;
    if (input.altKey && !mod && (opening || closing)) {
        if (kind === 'data' && !expandable && !engine.use('detail')) return null;
        setRowExpanded(engine, row, opening, undefined, true);
        return { handled: true };
    }
    if (input.altKey || mod || input.shiftKey) return null;
    if (kind === 'group' && (input.key === 'Enter' || input.key === ' ')) {
        const footer = engine.use('group')?.isFooter(row) === true;
        if (footer) return { handled: true };
        if (input.key === ' ') {
            const selection = engine.use('selection');
            if (selection?.selectsGroups()) {
                selection.toggleGroup(row);
                engine.notifySelectionByUser('checkbox');
                return { handled: true, selectionChanged: true };
            }
            if (engine.options.selectionMode) return { handled: true };
        }
        toggleRow(engine, row, undefined, true);
        return { handled: true };
    }
    if (position.col === 0 && expandable && (opening || closing)) {
        if (opening) {
            if (structure?.expanded === false) setRowExpanded(engine, row, true, undefined, true);
            else return null;
            return { handled: true };
        }
        if (structure?.expanded === true) {
            setRowExpanded(engine, row, false, undefined, true);
            return { handled: true };
        }
        const parent = engine.getParentRow(row);
        if (parent >= 0) return { handled: true, moved: engine.moveActiveCell(parent - row, 0) };
        return null;
    }
    if (position.col === 0 && !expandable && closing && structure && structure.level > 1) {
        const parent = engine.getParentRow(row);
        if (parent >= 0) return { handled: true, moved: engine.moveActiveCell(parent - row, 0) };
    }
    return null;
}
