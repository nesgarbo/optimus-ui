/**
 * `treePlugin(options)`: tree data from a parent key or a children field, nodes that open and close, rows that load their children when they
 * open, sort and filter that keep the ancestors of a match, aggregates that roll up to the parents, selection of a node with what is below
 * it, and the moves of nodes.
 *
 * The plugin has two steps. In the `filter` step (after the filters) it adds the ancestors of the rows that match, and in `lenient` mode the
 * rows below a match, so the sort that follows orders whole branches. In the `group` step (after the sort) it lays the rows out depth first:
 * each node sorts its own children, a node shows its children when it is open, and a branch that leads to a match is open while a filter
 * is on.
 */
import type {
    DataGridFlatRow,
    DataGridKey,
    DataGridPlugin,
    DataGridRowMovePosition,
    DataGridRowStructure,
    DataGridSelection,
    DataGridStructureBase,
    DataGridTreeApi,
    DataGridTreeNodeInfo,
    DataGridTreeOptions,
    RowIndex
} from '@openng/optimus-ui/types/datagrid';
import type { DataGridEngine } from './engine';
import { ExpansionState } from './expansion';
import { aggregateRows } from './group-tree';
import { dataGridError, defineDataGridPlugin, withPluginOptions } from './plugin';
import { createRowIndex, normalizeKey } from './rows';
import { isDataRowId, makeRowId, ROW_ID_LOADING, rowIdKind, rowIdPayload } from './row-structure';
import type { DataGridHierModel } from './server-hier';
import { buildChildren, findParentCycle, flattenTreeRows, MAX_TREE_LEVEL, movePositionText, type ChildrenTable } from './tree-data';
import { fillText, isEmptyValue } from './util';

interface TreeSettings {
    readonly childCountKey: string | undefined;
    readonly childrenKey: string | undefined;
    readonly filterMode: 'lenient' | 'strict';
    readonly hasChildrenKey: string | undefined;
    readonly parentKey: string | undefined;
    readonly selectFilteredOut: boolean;
    readonly treeMode: boolean;
}

/** What the stage laid out. */
interface TreeView {
    readonly base: DataGridStructureBase;
    readonly children: ChildrenTable;
    readonly inSet: Uint8Array;
    readonly levels: Uint8Array;
    readonly parents: Int32Array;
    readonly posOf: Int32Array;
    readonly setSize: Int32Array;
    /** Rows listed in the view input, in order. */
    readonly rows: Uint32Array;
}

function asKey(value: unknown): DataGridKey | undefined {
    return typeof value === 'string' || typeof value === 'number' || typeof value === 'bigint' ? normalizeKey(value) : undefined;
}

