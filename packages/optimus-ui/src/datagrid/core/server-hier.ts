/**
 * The lists of a server grid that groups or shows a tree: one list per open group or open row, each loaded by blocks, and the row store that
 * puts the rows of every list in one run of slots. Pure: it knows nothing of requests; `server.ts` asks it which blocks to load.
 *
 * Group mode: the root list holds the headers of the first level (rows with the grouped value, the number of rows under it and the aggregates),
 * the list of a header holds the headers of the next level, and the list of a last level header holds data rows. Only the lists that hold data
 * rows have slots. Tree mode: the root list and the list of every open row hold data rows, so all of them have slots.
 */
import type { DataGridKey } from '@openng/optimus-ui/types/datagrid';
import { normalizeKey, type DataGridRowStore } from './rows';
import { groupKey } from './row-structure';
import { DataGridServerList, LOADING_ITEM, placeholderKey } from './server-list';
import type { GroupNode, GroupTree } from './group-tree';

export type HierMode = 'group' | 'tree';

/** One list: the root, a group (its children) or a row of a tree (its children). */
export interface HierNode {
    /** The place among every node but the root (the ordinal of the group node), -1 for the root. */
    readonly ordinal: number;
    /** First slot of the rows of the list while it holds data rows, or -1. */
    base: number;
    /** The group node built from the header, group mode only. */
    group: GroupNode | null;
    /** The header row (group mode) or the row (tree mode) this list belongs to; null for the root. */
    readonly header: Record<string, unknown> | null;
    /** The key of the group (group mode) or of the row (tree mode); empty for the root. */
    readonly key: string;
    /** From 0 for the lists of the first level. */
    readonly level: number;
    readonly list: DataGridServerList;
    /** The child nodes by index in the list, group mode only. */
    readonly childAt: Map<number, HierNode>;
    readonly parent: HierNode | null;
    /** The values of the groups (group mode) or the keys of the rows (tree mode) from the root to this list. */
    readonly path: readonly DataGridKey[];
    /** Whether a plugin asked for the rows of the list: only then do they take slots. */
    requested: boolean;
    /** Whether the rows of the list are data rows. */
    readonly rows: boolean;
    /** Whether the row at this place of the parent list is open and wants its list. */
    open: boolean;
}

/** What `DataGridHierModel` is made from. */
export interface HierOptions {
    readonly by: readonly string[];
    readonly childCountKey: string | undefined;
    readonly countField: string;
    readonly keyOf: (row: unknown, slot: number) => DataGridKey;
    readonly mode: HierMode;
    /** Rows shown as loading before the first answer of a list whose count is unknown. */
    readonly provisional: number;
}

function leafValue(value: unknown): DataGridKey {
    return (value === null || value === undefined ? '' : typeof value === 'number' || typeof value === 'string' ? value : String(value)) as DataGridKey;
}

/** The lists of a hierarchy and the slots of their rows. */
export class DataGridHierModel implements DataGridRowStore {
    readonly root: HierNode;
    /** Every node but the root, by ordinal. */
    readonly nodes: HierNode[] = [];
    /** Bumped by every change of the lists: a stage that cached its result at one value lays out again. */
    version = 0;
    #bases: HierNode[] = [];
    #total = 0;
    #parents = new Int32Array(0);
    #byKey: Map<DataGridKey, number> | null = null;

    constructor(readonly options: HierOptions) {
        const list = new DataGridServerList(options.keyOf);
        list.reset(options.provisional);
        this.root = { base: -1, childAt: new Map(), group: null, header: null, key: '', level: -1, list, open: true, ordinal: -1, parent: null, path: [], requested: true, rows: options.mode === 'tree' || options.by.length === 0 };
        this.recompute();
    }

    get mode(): HierMode {
        return this.options.mode;
    }

    /* ----- the row store ----- */

    get rowCount(): number {
        return this.#total;
    }

