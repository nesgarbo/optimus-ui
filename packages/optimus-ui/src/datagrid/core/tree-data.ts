/**
 * Pure helpers of tree data: reading nested rows into a flat list, the children of every row, and `moveTreeRow`, which applies the move of a
 * node to the rows the application holds.
 */
import type { DataGridKey, DataGridRowMovePosition, DataGridTreeNode, DataGridTreeRowMove, DataGridTreeShape } from '@openng/optimus-ui/types/datagrid';
import { dataGridError } from './plugin';
import { normalizeKey } from './rows';
import { readPath } from './util';

/** Rows of a tree as a flat list with the slot of the parent of each, -1 for a root. */
export interface FlatTreeRows {
    readonly parents: Int32Array;
    readonly rows: unknown[];
}

/** The deepest level a row can show: a row holds its level in one byte. */
export const MAX_TREE_LEVEL = 255;

/**
 * Reads nested rows (`childrenKey`) or `{ key, data, children }` nodes (`nodes`) into a flat list, parents first. Throws a numbered DataGrid
 * error (5 or 6) when a row is its own ancestor.
 */
export function flattenTreeRows(input: readonly unknown[], options: { childrenKey: string; nodes: boolean }): FlatTreeRows {
    const rows: unknown[] = [];
    const parents: number[] = [];
    const { childrenKey, nodes } = options;
    const path = new Set<unknown>();
    const visit = (item: unknown, parentSlot: number, parentKey: DataGridKey | null, level: number): void => {
        const node = item as DataGridTreeNode & Record<string, unknown>;
        const identity: unknown = nodes ? node.key : item;
        if (path.has(identity))
            throw new Error(
                nodes
                    ? dataGridError(6, `DataGrid tree node "${String(node.key)}" is its own ancestor; tree data must not contain cycles.`)
                    : dataGridError(5, 'DataGrid tree data holds a row that is its own ancestor; tree data must not contain cycles.')
            );
        path.add(identity);
        const slot = rows.length;
        const kids = (nodes ? node.children : (item as Record<string, unknown>)?.[childrenKey]) as readonly unknown[] | undefined;
        const hasKids = Array.isArray(kids) && kids.length > 0;
        if (nodes) {
            const lazy = node.leaf === false && !hasKids;
            rows.push({
                ...node,
                ...(node.data as object | undefined),
                _treeHasChildren: hasKids || lazy,
                _treeLeaf: node.leaf === true || (!hasKids && !lazy),
                _treeLevel: Math.min(level, MAX_TREE_LEVEL),
                _treeParentKey: parentKey
            });
        } else rows.push(item);
        parents.push(parentSlot);
        if (hasKids) for (const child of kids as readonly unknown[]) visit(child, slot, nodes ? node.key : null, level + 1);
        path.delete(identity);
    };
    for (const item of input) visit(item, -1, null, 0);
    return { parents: Int32Array.from(parents), rows };
}

/** The children of every row, as lists in the order of `order`: `start[slot]` and `count[slot]` index `list`. */
export interface ChildrenTable {
    readonly count: Int32Array;
    readonly list: Int32Array;
    /** Rows with no parent, in the order of `order`. */
    readonly roots: Int32Array;
    readonly start: Int32Array;
}

/** Makes the children table of the rows listed in `order[0..length)` from the parent of each row. A parent that is not listed makes its child a root. */
export function buildChildren(parents: Int32Array, order: ArrayLike<number>, length: number, rowCount: number): ChildrenTable {
    const present = new Uint8Array(rowCount);
    for (let i = 0; i < length; i++) present[order[i] as number] = 1;
    const count = new Int32Array(rowCount);
    let roots = 0;
    for (let i = 0; i < length; i++) {
        const slot = order[i] as number;
        const p = parents[slot] ?? -1;
        if (p >= 0 && present[p]) count[p] = (count[p] as number) + 1;
        else roots++;
    }
    const start = new Int32Array(rowCount);
    let total = 0;
    for (let slot = 0; slot < rowCount; slot++) {
        start[slot] = total;
        total += count[slot] as number;
    }
    const list = new Int32Array(total);
    const fill = new Int32Array(rowCount);
    const rootList = new Int32Array(roots);
    let r = 0;
    for (let i = 0; i < length; i++) {
        const slot = order[i] as number;
        const p = parents[slot] ?? -1;
        if (p >= 0 && present[p]) {
            list[(start[p] as number) + (fill[p] as number)] = slot;
            fill[p] = (fill[p] as number) + 1;
        } else rootList[r++] = slot;
    }
    return { count, list, roots: rootList, start };
}

