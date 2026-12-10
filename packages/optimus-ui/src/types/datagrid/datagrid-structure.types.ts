/**
 * Types of the plugins that give the view rows a structure: `groupPlugin`, `treePlugin`, `pivotPlugin`, `detailPlugin`, the row moves of
 * `rowDropPlugin` and the events of the row toggles. Names and shapes are the contract's (`datagrid.json`). Declaration merging adds each API
 * to `DataGridPluginMap`. Members marked "extra" are used by the engine and the Angular layer and are not part of the contract.
 */
import type { DataGridAggregateReducer, DataGridColumnDef, DataGridColumnState, DataGridKey, DataGridLocaleText, DataGridRowKind, DataGridSelection, DataGridSortMeta } from './datagrid.types';
import type { DataGridBlockPivot } from './datagrid-data.types';

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Structure of the view rows                                                                                                           */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** Level, siblings and expansion of a view row. */
export interface DataGridRowStructure {
    /** Whether the row is expanded, `null` when it cannot be. */
    readonly expanded: boolean | null;
    /** What the view row is. */
    readonly kind: DataGridRowKind;
    /** One based depth, as `aria-level`. */
    readonly level: number;
    /** One based place among the siblings. */
    readonly posInSet: number;
    /** Number of siblings including this row. */
    readonly setSize: number;
}

/** Group and tree structure of the view rows. */
export interface RowIndexStructure {
    /** Data rows below the headers, whether or not their group is expanded. */
    readonly dataRowCount: number;
    /** Whether a data row can show an aggregate in place of its own value, as a tree parent does. */
    readonly rollsUp?: boolean | undefined;
    /** The aggregate of a field for the group header at a view row, or for a data row when `rollsUp` is set. */
    aggregateAt(viewIndex: number, field: string): unknown;
    /** View rows of the open detail panels, ascending. */
    detailRows(): readonly number[];
    /** Key of a group header by the ordinal its id carries. */
    groupKey(ordinal: number): DataGridKey;
    /** The text the first cell of a group header shows. */
    groupLabel?(ordinal: number): string;
    /** Returns the structure of the view row at an index. */
    structureAt(viewIndex: number): DataGridRowStructure | null;
}