    #nodeOf(slot: number): HierNode | undefined {
        let low = 0;
        let high = this.#bases.length - 1;
        while (low <= high) {
            const middle = (low + high) >>> 1;
            const node = this.#bases[middle] as HierNode;
            if (slot < node.base) high = middle - 1;
            else if (slot >= node.base + node.list.count) low = middle + 1;
            else return node;
        }
        return undefined;
    }

    /** The list and the place in it of a slot. */
    locate(slot: number): { index: number; node: HierNode } | undefined {
        const node = this.#nodeOf(slot);
        return node ? { index: slot - node.base, node } : undefined;
    }

    getItem(row: number): unknown {
        const at = this.locate(row);
        const item = at ? at.node.list.get(at.index) : undefined;
        return item === undefined ? LOADING_ITEM : item;
    }

    getKey(row: number): DataGridKey {
        const at = this.locate(row);
        return (at ? at.node.list.key(at.index) : undefined) ?? placeholderKey(row);
    }

    getValue(row: number, field: string): unknown {
        const at = this.locate(row);
        const item = at ? (at.node.list.get(at.index) as Record<string, unknown> | undefined) : undefined;
        return item === undefined ? undefined : item[field];
    }

    isLoaded(row: number): boolean {
        const at = this.locate(row);
        return at ? at.node.list.has(at.index) : false;
    }

    rowOfKey(key: DataGridKey): number {
        if (!this.#byKey) {
            const map = new Map<DataGridKey, number>();
            for (const node of this.#bases) {
                for (const chunk of node.list.chunks) for (let i = 0; i < chunk.keys.length; i++) map.set(normalizeKey(chunk.keys[i] as DataGridKey), node.base + chunk.start + i);
            }
            this.#byKey = map;
        }
        return this.#byKey.get(normalizeKey(key)) ?? -1;
    }

    isKeyShared(): boolean {
        return false;
    }

    /* ----- the nodes ----- */

    /** Whether a list holds data rows. */
    #holdsRows(level: number): boolean {
        return this.options.mode === 'tree' || level >= this.options.by.length;
    }

    /** The node of a header row (group mode) at an index of its parent list, made when it is not there. */
    childOfHeader(parent: HierNode, index: number, header: Record<string, unknown>): HierNode {
        const known = parent.childAt.get(index);
        if (known && known.header === header) return known;
        const field = this.options.by[parent.level + 1] as string;
        const value = leafValue(header[field]);
        const path = [...parent.path, value];
        const keyText = groupKey(path);
        const level = parent.level + 1;
        const rows = this.#holdsRows(level + 1);
        const list = new DataGridServerList(this.options.keyOf);
        list.reset(0);
        const count = Number(header[this.options.countField]);
        if (rows && Number.isFinite(count)) {
            list.total = Math.max(0, Math.floor(count));
            list.more = false;
        }
        const node: HierNode = { base: -1, childAt: new Map(), group: null, header, key: keyText, level, list, open: false, ordinal: this.nodes.length, parent, path, requested: false, rows };
        // A node that stood there before (the list was loaded again) keeps nothing: its rows are asked for again.
        this.nodes.push(node);
        parent.childAt.set(index, node);
        return node;
    }

    /** The node of a row of the tree that is open, made when it is not there. */
    childOfRow(parent: HierNode, index: number): HierNode | undefined {
        const known = parent.childAt.get(index);
        const row = parent.list.get(index) as Record<string, unknown> | undefined;
        const key = parent.list.key(index);
        if (!row || key === undefined) return undefined;
        if (known && known.header === row) return known;
        const list = new DataGridServerList(this.options.keyOf);
        list.reset(this.options.provisional);
        const kids = this.options.childCountKey ? Number(row[this.options.childCountKey]) : Number.NaN;
        if (Number.isFinite(kids)) {
            list.total = Math.max(0, Math.floor(kids));
            list.more = false;
        }
        const node: HierNode = {
            base: -1,
            childAt: new Map(),
            group: null,
            header: row,
            key: String(normalizeKey(key)),
            level: parent.level + 1,
            list,
            open: false,
            ordinal: this.nodes.length,
            parent,
            path: [...parent.path, key],
            requested: false,
            rows: true
        };
        this.nodes.push(node);
        parent.childAt.set(index, node);
        return node;
    }

    /** Gives the slots to the lists that hold data rows and were asked for, in the order they were made. */
    recompute(): void {
        const bases: HierNode[] = [];
        let total = 0;
        const consider = (node: HierNode): void => {
            if (!node.rows || !node.requested) {
                node.base = -1;
                return;
            }
            node.base = total;
            total += node.list.count;
            bases.push(node);
        };
        consider(this.root);
        for (const node of this.nodes) consider(node);
        this.#bases = bases;
        this.#total = total;
        this.#byKey = null;
        if (this.options.mode === 'tree') {
            const parents = new Int32Array(total).fill(-1);
            for (const node of bases) {
                // The slot of the row that holds the list: its place in the list of its parent.
                if (!node.parent) continue;
                let slot = -1;
                for (const [index, child] of node.parent.childAt) {
                    if (child === node) {
                        slot = node.parent.base >= 0 ? node.parent.base + index : -1;
                        break;
                    }
                }
                for (let i = 0; i < node.list.count; i++) parents[node.base + i] = slot;
            }
            this.#parents = parents;
        }
        this.version++;
    }

    /** The slot of the parent of every row, -1 for a root: tree mode. */
    parents(): Int32Array {
        return this.#parents;
    }

    /** The slot where the row of a node sits in the list of its parent, or -1. */
    slotOfNode(node: HierNode): number {
        if (!node.parent || node.parent.base < 0) return -1;
        for (const [index, child] of node.parent.childAt) if (child === node) return node.parent.base + index;
        return -1;
    }

    /** The node whose header is the row with this key (tree mode: a loaded row). */
    nodeOfKey(key: string): HierNode | undefined {
        for (const node of this.nodes) if (node.key === key) return node;
        return undefined;
    }

    /** Drops the lists: a new sort, filter or search asks for everything again. */
    clear(): void {
        this.root.list.reset(this.options.provisional);
        this.root.childAt.clear();
        this.nodes.length = 0;
        this.recompute();
    }

    /* ----- the group tree ----- */

    /** The groups the loaded headers make, for the group plugin to lay out: leaf groups carry the slots of their rows. */
    groupTree(): GroupTree {
        const by = this.options.by;
        const nodes: GroupNode[] = [];
        const roots: GroupNode[] = [];
        const byKey = new Map<string, GroupNode>();
        const leafOf = new Int32Array(this.#total).fill(-1);
        const posOf = new Int32Array(this.#total);
        const levels = by.length;
        const make = (hier: HierNode, parent: GroupNode | null, index: number, siblings: number): GroupNode => {
            const level = hier.level;
            const header = hier.header as Record<string, unknown>;
            const leaf = level === levels - 1;
            const node: GroupNode = {
                aggregates: new Map(Object.entries(header)),
                children: leaf ? null : [],
                count: Number.isFinite(Number(header[this.options.countField])) ? Number(header[this.options.countField]) : 0,
                field: by[level] as string,
                footerAggregates: null,
                index,
                key: hier.key,
                level,
                ordinal: nodes.length,
                parent,
                rows: [],
                siblings,
                value: header[by[level] as string]
            };
            hier.group = node;
            nodes.push(node);
            byKey.set(node.key, node);
            if (leaf) {
                if (hier.base >= 0) {
                    for (let i = 0; i < hier.list.count; i++) {
                        node.rows.push(hier.base + i);
                        leafOf[hier.base + i] = node.ordinal;
                        posOf[hier.base + i] = i;
                    }
                }
            } else {
                const kids = this.#headersOf(hier);
                for (let i = 0; i < kids.length; i++) (node.children as GroupNode[]).push(make(kids[i] as HierNode, node, i, kids.length));
            }
            return node;
        };
        const top = this.#headersOf(this.root);
        for (let i = 0; i < top.length; i++) roots.push(make(top[i] as HierNode, null, i, top.length));
        const dataRows = new Uint32Array(this.#total);
        for (let i = 0; i < this.#total; i++) dataRows[i] = i;
        return { by, byKey, dataRows, leafOf, nodes, posOf, roots };
    }

    /** The nodes of the loaded header rows of a list, in order of the list. */
    #headersOf(hier: HierNode): HierNode[] {
        const out: HierNode[] = [];
        for (const chunk of hier.list.chunks) {
            for (let i = 0; i < chunk.rows.length; i++) {
                const header = chunk.rows[i] as Record<string, unknown>;
                out.push(this.childOfHeader(hier, chunk.start + i, header));
            }
        }
        return out;
    }
}
