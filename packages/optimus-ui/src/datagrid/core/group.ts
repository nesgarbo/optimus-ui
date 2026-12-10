/**
 * `groupPlugin(options)`: row groups with group rows that open and close, aggregates, footers and sticky headers; the runs `groupRowsBy`
 * gives a grid that has no group plugin; and the model of the group panel.
 *
 * The plugin runs in the `group` stage, after the filters and the sort, so a sort orders the rows inside every group and a filter removes the
 * groups it empties. Groups are in the order their first row appears. A group header, a group footer and a data row are ids of the row index
 * (see `row-structure.ts`); the structure of every row is read from them.
 */
import type {
    DataGridAggregation,
    DataGridFlatRow,
    DataGridGroupApi,
    DataGridGroupInfo,
    DataGridGroupMeta,
    DataGridGroupOptions,
    DataGridGroupStats,
    DataGridKey,
    DataGridPlugin,
    DataGridRowStructure,
    DataGridStickyGroup,
    DataGridStructureBase,
    RowIndex
} from '@openng/optimus-ui/types/datagrid';
import { isAggregateFunctionName } from './aggregate';
import type { DataGridEngine } from './engine';
import { ExpansionState } from './expansion';
import { aggregateRows, buildGroupTree, buildGroupTreeFromIds, layoutGroups, nodeAggregate, nodeAggregates, type GroupNode, type GroupTree } from './group-tree';
import { defineDataGridPlugin, withPluginOptions } from './plugin';
import { createRowIndex } from './rows';
import type { DataGridHierModel } from './server-hier';
import { groupValueText, isDataRowId, makeRowId, rowIdKind, rowIdPayload, ROW_ID_FOOTER, ROW_ID_GROUP } from './row-structure';
import { deepEqual } from './util';

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Runs: `groupRowsBy` without group rows                                                                                               */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** The runs of neighbouring data rows of a view that share the value of a field, by view row. */
export interface DataGridRunTable {
    readonly field: string;
    readonly version: number;
    /** The run of a view row, or -1 for a row that is no data row. */
    readonly runOf: Int32Array;
    readonly count: number[];
    readonly first: number[];
    readonly last: number[];
    readonly value: unknown[];
}

/** Finds the runs of equal values of a field over the data rows of an index. A row that is no data row ends the run. */
export function computeGroupRuns(index: RowIndex, field: string, valueOf: (slot: number, field: string) => unknown): DataGridRunTable {
    const runOf = new Int32Array(index.length).fill(-1);
    const count: number[] = [];
    const first: number[] = [];
    const last: number[] = [];
    const value: unknown[] = [];
    let text: string | null = null;
    let current = -1;
    for (let i = 0; i < index.length; i++) {
        const id = index.order[i] as number;
        if (!isDataRowId(id)) {
            text = null;
            continue;
        }
        const raw = valueOf(id, field);
        const next = groupValueText(raw);
        if (current < 0 || text !== next) {
            current = count.length;
            count.push(0);
            first.push(i);
            last.push(i);
            value.push(raw);
            text = next;
        }
        count[current] = (count[current] as number) + 1;
        last[current] = i;
        runOf[i] = current;
    }
    return { count, field, first, last, runOf, value, version: index.version };
}