/** What `deriveIndex` and the stages of the structure plugins carry from one row index to the next (extra). */
export interface DataGridStructureBase {
    /** Every data row (source row) the structure holds, whether or not its group is expanded. */
    readonly dataRows: ArrayLike<number>;
    /** Whether a paginator counts the root nodes (a tree) and not the view rows. */
    readonly pageByRoots?: boolean;
    /** Whether a data row can show an aggregate in place of its own value. */
    readonly rollsUp: boolean;
    /** The aggregate of a field for the row with an id. */
    aggregateOfId(id: number, field: string): unknown;
    /** The structure of the row with an id; `depth` is the depth the index holds for it. */
    structureOfId(id: number, depth: number): DataGridRowStructure | null;
    groupKey(ordinal: number): DataGridKey;
    groupLabel(ordinal: number): string;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Group                                                                                                                                */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** The group the row at a view index heads. */
export interface DataGridGroupInfo {
    /** Number of rows in the group. */
    readonly count: number;
    /** Whether the group is expanded. */
    readonly expanded: boolean;
    /** Field the rows are grouped by. */
    readonly field: string;
    /** Key that identifies the group. */
    readonly key: string;
    /** Depth of the group, as in `DataGridRowStructure`. */
    readonly level: number;
    /** Value the rows of the group share. */
    readonly value: unknown;
}

/** What `groupRowsBy` gives a data row: the run of neighbouring rows that share the value. */
export interface DataGridGroupMeta {
    /** Rows in the run. */
    groupCount: number;
    /** Place of the run among the runs of the view, from 0. */
    groupIndex: number;
    /** The value the run shares. */
    groupValue: unknown;
    isGroupEnd: boolean;
    isGroupStart: boolean;
}

/** The same as {@link DataGridGroupMeta}, read only. */
export interface DataGridGroupRunMeta {
    readonly groupCount: number;
    readonly groupIndex: number;
    readonly groupValue: unknown;
    readonly isGroupEnd: boolean;
    readonly isGroupStart: boolean;
}

/** The runs of a field over a row index. */
export interface DataGridGroupRuns {
    readonly count: number[];
    readonly field: string;
    readonly fieldVersion: number;
    readonly first: number[];
    readonly index: import('./datagrid.types').RowIndex;
    readonly last: number[];
    readonly runOf: Int32Array;
    readonly value: unknown[];
    readonly version: number;
}

/** Counters of the group stage. */
export interface DataGridGroupStats {
    /** Times every aggregate was computed from the rows. */
    aggregatePasses: number;
    /** Times the groups were made from the rows. */
    builds: number;
    /** Groups whose aggregates were made again for one edited row. */
    groupUpdates: number;
    /** Count of rows the sort moved inside their group. */
    placements: number;
    /** Times a batch placed every row of the view in its group again. */
    rowPasses: number;
}

/** The options of `groupPlugin`. */
export interface DataGridGroupOptions {
    /** Aggregation per field, with a column's own `aggregate` used for fields not listed. */
    aggregations?: Readonly<Record<string, import('./datagrid.types').DataGridAggregation>>;
    /** Fields to group by, outermost first. */
    by?: readonly string[];
    /** Level above which groups start expanded, -1 for every level and 0 by default. */
    defaultExpandedDepth?: number;
    /** Whether every open group ends with a footer row. */
    footers?: boolean;
}

/** A group header kept in view while its rows scroll (extra). */
export interface DataGridStickyGroup {
    /** The view row after the last row of the group, where the next group pushes this one out. */
    readonly endsAt: number;
    readonly level: number;
    /** The view row of the group header. */
    readonly viewIndex: number;
}

/** One row of the flattened view (extra, for export): every group, data row and footer in order, whether or not a group is expanded. */
export interface DataGridFlatRow {
    readonly aggregates?: Readonly<Record<string, unknown>>;
    readonly count?: number;
    readonly key: DataGridKey;
    readonly kind: 'group' | 'data' | 'footer';
    readonly level: number;
    readonly slot?: number;
    readonly value?: unknown;
    readonly field?: string;
}

/** The API of `groupPlugin()`. */
export interface DataGridGroupApi {
    aggregate(viewIndex: number, field: string): unknown;
    /** The fields that have an aggregate. */
    aggregatedFields(): readonly string[];
    aggregates(viewIndex: number): Readonly<Record<string, unknown>>;
    /** Aggregation a field's group and total cells show. */
    aggregationOf(field: string): import('./datagrid.types').DataGridAggregation | undefined;
    collapseAll(): void;
    configure(options: Pick<DataGridGroupOptions, 'aggregations' | 'defaultExpandedDepth' | 'footers'>): void;
    describe(viewIndex: number): DataGridGroupInfo | null;
    expandAll(): void;
    /** Expands the groups that hold the data row of `key`, and returns whether the row is in a group. */
    expandTo(key: DataGridKey): boolean;
    /** Keys of the expanded groups. */
    getExpandedKeys(): readonly string[];
    getGroupBy(): readonly string[];
    setExpanded(viewIndex: number, expanded: boolean): boolean;
    setExpandedKeys(keys: readonly string[]): void;
    setGroupBy(fields: readonly string[]): void;
    stats(): DataGridGroupStats;
    /** Expands or collapses the group header at a view row in place. */
    toggle(viewIndex: number): boolean;
    /** Opens or closes the detail row of the data row at a view row in place. */
    toggleDetail(viewIndex: number): boolean;
    /** Aggregate of a field over every row of the view, groups or not. */
    total(field: string): unknown;
    totals(): Readonly<Record<string, unknown>>;
    /** Extra: whether the row at a view index is a group footer. */
    isFooter(viewIndex: number): boolean;
    /** Extra: the group a footer row closes, as `describe` gives for its header. */
    describeFooter(viewIndex: number): DataGridGroupInfo | null;
    /** Extra: aggregates of the footer row at a view index (a sum of nothing is 0). */
    footerAggregates(viewIndex: number): Readonly<Record<string, unknown>>;
    /** Extra: the keys of the data rows below the group header (or footer) at a view row, every page and open or closed. */
    keysOf(viewIndex: number): readonly DataGridKey[];
    /** Extra: the sticky group headers of the row at the top of the view. */
    stickyGroups(viewIndex: number): readonly DataGridStickyGroup[];
    /** Extra: every group, data row and footer in order, open or closed, for export. */
    flatRows(): readonly DataGridFlatRow[];
    /** Extra: whether grouping is paused by the pivot. */
    isPaused(): boolean;
    /** Extra: the footers option. */
    footers(): boolean;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Tree                                                                                                                                 */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** A node of the shape PrimeNG's TreeTable uses. */
export interface DataGridTreeNode<TData = unknown> {
    /** Child nodes of the node. */
    children?: readonly DataGridTreeNode<TData>[] | undefined;
    /** Fields of the node's own row. */
    data?: TData | undefined;
    /** Key that identifies the node. */
    key: DataGridKey;
    /** Whether the node has no children. */
    leaf?: boolean | undefined;
}

/** What a tree row carries. */
export interface DataGridTreeRowMeta {
    /** The node has children, loaded or still to load, and can be expanded. */
    _treeHasChildren?: boolean | undefined;
    /** Whether the node is a leaf. */
    _treeLeaf?: boolean | undefined;
    /** Depth of the row in the tree, 0 for a root. */
    _treeLevel?: number | undefined;
    /** Key of the parent node, or null for a root. */
    _treeParentKey?: DataGridKey | null | undefined;
    /** 1 based place among the siblings the view shows, as `aria-posinset`. */
    _treePosInSet?: number | undefined;
    /** Siblings the view shows, as `aria-setsize`. */
    _treeSetSize?: number | undefined;
}

/** A tree node as a row: its fields, the fields of its data and the tree meta. */
export type DataGridTreeRow<TNode extends { data?: object }> = TNode & NonNullable<TNode['data']> & DataGridTreeRowMeta;

/** Where a node goes next to another or into it. */
export type DataGridRowMovePosition = 'before' | 'after' | 'inside';

/** The shape of tree rows, for `moveTreeRow`. */
export type DataGridTreeShape = { dataKey: string; parentKey: string } | { childrenKey: string; dataKey: string };

/** What `moveTreeRow` moves. */
export interface DataGridTreeRowMove {
    key: DataGridKey;
    /** Every node that moves, in view order, when more than one moves. */
    keys?: readonly DataGridKey[] | undefined;
    position: DataGridRowMovePosition;
    targetKey: DataGridKey;
}

/** The options of `treePlugin`. */
export interface DataGridTreeOptions {
    /** Field holding the number of children of a row, read with a server data source only. */
    childCountKey?: string;
    /** Field holding the child rows of a row. */
    childrenKey?: string;
    /** Depth above which nodes start expanded, -1 for every level and 0 (default) none. */
    defaultExpandedDepth?: number;
    /** What a filter keeps of a node that matches, `lenient` by default. */
    filterMode?: 'lenient' | 'strict';
    /** Field that is truthy on a row whose children are not loaded yet. */
    hasChildrenKey?: string;
    /** Called with the key of a node opened for the first time. */
    loadChildren?: (key: DataGridKey) => unknown;
    /** Field holding the key of the parent row. */
    parentKey?: string;
    /** Whether a node's checkbox also selects the descendants the filters leave out, on by default. */
    selectFilteredOut?: boolean;
}

/** One node of the tree as the view shows it. */
export interface DataGridTreeNodeInfo {
    readonly childCount: number;
    readonly expanded: boolean;
    readonly key: DataGridKey;
    readonly lazy: boolean;
    readonly level: number;
    readonly loading: boolean;
}

/** What a move of a node asks of the application (extra, as the engine reports it before it emits `rowMove`). */
export interface DataGridTreeMoveRequest {
    readonly keys: readonly DataGridKey[];
    readonly key: DataGridKey;
    readonly parentKey: DataGridKey | null;
    readonly position: DataGridRowMovePosition;
    readonly targetKey: DataGridKey;
}

/** The API of `treePlugin()`. */
export interface DataGridTreeApi {
    collapseAll(): void;
    configure(options: DataGridTreeOptions): void;
    describe(viewIndex: number): DataGridTreeNodeInfo | null;
    expandAll(): void;
    /** Opens every ancestor of the node with this key, or of every key in a list. */
    expandTo(key: DataGridKey | readonly DataGridKey[]): boolean;
    getExpandedKeys(): readonly DataGridKey[];
    isLoading(key: DataGridKey): boolean;
    /** The node is not selected and something below it is. */
    isPartiallySelected(selection: DataGridSelection, key: DataGridKey): boolean;
    /** Whether the row with this key shows the aggregate of its leaves in this column instead of its own value. */
    rollsUp(key: DataGridKey, field: string): boolean;
    setExpanded(viewIndex: number, expanded: boolean): boolean;
    setExpandedKeys(keys: readonly DataGridKey[]): void;
    stats(): { builds: number };
    /** Expands or collapses the node at a view row in place. */
    toggle(viewIndex: number): boolean;
    toggleDetail(viewIndex: number): boolean;
    /** The selection after a checkbox toggled a node. */
    toggleSelection(selection: DataGridSelection, key: DataGridKey): DataGridSelection;
    /** The aggregate of a column over the leaf rows the filters keep, for the footer; undefined without an `aggregate` on the column. */
    total(field: string): unknown;
    /** Extra: the root's `treeMode` input, which reads rows as `{ key, data, children }` nodes. */
    setTreeMode(on: boolean): void;
    /** Extra: moves the node at a view index one place, as `moveNode` does. Returns false when it cannot. */
    move(viewIndex: number, direction: 'in' | 'up' | 'down' | 'out', originalEvent: Event): boolean;
    /** Extra: asks for nodes to move before, after or into another (a drop). Returns false when the move is refused. */
    drop(keys: readonly DataGridKey[], targetKey: DataGridKey, position: DataGridRowMovePosition, originalEvent: Event): boolean;
    /** Extra: the keys of a node and everything below it, loaded rows only. */
    subtree(key: DataGridKey): readonly DataGridKey[];
    /** Extra: the key of the parent of a node, `null` for a root, `undefined` for a key the tree does not hold. */
    parentOf(key: DataGridKey): DataGridKey | null | undefined;
    /** Extra: the node keys in tree order, open or closed. */
    flatRows(): readonly DataGridFlatRow[];
    /** Extra: the fields a tree on a server data source reads, or null while `hasChildrenKey` is not set. */
    serverTree(): { readonly childCountKey: string | undefined; readonly hasChildrenKey: string } | null;
    /** Extra: the option `loadChildren`, set by the root's input of the same name. */
    setLoadChildren(load: ((key: DataGridKey) => unknown) | undefined): void;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Detail                                                                                                                               */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** The API of `detailPlugin()`. */
export interface DataGridDetailApi {
    getExpandedKeys(): readonly DataGridKey[];
    isOpen(key: DataGridKey): boolean;
    setExpandedKeys(keys: readonly DataGridKey[]): void;
    setOpen(viewIndex: number, open: boolean): boolean;
    /** Opens or closes the detail row under the data row at a view row. */
    toggle(viewIndex: number): boolean;
    /** Extra: the height assumed for a detail panel until it is measured. */
    setDetailHeight(height: number | undefined): void;
    getDetailHeight(): number;
    /** Extra: opens or closes by key; false when nothing changed. */
    setKeyOpen(key: DataGridKey, open: boolean): boolean;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Pivot                                                                                                                                */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** A name registered with `pivotPlugin({ aggregations })`, a built in name or a function of the values of a cell. */
export type DataGridPivotAggregation = import('./datagrid.types').DataGridAggregateFunction | DataGridAggregateReducer | (string & {});

/** A pivot field and the direction of its generated columns. */
export interface DataGridPivotColumnField {
    readonly field: string;
    readonly order?: 1 | -1;
}

/** A field the cells of the pivot aggregate. */
export interface DataGridPivotValue {
    readonly aggregation: DataGridPivotAggregation;
    readonly field: string;
    /** Name of the generated columns of this value. */
    readonly id?: string;
}

/** What the pivot is made of. */
export interface DataGridPivotModel {
    /** Pivot fields, outermost first. */
    readonly columns: readonly (string | DataGridPivotColumnField)[];
    /** Row fields, outermost first. */
    readonly rows: readonly string[];
    readonly values: readonly DataGridPivotValue[];
}

export type DataGridPivotTotalPlacement = 'before' | 'after' | false;
export type DataGridPivotZone = 'rows' | 'columns' | 'values';
export type DataGridPivotColumnKind = 'group' | 'value' | 'subtotal' | 'total';

/** The settings of the pivot that are not its model. */
export interface DataGridPivotConfig {
    /** Named aggregations offered beside the built-in ones. */
    aggregations?: Readonly<Record<string, DataGridAggregateReducer>>;
    /** Level above which row groups start expanded, -1 for every level and 0 (default) none. */
    defaultExpandedDepth?: number;
    /** A row that aggregates every row, at the top or the bottom of the view. */
    grandTotalRow?: 'top' | 'bottom' | false;
    /** Texts of the generated headers. */
    labels?: Partial<DataGridLocaleText>;
    /** Maximum number of generated columns before the pivot is refused, 1,000 by default. */
    maxColumns?: number;
    /** Whether outer fields get a column per value for every combination. */
    subtotalColumns?: DataGridPivotTotalPlacement;
    /** Title of a field in the generated headers, the field itself by default. */
    titleOf?: (field: string) => string;
    /** A column per value that aggregates every pivot key of its row. */
    totalColumns?: DataGridPivotTotalPlacement;
}

/** The options of `pivotPlugin`. */
export interface DataGridPivotOptions extends Partial<DataGridPivotModel>, DataGridPivotConfig {
    /** Pivot mode, off by default. */
    active?: boolean;
}

/** Why the pivot has no value columns. */
export interface DataGridPivotError {
    readonly count?: number;
    readonly kind: 'columns' | 'cells' | 'grouped';
    readonly limit?: number;
    readonly message: string;
}

/** A cell of a generated header row. */
export interface DataGridPivotHeaderCell {
    readonly colSpan: number;
    readonly kind: 'key' | 'total' | 'label';
    /** Field of the first column the cell covers. */
    readonly start: string;
    readonly title: string;
}

/** A column the pivot generated. */
export interface DataGridPivotResultColumn {
    readonly def: DataGridColumnDef;
    /** Header an export writes for the column. */
    readonly exportHeader: string;
    readonly field: string;
    /** Texts that name the column on its own, outermost first. */
    readonly headerPath: readonly string[];
    /** Pivot values of the column, outermost first. */
    readonly keys: readonly unknown[];
    readonly kind: DataGridPivotColumnKind;
    /** The text of the column's header cell. */
    readonly title: string;
    readonly value: DataGridPivotValue | null;
}

/** The generated columns and header rows of the current view. */
export interface DataGridPivotLayout {
    readonly columns: readonly DataGridPivotResultColumn[];
    readonly headerRows: readonly (readonly DataGridPivotHeaderCell[])[];
}

/** Counters of the pivot. */
export interface DataGridPivotStats {
    /** Times the pivot was computed from the rows, here or in a worker. */
    computes: number;
    /** Of those, the ones a worker made. */
    offloaded: number;
    /** Of those, the patches that had to lay out every row again. */
    rowPasses: number;
    /** Times the pivot followed value changes from the cells they are in, without computing the rows again. */
    updates: number;
    /** Count of times the view was made from a computed pivot. */
    views: number;
}

/** The API of `pivotPlugin()`. */
export interface DataGridPivotApi {
    /** Extra: the pivot a server request carries (`request.pivot`), or null while the mode is off. */
    request(): DataGridBlockPivot | null;
    /** Extra: a sort as the server needs it: a generated field by the name the server gave it, the group column as every row field. */
    serverSort(sort: readonly DataGridSortMeta[]): DataGridSortMeta[];
    aggregate(viewIndex: number, field: string): unknown;
    /** Generated fields that hold values. */
    aggregatedFields(): readonly string[];
    aggregates(viewIndex: number): Readonly<Record<string, unknown>>;
    /** The built-in aggregations and the registered ones, by name. */
    aggregationNames(): readonly string[];
    collapseAll(): void;
    configure(config: DataGridPivotConfig): void;
    describe(viewIndex: number): DataGridGroupInfo | null;
    expandAll(): void;
    /** Whether a generated field names a value of the current model, even before the columns are built. */
    fitsModel(field: string): boolean;
    /** Why the view has no generated value columns, or null. */
    getError(): DataGridPivotError | null;
    getExpandedKeys(): readonly string[];
    getModel(): DataGridPivotModel;
    isActive(): boolean;
    isGenerated(field: string): boolean;
    /** The generated columns and header rows of the current view. */
    layout(): DataGridPivotLayout;
    /** Turns pivot mode on or off. */
    setActive(active: boolean): void;
    setExpanded(viewIndex: number, expanded: boolean): boolean;
    setExpandedKeys(keys: readonly string[]): void;
    /** Replaces the parts of the model it names. */
    setModel(model: Partial<DataGridPivotModel>): void;
    stats(): DataGridPivotStats;
    toggle(viewIndex: number): boolean;
    /** The value of a generated column over every row of the view. */
    total(field: string): unknown;
    totals(): Readonly<Record<string, unknown>>;
    /** A column state as the application keeps it, without generated columns. */
    userColumnState(state: readonly DataGridColumnState[]): DataGridColumnState[];
    /** Extra: whether the row at a view index is the grand total row. */
    isGrandTotal(viewIndex: number): boolean;
    /** Extra: every row group in order, open or closed, for export. */
    flatRows(): readonly DataGridFlatRow[];
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Row toggles, reorder and drops                                                                                                       */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** Event of `(rowExpand)` and `(rowCollapse)`. */
export interface DataGridRowToggleEvent<T = unknown> {
    data: T;
    index: number;
    key: DataGridKey;
    /** What opened or closed. */
    target: 'node' | 'detail';
}

/** Event of `(rowReorder)`. */
export interface DataGridRowReorderEvent<T = unknown> {
    /** Where the row was. */
    dragIndex: number;
    /** Index the row goes to. */
    dropIndex: number;
    /** The key of the row that moved. */
    key: DataGridKey;
    /** The pointer release of a drag, or the key press of a keyboard move. */
    originalEvent: Event;
    /** `data` with the row moved. */
    readonly value: T[];
}

/** Event of `(rowMove)`. */
export interface DataGridRowMoveEvent<T = unknown> {
    /** The row of the node as `data` holds it. */
    data: T;
    /** The node that moves. */
    key: DataGridKey;
    /** Every node that moves, in view order: the selected rows when the drag starts on one of them, otherwise `[key]`. */
    keys: readonly DataGridKey[];
    /** The pointer release of a drag, or the key press of a keyboard move. */
    originalEvent: Event;
    /** The parent the node has after the move, or null at the top level. */
    parentKey: DataGridKey | null;
    /** Before or after the target, as its sibling, or into it, as its last child. */
    position: DataGridRowMovePosition;
    /** The node it moves next to or into. */
    targetKey: DataGridKey;
}

/** Event of `(rowDrop)`. */
export interface DataGridRowDropEvent<T = unknown> {
    /** `move` or `copy`, as the user asked with the keyboard during the drag. */
    dropEffect: 'move' | 'copy';
    /** Whether the rows were read from a drag that started in another window or page. */
    external: boolean;
    /** Where the rows go in `data`. */
    index: number;
    /** Keys the rows have in the grid they came from. */
    keys: DataGridKey[];
    originalEvent: DragEvent;
    position: 'before' | 'after';
    /** The rows dropped. */
    rows: unknown[];
    /** Source of the rows, `self`, `grid` or `text`. */
    source: 'self' | 'grid' | 'text';
    /** The row the drop landed by, or null for an empty grid or below the last row. */
    targetKey: DataGridKey | null;
    /** The plain text that came with the drop. */
    text: string;
    /** `data` with the rows put at `index`. */
    readonly value: T[];
}

/** Event of `(rowDragEnd)`. */
export interface DataGridRowDragEndEvent<T = unknown> {
    /** Result of the drop, `move`, `copy` or `none`. */
    dropEffect: 'move' | 'copy' | 'none';
    keys: DataGridKey[];
    originalEvent: DragEvent;
    rows: T[];
    /** `data` without the rows, to set after a move. */
    readonly value: T[];
}

/** What a drag of rows carries across the page (extra): the rows as JSON and as tab separated text. */
export interface DataGridRowDragPayload {
    /** `application/json`. */
    readonly json: string;
    /** `text/plain`: one line per row, the visible columns separated by tabs. */
    readonly text: string;
}

/** The API of `rowDropPlugin()` (extra names, the contract types the plugin as a gesture plugin only). */
export interface DataGridRowDropApi {
    readonly enabled: true;
    /** Whether the grid takes dropped rows and text. */
    getAcceptDrop(): boolean;
    setAcceptDrop(accept: boolean): void;
    /** The payload a drag that starts on the row with `key` carries: the selected rows when the row is selected, otherwise the row. */
    createPayload(key: DataGridKey): DataGridRowDragPayload;
    /** Keys a drag that starts on `key` moves. */
    dragKeys(key: DataGridKey): DataGridKey[];
    /** Reads what a drop carries and emits `rowDrop`. Returns the event, or null when the grid refuses the drop. */
    drop(input: {
        readonly dropEffect?: 'move' | 'copy';
        readonly json?: string;
        readonly originalEvent: DragEvent;
        readonly position?: 'before' | 'after';
        readonly self?: boolean;
        readonly targetKey?: DataGridKey | null;
        readonly text?: string;
    }): DataGridRowDropEvent | null;
    /** Emits `rowDragEnd` for the grid the rows came from. */
    dragEnd(keys: readonly DataGridKey[], dropEffect: 'move' | 'copy' | 'none', originalEvent: DragEvent): DataGridRowDragEndEvent | null;
}

/** The result of a row view read by `viewRows`. */
export interface DataGridRowOrderInfo {
    readonly index: number;
    readonly key: DataGridKey;
    readonly kind: DataGridRowKind;
}
