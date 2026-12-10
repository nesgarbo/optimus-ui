/**
 * The groups of a list of rows: the tree the group plugin and the pivot plugin lay out. Pure: it reads values through a callback and knows
 * nothing of the engine.
 */
import type { DataGridAggregateContext, DataGridAggregation, DataGridAggregateReducer } from '@openng/optimus-ui/types/datagrid';
import { reduceAggregation } from './aggregate';
import { groupKey, groupValueText } from './row-structure';

/** A group of rows that share the values of the fields above it and its own. */
export interface GroupNode {
    /** Aggregates of the group by field, kept until the groups are made again. */
    aggregates: Map<string, unknown> | null;
    /** The groups below, or null at the last level. */
    children: GroupNode[] | null;
    /** The number of rows below, when the server counted them (`rows` holds the slots of the loaded list then). */
    count?: number;
    field: string;
    footerAggregates: Map<string, unknown> | null;
    /** Place among the groups of the same parent, from 0. */
    index: number;
    key: string;
    /** From 0. */
    level: number;
    ordinal: number;
    parent: GroupNode | null;
    /** Source rows below the group at every depth, in the order of the input. */
    rows: number[];
    /** Number of groups of the same parent. */
    siblings: number;
    /** The value of the first row of the group. */
    value: unknown;
}

/** The groups of one list of rows. */
export interface GroupTree {
    readonly by: readonly string[];
    readonly byKey: Map<string, GroupNode>;
    /** Every data row, in the order of the input. */
    readonly dataRows: Uint32Array;
    /** The last level group of a source row, by ordinal, or -1. */
    readonly leafOf: Int32Array;
    readonly nodes: GroupNode[];
    /** Place of a source row among the rows of its last level group, from 0. */
    readonly posOf: Int32Array;
    readonly roots: GroupNode[];
}

/** Makes the groups of `rows` by `fields`, outermost first. Groups are in the order their first row appears. */
export function buildGroupTree(rows: ArrayLike<number>, length: number, rowCount: number, by: readonly string[], valueOf: (slot: number, field: string) => unknown): GroupTree {
    const nodes: GroupNode[] = [];
    const roots: GroupNode[] = [];
    const byKey = new Map<string, GroupNode>();
    const leafOf = new Int32Array(rowCount).fill(-1);
    const posOf = new Int32Array(rowCount);
    const dataRows = new Uint32Array(length);
    const levels = by.length;
    const rootMap = new Map<string, GroupNode>();
    const childMapOf = new Map<number, Map<string, GroupNode>>();
    for (let i = 0; i < length; i++) {
        const slot = rows[i] as number;
        dataRows[i] = slot;
        let parent: GroupNode | null = null;
        let map = rootMap;
        let leaf: GroupNode | null = null;
        for (let level = 0; level < levels; level++) {
            const field = by[level] as string;
            const value = valueOf(slot, field);
            const text = groupValueText(value);
            let node = map.get(text);
            if (!node) {
                const path: unknown[] = [];
                for (let p: GroupNode | null = parent; p; p = p.parent) path.unshift(p.value);
                path.push(value);
                node = {
                    aggregates: null,
                    children: level < levels - 1 ? [] : null,
                    field,
                    footerAggregates: null,
                    index: parent ? (parent.children as GroupNode[]).length : roots.length,
                    key: groupKey(path),
                    level,
                    ordinal: nodes.length,
                    parent,
                    rows: [],
                    siblings: 0,
                    value
                };
                nodes.push(node);
                byKey.set(node.key, node);
                map.set(text, node);
                if (parent) (parent.children as GroupNode[]).push(node);
                else roots.push(node);
            }
            node.rows.push(slot);
            parent = node;
            leaf = node;
            if (level < levels - 1) {
                let next = childMapOf.get(node.ordinal);
                if (!next) childMapOf.set(node.ordinal, (next = new Map()));
                map = next;
            }
        }
        if (leaf) {
            leafOf[slot] = leaf.ordinal;
            posOf[slot] = leaf.rows.length - 1;
        }
    }
    for (const node of nodes) node.siblings = node.parent ? (node.parent.children as GroupNode[]).length : roots.length;
    return { by, byKey, dataRows, leafOf, nodes, posOf, roots };
}

/**
 * The same groups as `buildGroupTree` from the group ids a worker made: `ids[level][i]` is the dense id, in order of first appearance, of the group
 * the i-th row of `rows` belongs to at that level. A node is made when its id shows up for the first time, so the order of the groups is the same.
 */