/** The `groupMeta` of a view row from a table of runs, or null for a row that is no data row. */
export function groupMetaOf(table: DataGridRunTable, viewIndex: number): DataGridGroupMeta | null {
    const run = table.runOf[viewIndex] ?? -1;
    if (run < 0) return null;
    return {
        groupCount: table.count[run] as number,
        groupIndex: run,
        groupValue: table.value[run],
        isGroupEnd: table.last[run] === viewIndex,
        isGroupStart: table.first[run] === viewIndex
    };
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* The plugin                                                                                                                           */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

interface GroupSlice {
    readonly aggregations: Readonly<Record<string, DataGridAggregation>>;
    readonly by: readonly string[];
    readonly footers: boolean;
    /** Changes with every opening and closing, so the stage lays the view out again. */
    readonly rev: number;
}

interface Built {
    readonly base: DataGridStructureBase;
    readonly tree: GroupTree;
    readonly treeKey: string;
    result: RowIndex | null;
    viewKey: string;
}

function sameFields(a: readonly string[], b: readonly string[]): boolean {
    return a.length === b.length && a.every((field, i) => field === b[i]);
}

function normalizeFields(fields: readonly string[] | undefined): readonly string[] {
    const out: string[] = [];
    for (const field of fields ?? []) if (typeof field === 'string' && field !== '' && !out.includes(field)) out.push(field);
    return out;
}

/** The group plugin. */
export function groupPlugin(options?: DataGridGroupOptions): DataGridPlugin<DataGridGroupOptions, DataGridGroupApi> {
    const plugin = defineDataGridPlugin<DataGridGroupOptions, DataGridGroupApi>(
        'group',
        (context) => {
            const engine = context.engine as DataGridEngine;
            const init = context.options ?? {};
            const state = context.defineState({ group: { aggregations: init.aggregations ?? {}, by: normalizeFields(init.by), footers: init.footers === true, rev: 0 } as GroupSlice }, { core: true });
            const expansion = new ExpansionState<string>();
            expansion.setDepth(init.defaultExpandedDepth ?? 0);
            const stats: DataGridGroupStats = { aggregatePasses: 0, builds: 0, groupUpdates: 0, placements: 0, rowPasses: 0 };
            let built: Built | null = null;
            /** The last view the stage laid out, shown while a worker makes the groups of a new grouping. */
            let shown: RowIndex | null = null;

            const paused = (): boolean => engine.use('pivot')?.isActive() === true;
            const valueOf = (slot: number, field: string): unknown => engine.getValueOfRow(slot, field);
            const aggregationOf = (field: string): DataGridAggregation | undefined => state.group.aggregations[field] ?? engine.getColumnDef(field)?.aggregate;
            const aggregatedFields = (): readonly string[] => {
                const fields = new Set<string>(Object.keys(state.group.aggregations));
                for (const field of engine.columns.fields()) if (engine.getColumnDef(field)?.aggregate !== undefined) fields.add(field);
                return [...fields].filter((field) => aggregationOf(field) !== undefined);
            };
            const isOpen = (node: GroupNode): boolean => expansion.isOpen(node.key, node.level);

            const makeBase = (tree: GroupTree): DataGridStructureBase => ({
                aggregateOfId(id, field) {
                    const kind = rowIdKind(id);
                    if (kind !== ROW_ID_GROUP && kind !== ROW_ID_FOOTER) return undefined;
                    const node = tree.nodes[id & 0x1fffffff];
                    if (!node) return undefined;
                    stats.aggregatePasses++;
                    return nodeAggregate(node, field, aggregationOf(field), valueOf, kind === ROW_ID_FOOTER);
                },
                dataRows: tree.dataRows,
                groupKey: (ordinal) => tree.nodes[ordinal]?.key ?? '',
                groupLabel: (ordinal) => {
                    const node = tree.nodes[ordinal];
                    return node ? engine.formatValue(node.field, node.value, 'label') : '';
                },
                rollsUp: false,
                structureOfId(id): DataGridRowStructure | null {
                    const kind = rowIdKind(id);
                    if (kind === ROW_ID_GROUP) {
                        const node = tree.nodes[rowIdPayload(id)];
                        return node ? { expanded: isOpen(node), kind: 'group', level: node.level + 1, posInSet: node.index + 1, setSize: node.siblings } : null;
                    }
                    if (kind === ROW_ID_FOOTER) {
                        const node = tree.nodes[rowIdPayload(id)];
                        return node ? { expanded: null, kind: 'group', level: node.level + 1, posInSet: node.siblings + 1, setSize: node.siblings + 1 } : null;
                    }
                    if (!isDataRowId(id)) return null;
                    const leaf = tree.nodes[tree.leafOf[id] ?? -1];
                    return leaf ? { expanded: null, kind: 'data', level: tree.by.length + 1, posInSet: (tree.posOf[id] ?? 0) + 1, setSize: leaf.rows.length } : null;
                }
            });

            context.defineStage('group', (ctx) => {
                const slice = state.group;
                // Grouping on the server: the server plugin holds the lists of the open groups and the grid lays out what it has loaded.
                if (ctx.dataMode !== 'client') {
                    const model = slice.by.length > 0 && !paused() ? (engine.use('server')?.hierarchy() as DataGridHierModel | null | undefined) : null;
                    if (!model || model.mode !== 'group') {
                        built = null;
                        return ctx.input;
                    }
                    const serverKey = ['server', model.version, slice.by.join('\u0001'), ctx.dataVersion, ctx.rowsVersion].join('|');
                    if (!built || built.treeKey !== serverKey) {
                        const tree = model.groupTree();
                        built = { base: makeBase(tree), result: null, tree, treeKey: serverKey, viewKey: '' };
                    }
                    const serverView = `${expansion.version}|${expansion.depth}`;
                    if (built.result && built.viewKey === serverView) return built.result;
                    const laid = layoutGroups(built.tree, isOpen, { footers: false, leafRows: true, makeFooter: (node) => makeRowId(ROW_ID_FOOTER, node.ordinal), makeHeader: (node) => makeRowId(ROW_ID_GROUP, node.ordinal) });
                    built.result = createRowIndex(laid.order, laid.order.length, { depths: laid.depths, structure: built.base });
                    built.viewKey = serverView;
                    return built.result;
                }
                if (paused() || slice.by.length === 0) {
                    built = null;
                    return ctx.input;
                }
                const treeKey = [ctx.input.version, slice.by.join('\u0001'), ctx.dataVersion, ctx.rowsVersion].join('|');
                if (!built || built.treeKey !== treeKey) {
                    // `dataGridWorker()`: from the threshold on, the group of every row is found in the worker and the groups are made from the ids.
                    const ids = ctx.compute?.keys?.(ctx, ctx.input, slice.by, (field) => ({ dataType: engine.getDataType(field), def: engine.getColumnDef(field) }), `group|${treeKey}`);
                    // The groups on screen stay until the answer comes (nothing, the first time).
                    if (ids === null) return built?.result ?? shown ?? ctx.rowIndex(new Uint32Array(0), 0);
                    stats.builds++;
                    const tree = ids
                        ? buildGroupTreeFromIds(ctx.input.order, ctx.input.length, ctx.source.rowCount, slice.by, ids, (slot, field) => ctx.source.getValue(slot, field))
                        : buildGroupTree(ctx.input.order, ctx.input.length, ctx.source.rowCount, slice.by, (slot, field) => ctx.source.getValue(slot, field));
                    built = { base: makeBase(tree), result: null, tree, treeKey, viewKey: '' };
                }
                const viewKey = `${expansion.version}|${slice.footers}|${expansion.depth}`;
                if (built.result && built.viewKey === viewKey) return (shown = built.result);
                const { depths, order } = layoutGroups(built.tree, isOpen, {
                    footers: slice.footers,
                    leafRows: true,
                    makeFooter: (node) => makeRowId(ROW_ID_FOOTER, node.ordinal),
                    makeHeader: (node) => makeRowId(ROW_ID_GROUP, node.ordinal)
                });
                built.result = createRowIndex(order, order.length, { depths, structure: built.base });
                built.viewKey = viewKey;
                shown = built.result;
                return built.result;
            });

            /** The view the plugin laid out, made now if a change is waiting. */
            const current = (): Built | null => {
                engine.getRowIndex();
                return built;
            };
            const nodeAt = (viewIndex: number, kinds: readonly number[] = [ROW_ID_GROUP]): GroupNode | null => {
                const b = current();
                if (!b) return null;
                const index = engine.getRowIndex();
                if (viewIndex < 0 || viewIndex >= index.length) return null;
                const id = index.order[viewIndex] as number;
                if (!kinds.includes(rowIdKind(id))) return null;
                return b.tree.nodes[rowIdPayload(id)] ?? null;
            };
            const infoOf = (node: GroupNode, expanded: boolean): DataGridGroupInfo => ({ count: node.count ?? node.rows.length, expanded, field: node.field, key: node.key, level: node.level + 1, value: node.value });
            const defaultOpenKeys = (): string[] => {
                const nodes = built?.tree.nodes ?? [];
                return nodes.filter((node) => expansion.depth < 0 || node.level < expansion.depth).map((node) => node.key);
            };
            const commit = (emit: boolean): void => {
                state.group = { ...state.group, rev: state.group.rev + 1 };
                if (emit) engine.events.emit('expandedGroupsChange', api.getExpandedKeys());
            };
            const setOpen = (node: GroupNode, open: boolean): boolean => {
                if (expansion.isOpen(node.key, node.level) === open) return false;
                expansion.materialize(defaultOpenKeys);
                expansion.write(node.key, open);
                commit(true);
                return true;
            };

            const api: DataGridGroupApi = {
                aggregate(viewIndex, field) {
                    const b = current();
                    const index = engine.getRowIndex();
                    return b && viewIndex >= 0 && viewIndex < index.length ? b.base.aggregateOfId(index.order[viewIndex] as number, field) : undefined;
                },
                aggregatedFields,
                aggregates(viewIndex) {
                    const node = nodeAt(viewIndex);
                    return node ? nodeAggregates(node, aggregatedFields(), aggregationOf, valueOf) : {};
                },
                aggregationOf,
                collapseAll() {
                    current();
                    if (expansion.set([])) commit(true);
                },
                configure(next) {
                    const slice = state.group;
                    const aggregations = next.aggregations ?? slice.aggregations;
                    const footers = next.footers ?? slice.footers;
                    let changed = false;
                    if (next.defaultExpandedDepth !== undefined && expansion.setDepth(next.defaultExpandedDepth)) changed = true;
                    if (aggregations !== slice.aggregations || footers !== slice.footers) {
                        built = null;
                        state.group = { ...slice, aggregations, footers };
                        changed = false;
                    }
                    if (changed) commit(false);
                },
                describe(viewIndex) {
                    const node = nodeAt(viewIndex);
                    return node ? infoOf(node, isOpen(node)) : null;
                },
                describeFooter(viewIndex) {
                    const node = nodeAt(viewIndex, [ROW_ID_FOOTER]);
                    return node ? infoOf(node, true) : null;
                },
                expandAll() {
                    if (engine.getDataMode() !== 'client') throw new Error('DataGrid: expandAllRows is not available while the server groups the rows: it would ask for every group. Open the groups the user needs with expandedGroups.');
                    const b = current();
                    if (!b) return;
                    if (expansion.set(b.tree.nodes.map((node) => node.key))) commit(true);
                },
                expandTo(key) {
                    const b = current();
                    const slot = engine.rowOfKey(key);
                    if (!b || slot < 0) return false;
                    let node: GroupNode | null = b.tree.nodes[b.tree.leafOf[slot] ?? -1] ?? null;
                    if (!node) return false;
                    expansion.materialize(defaultOpenKeys);
                    let changed = false;
                    for (; node; node = node.parent) if (expansion.write(node.key, true)) changed = true;
                    if (changed) commit(true);
                    return true;
                },
                flatRows() {
                    const b = current();
                    if (!b) return [];
                    const out: DataGridFlatRow[] = [];
                    const footers = state.group.footers;
                    const visit = (node: GroupNode): void => {
                        out.push({ aggregates: nodeAggregates(node, aggregatedFields(), aggregationOf, valueOf), count: node.count ?? node.rows.length, field: node.field, key: node.key, kind: 'group', level: node.level + 1, value: node.value });
                        if (node.children) for (const child of node.children) visit(child);
                        else for (const slot of node.rows) out.push({ key: engine.getSource().getKey(slot), kind: 'data', level: node.level + 2, slot });
                        if (footers)
                            out.push({ aggregates: nodeAggregates(node, aggregatedFields(), aggregationOf, valueOf, true), count: node.rows.length, field: node.field, key: node.key, kind: 'footer', level: node.level + 1, value: node.value });
                    };
                    for (const root of b.tree.roots) visit(root);
                    return out;
                },
                footerAggregates(viewIndex) {
                    const node = nodeAt(viewIndex, [ROW_ID_FOOTER]);
                    return node ? nodeAggregates(node, aggregatedFields(), aggregationOf, valueOf, true) : {};
                },
                footers: () => state.group.footers,
                getExpandedKeys() {
                    const keys = expansion.keys();
                    if (keys) return keys;
                    current();
                    return defaultOpenKeys();
                },
                getGroupBy: () => state.group.by,
                isFooter: (viewIndex) => nodeAt(viewIndex, [ROW_ID_FOOTER]) !== null,
                isPaused: paused,
                keysOf(viewIndex) {
                    const node = nodeAt(viewIndex, [ROW_ID_GROUP, ROW_ID_FOOTER]);
                    if (!node) return [];
                    const source = engine.getSource();
                    return node.rows.map((slot) => source.getKey(slot));
                },
                setExpanded(viewIndex, expanded) {
                    const node = nodeAt(viewIndex);
                    return node ? setOpen(node, expanded) : false;
                },
                setExpandedKeys(keys) {
                    current();
                    if (expansion.set(keys)) commit(true);
                },
                setGroupBy(fields) {
                    const next = normalizeFields(fields);
                    if (sameFields(next, state.group.by)) return;
                    built = null;
                    state.group = { ...state.group, by: next };
                    engine.events.emit('groupRowsByChange', next);
                },
                stats: () => stats,
                stickyGroups(viewIndex) {
                    const b = current();
                    if (!b || engine.frozenRowCount() > 0) return [];
                    const index = engine.getRowIndex();
                    if (viewIndex < 0 || viewIndex >= index.length) return [];
                    const id = index.order[viewIndex] as number;
                    let node: GroupNode | null;
                    if (isDataRowId(id)) node = b.tree.nodes[b.tree.leafOf[id] ?? -1] ?? null;
                    else if (rowIdKind(id) === ROW_ID_GROUP) node = b.tree.nodes[rowIdPayload(id)]?.parent ?? null;
                    else if (rowIdKind(id) === ROW_ID_FOOTER) node = b.tree.nodes[rowIdPayload(id)] ?? null;
                    else node = null;
                    const chain: GroupNode[] = [];
                    for (; node; node = node.parent) chain.unshift(node);
                    if (chain.length === 0) return [];
                    const headers = new Map<number, number>();
                    const wanted = new Set(chain.map((n) => n.ordinal));
                    for (let i = viewIndex; i >= 0 && headers.size < wanted.size; i--) {
                        const rid = index.order[i] as number;
                        if (rowIdKind(rid) === ROW_ID_GROUP && wanted.has(rowIdPayload(rid))) headers.set(rowIdPayload(rid), i);
                    }
                    const out: DataGridStickyGroup[] = [];
                    for (const n of chain) {
                        const header = headers.get(n.ordinal);
                        if (header === undefined) continue;
                        let end = header + 1;
                        const depths = index.depths;
                        while (end < index.length) {
                            const rid = index.order[end] as number;
                            const d = depths?.[end] ?? 0;
                            if (d > n.level) end++;
                            else if (rowIdKind(rid) === ROW_ID_FOOTER && rowIdPayload(rid) === n.ordinal) {
                                end++;
                                break;
                            } else break;
                        }
                        out.push({ endsAt: end, level: n.level + 1, viewIndex: header });
                    }
                    return out;
                },
                toggle(viewIndex) {
                    const node = nodeAt(viewIndex);
                    return node ? setOpen(node, !isOpen(node)) : false;
                },
                toggleDetail: (viewIndex) => engine.use('detail')?.toggle(viewIndex) ?? false,
                total(field) {
                    const b = current();
                    if (!b) return engine.total(field);
                    const aggregation = aggregationOf(field);
                    return aggregation === undefined ? undefined : aggregateRows(b.tree.dataRows, field, aggregation, valueOf, 'zero');
                },
                totals() {
                    const out: Record<string, unknown> = {};
                    for (const field of aggregatedFields()) out[field] = api.total(field);
                    return out;
                }
            };

            context.registerCommand(
                'group.by',
                (ctx) => {
                    const fields = ctx.args?.['fields'];
                    if (!Array.isArray(fields) || !fields.every((field) => typeof field === 'string')) return false;
                    api.setGroupBy(fields as string[]);
                    return true;
                },
                { args: { fields: 'list: the fields to group by, outermost first' }, description: 'Group the rows by fields, or remove the grouping with an empty list.' }
            );
            context.registerCommand('group.expandAll', () => (api.expandAll(), true), { description: 'Open every group.' });
            context.registerCommand('group.collapseAll', () => (api.collapseAll(), true), { description: 'Close every group.' });
            context.persistState({
                restore(value) {
                    const saved = value as { by?: unknown; expanded?: unknown } | null;
                    if (!saved || typeof saved !== 'object') return;
                    if (Array.isArray(saved.by)) api.setGroupBy(saved.by.filter((field): field is string => typeof field === 'string'));
                    if (Array.isArray(saved.expanded)) api.setExpandedKeys(saved.expanded.filter((key): key is string => typeof key === 'string'));
                },
                save: () => ({ by: state.group.by, expanded: expansion.keys() ?? undefined })
            });
            return api;
        },
        {
            contributes: { commands: ['group.by', 'group.expandAll', 'group.collapseAll'], stateKeys: ['group'] },
            conflicts: ['tree'],
            interactsWith: ['sort', 'filter', 'selection', 'pagination', 'frozen', 'detail', 'pivot'],
            modeConflicts: { infinite: ['detail'], server: ['detail'] },
            modes: ['client', 'server', 'infinite']
        }
    );
    return options ? withPluginOptions(plugin, options) : plugin;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* The model of the group panel                                                                                                         */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** A level of the grouping, or a column that can become one. */
export interface DataGridGroupPanelLevel {
    readonly field: string;
    readonly title: string;
}

/** The levels after moving one of them `delta` places (-1 out, 1 in). The same fields come back when it cannot move. */
export function moveGroupLevel(by: readonly string[], field: string, delta: number): readonly string[] {
    const from = by.indexOf(field);
    if (from < 0) return by;
    const to = Math.max(0, Math.min(by.length - 1, from + Math.trunc(delta)));
    return moveGroupLevelTo(by, field, to);
}

/** The levels with a field put at an index (a field already in the list moves; one that is not joins it). */
export function moveGroupLevelTo(by: readonly string[], field: string, index?: number): readonly string[] {
    const without = by.filter((item) => item !== field);
    const at = index === undefined ? without.length : Math.max(0, Math.min(without.length, Math.trunc(index)));
    return [...without.slice(0, at), field, ...without.slice(at)];
}

/** The levels without a field. */
export function removeGroupLevel(by: readonly string[], field: string): readonly string[] {
    return by.filter((item) => item !== field);
}

/** What the group panel of the Angular layer reads and changes. Needs `groupPlugin()`; without it the panel is disabled. */
export interface DataGridGroupPanelModel {
    add(field: string): boolean;
    /** The columns that can become a level. */
    choices(): readonly DataGridGroupPanelLevel[];
    /** Whether the panel shows the levels and changes nothing: without the group plugin, or while the pivot is on. */
    disabled(): boolean;
    /** The levels, outermost first. */
    levels(): readonly DataGridGroupPanelLevel[];
    move(field: string, delta: number): boolean;
    moveTo(field: string, index?: number): boolean;
    remove(field: string): boolean;
}

/** The model of the group panel of a grid. */
export function createGroupPanelModel(engine: DataGridEngine): DataGridGroupPanelModel {
    const titleOf = (field: string): string => engine.titleOf(field);
    const api = (): DataGridGroupApi | undefined => engine.use('group');
    const disabled = (): boolean => {
        const group = api();
        return !group || group.isPaused();
    };
    const text = (key: 'groupAdded' | 'groupMoved' | 'groupRemoved', field: string, position?: number): void => {
        const template = engine.localeText()[key];
        if (typeof template === 'string')
            engine.announce(
                template
                    .replace('{field}', titleOf(field))
                    .replace('{value}', titleOf(field))
                    .replace('{position}', String(position ?? ''))
                    .replace('{level}', String(position ?? ''))
            );
    };
    const write = (next: readonly string[]): boolean => {
        const group = api();
        if (!group || disabled() || sameFields(next, group.getGroupBy())) return false;
        group.setGroupBy(next);
        return true;
    };
    return {
        add(field) {
            const group = api();
            if (!group || disabled() || group.getGroupBy().includes(field) || !engine.columns.has(field)) return false;
            const done = write(moveGroupLevelTo(group.getGroupBy(), field));
            if (done) text('groupAdded', field);
            return done;
        },
        choices() {
            const by = api()?.getGroupBy() ?? [];
            return engine.columns
                .fields()
                .filter((field) => !by.includes(field) && !field.startsWith('pivot:'))
                .map((field) => ({ field, title: titleOf(field) }));
        },
        disabled,
        levels: () => (api()?.getGroupBy() ?? []).map((field) => ({ field, title: titleOf(field) })),
        move(field, delta) {
            const group = api();
            if (!group) return false;
            const done = write(moveGroupLevel(group.getGroupBy(), field, delta));
            if (done) text('groupMoved', field, group.getGroupBy().indexOf(field) + 1);
            return done;
        },
        moveTo(field, index) {
            const group = api();
            if (!group || !engine.columns.has(field)) return false;
            const had = group.getGroupBy().includes(field);
            const done = write(moveGroupLevelTo(group.getGroupBy(), field, index));
            if (done) text(had ? 'groupMoved' : 'groupAdded', field, group.getGroupBy().indexOf(field) + 1);
            return done;
        },
        remove(field) {
            const group = api();
            if (!group || !group.getGroupBy().includes(field)) return false;
            const done = write(removeGroupLevel(group.getGroupBy(), field));
            if (done) text('groupRemoved', field);
            return done;
        }
    };
}

/** Whether a value is the name of a built in aggregation (kept here so the group tests read one import). */
export { isAggregateFunctionName };

/** Keys of the groups of a path of values, outermost first: `groupKey` for each prefix. */
export function groupKeysOfPath(path: readonly unknown[]): string[] {
    const keys: string[] = [];
    for (let i = 1; i <= path.length; i++) keys.push(JSON.stringify(path.slice(0, i).map(groupValueText)));
    return keys;
}

/** The keys of a list, as they are compared: used to tell whether a saved list is the one a grid has. */
export function sameKeyList(a: readonly DataGridKey[] | undefined, b: readonly DataGridKey[] | undefined): boolean {
    return deepEqual(a ? [...a].sort() : a, b ? [...b].sort() : b);
}
