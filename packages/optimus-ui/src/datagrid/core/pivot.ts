/**
 * `pivotPlugin(options)`: pivot mode. One field down the side (row groups), others across the top (generated columns), and an aggregate in every
 * cell. While the mode is on the generated columns replace the declared ones, the view holds row groups only (leaf groups have no rows below
 * them), and the group plugin is paused. Filters and the global filter narrow the rows before they are summed.
 *
 * The cells are made when a view row asks for them, so a pivot of thousands of columns costs what the cells in view cost. The columns come from
 * the rows that are in view, so a filter that removes a key removes its columns.
 */
import type {
    DataGridAggregateReducer,
    DataGridAggregation,
    DataGridBlockPivot,
    DataGridBlockPivotColumn,
    DataGridColumnDef,
    DataGridColumnState,
    DataGridDataType,
    DataGridFlatRow,
    DataGridGroupInfo,
    DataGridLocaleText,
    DataGridPivotApi,
    DataGridPivotColumnField,
    DataGridPivotError,
    DataGridPivotHeaderCell,
    DataGridPivotLayout,
    DataGridPivotModel,
    DataGridPivotOptions,
    DataGridPivotResultColumn,
    DataGridPivotStats,
    DataGridPivotTotalPlacement,
    DataGridPivotValue,
    DataGridPlugin,
    DataGridRowStructure,
    DataGridSortMeta,
    DataGridStructureBase,
    RowIndex
} from '@openng/optimus-ui/types/datagrid';
import { DATA_GRID_AGGREGATE_FUNCTIONS, isAggregateFunctionName, reduceAggregation } from './aggregate';
import type { DataGridEngine } from './engine';
import type { DataGridHierModel } from './server-hier';
import { ExpansionState } from './expansion';
import { buildGroupTree, buildGroupTreeFromIds, layoutGroups, type GroupNode, type GroupTree } from './group-tree';
import { dataGridError, defineDataGridPlugin, withPluginOptions } from './plugin';
import { createRowIndex } from './rows';
import { groupValueText, isDataRowId, makeRowId, rowIdKind, rowIdPayload, ROW_ID_GROUP } from './row-structure';
import { fillText, isEmptyValue } from './util';

/** Prefix of every generated column. */
export const PIVOT_FIELD_PREFIX = 'pivot:';
/** The generated column that holds the row groups. */
export const PIVOT_GROUP_FIELD = 'pivot:group';
/** Most cells a pivot may hold; past it the pivot is refused. */
export const PIVOT_MAX_CELLS = 16_777_216;
/** Generated columns after which the pivot is refused, unless `maxColumns` says otherwise. */
export const PIVOT_DEFAULT_MAX_COLUMNS = 1000;

/** English texts of the pivot headers, under the `localeText` of the grid and the `labels` option. */
export const DEFAULT_PIVOT_LABELS: Readonly<Record<string, string>> = {
    pivotBlank: '(Blank)',
    pivotGroupColumn: 'Group',
    pivotHeaderSeparator: ', ',
    pivotValueHeader: '{value} ({aggregation})'
};

/** The English names of the built in aggregations. */
export const DEFAULT_PIVOT_AGGREGATION_NAMES: Readonly<Record<string, string>> = { avg: 'Average', count: 'Count', first: 'First', last: 'Last', max: 'Max', min: 'Min', sum: 'Sum' };

interface PivotSlice {
    readonly active: boolean;
    readonly columns: readonly (string | DataGridPivotColumnField)[];
    readonly config: PivotSettings;
    readonly rev: number;
    readonly rows: readonly string[];
    readonly values: readonly DataGridPivotValue[];
}

interface PivotSettings {
    readonly aggregations: Readonly<Record<string, DataGridAggregateReducer>>;
    readonly grandTotalRow: 'top' | 'bottom' | false;
    readonly labels: Partial<DataGridLocaleText> | undefined;
    readonly maxColumns: number;
    readonly subtotalColumns: DataGridPivotTotalPlacement;
    readonly titleOf: ((field: string) => string) | undefined;
    readonly totalColumns: DataGridPivotTotalPlacement;
}

/** A value of the pivot with its resolved aggregation. */
interface ResolvedValue {
    readonly aggName: string;
    readonly aggregation: DataGridAggregation | DataGridAggregateReducer | undefined;
    readonly field: string;
    readonly id: string;
    readonly source: DataGridPivotValue;
}

/** A pivot key: a distinct value of a pivot field under its outer keys. */
interface KeyNode {
    readonly children: KeyNode[];
    hi: number;
    readonly level: number;
    lo: number;
    readonly map: Map<string, KeyNode>;
    readonly parent: KeyNode | null;
    readonly text: string;
    readonly texts: string[];
    readonly value: unknown;
    /** Order the leaf was found in, before the keys are sorted. */
    creation: number;
}

/** A generated column with the leaves it covers. */
interface ResultColumn extends DataGridPivotResultColumn {
    readonly hi: number;
    readonly lo: number;
    /** The field of the row that holds the cell when the server named it. */
    readonly serverField?: string;
    readonly valueIndex: number;
    /** The id of the header cell it belongs to at each header row, so neighbours that share it merge. */
    readonly cells: readonly { id: string; kind: 'key' | 'total' | 'label'; title: string }[];
}

/** What the rows made of a pivot: the groups, the columns and the way to read a cell. */
interface Computed {
    readonly colError: DataGridPivotError | null;
    readonly columns: readonly ResultColumn[];
    readonly layout: DataGridPivotLayout;
    /** The leaf (the place among the pivot keys, from 0) of every source row. */
    readonly leafOf: Int32Array;
    readonly leaves: KeyNode[];
    /** Whether the server made the cells: they are read from the header rows it sent. */
    readonly server: boolean;
    readonly signature: string;
    readonly total: GroupNode;
    readonly tree: GroupTree;
    readonly values: readonly ResolvedValue[];
}

interface NodeCells {
    byLeaf: Map<number, number[]> | null;
    readonly cells: Map<string, unknown>;
}

function pivotFieldOf(entry: string | DataGridPivotColumnField): DataGridPivotColumnField {
    return typeof entry === 'string' ? { field: entry, order: 1 } : { field: entry.field, order: entry.order === -1 ? -1 : 1 };
}

function escapePart(text: string): string {
    return text.replace(/[\\|]/g, (c) => `\\${c}`);
}

/** The name a value gives its generated columns: its `id`, else its field and aggregation (a function: its place) joined by a colon. */
export function pivotValueId(value: DataGridPivotValue, index: number): string {
    return value.id ?? `${value.field}:${typeof value.aggregation === 'function' ? index : String(value.aggregation)}`;
}