export function buildGroupTreeFromIds(rows: ArrayLike<number>, length: number, rowCount: number, by: readonly string[], ids: readonly Int32Array[], valueOf: (slot: number, field: string) => unknown): GroupTree {
    const nodes: GroupNode[] = [];
    const roots: GroupNode[] = [];
    const byKey = new Map<string, GroupNode>();
    const leafOf = new Int32Array(rowCount).fill(-1);
    const posOf = new Int32Array(rowCount);
    const dataRows = new Uint32Array(length);
    const levels = by.length;
    const nodeOfId: GroupNode[][] = by.map(() => []);
    for (let i = 0; i < length; i++) {
        const slot = rows[i] as number;
        dataRows[i] = slot;
        let parent: GroupNode | null = null;
        let leaf: GroupNode | null = null;
        for (let level = 0; level < levels; level++) {
            const id = (ids[level] as Int32Array)[i] as number;
            const known = nodeOfId[level] as GroupNode[];
            let node = known[id];
            if (!node) {
                const field = by[level] as string;
                const value = valueOf(slot, field);
                const path: unknown[] = [];
                for (let p: GroupNode | null = parent; p; p = p.parent) path.unshift(p.value);
                path.push(value);
                node = {
                    aggregates: null,
                    children: level < levels - 1 ? [] : null,
                    field,
                    footerAggregates: null,
                    index: parent ? (parent.children as GroupNode[]).length : roots.length,
                    key: groupKey(path),
                    level,
                    ordinal: nodes.length,
                    parent,
                    rows: [],
                    siblings: 0,
                    value
                };
                known[id] = node;
                nodes.push(node);
                byKey.set(node.key, node);
                if (parent) (parent.children as GroupNode[]).push(node);
                else roots.push(node);
            }
            node.rows.push(slot);
            parent = node;
            leaf = node;
        }
        if (leaf) {
            leafOf[slot] = leaf.ordinal;
            posOf[slot] = leaf.rows.length - 1;
        }
    }
    for (const node of nodes) node.siblings = node.parent ? (node.parent.children as GroupNode[]).length : roots.length;
    return { by, byKey, dataRows, leafOf, nodes, posOf, roots };
}

/** The values of a column for the rows of a group, in the order of the rows. */
function valuesOfRows(rows: readonly number[], field: string, valueOf: (slot: number, field: string) => unknown): unknown[] {
    const out = new Array<unknown>(rows.length);
    for (let i = 0; i < rows.length; i++) out[i] = valueOf(rows[i] as number, field);
    return out;
}

/** What an aggregation of a column sees: its values and the way to read another column of the same rows. */
export function aggregateRows(rows: readonly number[] | Uint32Array, field: string, aggregation: DataGridAggregation | DataGridAggregateReducer, valueOf: (slot: number, field: string) => unknown, empty: 'blank' | 'zero' = 'blank'): unknown {
    const list = rows as readonly number[];
    const context: DataGridAggregateContext = { field, valuesOf: (other) => valuesOfRows(list, other, valueOf) };
    return reduceAggregation(valuesOfRows(list, field, valueOf), aggregation, context, empty);
}

/** The aggregate of a node for one field, made once. */
export function nodeAggregate(node: GroupNode, field: string, aggregation: DataGridAggregation | undefined, valueOf: (slot: number, field: string) => unknown, footer = false): unknown {
    const cacheKey = footer ? 'footerAggregates' : 'aggregates';
    let cache = node[cacheKey];
    if (!cache) cache = node[cacheKey] = new Map();
    if (!cache.has(field)) cache.set(field, aggregation === undefined ? undefined : aggregateRows(node.rows, field, aggregation, valueOf, footer ? 'zero' : 'blank'));
    return cache.get(field);
}

/** The aggregates of a node by field. */
export function nodeAggregates(node: GroupNode, fields: readonly string[], aggregationOf: (field: string) => DataGridAggregation | undefined, valueOf: (slot: number, field: string) => unknown, footer = false): Readonly<Record<string, unknown>> {
    const out: Record<string, unknown> = {};
    for (const field of fields) out[field] = nodeAggregate(node, field, aggregationOf(field), valueOf, footer);
    return out;
}

/** The number of view rows a node and everything under it takes while open (header and footer included). */
export function openSize(node: GroupNode, isOpen: (node: GroupNode) => boolean, footers: boolean, leafRows: boolean): number {
    let size = 1;
    if (!isOpen(node)) return size;
    if (node.children) for (const child of node.children) size += openSize(child, isOpen, footers, leafRows);
    else if (leafRows) size += node.rows.length;
    if (footers) size++;
    return size;
}

/** The view rows of the open groups: ids and depths, depth first. A group header carries the depth of its level, its rows one more. */
export function layoutGroups(
    tree: GroupTree,
    isOpen: (node: GroupNode) => boolean,
    options: { footers: boolean; leafRows: boolean; makeHeader: (node: GroupNode) => number; makeFooter: (node: GroupNode) => number }
): { depths: Uint8Array; order: Uint32Array } {
    let size = 0;
    for (const root of tree.roots) size += openSize(root, isOpen, options.footers, options.leafRows);
    const order = new Uint32Array(size);
    const depths = new Uint8Array(size);
    let at = 0;
    const clamp = (level: number): number => (level > 255 ? 255 : level);
    const visit = (node: GroupNode): void => {
        order[at] = options.makeHeader(node);
        depths[at++] = clamp(node.level);
        if (!isOpen(node)) return;
        if (node.children) for (const child of node.children) visit(child);
        else if (options.leafRows) {
            const d = clamp(node.level + 1);
            for (const slot of node.rows) {
                order[at] = slot;
                depths[at++] = d;
            }
        }
        if (options.footers) {
            order[at] = options.makeFooter(node);
            depths[at++] = clamp(node.level);
        }
    };
    for (const root of tree.roots) visit(root);
    return { depths, order };
}