/** Whether the parents form a cycle among the rows. Returns the slot of a row that is its own ancestor, or -1. */
export function findParentCycle(parents: Int32Array): number {
    const state = new Uint8Array(parents.length);
    for (let slot = 0; slot < parents.length; slot++) {
        if (state[slot] === 2) continue;
        const trail: number[] = [];
        let at = slot;
        while (at >= 0 && state[at] !== 2) {
            if (state[at] === 1) {
                for (const t of trail) state[t] = 2;
                return at;
            }
            state[at] = 1;
            trail.push(at);
            at = parents[at] ?? -1;
        }
        for (const t of trail) state[t] = 2;
    }
    return -1;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* moveTreeRow                                                                                                                          */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

function keyOfRow(row: unknown, dataKey: string): DataGridKey | undefined {
    const key = readPath(row, dataKey);
    return typeof key === 'string' || typeof key === 'number' || typeof key === 'bigint' ? normalizeKey(key) : undefined;
}

function moveFlat<T>(rows: readonly T[], move: DataGridTreeRowMove, shape: { dataKey: string; parentKey: string }): T[] {
    const { dataKey, parentKey } = shape;
    const keys = [...new Set((move.keys && move.keys.length > 0 ? move.keys : [move.key]).map(normalizeKey))];
    const target = normalizeKey(move.targetKey);
    const byKey = new Map<DataGridKey, T>();
    for (const row of rows) {
        const key = keyOfRow(row, dataKey);
        if (key !== undefined) byKey.set(key, row);
    }
    if (!byKey.has(target) || keys.some((key) => !byKey.has(key))) return [...rows];
    const parentOf = (key: DataGridKey): DataGridKey | null => {
        const parent = readPath(byKey.get(key), parentKey);
        return typeof parent === 'string' || typeof parent === 'number' || typeof parent === 'bigint' ? normalizeKey(parent) : null;
    };
    const moving = new Set(keys);
    // The target may not be a moving row or below one.
    for (let at: DataGridKey | null = target, guard = 0; at !== null && guard <= rows.length; at = parentOf(at), guard++) if (moving.has(at)) return [...rows];
    // Rows whose parent moves too travel inside their block: only the tops of the blocks change parent.
    const tops = keys.filter((key) => {
        for (let at = parentOf(key), guard = 0; at !== null && guard <= rows.length; at = parentOf(at), guard++) if (moving.has(at)) return false;
        return true;
    });
    const newParent = move.position === 'inside' ? target : parentOf(target);
    const moved = tops.map((key) => {
        const row = byKey.get(key) as T;
        return { ...(row as object), [parentKey]: newParent } as T;
    });
    const movedKeys = new Set(tops);
    const rest = rows.filter((row) => {
        const key = keyOfRow(row, dataKey);
        return key === undefined || !movedKeys.has(key);
    });
    const indexOf = (key: DataGridKey): number => rest.findIndex((row) => keyOfRow(row, dataKey) === key);
    let at: number;
    if (move.position === 'before') at = indexOf(target);
    else if (move.position === 'after') at = indexOf(target) + 1;
    else {
        at = indexOf(target) + 1;
        for (let i = rest.length - 1; i >= 0; i--) {
            const parent = readPath(rest[i], parentKey);
            if ((typeof parent === 'string' || typeof parent === 'number' || typeof parent === 'bigint') && normalizeKey(parent) === target) {
                at = i + 1;
                break;
            }
        }
    }
    return [...rest.slice(0, at), ...moved, ...rest.slice(at)];
}

function moveNested<T>(rows: readonly T[], move: DataGridTreeRowMove, shape: { childrenKey: string; dataKey: string }): T[] {
    const { childrenKey, dataKey } = shape;
    const keys = [...new Set((move.keys && move.keys.length > 0 ? move.keys : [move.key]).map(normalizeKey))];
    const target = normalizeKey(move.targetKey);
    const found = new Map<DataGridKey, unknown>();
    let targetInside = false;
    const collect = (list: readonly unknown[], inside: boolean): void => {
        for (const row of list) {
            const key = keyOfRow(row, dataKey);
            const moving = key !== undefined && keys.includes(key);
            if (key !== undefined) found.set(key, row);
            if (inside && key === target) targetInside = true;
            const kids = (row as Record<string, unknown>)?.[childrenKey];
            if (Array.isArray(kids)) collect(kids, inside || moving);
        }
    };
    collect(rows, false);
    if (targetInside || !found.has(target) || keys.some((key) => !found.has(key))) return [...rows];
    // Only the tops of the blocks move; a row below another moving row travels with it.
    const below = new Set<DataGridKey>();
    for (const key of keys) {
        const stack = [found.get(key)];
        while (stack.length) {
            const kids = (stack.pop() as Record<string, unknown> | undefined)?.[childrenKey];
            if (!Array.isArray(kids)) continue;
            for (const kid of kids) {
                const k = keyOfRow(kid, dataKey);
                if (k !== undefined) below.add(k);
                stack.push(kid);
            }
        }
    }
    const topKeys = keys.filter((key) => !below.has(key));
    const moved = topKeys.map((key) => found.get(key) as T);
    const movedSet = new Set(topKeys);
    const without = (list: readonly T[]): T[] => {
        const out: T[] = [];
        for (const row of list) {
            const key = keyOfRow(row, dataKey);
            if (key !== undefined && movedSet.has(key)) continue;
            const kids = (row as Record<string, unknown>)?.[childrenKey];
            if (Array.isArray(kids)) {
                const next = without(kids as T[]);
                out.push(next.length === kids.length ? row : ({ ...(row as object), [childrenKey]: next } as T));
            } else out.push(row);
        }
        return out;
    };
    const insert = (list: readonly T[]): T[] => {
        const out: T[] = [];
        for (const row of list) {
            const key = keyOfRow(row, dataKey);
            const kids = (row as Record<string, unknown>)?.[childrenKey];
            if (key === target && move.position === 'before') out.push(...moved);
            if (key === target && move.position === 'inside') {
                const existing = Array.isArray(kids) ? (kids as T[]) : [];
                out.push({ ...(row as object), [childrenKey]: [...existing, ...moved] } as T);
            } else if (Array.isArray(kids)) {
                const next = insert(kids as T[]);
                out.push(next === kids || next.every((child, i) => child === kids[i]) ? row : ({ ...(row as object), [childrenKey]: next } as T));
            } else out.push(row);
            if (key === target && move.position === 'after') out.push(...moved);
        }
        return out;
    };
    return insert(without(rows));
}

/**
 * The rows with the node of a move put where it asked: before or after the target as its sibling, or into it as its last child. Rows with a
 * parent key (`{ dataKey, parentKey }`) come back as a flat list, rows with children (`{ dataKey, childrenKey }`) nested. Rows it does not
 * change keep their identity. A move onto the node itself or one of its descendants changes nothing.
 */
export function moveTreeRow<T>(rows: readonly T[], move: DataGridTreeRowMove, shape: DataGridTreeShape): T[] {
    return 'parentKey' in shape ? moveFlat(rows, move, shape) : moveNested(rows, move, shape);
}

/** The label of a move for the announcement: before, after or inside. */
export function movePositionText(position: DataGridRowMovePosition): 'rowMovedBefore' | 'rowMovedAfter' | 'rowMovedInside' {
    return position === 'before' ? 'rowMovedBefore' : position === 'after' ? 'rowMovedAfter' : 'rowMovedInside';
}