/** The pivot plugin. */
export function pivotPlugin(options?: DataGridPivotOptions): DataGridPlugin<DataGridPivotOptions, DataGridPivotApi> {
    const plugin = defineDataGridPlugin<DataGridPivotOptions, DataGridPivotApi>(
        'pivot',
        (context) => {
            const engine = context.engine as DataGridEngine;
            const init = context.options ?? {};
            const state = context.defineState(
                {
                    pivot: {
                        active: init.active === true,
                        columns: init.columns ?? [],
                        config: {
                            aggregations: init.aggregations ?? {},
                            grandTotalRow: init.grandTotalRow ?? false,
                            labels: init.labels,
                            maxColumns: init.maxColumns ?? PIVOT_DEFAULT_MAX_COLUMNS,
                            subtotalColumns: init.subtotalColumns ?? false,
                            titleOf: init.titleOf,
                            totalColumns: init.totalColumns ?? false
                        },
                        rev: 0,
                        rows: init.rows ?? [],
                        values: init.values ?? []
                    } as PivotSlice
                },
                { core: true }
            );
            const expansion = new ExpansionState<string>();
            expansion.setDepth(init.defaultExpandedDepth ?? 0);
            const stats: DataGridPivotStats = { computes: 0, offloaded: 0, rowPasses: 0, updates: 0, views: 0 };
            let computed: Computed | null = null;
            /** The pivot last shown: it stays on screen while a worker makes the next one. */
            let lastComputed: Computed | null = null;
            let lastView: RowIndex | null = null;
            let computedKey = '';
            let view: { key: string; result: RowIndex; base: DataGridStructureBase; ordered: GroupNode[] } | null = null;
            const nodeCells = new WeakMap<GroupNode, NodeCells>();
            let registered: { computed: Computed; unregister: Array<() => void> } | null = null;
            let syncing = false;

            const settings = (): PivotSettings => state.pivot.config;
            const valueOf = (slot: number, field: string): unknown => engine.getValueOfRow(slot, field);

            /* ------------------------------------------------------------------------------------------------------------------------ */
            /* Texts and values                                                                                                         */
            /* ------------------------------------------------------------------------------------------------------------------------ */

            const label = (key: 'pivotBlank' | 'pivotGroupColumn' | 'pivotHeaderSeparator' | 'pivotValueHeader' | 'total'): string => {
                const own = settings().labels?.[key];
                if (typeof own === 'string') return own;
                const text = engine.localeText()[key];
                if (typeof text === 'string') return text;
                return DEFAULT_PIVOT_LABELS[key] ?? '';
            };
            const titleOf = (field: string): string => (settings().titleOf ? (settings().titleOf as (f: string) => string)(field) : engine.titleOf(field));
            const aggregationLabel = (v: ResolvedValue): string => {
                if (typeof v.source.aggregation === 'function') return label('total') === '' ? 'Custom' : 'Custom';
                const names = (settings().labels?.pivotAggregations ?? engine.localeText().pivotAggregations ?? {}) as Record<string, string>;
                return names[v.aggName] ?? DEFAULT_PIVOT_AGGREGATION_NAMES[v.aggName] ?? v.aggName.charAt(0).toUpperCase() + v.aggName.slice(1);
            };
            const resolveValues = (): ResolvedValue[] => {
                const seen = new Set<string>();
                const out: ResolvedValue[] = [];
                state.pivot.values.forEach((value, index) => {
                    const id = pivotValueId(value, index);
                    if (seen.has(id)) return;
                    seen.add(id);
                    const aggregation = value.aggregation;
                    let resolved: DataGridAggregation | DataGridAggregateReducer | undefined;
                    if (typeof aggregation === 'function') resolved = aggregation;
                    else if (settings().aggregations[aggregation]) resolved = settings().aggregations[aggregation];
                    else if (isAggregateFunctionName(aggregation)) resolved = aggregation;
                    out.push({ aggName: typeof aggregation === 'function' ? 'custom' : String(aggregation), aggregation: resolved, field: value.field, id, source: value });
                });
                return out;
            };
            const keyTitle = (node: KeyNode, field: string): string => {
                if (node.text === '') return label('pivotBlank');
                const def = engine.getColumnDef(field);
                if ((typeof node.value === 'number' || typeof node.value === 'bigint') && !def?.format && !def?.valueFormatter) return String(node.value);
                return engine.formatValue(field, node.value, 'label');
            };
            const natural = (a: unknown, b: unknown): number => {
                const ea = isEmptyValue(a);
                const eb = isEmptyValue(b);
                if (ea || eb) return ea && eb ? 0 : ea ? 1 : -1;
                if ((typeof a === 'number' || typeof a === 'bigint') && (typeof b === 'number' || typeof b === 'bigint')) return a < b ? -1 : a > b ? 1 : 0;
                if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
                if (typeof a === 'boolean' && typeof b === 'boolean') return (a ? 1 : 0) - (b ? 1 : 0);
                return engine.getCollation().compare(String(a), String(b));
            };

            const baseDef = (field: string, text: string, v: ResolvedValue): DataGridColumnDef => {
                const source = engine.getColumnDef(v.field);
                const counts = v.aggName === 'count';
                const numericSum = !counts && (engine.getDataType(v.field) === 'number' || typeof v.aggregation === 'function' || v.aggName === 'avg' || v.aggName === 'sum');
                const lend = !counts && (v.aggName !== 'sum' || engine.getDataType(v.field) === 'number' || engine.getDataType(v.field) === 'bigint');
                const def: DataGridColumnDef = {
                    align: 'end',
                    editable: false,
                    exportable: true,
                    field,
                    filterable: false,
                    header: text,
                    minWidth: 90,
                    reorderable: false,
                    resizable: true,
                    sortable: true,
                    width: 140,
                    ...(counts || numericSum ? { dataType: 'number' as const } : source?.dataType ? { dataType: source.dataType } : {}),
                    ...(lend && source?.format ? { format: source.format } : {}),
                    ...(lend && source?.valueFormatter ? { valueFormatter: source.valueFormatter } : {})
                };
                return def;
            };

            /** The group column, the error and the header rows of a list of generated columns. */
            const assemble = (
                columns: readonly ResultColumn[],
                k: number,
                valueRows: number,
                pivotFields: readonly DataGridPivotColumnField[],
                nodeCount: number
            ): { all: ResultColumn[]; colError: DataGridPivotError | null; layout: DataGridPivotLayout } => {
                const slice = state.pivot;
                const rowLabel = slice.rows.length > 0 ? slice.rows.map(titleOf).join(' / ') : label('pivotGroupColumn');
                const header = Math.max(1, k + (valueRows > 1 ? 1 : 0));
                let colError: DataGridPivotError | null = null;
                if (columns.length > slice.config.maxColumns) {
                    colError = {
                        count: columns.length,
                        kind: 'columns',
                        limit: slice.config.maxColumns,
                        message: `The pivot has ${columns.length} generated columns, more than maxColumns allows (${slice.config.maxColumns}). Pivot on a field with fewer values.`
                    };
                } else if (columns.length * nodeCount > PIVOT_MAX_CELLS) {
                    colError = { count: columns.length * nodeCount, kind: 'cells', limit: PIVOT_MAX_CELLS, message: `The pivot has ${columns.length * nodeCount} cells, more than the ${PIVOT_MAX_CELLS} a pivot may hold.` };
                }
                const shown = colError ? [] : columns;
                // The group column and the header rows.
                const groupDef: DataGridColumnDef = {
                    editable: false,
                    exportable: true,
                    field: PIVOT_GROUP_FIELD,
                    filterable: false,
                    frozen: 'start',
                    header: rowLabel,
                    minWidth: 120,
                    reorderable: false,
                    resizable: true,
                    rowHeader: true,
                    sortable: true,
                    width: 220
                };
                const groupColumn: ResultColumn = {
                    cells: Array.from({ length: header }, (_, r) => ({ id: `g:${r}`, kind: 'label' as const, title: r === header - 1 ? rowLabel : titleOf((pivotFields[r] as DataGridPivotColumnField).field) })),
                    def: groupDef,
                    exportHeader: rowLabel,
                    field: PIVOT_GROUP_FIELD,
                    headerPath: [rowLabel],
                    hi: -1,
                    keys: [],
                    kind: 'group',
                    lo: -1,
                    title: rowLabel,
                    value: null,
                    valueIndex: -1
                };
                const all = [groupColumn, ...shown];
                const headerRows: DataGridPivotHeaderCell[][] = [];
                for (let r = 0; r < header; r++) {
                    const cells: DataGridPivotHeaderCell[] = [];
                    let run: { cell: ResultColumn['cells'][number]; start: string; span: number } | null = null;
                    for (const column of all) {
                        const cell = column.cells[r] ?? { id: `x:${column.field}:${r}`, kind: 'key' as const, title: '' };
                        if (run && run.cell.id === cell.id && column.kind !== 'group') run.span++;
                        else {
                            if (run) cells.push({ colSpan: run.span, kind: run.cell.kind, start: run.start, title: run.cell.title });
                            run = { cell, span: 1, start: column.field };
                        }
                    }
                    if (run) cells.push({ colSpan: run.span, kind: run.cell.kind, start: run.start, title: run.cell.title });
                    headerRows.push(cells);
                }
                return { all, colError, layout: { columns: all, headerRows } };
            };

            /* ------------------------------------------------------------------------------------------------------------------------ */
            /* The computation                                                                                                          */
            /* ------------------------------------------------------------------------------------------------------------------------ */

            const compute = (input: RowIndex, rowCount: number, getValue: (slot: number, field: string) => unknown, ids?: { keys?: readonly Int32Array[]; rows?: readonly Int32Array[] }): Computed => {
                stats.computes++;
                const slice = state.pivot;
                const pivotFields = slice.columns.map(pivotFieldOf);
                const values = resolveValues();
                const rows = input.order.subarray(0, input.length);
                // Row groups.
                const tree = ids?.rows ? buildGroupTreeFromIds(rows, input.length, rowCount, slice.rows, ids.rows, getValue) : buildGroupTree(rows, input.length, rowCount, slice.rows, getValue);
                const total: GroupNode = {
                    aggregates: null,
                    children: null,
                    field: '',
                    footerAggregates: null,
                    index: 0,
                    key: '',
                    level: 0,
                    ordinal: tree.nodes.length,
                    parent: null,
                    rows: Array.from(rows),
                    siblings: 1,
                    value: null
                };
                tree.nodes.push(total);
                if (slice.rows.length === 0) tree.roots.push(total);
                // Keys across the top.
                const k = pivotFields.length;
                const root: KeyNode = { children: [], creation: -1, hi: -1, level: -1, lo: -1, map: new Map(), parent: null, text: '', texts: [], value: undefined };
                const leafCreation = new Int32Array(rowCount).fill(-1);
                const creations: KeyNode[] = [];
                const keyNodes: KeyNode[][] = pivotFields.map(() => []);
                for (let i = 0; i < input.length; i++) {
                    const slot = rows[i] as number;
                    let node = root;
                    for (let level = 0; level < k; level++) {
                        const field = (pivotFields[level] as DataGridPivotColumnField).field;
                        // With the ids of the worker a key is told apart by its id and its text is read only when it is made.
                        const known = ids?.keys ? (keyNodes[level] as KeyNode[])[(ids.keys[level] as Int32Array)[i] as number] : undefined;
                        if (known) {
                            node = known;
                            continue;
                        }
                        const value = getValue(slot, field);
                        const text = groupValueText(value);
                        let next = ids?.keys ? undefined : node.map.get(text);
                        if (!next) {
                            next = { children: [], creation: -1, hi: -1, level, lo: -1, map: new Map(), parent: node === root ? null : node, text, texts: [...node.texts, text], value };
                            node.map.set(text, next);
                            node.children.push(next);
                            if (ids?.keys) (keyNodes[level] as KeyNode[])[(ids.keys[level] as Int32Array)[i] as number] = next;
                        }
                        node = next;
                    }
                    if (node.creation < 0) {
                        node.creation = creations.length;
                        creations.push(node);
                    }
                    leafCreation[slot] = node.creation;
                }
                const sortKeys = (list: KeyNode[], level: number): void => {
                    const spec = pivotFields[level] as DataGridPivotColumnField;
                    const comparator = engine.getColumnDef(spec.field)?.comparator as ((a: unknown, b: unknown) => number) | undefined;
                    list.sort((a, b) => {
                        const ea = isEmptyValue(a.value);
                        const eb = isEmptyValue(b.value);
                        if (ea || eb) return ea && eb ? 0 : ea ? 1 : -1;
                        const result = comparator ? comparator(a.value, b.value) : natural(a.value, b.value);
                        return spec.order === -1 ? -result : result;
                    });
                    for (const node of list) if (level + 1 < k) sortKeys(node.children, level + 1);
                };
                if (k > 0) sortKeys(root.children, 0);
                const leaves: KeyNode[] = [];
                const number = (node: KeyNode): void => {
                    if (node.level === k - 1) {
                        node.lo = node.hi = leaves.length;
                        leaves.push(node);
                        return;
                    }
                    node.lo = leaves.length;
                    for (const child of node.children) number(child);
                    node.hi = leaves.length - 1;
                };
                if (k === 0) {
                    root.lo = root.hi = 0;
                    root.creation = creations.length === 0 ? -1 : 0;
                    leaves.push(root);
                    if (root.creation < 0) {
                        root.creation = 0;
                        creations.push(root);
                    }
                } else for (const child of root.children) number(child);
                const leafOrdinal = new Int32Array(Math.max(creations.length, 1));
                leaves.forEach((leaf, ordinal) => {
                    if (leaf.creation >= 0) leafOrdinal[leaf.creation] = ordinal;
                });
                const leafOf = new Int32Array(rowCount);
                for (let i = 0; i < input.length; i++) {
                    const slot = rows[i] as number;
                    const creation = leafCreation[slot] as number;
                    leafOf[slot] = creation < 0 ? 0 : (leafOrdinal[creation] as number);
                }
                // Columns.
                const subtotals = k >= 2 ? slice.config.subtotalColumns : false;
                const totals = slice.config.totalColumns;
                const columns: ResultColumn[] = [];
                const valueRows = Math.max(values.length, 0);
                const addValues = (kind: 'value' | 'subtotal' | 'total', node: KeyNode | null): void => {
                    const keysOf = node ? node.texts : [];
                    const rawKeys: unknown[] = [];
                    for (let n: KeyNode | null = node; n && n.level >= 0; n = n.parent) rawKeys.unshift(n.value);
                    const lo = kind === 'total' ? 0 : (node as KeyNode).lo;
                    const hi = kind === 'total' ? Math.max(leaves.length - 1, 0) : (node as KeyNode).hi;
                    values.forEach((v, valueIndex) => {
                        const valueName = fillText(label('pivotValueHeader'), { aggregation: aggregationLabel(v), value: titleOf(v.field) });
                        const prefixPath: string[] = [];
                        const cells: Array<{ id: string; kind: 'key' | 'total' | 'label'; title: string }> = [];
                        // Header cells of the keys above the leaf, then the totals label, then the value name.
                        for (let r = 0; r < k; r++) {
                            if (node && r <= node.level && kind !== 'total') {
                                let n: KeyNode = node;
                                while (n.level > r) n = n.parent as KeyNode;
                                const field = (pivotFields[r] as DataGridPivotColumnField).field;
                                prefixPath[r] = keyTitle(n, field);
                                cells.push({ id: `k:${n.texts.map(escapePart).join('|')}`, kind: 'key', title: keyTitle(n, field) });
                            } else if (kind === 'total' && r === 0) cells.push({ id: 't:', kind: 'total', title: label('total') });
                            else if (kind === 'subtotal' && node && r === node.level + 1) cells.push({ id: `s:${node.texts.map(escapePart).join('|')}`, kind: 'total', title: label('total') });
                            else cells.push({ id: `${kind === 'total' ? 't:' : `s:${(node?.texts ?? []).map(escapePart).join('|')}`}`, kind: 'total', title: '' });
                        }
                        if (valueRows > 1) cells.push({ id: `v:${kind}:${keysOf.map(escapePart).join('|')}:${v.id}`, kind: 'key', title: valueName });
                        const leafTitle = valueRows > 1 || k === 0 ? valueName : kind === 'value' ? (cells[k - 1] as { title: string }).title : label('total');
                        const pathTexts: string[] = [];
                        for (let n: KeyNode | null = node; n && n.level >= 0; n = n.parent) pathTexts.unshift(n.text === '' ? label('pivotBlank') : keyTitle(n, (pivotFields[n.level] as DataGridPivotColumnField).field));
                        const headerPath = kind === 'total' ? [label('total'), valueName] : kind === 'subtotal' ? [...pathTexts, label('total'), valueName] : [...pathTexts, valueName];
                        const field = `${PIVOT_FIELD_PREFIX}${kind === 'total' ? 'total|' : kind === 'subtotal' ? `subtotal:${keysOf.map(escapePart).join('|')}|` : keysOf.length ? `${keysOf.map(escapePart).join('|')}|` : ''}${v.id}`;
                        columns.push({
                            cells,
                            def: { ...baseDef(field, leafTitle, v), exportHeader: headerPath.join(' / ') },
                            exportHeader: headerPath.join(' / '),
                            field,
                            headerPath,
                            hi,
                            keys: rawKeys,
                            kind,
                            lo,
                            title: leafTitle,
                            value: v.source,
                            valueIndex
                        });
                    });
                };
                const walk = (node: KeyNode): void => {
                    const inner = node.level < k - 1;
                    if (inner && subtotals === 'before') addValues('subtotal', node);
                    if (inner) for (const child of node.children) walk(child);
                    else addValues('value', node);
                    if (inner && subtotals === 'after') addValues('subtotal', node);
                };
                if (totals === 'before') addValues('total', null);
                if (k === 0) addValues('value', root);
                else for (const child of root.children) walk(child);
                if (totals === 'after') addValues('total', null);
                const assembled = assemble(columns, k, valueRows, pivotFields, tree.nodes.length);
                return {
                    colError: assembled.colError,
                    columns: assembled.all,
                    layout: assembled.layout,
                    leafOf,
                    leaves,
                    server: false,
                    signature: assembled.all.map((c) => c.field).join('\u0001'),
                    total,
                    tree,
                    values
                };
            };

            /** What a server pivot makes of the groups it sent and the columns it named: the cells are the fields of the header rows. */
            const computeServer = (model: DataGridHierModel | null, found: { columns: readonly DataGridBlockPivotColumn[]; total: Record<string, unknown> | null }, flat: Record<string, unknown> | null): Computed => {
                stats.computes++;
                const slice = state.pivot;
                const pivotFields = slice.columns.map(pivotFieldOf);
                const values = resolveValues();
                const k = pivotFields.length;
                const tree: GroupTree = model
                    ? model.groupTree()
                    : { by: [], byKey: new Map<string, GroupNode>(), dataRows: new Uint32Array(0), leafOf: new Int32Array(0), nodes: [] as GroupNode[], posOf: new Int32Array(0), roots: [] as GroupNode[] };
                const totalCells = found.total ?? flat;
                const total: GroupNode = {
                    aggregates: totalCells ? new Map(Object.entries(totalCells)) : null,
                    children: null,
                    count: totalCells && Number.isFinite(Number(totalCells['count'])) ? Number(totalCells['count']) : 0,
                    field: '',
                    footerAggregates: null,
                    index: 0,
                    key: '',
                    level: 0,
                    ordinal: tree.nodes.length,
                    parent: null,
                    rows: [],
                    siblings: 1,
                    value: null
                };
                tree.nodes.push(total);
                if (slice.rows.length === 0) tree.roots.push(total);
                const columns: ResultColumn[] = [];
                const seen = new Set<string>();
                const valueRows = values.length;
                for (const named of found.columns) {
                    const valueIndex = values.findIndex((v) => v.id === named.value);
                    const v = values[valueIndex];
                    if (!v || seen.has(named.field)) continue;
                    seen.add(named.field);
                    const keys = named.keys.slice(0, k);
                    const depth = keys.length;
                    const kind: 'value' | 'subtotal' | 'total' = k === 0 || depth >= k ? 'value' : depth === 0 ? 'total' : 'subtotal';
                    const texts = keys.map((value) => groupValueText(value));
                    const titles = keys.map((value, level) => keyTitle({ text: texts[level] as string, value } as KeyNode, (pivotFields[level] as DataGridPivotColumnField).field));
                    const valueName = fillText(label('pivotValueHeader'), { aggregation: aggregationLabel(v), value: titleOf(v.field) });
                    const joined = (upto: number): string => texts.slice(0, upto).map(escapePart).join('|');
                    const cells: Array<{ id: string; kind: 'key' | 'total' | 'label'; title: string }> = [];
                    for (let r = 0; r < k; r++) {
                        if (kind !== 'total' && r < depth) cells.push({ id: `k:${joined(r + 1)}`, kind: 'key', title: titles[r] as string });
                        else if (kind === 'total') cells.push({ id: 't:', kind: 'total', title: r === 0 ? label('total') : '' });
                        else cells.push({ id: `s:${joined(depth)}`, kind: 'total', title: r === depth ? label('total') : '' });
                    }
                    if (valueRows > 1) cells.push({ id: `v:${kind}:${joined(depth)}:${v.id}`, kind: 'key', title: valueName });
                    const leafTitle = valueRows > 1 || k === 0 ? valueName : kind === 'value' ? (cells[k - 1] as { title: string }).title : label('total');
                    const headerPath = kind === 'total' ? [label('total'), valueName] : kind === 'subtotal' ? [...titles, label('total'), valueName] : [...titles, valueName];
                    const field = `${PIVOT_FIELD_PREFIX}${named.field}`;
                    columns.push({
                        cells,
                        def: { ...baseDef(field, leafTitle, v), exportHeader: headerPath.join(' / ') },
                        exportHeader: headerPath.join(' / '),
                        field,
                        headerPath,
                        hi: -1,
                        keys: [...keys],
                        kind,
                        lo: -1,
                        serverField: named.field,
                        title: leafTitle,
                        value: v.source,
                        valueIndex
                    });
                }
                const assembled = assemble(columns, k, valueRows, pivotFields, tree.nodes.length);
                return {
                    colError: assembled.colError,
                    columns: assembled.all,
                    layout: assembled.layout,
                    leafOf: new Int32Array(0),
                    leaves: [],
                    server: true,
                    signature: assembled.all.map((c) => c.field).join('\u0001'),
                    total,
                    tree,
                    values
                };
            };

            /** The rows of a node by the leaf (pivot key) they belong to, made once. */
            const cellsOf = (c: Computed, node: GroupNode): NodeCells => {
                let entry = nodeCells.get(node);
                if (!entry) nodeCells.set(node, (entry = { byLeaf: null, cells: new Map() }));
                if (!entry.byLeaf) {
                    const byLeaf = new Map<number, number[]>();
                    for (const slot of node.rows) {
                        const ordinal = c.leafOf[slot] ?? 0;
                        let list = byLeaf.get(ordinal);
                        if (!list) byLeaf.set(ordinal, (list = []));
                        list.push(slot);
                    }
                    entry.byLeaf = byLeaf;
                }
                return entry;
            };

            const cellValue = (c: Computed, node: GroupNode, column: ResultColumn): unknown => {
                // The server computed every cell, totals included: they are the fields of the header row it sent.
                if (c.server) return node.aggregates?.get(column.serverField ?? '');
                const entry = cellsOf(c, node);
                if (entry.cells.has(column.field)) return entry.cells.get(column.field);
                const byLeaf = entry.byLeaf as Map<number, number[]>;
                let list: number[] = [];
                if (column.lo === column.hi) list = byLeaf.get(column.lo) ?? [];
                else for (let leaf = column.lo; leaf <= column.hi; leaf++) list = list.concat(byLeaf.get(leaf) ?? []);
                const value = c.values[column.valueIndex] as ResolvedValue;
                let result: unknown;
                if (list.length === 0 || value.aggregation === undefined) result = undefined;
                else {
                    const field = value.field;
                    const aggregation = value.aggregation;
                    const values = list.map((slot) => valueOf(slot, field));
                    result = reduceAggregation(values, aggregation, { field, valuesOf: (other) => list.map((slot) => valueOf(slot, other)) }, 'blank');
                }
                entry.cells.set(column.field, result);
                return result;
            };

            const columnMaps = new WeakMap<Computed, Map<string, ResultColumn>>();
            const lookup = (c: Computed, field: string): ResultColumn | undefined => {
                let map = columnMaps.get(c);
                if (!map) {
                    map = new Map(c.columns.map((column) => [column.field, column] as const));
                    columnMaps.set(c, map);
                }
                return map.get(field);
            };

            const groupLabel = (c: Computed, node: GroupNode): string => (node === c.total ? label('total') : node.value === undefined || groupValueText(node.value) === '' ? label('pivotBlank') : engine.formatValue(node.field, node.value, 'label'));

            const aggregateOfNode = (c: Computed, node: GroupNode, field: string): unknown => {
                if (field === PIVOT_GROUP_FIELD) return groupLabel(c, node);
                const column = lookup(c, field);
                return column && column.kind !== 'group' ? cellValue(c, node, column) : undefined;
            };

            /* ------------------------------------------------------------------------------------------------------------------------ */
            /* The stage                                                                                                                */
            /* ------------------------------------------------------------------------------------------------------------------------ */

            context.derives((field) => field.startsWith(PIVOT_FIELD_PREFIX));

            context.defineStage(
                'group',
                (ctx) => {
                    const slice = state.pivot;
                    if (!slice.active) {
                        computed = null;
                        view = null;
                        lastComputed = null;
                        lastView = null;
                        return ctx.input;
                    }
                    const s = slice.config;
                    const modelKey = [JSON.stringify(slice.rows), JSON.stringify(slice.columns), slice.values.map((v, i) => pivotValueId(v, i)).join(','), s.totalColumns, s.subtotalColumns, s.maxColumns, Object.keys(s.aggregations).join(',')].join(
                        '|'
                    );
                    // The declared columns lend their titles and formats to the generated ones, so a change to them makes the columns again.
                    const declared = engine.columns
                        .fields()
                        .filter((field) => !field.startsWith(PIVOT_FIELD_PREFIX))
                        .map((field) => `${field}:${engine.getColumnDef(field)?.dataType ?? ''}:${engine.getColumnDef(field)?.header ?? ''}`)
                        .join(',');
                    if (ctx.dataMode !== 'client') {
                        // A pivot the server computes: the groups are the lists the server plugin holds, the columns are the ones the answers named.
                        const server = engine.use('server');
                        const model = (server?.hierarchy() ?? null) as DataGridHierModel | null;
                        if (slice.rows.length > 0 && (!model || model.mode !== 'group')) {
                            computed = null;
                            view = null;
                            return ctx.input;
                        }
                        const found = server?.pivotResult() ?? { columns: [], total: null, version: 0 };
                        const serverKey = ['server', model?.version ?? -1, found.version, ctx.dataVersion, ctx.rowsVersion, modelKey, engine.getFormatterVersion(), declared].join('/');
                        if (!computed || computedKey !== serverKey) {
                            // With no row field the server answers one row: the total.
                            let flat: Record<string, unknown> | null = null;
                            if (slice.rows.length === 0 && ctx.source.rowCount > 0) {
                                flat = { count: ctx.source.getValue(0, 'count') };
                                for (const named of found.columns) flat[named.field] = ctx.source.getValue(0, named.field);
                            }
                            computed = computeServer(model, found, flat);
                            computedKey = serverKey;
                            view = null;
                        }
                    } else {
                        const key = [ctx.input.version, ctx.dataVersion, ctx.rowsVersion, modelKey, engine.getFormatterVersion(), declared].join('/');
                        if (!computed || computedKey !== key) {
                            // `dataGridWorker()`: from the threshold on, the group of every row and the pivot key of every row are found in the worker.
                            const infoOf = (field: string): { dataType: DataGridDataType; def: DataGridColumnDef | undefined } => ({ dataType: engine.getDataType(field), def: engine.getColumnDef(field) });
                            // The titles and formats of the declared columns do not change who is in which group: they are not in the key of the job.
                            const base = [ctx.input.version, ctx.dataVersion, ctx.rowsVersion].join('/');
                            const kinds = (fields: readonly string[]): string => fields.map((field) => `${field}:${infoOf(field).dataType}${infoOf(field).def?.valueGetter ? 'g' : ''}`).join(',');
                            const keyFields = slice.columns.map((entry) => pivotFieldOf(entry).field);
                            const rowIds = ctx.compute?.keys?.(ctx, ctx.input, slice.rows, infoOf, `pivot-rows|${base}|${kinds(slice.rows)}`);
                            const keyIds = ctx.compute?.keys?.(ctx, ctx.input, keyFields, infoOf, `pivot-keys|${base}|${kinds(keyFields)}`);
                            // The pivot on screen stays until the answers come (nothing, the first time).
                            if (rowIds === null || keyIds === null) return lastView ?? ctx.rowIndex(new Uint32Array(0), 0);
                            computed = compute(ctx.input, ctx.source.rowCount, (slot, field) => ctx.source.getValue(slot, field), { ...(keyIds ? { keys: keyIds } : {}), ...(rowIds ? { rows: rowIds } : {}) });
                            if (rowIds || keyIds) stats.offloaded++;
                            lastComputed = computed;
                            computedKey = key;
                            view = null;
                        }
                    }
                    const c = computed;
                    const sort = engine.getSort().filter((item) => item.order !== 0);
                    const viewKey = [sort.map((i) => `${i.field}:${i.order}`).join(','), expansion.version, expansion.depth, s.grandTotalRow, state.pivot.rev].join('|');
                    if (view && view.key === viewKey) return (lastView = view.result);
                    stats.views++;
                    // Sort the groups of every level.
                    const compareNodes = (a: GroupNode, b: GroupNode): number => {
                        for (const item of sort) {
                            let result: number;
                            if (item.field === PIVOT_GROUP_FIELD || item.field === a.field) result = natural(a.value, b.value);
                            else if (item.field.startsWith(PIVOT_FIELD_PREFIX)) {
                                const x = aggregateOfNode(c, a, item.field);
                                const y = aggregateOfNode(c, b, item.field);
                                const ex = isEmptyValue(x);
                                const ey = isEmptyValue(y);
                                if (ex || ey) {
                                    if (ex && ey) continue;
                                    const emptyFirst = ctx.nullOrder === 'first' && item.order === 1;
                                    return ex ? (emptyFirst ? -1 : 1) : emptyFirst ? 1 : -1;
                                }
                                result = natural(x, y);
                            } else continue;
                            if (result !== 0) return item.order === -1 ? -result : result;
                        }
                        return natural(a.value, b.value);
                    };
                    const sortLevel = (list: GroupNode[]): void => {
                        list.sort(compareNodes);
                        list.forEach((node, i) => {
                            node.index = i;
                            node.siblings = list.length;
                        });
                        for (const node of list) if (node.children) sortLevel(node.children);
                    };
                    // The server sorted the groups of every list it sent.
                    if (!c.server && c.tree.by.length > 0) sortLevel(c.tree.roots);
                    const isOpen = (node: GroupNode): boolean => node.children !== null && expansion.isOpen(node.key, node.level);
                    const laid = layoutGroups(c.tree, isOpen, { footers: false, leafRows: false, makeFooter: (n) => makeRowId(ROW_ID_GROUP, n.ordinal), makeHeader: (n) => makeRowId(ROW_ID_GROUP, n.ordinal) });
                    let order = laid.order;
                    let depths = laid.depths;
                    const grand = s.grandTotalRow && c.tree.by.length > 0 && (!c.server || c.total.aggregates !== null);
                    if (grand) {
                        const id = makeRowId(ROW_ID_GROUP, c.total.ordinal);
                        const out = new Uint32Array(order.length + 1);
                        const d = new Uint8Array(order.length + 1);
                        if (s.grandTotalRow === 'top') {
                            out[0] = id;
                            out.set(order, 1);
                            d.set(depths, 1);
                        } else {
                            out.set(order, 0);
                            out[order.length] = id;
                            d.set(depths, 0);
                        }
                        order = out;
                        depths = d;
                    }
                    const base: DataGridStructureBase = {
                        aggregateOfId(id, field) {
                            if (rowIdKind(id) !== ROW_ID_GROUP) return undefined;
                            const node = c.tree.nodes[rowIdPayload(id)];
                            return node ? aggregateOfNode(c, node, field) : undefined;
                        },
                        dataRows: c.total.rows,
                        groupKey: (ordinal) => c.tree.nodes[ordinal]?.key ?? '',
                        groupLabel: (ordinal) => {
                            const node = c.tree.nodes[ordinal];
                            return node ? groupLabel(c, node) : '';
                        },
                        rollsUp: false,
                        structureOfId(id): DataGridRowStructure | null {
                            if (rowIdKind(id) !== ROW_ID_GROUP) return null;
                            const node = c.tree.nodes[rowIdPayload(id)];
                            if (!node) return null;
                            if (node === c.total && c.tree.by.length > 0) return { expanded: null, kind: 'group', level: 1, posInSet: 1, setSize: 1 };
                            return { expanded: node.children ? isOpen(node) : null, kind: 'group', level: node.level + 1, posInSet: node.index + 1, setSize: node.siblings };
                        }
                    };
                    const result = createRowIndex(order, order.length, { depths, structure: base });
                    view = { base, key: viewKey, ordered: c.tree.nodes, result };
                    lastView = result;
                    return result;
                },
                { order: 10 }
            );

            /* ------------------------------------------------------------------------------------------------------------------------ */
            /* Columns                                                                                                                  */
            /* ------------------------------------------------------------------------------------------------------------------------ */

            const current = (): Computed | null => {
                engine.getRowIndex();
                return state.pivot.active ? (computed ?? lastComputed) : null;
            };
            const syncColumns = (): void => {
                if (syncing || engine.destroyed) return;
                syncing = true;
                try {
                    const c = current();
                    engine.batch(() => {
                        if ((registered?.computed ?? null) !== c) {
                            // The new definitions go in before the old ones come out, so a column that stays keeps its width and place.
                            const before = registered?.unregister ?? [];
                            registered = c ? { computed: c, unregister: c.columns.map((column, i) => engine.registerColumn(column.def, i - 1_000_000)) } : null;
                            for (const stop of before) stop();
                        }
                        // The declared columns hide while the generated ones show, also those registered after the pivot was made.
                        const declared = new Set(c ? engine.columns.fields().filter((field) => !field.startsWith(PIVOT_FIELD_PREFIX)) : []);
                        engine.columns.setOverlayHidden(declared);
                    });
                } finally {
                    syncing = false;
                }
            };
            const stopSync = engine.onChange((dirty) => {
                if (!state.pivot.active && !registered) return;
                if (dirty.size === 1 && dirty.has('viewport')) return;
                syncColumns();
            });
            context.onUnmounted(stopSync);

            /* ------------------------------------------------------------------------------------------------------------------------ */
            /* The API                                                                                                                  */
            /* ------------------------------------------------------------------------------------------------------------------------ */

            const nodeAt = (viewIndex: number): GroupNode | null => {
                const c = current();
                const index = engine.getRowIndex();
                if (!c || viewIndex < 0 || viewIndex >= index.length) return null;
                const id = index.order[viewIndex] as number;
                return rowIdKind(id) === ROW_ID_GROUP ? (c.tree.nodes[rowIdPayload(id)] ?? null) : null;
            };
            const infoOf = (c: Computed, node: GroupNode): DataGridGroupInfo => ({
                count: node.count ?? node.rows.length,
                expanded: node.children !== null && expansion.isOpen(node.key, node.level),
                field: node.field,
                key: node.key,
                level: node === c.total ? 1 : node.level + 1,
                value: node === c.total ? label('total') : node.value
            });
            const defaultOpenKeys = (c: Computed): string[] => c.tree.nodes.filter((node) => node.children && (expansion.depth < 0 || node.level < expansion.depth)).map((node) => node.key);
            const emitExpanded = (): void => {
                engine.events.emit('expandedGroupsChange', api.getExpandedKeys());
            };
            const bump = (): void => {
                view = null;
                state.pivot = { ...state.pivot, rev: state.pivot.rev + 1 };
            };

            const api: DataGridPivotApi = {
                aggregate(viewIndex, field) {
                    const c = current();
                    const node = nodeAt(viewIndex);
                    return c && node ? aggregateOfNode(c, node, field) : undefined;
                },
                aggregatedFields: () =>
                    current()
                        ?.columns.filter((column) => column.kind !== 'group')
                        .map((column) => column.field) ?? [],
                aggregates(viewIndex) {
                    const c = current();
                    const node = nodeAt(viewIndex);
                    if (!c || !node) return {};
                    const out: Record<string, unknown> = {};
                    for (const column of c.columns) if (column.kind !== 'group') out[column.field] = cellValue(c, node, column);
                    return out;
                },
                aggregationNames: () => [...DATA_GRID_AGGREGATE_FUNCTIONS, ...Object.keys(settings().aggregations).filter((name) => !isAggregateFunctionName(name))],
                collapseAll() {
                    current();
                    if (expansion.set([])) {
                        bump();
                        emitExpanded();
                    }
                },
                configure(next) {
                    const s = settings();
                    const merged: PivotSettings = {
                        aggregations: next.aggregations ?? s.aggregations,
                        grandTotalRow: next.grandTotalRow ?? s.grandTotalRow,
                        labels: 'labels' in next ? next.labels : s.labels,
                        maxColumns: next.maxColumns ?? s.maxColumns,
                        subtotalColumns: next.subtotalColumns ?? s.subtotalColumns,
                        titleOf: 'titleOf' in next ? next.titleOf : s.titleOf,
                        totalColumns: next.totalColumns ?? s.totalColumns
                    };
                    const depth = next.defaultExpandedDepth !== undefined && expansion.setDepth(next.defaultExpandedDepth);
                    const changed = (Object.keys(merged) as Array<keyof PivotSettings>).some((key) => merged[key] !== s[key]);
                    if (changed) {
                        computed = null;
                        view = null;
                        state.pivot = { ...state.pivot, config: merged, rev: state.pivot.rev + 1 };
                    } else if (depth) bump();
                },
                describe(viewIndex) {
                    const c = current();
                    const node = nodeAt(viewIndex);
                    return c && node ? infoOf(c, node) : null;
                },
                expandAll() {
                    const c = current();
                    if (!c) return;
                    if (c.server) throw new Error('DataGrid: expandAll is not available while the server pivots the rows: it would ask for every group. Open the groups the user needs with expandedGroups.');
                    if (expansion.set(c.tree.nodes.filter((node) => node.children).map((node) => node.key))) {
                        bump();
                        emitExpanded();
                    }
                },
                fitsModel(field) {
                    if (field === PIVOT_GROUP_FIELD) return true;
                    if (!field.startsWith(PIVOT_FIELD_PREFIX)) return false;
                    const ids = new Set(state.pivot.values.map((v, i) => pivotValueId(v, i)));
                    const tail = field.slice(field.lastIndexOf('|') + 1);
                    return ids.has(tail) || [...ids].some((id) => field.endsWith(`|${id}`) || field === `${PIVOT_FIELD_PREFIX}${id}`);
                },
                flatRows() {
                    const c = current();
                    if (!c) return [];
                    const out: DataGridFlatRow[] = [];
                    const visit = (node: GroupNode): void => {
                        const aggregates: Record<string, unknown> = {};
                        for (const column of c.columns) if (column.kind !== 'group') aggregates[column.field] = cellValue(c, node, column);
                        out.push({ aggregates, count: node.count ?? node.rows.length, field: node.field, key: node.key, kind: 'group', level: node.level + 1, value: node.value });
                        if (node.children) for (const child of node.children) visit(child);
                    };
                    for (const root of c.tree.roots) visit(root);
                    return out;
                },
                getError: () => current()?.colError ?? null,
                getExpandedKeys() {
                    const keys = expansion.keys();
                    if (keys) return keys;
                    const c = current();
                    return c ? defaultOpenKeys(c) : [];
                },
                getModel: () => ({ columns: state.pivot.columns, rows: state.pivot.rows, values: state.pivot.values }),
                isActive: () => state.pivot.active,
                isGenerated: (field) => field.startsWith(PIVOT_FIELD_PREFIX),
                isGrandTotal(viewIndex) {
                    const c = current();
                    const node = nodeAt(viewIndex);
                    return !!c && node === c.total && c.tree.by.length > 0;
                },
                layout() {
                    const c = current();
                    return c ? c.layout : { columns: [], headerRows: [] };
                },
                request() {
                    const slice = state.pivot;
                    if (!slice.active) return null;
                    return {
                        columns: slice.columns.map((entry) => ({ field: pivotFieldOf(entry).field, order: pivotFieldOf(entry).order === -1 ? (-1 as const) : (1 as const) })),
                        grandTotalRow: slice.config.grandTotalRow !== false || slice.rows.length === 0,
                        subtotalColumns: slice.config.subtotalColumns !== false,
                        totalColumns: slice.config.totalColumns !== false,
                        values: resolveValues().map((v) => ({ aggregation: v.aggName, field: v.field, id: v.id }))
                    } satisfies DataGridBlockPivot;
                },
                serverSort(sort) {
                    const out: DataGridSortMeta[] = [];
                    for (const item of sort) {
                        if (item.field === PIVOT_GROUP_FIELD) for (const field of state.pivot.rows) out.push({ ...item, field });
                        else out.push(item.field.startsWith(PIVOT_FIELD_PREFIX) ? { ...item, field: item.field.slice(PIVOT_FIELD_PREFIX.length) } : item);
                    }
                    return out;
                },
                setActive(active) {
                    if (state.pivot.active === active) return;
                    computed = null;
                    view = null;
                    lastComputed = null;
                    lastView = null;
                    state.pivot = { ...state.pivot, active, rev: state.pivot.rev + 1 };
                    engine.events.emit('pivotModeChange', active);
                    syncColumns();
                },
                setExpanded(viewIndex, expanded) {
                    const c = current();
                    const node = nodeAt(viewIndex);
                    if (!c || !node || !node.children) return false;
                    if (expansion.isOpen(node.key, node.level) === expanded) return false;
                    expansion.materialize(() => defaultOpenKeys(c));
                    expansion.write(node.key, expanded);
                    bump();
                    emitExpanded();
                    return true;
                },
                setExpandedKeys(keys) {
                    current();
                    if (expansion.set(keys)) {
                        bump();
                        emitExpanded();
                    }
                },
                setModel(model) {
                    const slice = state.pivot;
                    const next: PivotSlice = {
                        ...slice,
                        columns: model.columns ?? slice.columns,
                        rev: slice.rev + 1,
                        rows: model.rows ?? slice.rows,
                        values: model.values ?? slice.values
                    };
                    const same = (a: unknown, b: unknown): boolean => JSON.stringify(a, (_k, v: unknown) => (typeof v === 'function' ? `fn:${v.name}` : v)) === JSON.stringify(b, (_k, v: unknown) => (typeof v === 'function' ? `fn:${v.name}` : v));
                    const rowsChanged = !same(slice.rows, next.rows);
                    const columnsChanged = !same(slice.columns, next.columns);
                    const valuesChanged = slice.values.length !== next.values.length || slice.values.some((v, i) => v !== next.values[i] && !same(v, next.values[i]));
                    if (!rowsChanged && !columnsChanged && !valuesChanged) return;
                    computed = null;
                    view = null;
                    state.pivot = next;
                    if (rowsChanged) engine.events.emit('pivotRowsChange', next.rows);
                    if (columnsChanged) engine.events.emit('pivotColumnsChange', next.columns);
                    if (valuesChanged) engine.events.emit('pivotValuesChange', next.values);
                    syncColumns();
                },
                stats: () => stats,
                toggle(viewIndex) {
                    const node = nodeAt(viewIndex);
                    return node?.children ? api.setExpanded(viewIndex, !expansion.isOpen(node.key, node.level)) : false;
                },
                total(field) {
                    const c = current();
                    return c ? aggregateOfNode(c, c.total, field) : undefined;
                },
                totals() {
                    const c = current();
                    const out: Record<string, unknown> = {};
                    if (c) for (const column of c.columns) if (column.kind !== 'group') out[column.field] = cellValue(c, c.total, column);
                    return out;
                },
                userColumnState: (columns) => columns.filter((column: DataGridColumnState) => !column.field.startsWith(PIVOT_FIELD_PREFIX))
            };

            context.persistState({
                restore(value) {
                    const saved = value as { active?: unknown; columns?: unknown; rows?: unknown; values?: unknown } | null;
                    if (!saved || typeof saved !== 'object') return;
                    const fail = (code: number, text: string): void => engine.reportProblem('pivot', dataGridError(code, text));
                    if (typeof saved.active !== 'boolean' || !Array.isArray(saved.rows)) return fail(8, 'The saved pivot needs an active flag and a list of row fields.');
                    const columns = Array.isArray(saved.columns) ? saved.columns : [];
                    if (!columns.every((entry) => typeof entry === 'string' || (entry && typeof (entry as { field?: unknown }).field === 'string'))) return fail(9, 'The saved pivot columns must be field names or { field, order }.');
                    const values = Array.isArray(saved.values) ? saved.values : [];
                    if (!values.every((entry) => entry && typeof (entry as { field?: unknown }).field === 'string' && typeof (entry as { aggregation?: unknown }).aggregation === 'string')) {
                        return fail(10, 'The saved pivot values must be { field, aggregation } with a named aggregation.');
                    }
                    const known = new Set(engine.columns.fields().filter((f) => !f.startsWith(PIVOT_FIELD_PREFIX)));
                    const names = [...(saved.rows as string[]), ...columns.map((c) => pivotFieldOf(c as string | DataGridPivotColumnField).field), ...values.map((v) => (v as { field: string }).field)];
                    const unknown = names.find((name) => !known.has(name));
                    if (unknown !== undefined && known.size > 0) return fail(11, `The saved pivot names the field "${unknown}", which no column has.`);
                    engine.batch(() => {
                        api.setModel({ columns: columns as DataGridPivotModel['columns'], rows: saved.rows as string[], values: values as DataGridPivotValue[] });
                        api.setActive(saved.active as boolean);
                    });
                },
                save() {
                    const slice = state.pivot;
                    for (const [i, v] of slice.values.entries()) {
                        if (typeof v.aggregation === 'function') engine.reportProblem('pivot', dataGridError(12, `The saved pivot left out the values of "${v.field}", whose aggregation is a function and cannot be saved.`), i);
                    }
                    return { active: slice.active, columns: slice.columns, rows: slice.rows, values: slice.values.filter((v) => typeof v.aggregation !== 'function') };
                }
            });
            return api;
        },
        {
            conflicts: ['tree'],
            contributes: { aggregations: [...DATA_GRID_AGGREGATE_FUNCTIONS], stateKeys: ['pivot'] },
            interactsWith: ['group', 'sort', 'filter', 'selection', 'pagination', 'frozen', 'export'],
            modeConflicts: { infinite: ['detail'], server: ['detail'] },
            modes: ['client', 'server', 'infinite']
        }
    );
    return options ? withPluginOptions(plugin, options) : plugin;
}

/** Whether a field name is one of the columns a pivot generated. */
export function isPivotField(field: string): boolean {
    return field.startsWith(PIVOT_FIELD_PREFIX);
}

/** Row data: unused here, kept so `isDataRowId` stays imported for callers that decode pivot views. */
export { isDataRowId };