/** The tree plugin. */
export function treePlugin(options?: DataGridTreeOptions): DataGridPlugin<DataGridTreeOptions, DataGridTreeApi> {
    const plugin = defineDataGridPlugin<DataGridTreeOptions, DataGridTreeApi>(
        'tree',
        (context) => {
            const engine = context.engine as DataGridEngine;
            const init = context.options ?? {};
            const state = context.defineState({
                rev: 0,
                settings: {
                    childCountKey: init.childCountKey,
                    childrenKey: init.childrenKey,
                    filterMode: init.filterMode === 'strict' ? 'strict' : 'lenient',
                    hasChildrenKey: init.hasChildrenKey,
                    parentKey: init.parentKey,
                    selectFilteredOut: init.selectFilteredOut !== false,
                    treeMode: false
                } as TreeSettings
            });
            const expansion = new ExpansionState<DataGridKey>();
            expansion.setDepth(init.defaultExpandedDepth ?? 0);
            let loader: ((key: DataGridKey) => unknown) | undefined = init.loadChildren;
            const loaded = new Set<DataGridKey>();
            const loading = new Set<DataGridKey>();
            /** Nodes the user closed while a filter held them open. */
            const forcedClosed = new Set<DataGridKey>();
            let builds = 0;
            let view: TreeView | null = null;
            let cacheResult: RowIndex | null = null;
            let viewKey = '';
            let flat: { rows: readonly unknown[]; parents: Int32Array } | null = null;
            let parentsCache: { key: string; parents: Int32Array } | null = null;
            let filterInfo: { active: boolean; leads: Uint8Array | null; matched: Uint8Array | null; key: string } = { active: false, key: '', leads: null, matched: null };

            const settings = (): TreeSettings => state.settings;
            /** The lists of a tree the server holds (`serverPlugin()` with `hasChildrenKey`), or null. */
            const serverLists = (): DataGridHierModel | null => {
                if (engine.getDataMode() === 'client') return null;
                const model = engine.use('server')?.hierarchy() as DataGridHierModel | null | undefined;
                return model && model.mode === 'tree' ? model : null;
            };
            const nested = (): boolean => settings().treeMode || settings().childrenKey !== undefined;

            context.prepareData((rows) => {
                const s = settings();
                if (!s.treeMode && s.childrenKey === undefined) {
                    flat = null;
                    return rows;
                }
                const result = flattenTreeRows(rows, { childrenKey: s.childrenKey ?? 'children', nodes: s.treeMode });
                flat = { parents: result.parents, rows: result.rows };
                return result.rows;
            });

            const rolledField = (field: string): boolean => engine.getColumnDef(field)?.aggregate !== undefined;
            context.derives(rolledField);

            /** The slot of the parent of every row, -1 for a root. */
            const parentsOf = (source: { rowCount: number; getValue(row: number, field: string): unknown; getItem(row: number): unknown }, rowOfKey: (key: DataGridKey) => number, dataVersion: number): Int32Array => {
                const lists = serverLists();
                if (lists) return lists.parents();
                if (flat && flat.parents.length === source.rowCount && (source.rowCount === 0 || source.getItem(0) === flat.rows[0])) return flat.parents;
                const s = settings();
                const key = `${dataVersion}/${source.rowCount}/${s.parentKey}`;
                if (parentsCache?.key === key) return parentsCache.parents;
                const parents = new Int32Array(source.rowCount).fill(-1);
                if (s.parentKey) {
                    for (let slot = 0; slot < source.rowCount; slot++) {
                        const parent = asKey(source.getValue(slot, s.parentKey));
                        if (parent === undefined) continue;
                        const at = rowOfKey(parent);
                        parents[slot] = at === slot ? -1 : at;
                    }
                    const cycle = findParentCycle(parents);
                    if (cycle >= 0) throw new Error(dataGridError(5, 'DataGrid tree data holds a row that is its own ancestor; tree data must not contain cycles.'));
                }
                parentsCache = { key, parents };
                return parents;
            };

            const isLazyRow = (slot: number, children: ChildrenTable): boolean => {
                if ((children.count[slot] as number) > 0) return false;
                const s = settings();
                const key = engine.getSource().getKey(slot);
                if (loaded.has(normalizeKey(key))) return false;
                if (s.hasChildrenKey && engine.getSource().getValue(slot, s.hasChildrenKey)) return true;
                if (s.treeMode) {
                    const item = engine.getItemOfRow(slot) as { _treeLeaf?: boolean; _treeHasChildren?: boolean } | undefined;
                    return item?._treeHasChildren === true && item._treeLeaf === false;
                }
                return false;
            };

            /* ------------------------------------------------------------------------------------------------------------------------ */
            /* The filter step: ancestors of a match, and what lenient mode keeps below it                                              */
            /* ------------------------------------------------------------------------------------------------------------------------ */

            context.defineStage(
                'filter',
                (ctx) => {
                    if (ctx.dataMode !== 'client') return ctx.input;
                    if (ctx.input === ctx.identity) {
                        filterInfo = { active: false, key: '', leads: null, matched: null };
                        return ctx.input;
                    }
                    const s = settings();
                    const cache = ctx.cache as { key?: string; result?: RowIndex };
                    const key = `${ctx.input.version}/${ctx.dataVersion}/${ctx.rowsVersion}/${s.filterMode}/${s.parentKey}/${s.childrenKey}/${s.treeMode}`;
                    if (cache.key === key && cache.result) return cache.result;
                    const rowCount = ctx.source.rowCount;
                    const parents = parentsOf(ctx.source, ctx.rowOfKey, ctx.dataVersion);
                    const matched = new Uint8Array(rowCount);
                    for (let i = 0; i < ctx.input.length; i++) matched[ctx.input.order[i] as number] = 1;
                    const needed = Uint8Array.from(matched);
                    const leads = new Uint8Array(rowCount);
                    for (let i = 0; i < ctx.input.length; i++) {
                        // Walk up until an ancestor an earlier row already marked: everything above it is marked too.
                        let p = parents[ctx.input.order[i] as number] ?? -1;
                        while (p >= 0 && !leads[p]) {
                            leads[p] = 1;
                            needed[p] = 1;
                            p = parents[p] ?? -1;
                        }
                    }
                    if (s.filterMode === 'lenient') {
                        const everyone = buildChildren(parents, ctx.identity.order, ctx.identity.length, rowCount);
                        const stack: number[] = [];
                        for (let i = 0; i < ctx.input.length; i++) stack.push(ctx.input.order[i] as number);
                        const seen = new Uint8Array(rowCount);
                        while (stack.length) {
                            const slot = stack.pop() as number;
                            if (seen[slot]) continue;
                            seen[slot] = 1;
                            const start = everyone.start[slot] as number;
                            const count = everyone.count[slot] as number;
                            for (let k = 0; k < count; k++) {
                                const child = everyone.list[start + k] as number;
                                needed[child] = 1;
                                stack.push(child);
                            }
                        }
                    }
                    let length = 0;
                    for (let slot = 0; slot < rowCount; slot++) if (needed[slot]) length++;
                    const order = new Uint32Array(length);
                    let at = 0;
                    for (let i = 0; i < ctx.identity.length; i++) {
                        const slot = ctx.identity.order[i] as number;
                        if (needed[slot]) order[at++] = slot;
                    }
                    const result = createRowIndex(order, length);
                    cache.key = key;
                    cache.result = result;
                    filterInfo = { active: true, key, leads, matched };
                    return result;
                },
                { order: 1000 }
            );

            /* ------------------------------------------------------------------------------------------------------------------------ */
            /* The group step: the nodes depth first                                                                                    */
            /* ------------------------------------------------------------------------------------------------------------------------ */

            const levelOf = (slot: number): number => view?.levels[slot] ?? 0;
            const effectiveOpen = (slot: number, key: DataGridKey, level: number): boolean => {
                if (filterInfo.active && filterInfo.leads?.[slot] === 1 && !forcedClosed.has(key)) return true;
                return expansion.isOpen(key, level);
            };

            const compareValues = (a: unknown, b: unknown, type: string, collation: (x: string, y: string) => number): number => {
                if (type === 'number' || type === 'bigint') return Number(a) - Number(b);
                if (type === 'date') return (a instanceof Date ? a.getTime() : Date.parse(String(a))) - (b instanceof Date ? b.getTime() : Date.parse(String(b)));
                if (type === 'boolean') return (a ? 1 : 0) - (b ? 1 : 0);
                return collation(String(a), String(b));
            };

            context.defineStage('group', (ctx) => {
                const s = settings();
                // A tree the server holds: the server plugin keeps the lists of the open rows, the tree lays out what it has loaded.
                if (ctx.dataMode !== 'client' && !serverLists()) {
                    view = null;
                    return ctx.input;
                }
                if (!serverLists() && !s.parentKey && !nested()) {
                    view = null;
                    return ctx.input;
                }
                const rowCount = ctx.source.rowCount;
                const sort = engine.getSort().filter((item) => item.order !== 0);
                const key = [ctx.input.version, ctx.dataVersion, ctx.rowsVersion, s.parentKey, s.childrenKey, s.treeMode, sort.map((i) => `${i.field}:${i.order}`).join(',')].join('|');
                const layoutKey = `${serverLists()?.version ?? ''}|${key}|${expansion.version}|${expansion.depth}|${[...forcedClosed].join(',')}|${[...loading].join(',')}|${state.rev}|${filterInfo.key}`;
                if (view && viewKey === layoutKey && cacheResult) return cacheResult;
                builds++;
                const parents = parentsOf(ctx.source, ctx.rowOfKey, ctx.dataVersion);
                const inputRows = ctx.input.order.subarray(0, ctx.input.length);
                const rolled = sort.filter((item) => rolledField(item.field));
                let children = buildChildren(parents, inputRows, ctx.input.length, rowCount);
                const levels = new Uint8Array(rowCount);
                const posOf = new Int32Array(rowCount);
                const setSize = new Int32Array(rowCount);
                const inSet = new Uint8Array(rowCount);
                for (let i = 0; i < ctx.input.length; i++) inSet[inputRows[i] as number] = 1;
                const aggCache = new Map<number, Map<string, unknown>>();
                const leafRowsOf = (slot: number): number[] => {
                    const out: number[] = [];
                    const stack = [slot];
                    while (stack.length) {
                        const at = stack.pop() as number;
                        const count = children.count[at] as number;
                        if (count === 0) {
                            if (at !== slot) out.push(at);
                            continue;
                        }
                        const start = children.start[at] as number;
                        for (let k = count - 1; k >= 0; k--) stack.push(children.list[start + k] as number);
                    }
                    // Leaves in view order: the stack walk above reverses nothing because children are pushed backwards.
                    return out;
                };
                const aggregateOf = (slot: number, field: string): unknown => {
                    const aggregation = engine.getColumnDef(field)?.aggregate;
                    if (aggregation === undefined || (children.count[slot] as number) === 0) return undefined;
                    let perRow = aggCache.get(slot);
                    if (!perRow) aggCache.set(slot, (perRow = new Map()));
                    if (!perRow.has(field))
                        perRow.set(
                            field,
                            aggregateRows(leafRowsOf(slot), field, aggregation, (r, f) => ctx.source.getValue(r, f), 'blank')
                        );
                    return perRow.get(field);
                };
                if (rolled.length > 0) {
                    // A parent sorts by the aggregate it shows: sort the children of every node again with the whole sort.
                    const types = new Map(sort.map((item) => [item.field, engine.getDataType(item.field)] as const));
                    const valueFor = (slot: number, field: string): unknown => (rolledField(field) && (children.count[slot] as number) > 0 ? aggregateOf(slot, field) : ctx.source.getValue(slot, field));
                    const compare = (a: number, b: number): number => {
                        for (const item of sort) {
                            const va = valueFor(a, item.field);
                            const vb = valueFor(b, item.field);
                            const ea = isEmptyValue(va);
                            const eb = isEmptyValue(vb);
                            let result: number;
                            if (ea || eb) {
                                if (ea && eb) continue;
                                const emptyFirst = ctx.nullOrder === 'first' && item.order === 1;
                                result = ea ? (emptyFirst ? -1 : 1) : emptyFirst ? 1 : -1;
                            } else {
                                result = compareValues(va, vb, types.get(item.field) as string, (x, y) => ctx.collation.compare(x, y));
                                if (item.order === -1) result = -result;
                            }
                            if (result !== 0) return result;
                        }
                        return 0;
                    };
                    const list = Array.from(children.list);
                    for (let slot = 0; slot < rowCount; slot++) {
                        const count = children.count[slot] as number;
                        if (count > 1) {
                            const start = children.start[slot] as number;
                            const part = list.slice(start, start + count).sort(compare);
                            for (let k = 0; k < count; k++) list[start + k] = part[k] as number;
                        }
                    }
                    children = { count: children.count, list: Int32Array.from(list), roots: Int32Array.from(Array.from(children.roots).sort(compare)), start: children.start };
                }

                const out: number[] = [];
                const depths: number[] = [];
                const visit = (slot: number, level: number, pos: number, siblings: number): void => {
                    levels[slot] = Math.min(level, MAX_TREE_LEVEL);
                    posOf[slot] = pos;
                    setSize[slot] = siblings;
                    out.push(slot);
                    depths.push(Math.min(level, MAX_TREE_LEVEL));
                    const count = children.count[slot] as number;
                    const k = engine.getSource().getKey(slot);
                    const lazy = count === 0 && isLazyRow(slot, children);
                    if (count === 0 && !lazy) return;
                    if (!effectiveOpen(slot, normalizeKey(k), level)) return;
                    if (count === 0 && lazy) {
                        if (loading.has(normalizeKey(k))) {
                            out.push(makeRowId(ROW_ID_LOADING, slot));
                            depths.push(Math.min(level + 1, MAX_TREE_LEVEL));
                        }
                        return;
                    }
                    const start = children.start[slot] as number;
                    for (let c = 0; c < count; c++) visit(children.list[start + c] as number, level + 1, c, count);
                };
                for (let r = 0; r < children.roots.length; r++) visit(children.roots[r] as number, 0, r, children.roots.length);
                const order = Uint32Array.from(out);
                const depthArray = Uint8Array.from(depths);
                const anyAggregate = engine.columns.fields().some((f) => rolledField(f));
                const dataRows = Uint32Array.from(inputRows);
                const base: DataGridStructureBase = {
                    aggregateOfId: (id, field) => (isDataRowId(id) ? aggregateOf(id, field) : undefined),
                    dataRows,
                    groupKey: () => '',
                    groupLabel: () => '',
                    pageByRoots: true,
                    rollsUp: anyAggregate,
                    structureOfId(id, depth): DataGridRowStructure | null {
                        if (rowIdKind(id) === ROW_ID_LOADING) return { expanded: null, kind: 'loading', level: depth + 1, posInSet: 1, setSize: 1 };
                        if (!isDataRowId(id)) return null;
                        const count = children.count[id] as number;
                        const lazy = count === 0 && isLazyRow(id, children);
                        const open = count > 0 || lazy ? effectiveOpen(id, normalizeKey(engine.getSource().getKey(id)), levels[id] as number) : null;
                        return { expanded: open, kind: 'data', level: (levels[id] as number) + 1, posInSet: (posOf[id] as number) + 1, setSize: setSize[id] as number };
                    }
                };
                view = { base, children, inSet, levels, parents, posOf, rows: dataRows, setSize };
                viewKey = layoutKey;
                // Rows made by the plugin (tree nodes) carry the place they have among their siblings.
                if (settings().treeMode) {
                    for (let i = 0; i < out.length; i++) {
                        const slot = out[i] as number;
                        if (!isDataRowId(slot)) continue;
                        const item = ctx.source.getItem(slot) as Record<string, unknown> | undefined;
                        if (item && typeof item === 'object') {
                            item['_treePosInSet'] = (posOf[slot] as number) + 1;
                            item['_treeSetSize'] = setSize[slot] as number;
                        }
                    }
                }
                cacheResult = createRowIndex(order, order.length, { depths: depthArray, structure: base });
                return cacheResult;
            });

            /* ------------------------------------------------------------------------------------------------------------------------ */
            /* The API                                                                                                                  */
            /* ------------------------------------------------------------------------------------------------------------------------ */

            const current = (): TreeView | null => {
                engine.getRowIndex();
                return view;
            };
            const bump = (): void => {
                cacheResult = null;
                state.rev = state.rev + 1;
            };
            const slotAt = (viewIndex: number): number => {
                const index = engine.getRowIndex();
                if (viewIndex < 0 || viewIndex >= index.length) return -1;
                const id = index.order[viewIndex] as number;
                return isDataRowId(id) ? id : -1;
            };
            const hasChildren = (v: TreeView, slot: number): boolean => (v.children.count[slot] as number) > 0 || isLazyRow(slot, v.children);
            const keyOf = (slot: number): DataGridKey => normalizeKey(engine.getSource().getKey(slot));
            const defaultOpenKeys = (v: TreeView): DataGridKey[] => {
                const out: DataGridKey[] = [];
                for (let i = 0; i < v.rows.length; i++) {
                    const slot = v.rows[i] as number;
                    if (hasChildren(v, slot) && (expansion.depth < 0 || (v.levels[slot] as number) < expansion.depth)) out.push(keyOf(slot));
                }
                return out;
            };
            const emitKeys = (): void => {
                engine.events.emit('expandedKeysChange', api.getExpandedKeys());
            };
            const emitToggle = (slot: number, open: boolean): void => {
                const k = keyOf(slot);
                engine.events.emit(open ? 'rowExpand' : 'rowCollapse', { data: engine.getItemOfRow(slot), index: engine.getViewIndexOfRow(slot), key: k, target: 'node' });
            };
            const startLoading = (slot: number): void => {
                const k = keyOf(slot);
                if (loaded.has(k) || loading.has(k) || !loader) return;
                loading.add(k);
                let result: unknown;
                try {
                    result = loader(k);
                } catch (error) {
                    loading.delete(k);
                    fail(k, error);
                    return;
                }
                const done = (): void => {
                    loading.delete(k);
                    loaded.add(k);
                    context.touch('loading');
                    bump();
                };
                if (result && typeof (result as { then?: unknown }).then === 'function') {
                    (result as PromiseLike<unknown>).then(done, (error: unknown) => {
                        loading.delete(k);
                        fail(k, error);
                    });
                } else done();
            };
            const fail = (k: DataGridKey, error: unknown): void => {
                expansion.materialize(() => (view ? defaultOpenKeys(view) : []));
                expansion.write(k, false);
                forcedClosed.add(k);
                engine.events.emit('requestError', error);
                bump();
                emitKeys();
            };
            const setOpen = (slot: number, open: boolean): boolean => {
                const v = current();
                if (!v || slot < 0 || !hasChildren(v, slot)) return false;
                const k = keyOf(slot);
                const level = levelOf(slot);
                if (effectiveOpen(slot, k, level) === open) return false;
                expansion.materialize(() => defaultOpenKeys(v));
                expansion.write(k, open);
                if (open) forcedClosed.delete(k);
                else if (filterInfo.active && filterInfo.leads?.[slot] === 1) forcedClosed.add(k);
                if (open && isLazyRow(slot, v.children)) startLoading(slot);
                bump();
                emitToggle(slot, open);
                emitKeys();
                return true;
            };

            /** The keys under a node: everything below it that is loaded, or only the rows the filters keep. */
            const descendants = (v: TreeView, slot: number, onlyKept: boolean): number[] => {
                const out: number[] = [];
                const table = onlyKept ? v.children : buildChildren(v.parents, engine.getSourceRows().order, engine.getSourceRows().length, engine.getSource().rowCount);
                const stack = [slot];
                while (stack.length) {
                    const at = stack.pop() as number;
                    const start = table.start[at] as number;
                    const count = table.count[at] as number;
                    for (let k = 0; k < count; k++) {
                        const child = table.list[start + k] as number;
                        out.push(child);
                        stack.push(child);
                    }
                }
                return out;
            };
            const selected = (selection: DataGridSelection, k: DataGridKey): boolean => (selection.all ? !selection.keys.has(k) : selection.keys.has(k));
            const selectable = (k: DataGridKey): boolean => engine.use('selection')?.isSelectable(k) ?? true;
            const wholeOf = (slot: number, v: TreeView): number[] => [slot, ...descendants(v, slot, !settings().selectFilteredOut)];

            const api: DataGridTreeApi = {
                collapseAll() {
                    const v = current();
                    if (!v) return;
                    const keys: DataGridKey[] = [];
                    if (filterInfo.active && filterInfo.leads) for (let i = 0; i < v.rows.length; i++) if (filterInfo.leads[v.rows[i] as number] === 1) keys.push(keyOf(v.rows[i] as number));
                    forcedClosed.clear();
                    for (const k of keys) forcedClosed.add(k);
                    expansion.set([]);
                    bump();
                    emitKeys();
                },
                configure(next) {
                    const s = settings();
                    const merged: TreeSettings = {
                        childCountKey: 'childCountKey' in next ? next.childCountKey : s.childCountKey,
                        childrenKey: 'childrenKey' in next ? next.childrenKey : s.childrenKey,
                        filterMode: next.filterMode ?? s.filterMode,
                        hasChildrenKey: 'hasChildrenKey' in next ? next.hasChildrenKey : s.hasChildrenKey,
                        parentKey: 'parentKey' in next ? next.parentKey : s.parentKey,
                        selectFilteredOut: next.selectFilteredOut ?? s.selectFilteredOut,
                        treeMode: s.treeMode
                    };
                    if ('loadChildren' in next) loader = next.loadChildren;
                    const depthChanged = next.defaultExpandedDepth !== undefined && expansion.setDepth(next.defaultExpandedDepth);
                    if (JSON.stringify(merged) !== JSON.stringify(s)) {
                        parentsCache = null;
                        cacheResult = null;
                        state.settings = merged;
                        if (merged.childrenKey !== s.childrenKey) engine.refresh();
                    } else if (depthChanged) bump();
                },
                describe(viewIndex) {
                    const v = current();
                    const slot = slotAt(viewIndex);
                    if (!v || slot < 0) return null;
                    const k = keyOf(slot);
                    const lazy = (v.children.count[slot] as number) === 0 && isLazyRow(slot, v.children);
                    return {
                        childCount: v.children.count[slot] as number,
                        expanded: (v.children.count[slot] as number) > 0 || lazy ? effectiveOpen(slot, k, levelOf(slot)) : false,
                        key: k,
                        lazy,
                        level: levelOf(slot) + 1,
                        loading: loading.has(k)
                    } satisfies DataGridTreeNodeInfo;
                },
                drop(keys, targetKey, position, originalEvent) {
                    return dropNodes(keys, targetKey, position, originalEvent);
                },
                expandAll() {
                    if (serverLists() || (engine.getDataMode() !== 'client' && settings().hasChildrenKey))
                        throw new Error('DataGrid: expandAll is not available on a tree the server holds: it would ask for every folder. Set expandedKeys to the rows that should be open.');
                    const v = current();
                    if (!v) return;
                    const keys: DataGridKey[] = [];
                    for (let i = 0; i < v.rows.length; i++) {
                        const slot = v.rows[i] as number;
                        if ((v.children.count[slot] as number) > 0) keys.push(keyOf(slot));
                    }
                    forcedClosed.clear();
                    expansion.set(keys);
                    bump();
                    emitKeys();
                },
                expandTo(target) {
                    if (serverLists()) return false;
                    const v = current();
                    if (!v) return false;
                    const list = Array.isArray(target) ? (target as readonly DataGridKey[]) : [target as DataGridKey];
                    let found = false;
                    let changed = false;
                    expansion.materialize(() => defaultOpenKeys(v));
                    const parents = v.parents;
                    for (const wanted of list) {
                        const slot = engine.rowOfKey(wanted);
                        if (slot < 0) continue;
                        found = true;
                        for (let p = parents[slot] ?? -1; p >= 0; p = parents[p] ?? -1) {
                            const k = keyOf(p);
                            if (expansion.write(k, true)) changed = true;
                            forcedClosed.delete(k);
                        }
                    }
                    if (changed) {
                        bump();
                        emitKeys();
                    }
                    return found;
                },
                flatRows() {
                    const v = current();
                    if (!v) return [];
                    const out: DataGridFlatRow[] = [];
                    const visit = (slot: number, level: number): void => {
                        out.push({ key: keyOf(slot), kind: 'data', level, slot });
                        const start = v.children.start[slot] as number;
                        const count = v.children.count[slot] as number;
                        for (let c = 0; c < count; c++) visit(v.children.list[start + c] as number, level + 1);
                    };
                    for (const root of v.children.roots) visit(root, 1);
                    return out;
                },
                getExpandedKeys() {
                    const keys = expansion.keys();
                    if (keys) return keys;
                    const v = current();
                    return v ? defaultOpenKeys(v) : [];
                },
                isLoading: (k) => loading.has(normalizeKey(k)),
                isPartiallySelected(selection, k) {
                    const v = current();
                    const slot = engine.rowOfKey(k);
                    if (!v || slot < 0 || selected(selection, normalizeKey(k))) return false;
                    return descendants(v, slot, !settings().selectFilteredOut).some((child) => selected(selection, keyOf(child)));
                },
                move(viewIndex, direction, originalEvent) {
                    return moveNode(viewIndex, direction, originalEvent);
                },
                parentOf(k) {
                    const v = current();
                    const slot = engine.rowOfKey(k);
                    if (!v || slot < 0) return undefined;
                    const p = v.parents[slot] ?? -1;
                    return p < 0 ? null : keyOf(p);
                },
                rollsUp(k, field) {
                    const v = current();
                    const slot = engine.rowOfKey(k);
                    return !!v && slot >= 0 && rolledField(field) && (v.children.count[slot] as number) > 0;
                },
                setExpanded: (viewIndex, expanded) => setOpen(slotAt(viewIndex), expanded),
                setExpandedKeys(keys) {
                    current();
                    if (expansion.set(keys.map(normalizeKey))) {
                        forcedClosed.clear();
                        bump();
                        emitKeys();
                    }
                },
                setLoadChildren(load) {
                    loader = load;
                },
                serverTree() {
                    const s = settings();
                    return s.hasChildrenKey && engine.getDataMode() !== 'client' ? { childCountKey: s.childCountKey, hasChildrenKey: s.hasChildrenKey } : null;
                },
                setTreeMode(on) {
                    const s = settings();
                    if (s.treeMode === on) return;
                    parentsCache = null;
                    cacheResult = null;
                    state.settings = { ...s, treeMode: on };
                    engine.refresh();
                },
                stats: () => ({ builds }),
                subtree(k) {
                    const v = current();
                    const slot = engine.rowOfKey(k);
                    if (!v || slot < 0) return [];
                    return wholeOf(slot, v).map(keyOf);
                },
                toggle(viewIndex) {
                    const v = current();
                    const slot = slotAt(viewIndex);
                    if (!v || slot < 0 || !hasChildren(v, slot)) return false;
                    return setOpen(slot, !effectiveOpen(slot, keyOf(slot), levelOf(slot)));
                },
                toggleDetail: (viewIndex) => engine.use('detail')?.toggle(viewIndex) ?? false,
                toggleSelection(selection, k) {
                    const v = current();
                    const id = normalizeKey(k);
                    const slot = engine.rowOfKey(id);
                    if (!v || slot < 0) return selection;
                    const keys = new Set(selection.keys);
                    const partial = api.isPartiallySelected(selection, id);
                    const turnOn = partial || !selected(selection, id);
                    const set = (key: DataGridKey, on: boolean): void => {
                        if (on && !selectable(key)) return;
                        // With a select all the keys are the exceptions: a row is on when it is not in the set.
                        if (on === !selection.all) keys.add(key);
                        else keys.delete(key);
                    };
                    const isOn = (key: DataGridKey): boolean => (selection.all ? !keys.has(key) : keys.has(key));
                    for (const row of wholeOf(slot, v)) set(keyOf(row), turnOn);
                    // Settle the ancestors: one is on when every child of it that can be selected is on, whatever the filters hide.
                    const everyone = buildChildren(v.parents, engine.getSourceRows().order, engine.getSourceRows().length, engine.getSource().rowCount);
                    for (let p = v.parents[slot] ?? -1; p >= 0; p = v.parents[p] ?? -1) {
                        const start = everyone.start[p] as number;
                        const count = everyone.count[p] as number;
                        let all = true;
                        let considered = 0;
                        for (let c = 0; c < count && all; c++) {
                            const child = keyOf(everyone.list[start + c] as number);
                            if (!selectable(child)) continue;
                            considered++;
                            if (!isOn(child)) all = false;
                        }
                        if (considered > 0) set(keyOf(p), all);
                    }
                    return { all: selection.all, keys, ranges: selection.ranges };
                },
                total(field) {
                    const v = current();
                    const aggregation = engine.getColumnDef(field)?.aggregate;
                    if (!v || aggregation === undefined) return undefined;
                    const leaves: number[] = [];
                    for (let i = 0; i < v.rows.length; i++) {
                        const slot = v.rows[i] as number;
                        if ((v.children.count[slot] as number) === 0) leaves.push(slot);
                    }
                    return aggregateRows(leaves, field, aggregation, (r, f) => engine.getValueOfRow(r, f), 'zero');
                }
            };

            /* ------------------------------------------------------------------------------------------------------------------------ */
            /* Moves                                                                                                                    */
            /* ------------------------------------------------------------------------------------------------------------------------ */

            const rowLabel = (slot: number): string => {
                const field = engine.columns.visible()[0];
                return field === undefined ? String(keyOf(slot)) : engine.getFormattedOfRow(slot, field);
            };
            const blocked = (): boolean => engine.getSort().some((s) => s.order !== 0) || engine.use('filter')?.isFiltered() === true;
            const refuse = (slot: number): boolean => {
                engine.announce(fillText(engine.localeText().rowCannotMove, { row: slot >= 0 ? rowLabel(slot) : '' }));
                return false;
            };
            const movingKeys = (k: DataGridKey): DataGridKey[] => {
                const selection = engine.getSelection();
                if (selected(selection, k) && !selection.all && selection.keys.size > 1) {
                    const v = current();
                    if (v) return [...v.rows].filter((slot) => selection.keys.has(keyOf(slot))).map(keyOf);
                }
                return [k];
            };
            const dropNodes = (keys: readonly DataGridKey[], targetKey: DataGridKey, position: DataGridRowMovePosition, originalEvent: Event): boolean => {
                const v = current();
                const first = keys[0];
                if (!v || first === undefined) return false;
                const targetSlot = engine.rowOfKey(targetKey);
                const slots = keys.map((k) => engine.rowOfKey(k));
                if (targetSlot < 0 || slots.some((s) => s < 0)) return refuse(slots[0] ?? -1);
                if (blocked()) return refuse(slots[0] as number);
                const moving = new Set(slots);
                for (let at = targetSlot; at >= 0; at = v.parents[at] ?? -1) if (moving.has(at)) return refuse(slots[0] as number);
                const parentSlot = position === 'inside' ? targetSlot : (v.parents[targetSlot] ?? -1);
                const parentKey = parentSlot < 0 ? null : keyOf(parentSlot);
                const key = normalizeKey(first);
                const ordered = [...v.rows].filter((slot) => moving.has(slot)).map(keyOf);
                const event = { data: engine.getItemOfRow(slots[0] as number), key, keys: ordered.length > 0 ? ordered : [key], originalEvent, parentKey, position, targetKey: normalizeKey(targetKey) };
                engine.events.emit('rowMove', event);
                const t = engine.localeText();
                const many = event.keys.length > 1;
                const row = many ? (t.rowsMoving ? fillText(typeof t.rowsMoving === 'string' ? t.rowsMoving : t.rowsMoving.other, { count: event.keys.length }) : `${event.keys.length}`) : rowLabel(slots[0] as number);
                engine.announce(fillText(t[movePositionText(position)], { row, target: rowLabel(targetSlot) }));
                return true;
            };
            const moveNode = (viewIndex: number, direction: 'in' | 'up' | 'down' | 'out', originalEvent: Event): boolean => {
                const v = current();
                const slot = slotAt(viewIndex);
                if (!v || slot < 0) return false;
                const parent = v.parents[slot] ?? -1;
                const siblings = (): { list: Int32Array; start: number; count: number } => {
                    if (parent >= 0) return { count: v.children.count[parent] as number, list: v.children.list, start: v.children.start[parent] as number };
                    return { count: v.children.roots.length, list: v.children.roots, start: 0 };
                };
                const { count, list, start } = siblings();
                let at = -1;
                for (let i = 0; i < count; i++) if (list[start + i] === slot) at = i;
                const k = keyOf(slot);
                if (blocked()) return refuse(slot);
                const keys = movingKeys(k);
                switch (direction) {
                    case 'up':
                        return at > 0 ? dropNodes(keys, keyOf(list[start + at - 1] as number), 'before', originalEvent) : refuse(slot);
                    case 'down':
                        return at >= 0 && at < count - 1 ? dropNodes(keys, keyOf(list[start + at + 1] as number), 'after', originalEvent) : refuse(slot);
                    case 'in':
                        return at > 0 ? dropNodes(keys, keyOf(list[start + at - 1] as number), 'inside', originalEvent) : refuse(slot);
                    case 'out':
                        return parent >= 0 ? dropNodes(keys, keyOf(parent), 'after', originalEvent) : refuse(slot);
                }
            };

            context.registerCommand('tree.expandAll', () => (api.expandAll(), true), { description: 'Open every node of the tree.' });
            context.registerCommand('tree.collapseAll', () => (api.collapseAll(), true), { description: 'Close every node of the tree.' });
            context.registerCommand(
                'tree.expandTo',
                (ctx) => {
                    const target = ctx.args?.['key'];
                    if (target === undefined || target === null) return false;
                    return api.expandTo(target as DataGridKey | readonly DataGridKey[]);
                },
                { args: { key: 'key: the node, or a list of nodes, to show' }, description: 'Open the ancestors of a node so it shows in the view.' }
            );
            context.persistState({
                restore(value) {
                    const saved = value as { expanded?: unknown } | null;
                    if (saved && Array.isArray(saved.expanded)) api.setExpandedKeys(saved.expanded as DataGridKey[]);
                },
                save: () => ({ expanded: expansion.keys() ?? undefined })
            });
            return api;
        },
        {
            conflicts: ['group', 'pivot'],
            contributes: { commands: ['tree.expandAll', 'tree.collapseAll', 'tree.expandTo'] },
            interactsWith: ['sort', 'filter', 'selection', 'pagination', 'frozen', 'detail', 'editing'],
            modeConflicts: { infinite: ['detail'], server: ['detail'] },
            modes: ['client', 'server', 'infinite']
        }
    );
    return options ? withPluginOptions(plugin, options) : plugin;
}

/** Whether a row id is the loading placeholder of a node (kept here for callers that decode ids by hand). */
export function isLoadingRowId(id: number): boolean {
    return rowIdKind(id) === ROW_ID_LOADING;
}

/** The slot of the node a loading placeholder belongs to. */
export function loadingRowOwner(id: number): number {
    return rowIdPayload(id);
}
