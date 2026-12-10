/**
 * Public type declarations of the DataGrid engine (`@openng/optimus-ui/datagrid`, folder `core/`).
 *
 * The names and shapes are the ones of the PrimeUI Pro DataGrid contract (`datagrid.json`). Only the types the engine uses are declared here;
 * later phases (editing, group, tree, pivot, server, export...) add their own types in files next to this one, and plugins add their API to
 * {@link DataGridPluginMap} by declaration merging.
 */

import type { DataGridChangesApi, DataGridCommandsApi, DataGridEditingApi, DataGridExportApi, DataGridFillHandleApi, DataGridHistoryApi, DataGridSearchApi } from './datagrid-plugins.types';
import type { DataGridDetailApi, DataGridGroupApi, DataGridPivotApi, DataGridRowDropApi, DataGridTreeApi } from './datagrid-structure.types';
import type { DataGridFlashApi, DataGridLiveApi, DataGridRowProxyApi, DataGridServerApi, DataGridWorkerApi } from './datagrid-data.types';
import type { DataGridRowStructure, DataGridRowDragEndEvent, DataGridRowDropEvent, DataGridRowMoveEvent, DataGridRowReorderEvent, DataGridRowToggleEvent, DataGridStructureBase, RowIndexStructure } from './datagrid-structure.types';
import type {
    DataGridColumnGroupDef,
    DataGridColumnGroupSegment,
    DataGridCellEditCompleteEvent,
    DataGridCellEditEvent,
    DataGridCellEditInitEvent,
    DataGridCellsRefusedEvent,
    DataGridCopyRequest,
    DataGridEditingKeys,
    DataGridEditMode,
    DataGridEditOnDataChange,
    DataGridEditTrigger,
    DataGridExportRequest,
    DataGridValidator,
    DataGridPasteEvent,
    DataGridPrintRequest,
    DataGridRowEditEvent
} from './datagrid-plugins.types';

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Primitives                                                                                                                           */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** Value of the `dataKey` field that identifies a row. */
export type DataGridKey = string | number | bigint;

/** What identifies a row, a field name or a function that makes the key from the row. */
export type DataGridDataKey<T = never> = string | ((row: T) => DataGridKey);

/** Where the rows come from. */
export type DataGridDataMode = 'client' | 'server' | 'infinite';

/** The data types a column holds. */
export type DataGridDataType = 'string' | 'number' | 'date' | 'boolean' | 'bigint';

/** The data types a filter knows. */
export type DataGridFilterDataType = DataGridDataType | 'text' | 'numeric';

/** Row height presets of the grid. */
export type DataGridDensity = 'compact' | 'standard' | 'comfortable';

/** Row heights of the density presets that are not `standard`, which keeps the `rowHeight` of the grid. */
export type DATA_GRID_DENSITY_ROW_HEIGHTS = Readonly<Record<Exclude<DataGridDensity, 'standard'>, number>>;

/** Function returning the height of a data row in px. */
export type DataGridRowHeightFunction<TRow = unknown> = (item: TRow, index: number) => number | null | undefined;

/** Row height as a number in px, a function or `auto`. */
export type DataGridRowHeight<TRow = unknown> = number | 'auto' | DataGridRowHeightFunction<TRow>;

/** How rows get their heights. */
export type DataGridRowHeightMode = 'fixed' | 'function' | 'auto';

/** Height of a header row in px, or `auto`. */
export type DataGridHeaderRowHeight = number | 'auto';

/** Whether empty values sort first or last. */
export type DataGridNullOrder = 'first' | 'last';

/** What a view row is. */
export type DataGridRowKind = 'data' | 'group' | 'detail' | 'loading';

/** The side a pinned row sits on, or false for a row that scrolls. */
export type DataGridRowFrozen = false | 'start' | 'end';

/** Group of columns by frozen edge. */
export type DataGridColumnGroup = 'start' | 'center' | 'end';

/** How new data reached the grid. */
export type DataGridDataReplacement = 'followed' | 'reset';

/** Where a cell write came from. */
export type DataGridEditOrigin = 'edit' | 'paste' | 'fill' | 'replace' | 'undo' | 'redo' | 'revert' | 'api';

/** How a column resize affects the neighbouring column. */
export type DataGridColumnResizeMode = 'fit' | 'expand';

/** A data row as the grid shows it. */
export interface DataGridViewRow<T = unknown> {
    /** Place of the row in the view. */
    readonly index: number;
    /** The row object. */
    readonly item: T | undefined;
    readonly key: DataGridKey;
    /** Where the source holds it, for `getSource().getValue(slot, field)`. */
    readonly slot: number;
}

/** Why the grid is asked to format a value: a `cell`, a `label` shown apart from its row, or an `aggregate`. */
export type DataGridFormatKind = 'cell' | 'label' | 'aggregate';

/** Why the grid calls a `valueFormatter`. */
export interface DataGridFormatContext {
    readonly kind: DataGridFormatKind;
}

export type DataGridValueGetter = (row: unknown) => unknown;
export type DataGridComparator = (a: unknown, b: unknown) => number;

/** A built in aggregation function. */
export type DataGridAggregateFunction = 'sum' | 'avg' | 'min' | 'max' | 'count' | 'first' | 'last';

/** What a custom aggregation can read besides the values of its own column. */
export interface DataGridAggregateContext {
    readonly field: string;
    valuesOf(field: string): readonly unknown[];
}

/** A custom aggregation that receives a group's column values and returns what the group row shows. */
export type DataGridAggregateReducer = (values: readonly unknown[], context: DataGridAggregateContext) => unknown;

/** A built in aggregation function or a custom reducer. */
export type DataGridAggregation = DataGridAggregateFunction | DataGridAggregateReducer;

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Columns                                                                                                                              */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** Definition of one column of the grid. `field` may be a path (`vendor.name`) or the id of a computed column with a `valueGetter`. */
export interface DataGridColumnDef<TRow = unknown, TValue = unknown> {
    /** Name of the row field the column reads. */
    field: string;
    /** What a group row and the footer row show in this column. */
    aggregate?: DataGridAggregation | undefined;
    /** Horizontal alignment of the column's cells. */
    align?: 'start' | 'center' | 'end' | undefined;
    /** Returns the order of two values when the column is sorted, written for ascending order. */
    comparator?: ((a: TValue, b: TValue) => number) | undefined;
    dataType?: DataGridDataType | undefined;
    /** A sentence about the column: the header's tooltip and its accessible description; needs `tooltipPlugin()`. */
    description?: string | undefined;
    editable?: boolean | undefined;
    exportable?: boolean | undefined;
    exportFormat?: string | undefined;
    exportHeader?: string | undefined;
    filterable?: boolean | undefined;
    /** A share of the width the other columns leave in the container. */
    flex?: number | undefined;
    /** How the grid writes the column's values through `Intl`. */
    format?: Intl.NumberFormatOptions | Intl.DateTimeFormatOptions | undefined;
    /** Edge the column is frozen to, or `false` for none. */
    frozen?: false | 'start' | 'end' | undefined;
    /** Whether the column shows under a collapsible group, `open` or `closed`. */
    groupShow?: 'open' | 'closed' | undefined;
    /** Title of the column where no header cell names it. */
    header?: string | undefined;
    hidden?: boolean | undefined;
    /** Width in pixels below which the grid hides the column; needs `columnVisibilityPlugin()`. */
    hideBelow?: number | undefined;
    /** Largest width of the column in px. */
    maxWidth?: number | undefined;
    /** Smallest width of the column in px. */
    minWidth?: number | undefined;
    reorderable?: boolean | undefined;
    resizable?: boolean | undefined;
    rowHeader?: boolean | undefined;
    sortable?: boolean | undefined;
    /** Returns the tooltip of a cell, also read as its description; needs `tooltipPlugin()`. */
    tooltip?: ((row: TRow, value: TValue) => string | null | undefined) | undefined;
    /** Returns the text of a value; `row` is set only for a `cell`, and an empty cell arrives as `null`. */
    valueFormatter?: ((value: TValue | null, row: TRow | undefined, context: DataGridFormatContext) => string) | undefined;
    /** Returns the value of the column for a row. */
    valueGetter?: ((row: TRow) => TValue) | undefined;
    valueParser?: ((text: string, row: TRow) => TValue | undefined) | undefined;
    valueSetter?: ((row: TRow, value: TValue) => TRow | void) | undefined;
    /** Width of the column in px. */
    width?: number | undefined;
}

/** A registered column with the values the layout reads. */
export interface DataGridColumn {
    readonly def: DataGridColumnDef;
    readonly field: string;
    readonly frozen: false | 'start' | 'end';
    /** Whether the column is hidden, by the user or by `hideBelow`. */
    readonly hidden: boolean;
    /** The largest width a resize may give the column. */
    readonly maxWidth: number;
    /** The smallest width a resize may give the column. */
    readonly minWidth: number;
    /** The width the column keeps: the resized width, the `width` of its definition or the default width. */
    readonly width: number;
}

/** Serializable per-column state. */
export interface DataGridColumnState<TField extends string = string> {
    field: TField;
    frozen: false | 'start' | 'end';
    hidden: boolean;
    /** Position of the column among the columns. */
    position: number;
    width: number;
}

export interface DataGridColumnPosition {
    group: DataGridColumnGroup;
    /** Index among the visible columns of the group. */
    index: number;
    /** Visible columns in the group. */
    size: number;
}

/** The columns of the grid with their width, order and visibility. */
export interface DataGridColumnModel {
    readonly version: number;
    applyState(state: readonly DataGridColumnState[]): void;
    center(): readonly string[];
    /** Every field in the order the header cells appear, before any user move. */
    documentOrder(): readonly string[];
    /** Every field, hidden ones included, in order. */
    fields(): readonly string[];
    frozenEnd(): readonly string[];
    frozenStart(): readonly string[];
    get(field: string): DataGridColumn | undefined;
    getState(): DataGridColumnState[];
    /** Places a column at a position among all columns. */
    move(field: string, toPosition: number): void;
    /** Index of a visible column in its frozen group, or null. */
    position(field: string): DataGridColumnPosition | null;
    register(def: DataGridColumnDef, orderKey?: number): () => void;
    /** Moves a visible column to an index within its frozen group. */
    reorder(field: string, toIndex: number): boolean;
    setFrozen(field: string, frozen: false | 'start' | 'end'): void;
    setHidden(field: string, hidden: boolean): void;
    /** Sets the order the framework layer declared the columns in. */
    setOrder(fields: readonly string[]): void;
    setWidth(field: string, width: number): void;
    unregister(field: string): void;
    /** Display order of visible fields: frozen start, center, frozen end. */
    visible(): readonly string[];
}

/** Widths the layout gave the visible columns in a container. */
export interface DataGridColumnLayout {
    /** Final width of every visible field. */
    readonly widths: ReadonlyMap<string, number>;
    /** Left edge of every visible field, in `visible()` order, from the start of the track. */
    readonly offsets: ReadonlyMap<string, number>;
    readonly totalWidth: number;
}

/** What `renderedColumns()` lists: the frozen columns and the center columns in the window. */
export interface DataGridColumnRange {
    readonly colEnd: number;
    readonly colStart: number;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Row index and the pipeline                                                                                                           */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** View order of source rows. */
export interface RowIndex {
    /** The depth of every view row, present when some are not plain data rows or the rows are nested. */
    readonly depths?: Uint8Array | undefined;
    /** Whether a source row is in a narrowed index. */
    readonly has?: ((row: number) => boolean) | undefined;
    /** Number of rows in the view. */
    readonly length: number;
    /** Source rows in view order, valid while `version` stays the same. */
    readonly order: Uint32Array;
    /** Rows at the start of the view that show rows of the data a second time. */
    readonly pinned?: number | undefined;
    /** Rows at the end of the view that show rows of the data a second time. */
    readonly pinnedBottom?: number | undefined;
    /** Group and tree structure of the view rows. */
    readonly structure?: RowIndexStructure | undefined;
    /** Number that changes when the index changes. */
    readonly version: number;
}

/** The place of the row pipeline a plugin runs in. */
export type DataGridPluginStage = 'source' | 'filter' | 'sort' | 'group' | 'paginate' | 'viewport' | 'after';

/** The rows of a grid for reading, as `getSource()` gives. Rows are addressed by slot, the place the grid keeps a row. */
export interface DataGridRowReader {
    readonly rowCount: number;
    getItem(row: number): unknown;
    getKey(row: number): DataGridKey;
    getValue(row: number, field: string): unknown;
    rowOfKey(key: DataGridKey): number;
    /** Extra: the typed vector of a field when the rows come from a columnar source, so a stage can read it without a row object. */
    vector?(field: string): import('./datagrid-data.types').ColumnVector | undefined;
}

/** Locale rules of the grid for comparing text. */
export interface DataGridCollation {
    readonly locale: string;
    /** Collation order that breaks ties between texts the collator calls equal by UTF-16 code unit. */
    compare(a: string, b: string): number;
}

export interface DataGridCollationOptions {
    caseFirst?: 'upper' | 'lower' | 'false';
    numeric?: boolean;
}

/** Read-only view handed to a stage. */
export interface DataGridProcessContext {
    readonly cache: Record<string, unknown>;
    readonly collation: DataGridCollation;
    readonly columns: DataGridColumnModel;
    readonly dataKey: DataGridDataKey;
    readonly dataMode: DataGridDataMode;
    readonly dataVersion: number;
    readonly filters: DataGridFilterMeta;
    /** Unfiltered source order. */
    readonly identity: RowIndex;
    readonly input: RowIndex;
    readonly locale: string | undefined;
    readonly nullOrder: DataGridNullOrder;
    /** Version that changes whenever rows are added or removed. */
    readonly rowsVersion: number;
    /** Extra: counts the in place changes of rows (transactions); a stage that kept its result at `delta.from` may patch it. */
    readonly rowState?: number;
    /** Extra: the rows changed in place since `rowState` was `from` (every transaction after it, merged), or undefined when the change is not known row by row. */
    deltaSince?(from: number): DataGridRowDelta | undefined;
    /** Extra: the worker plugin's hooks for big sorts and filters. */
    readonly compute?: DataGridComputeHooks | undefined;
    /** Extra: the live sort hold, when `liveDataPlugin()` has one. */
    readonly liveHold?: DataGridLiveHold | undefined;
    /** The sort without the fields a plugin derives. */
    readonly sort: readonly DataGridSortMeta[];
    readonly source: DataGridRowReader;
    readonly timeZone?: string | null | undefined;
    /** Whether a field is made by a plugin in its own stage. */
    derives(field: string): boolean;
    /** Version that changes when the data is replaced or any cell of the field is written. */
    fieldVersion(field: string): number;
    /** The text a cell shows, by source row. */
    formatted(row: number, field: string): string;
    /** The value of a slice as `defineState` wrote it. */
    getSlice<T = unknown>(slice: DataGridSlice): T;
    rowIndex(order: Uint32Array, length?: number, extras?: DataGridRowIndexExtras): RowIndex;
    /** The source row that holds a key, or -1. */
    rowOfKey(key: DataGridKey): number;
}

/** What a filter job may send to a worker: the tests of the filter as a tree whose leaves read one field. */
export type DataGridFilterPlan =
    | { readonly children: readonly DataGridFilterPlan[]; readonly kind: 'and' }
    | { readonly children: readonly DataGridFilterPlan[]; readonly kind: 'or' }
    | {
          readonly dataType: DataGridDataType;
          readonly field: string;
          readonly kind: 'cell';
          readonly operator: 'and' | 'or';
          readonly rules: readonly { readonly matchMode: string; readonly value: unknown }[];
          /** The test of one cell value, all the rules joined; the worker gets a table of its answers over the distinct values. */
          readonly test: (cell: unknown) => boolean;
      }
    | {
          readonly field: string;
          readonly kind: 'text';
          /** The test of one of the texts of a row (a global filter). */
          readonly match: (text: string) => boolean;
          /** The folded texts a row offers, any of which may match. */
          readonly texts: (row: number) => readonly string[];
      };

/** What `dataGridWorker()` puts in the sort, filter, group and pivot steps to run big jobs off the main thread. A step that gets `null` keeps what it had. */
export interface DataGridComputeHooks {
    /** A filter job over `input` for the row test `test`; `weight` is the number of columns the test reads (a global filter reads several); `plan` is the same filter as data, when it has no function in it. */
    filter(ctx: DataGridProcessContext, input: RowIndex, test: (row: number) => boolean, key: string, weight: number, plan?: DataGridFilterPlan | undefined): RowIndex | null | undefined;
    /**
     * A grouping job: for the rows of `input` and the fields (outermost first) the dense id, in order of first appearance, of the group each row
     * belongs to at every level (the first id is 0). `undefined` means the job is too small or cannot move, `null` that it is running, the ids that it is done.
     */
    keys?(
        ctx: DataGridProcessContext,
        input: RowIndex,
        fields: readonly string[],
        infoOf: (field: string) => { readonly dataType: DataGridDataType; readonly def: DataGridColumnDef | undefined },
        key: string
    ): readonly Int32Array[] | null | undefined;
    /** A sort job; `undefined` means the job is too small and the step runs it, `null` that it is running, a row index that it is done. */
    sort(ctx: DataGridProcessContext, sort: readonly DataGridSortMeta[], infoOf: (field: string) => { readonly dataType: DataGridDataType; readonly def: DataGridColumnDef | undefined }, key: string): RowIndex | null | undefined;
    threshold(): number;
}

/** The rows changed in place between two `rowState`s. */
export interface DataGridRowDelta {
    /** The fields whose values changed. */
    readonly fields: ReadonlySet<string>;
    readonly from: number;
    /** The end of a live sort hold: the rows are placed whatever the hold says. */
    readonly release?: boolean;
    /** Ascending source rows that changed or were appended. */
    readonly slots: Uint32Array;
    readonly to: number;
}

/** The hold `liveDataPlugin()` puts on the sort: rows whose sorted value changed stay where they are until the hold ends. */
export interface DataGridLiveHold {
    /** Whether rows that changed stay where they are now. */
    active(): boolean;
    /** Records source rows that changed while the hold was on; `releaseLiveSort` places them. */
    pend(slots: readonly number[]): void;
    /** How many rows wait for their place. */
    pending(): number;
}

/** Optional members of a row index a stage may set. */
export interface DataGridRowIndexExtras {
    depths?: Uint8Array;
    has?: (row: number) => boolean;
    pinned?: number;
    pinnedBottom?: number;
    /** The structure of the rows an id names, which the index binds to its own view rows. */
    structure?: DataGridStructureBase | undefined;
}

/** A row step that takes the rows from the step before and returns the rows it leaves. */
export type DataGridStage = (context: DataGridProcessContext) => RowIndex;

export interface DataGridStageOptions {
    /** Order among the stages of one place, lowest first and 0 by default. */
    order?: number;
}

/** A row step that threw or returned no row index in the last run. */
export interface DataGridStageError {
    readonly message: string;
    /** The plugin that wrote the step. */
    readonly plugin: string;
    readonly stage: DataGridPluginStage;
}

/** A plugin that failed to install, or a hook of it that threw. */
export interface DataGridPluginError {
    readonly message: string;
    readonly plugin: string;
}

/** The plugin, the failed row step and the thrown value of a `pluginError`. */
export interface DataGridPluginErrorEvent {
    readonly error: unknown;
    readonly plugin: string;
    readonly stage?: DataGridPluginStage;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Slices and change notification                                                                                                       */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** The slices of the grid itself. */
export type DataGridCoreSlice = 'columns' | 'order' | 'selection' | 'viewport' | 'editing' | 'focus' | 'sort' | 'filters' | 'data' | 'history' | 'changes' | 'group' | 'detail' | 'loading' | 'pagination' | 'frozen' | 'pivot';

/** A slice an application plugin owns, named `plugin.slice`. */
export type DataGridPluginSlice = `${string}.${string}`;

/** A slice of the grid state, of the grid or of a plugin. */
export type DataGridSlice = DataGridCoreSlice | DataGridPluginSlice;

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Sort                                                                                                                                 */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** Sort direction, 1 for ascending and -1 for descending, 0 for none. */
export type DataGridSortOrder = 1 | -1 | 0;

export type DataGridSortMode = 'single' | 'multiple';

/** One column of the sort. */
export interface DataGridSortMeta<TField extends string = string> {
    field: TField;
    order: DataGridSortOrder;
}

export interface DataGridSortToggleOptions {
    /** Keeps the other sorted fields and the field's place among them. */
    multiple?: boolean;
    /** A third press takes the field out of the sort. */
    removable?: boolean;
}

/** The modifier keys of the click or key that toggles a sort. */
export interface DataGridSortModifiers {
    readonly ctrlKey?: boolean;
    readonly metaKey?: boolean;
    readonly shiftKey?: boolean;
}

/** What a sort header needs to draw: the `aria-sort` value and the priority in a multi sort. */
export interface DataGridSortHeaderProps {
    /** `aria-sort`: `ascending` or `descending` on a sorted column, `none` on another sortable one, absent when not sortable. */
    readonly ariaSort: 'ascending' | 'descending' | 'none' | undefined;
    /** `aria-description` of the sort button in a multi sort, such as "Sort priority 2". */
    readonly description: string | null;
    readonly order: DataGridSortOrder;
    /** Position in a multi sort, starting at 1, or null while not sorted or the only sorted one. */
    readonly priority: number | null;
    readonly sortable: boolean;
}

export interface DataGridSortStats {
    /** Count of full sorts. */
    sorts: number;
    /** Count of patches of the order for rows a transaction changed (extra). */
    patches?: number;
}

export interface DataGridSortApi {
    clearSort(): void;
    /** The comparator a column sorts with, read once per sort, or null for the default order of its type. */
    getComparator(column: DataGridColumnDef): DataGridComparator | null;
    getHeaderProps(field: string, options?: DataGridSortToggleOptions): DataGridSortHeaderProps;
    /** Rows whose sort key changed while the sort was held and that are still at the old place. */
    getPendingRows(): number;
    getSort(): readonly DataGridSortMeta[];
    getStats(): DataGridSortStats;
    setSort(meta: readonly DataGridSortMeta[]): void;
    /** Cycles a field through ascending and descending, and off as well when `removable`. */
    toggle(field: string, options?: DataGridSortToggleOptions): void;
}

/** A sort change the user made, with the column it touched. */
export interface DataGridSortEvent {
    field: string;
    multiSortMeta?: readonly DataGridSortMeta[];
    order: DataGridSortOrder;
    originalEvent?: Event;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Filter                                                                                                                               */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** The names of the match functions an application registers; add a key by declaration merging. */
export interface DataGridFilterMatchModes {}

/** The match modes the grid ships with. */
export type DataGridBuiltInMatchMode =
    'contains' | 'notContains' | 'startsWith' | 'endsWith' | 'equals' | 'notEquals' | 'in' | 'notIn' | 'between' | 'lt' | 'lte' | 'gt' | 'gte' | 'dateIs' | 'dateIsNot' | 'dateBefore' | 'dateAfter' | 'custom' | 'isEmpty' | 'isNotEmpty';

/** A match mode, built in or declared in `DataGridFilterMatchModes`. */
export type DataGridFilterMatchMode = DataGridBuiltInMatchMode | (keyof DataGridFilterMatchModes & string);

/** A match mode a filter offers, with the label it shows. */
export interface DataGridMatchModeOption {
    readonly label: string;
    readonly value: DataGridFilterMatchMode;
}

export type DataGridTextMatchMode = 'contains' | 'notContains' | 'startsWith' | 'endsWith' | 'equals' | 'notEquals' | 'in' | 'notIn' | 'isEmpty' | 'isNotEmpty' | 'custom' | (keyof DataGridFilterMatchModes & string);
export type DataGridNumberMatchMode = 'equals' | 'notEquals' | 'lt' | 'lte' | 'gt' | 'gte' | 'between' | 'in' | 'notIn' | 'isEmpty' | 'isNotEmpty' | 'custom' | (keyof DataGridFilterMatchModes & string);
export type DataGridDateMatchMode = 'dateIs' | 'dateIsNot' | 'dateBefore' | 'dateAfter' | 'between' | 'isEmpty' | 'isNotEmpty' | 'custom' | (keyof DataGridFilterMatchModes & string);

/** How the conditions of a filter combine, with `and` or `or`. */
export type DataGridFilterOperator = 'and' | 'or';

/** One condition on a column. */
export interface DataGridFilterConstraint {
    matchMode: DataGridFilterMatchMode;
    value?: unknown | undefined;
}

/** One condition of a filter query. */
export interface DataGridFilterCondition<TField extends string = string> extends DataGridFilterConstraint {
    field: TField;
    matchMode: DataGridFilterMatchMode;
    value?: unknown;
}

/** A filter across columns, as a query builder writes it. */
export interface DataGridFilterGroup<TField extends string = string> {
    conditions: ReadonlyArray<DataGridFilterCondition<TField> | DataGridFilterGroup<TField>>;
    operator: DataGridFilterOperator;
}

/** The filter of one column. */
export interface DataGridColumnFilterMeta {
    /** Conditions on the column. */
    constraints?: readonly DataGridFilterConstraint[] | undefined;
    matchMode?: DataGridFilterMatchMode | undefined;
    /** How the conditions combine, `and` when left out. */
    operator?: DataGridFilterOperator | undefined;
    value?: unknown | undefined;
}

/** Column filters by field, combined with and. An entry is a {@link DataGridColumnFilterMeta} or a bare value read as `contains`. */
export type DataGridFilterMeta<TField extends string = string> = Readonly<{ [K in TField]?: unknown }>;

/** The filter of a field with every constraint that has a value. */
export interface DataGridFieldFilter {
    operator: DataGridFilterOperator;
    rules: readonly DataGridFilterConstraint[];
}

/** The global filter. */
export interface DataGridGlobalFilter<TField extends string = string> {
    /** Fields the global filter looks at. */
    readonly fields: readonly TField[];
    readonly matchMode: 'contains' | 'startsWith';
    readonly value: unknown;
}

/** A row test for the `custom` match mode and for any registered match mode. */
export type DataGridFilterFunction = (value: unknown, filter: unknown, locale?: string) => boolean;

/** A test of a whole row; the rows it returns false for are out of the view. */
export type DataGridRowFilter<TRow = never> = (row: TRow) => boolean;

export interface DataGridFilterOptions {
    /** Row tests by match mode name. */
    functions?: Readonly<Record<string, DataGridFilterFunction>>;
}

/** Handed to the `filter` output. */
export interface DataGridFilterEvent {
    filterQuery?: DataGridFilterGroup;
    filters: DataGridFilterMeta;
    originalEvent?: Event;
}

export interface DataGridFilterStats {
    /** Rows tested since the plugin was installed. */
    rowEvaluations: number;
    /** Runs of the filter stage. */
    walks: number;
}

export interface DataGridFilterApi {
    /** Adds an empty constraint with the match mode to a field's filter. */
    addConstraint(field: string, matchMode?: DataGridFilterMatchMode): void;
    /** Clears the values of a field's filter and keeps its match modes and operator. */
    clearFieldFilter(field: string): void;
    /** Removes every filter, the global one and the query included. */
    clearFilters(): void;
    /**
     * Extra: which filters leave the row at a source row out: the column filters by field, the filter query and the global filter. A rule
     * that runs a function registered with the plugin is never named.
     */
    failingFilters(row: number): { readonly columns: readonly string[]; readonly global: boolean; readonly query: boolean };
    /** The field's filter, or `{ value: null, matchMode: 'contains' }` while it has none. */
    getFieldFilterMeta(field: string): DataGridColumnFilterMeta;
    /** Rows the filters keep in source order, or null while nothing filters on the client. */
    getFilteredRows(): RowIndex | null;
    /** The filter query as it was set, or null while there is none. */
    getFilterQuery(): DataGridFilterGroup | null;
    getFilters(): DataGridFilterMeta;
    /** The global filter with its fields named, or null while there is none. */
    getGlobalFilter(): DataGridGlobalFilter | null;
    getStats(): DataGridFilterStats;
    /** The field holds a value that filters. */
    hasFilterValue(field: string): boolean;
    /** Any field, or the global filter, holds a value that filters. */
    isFiltered(): boolean;
    /** The names of the row tests registered with the plugin or with `registerFunction`. */
    registeredModes(): readonly string[];
    /** Registers a row test under a match mode name and returns how to remove it. */
    registerFunction(name: string, fn: DataGridFilterFunction): () => void;
    /** Removes a constraint from a field's filter by index. */
    removeConstraint(field: string, index: number): void;
    /** Writes the value (and the match mode, when given) of a constraint by index. */
    setConstraint(field: string, index: number, value: unknown, matchMode?: DataGridFilterMatchMode): void;
    setConstraintMatchMode(field: string, index: number, matchMode: DataGridFilterMatchMode): void;
    /** Replaces the filter of a field, or removes it with null. */
    setFieldFilter(field: string, meta: DataGridColumnFilterMeta | null): void;
    /** Sets the filter query across columns, or removes it with null. */
    setFilterQuery(query: DataGridFilterGroup | null): void;
    setFilters(meta: DataGridFilterMeta): void;
    /** Sets the global filter over `fields` or, without them, every visible column. */
    setGlobalFilter(value: unknown, fields?: readonly string[], matchMode?: 'contains' | 'startsWith'): void;
    setOperator(field: string, operator: DataGridFilterOperator): void;
}

export interface DataGridRowFilterApi {
    /** The test in use, or null. */
    getRowFilter(): DataGridRowFilter | null;
    /** Runs the test over the rows again, for a test that reads something outside the rows and that changed. */
    refresh(): void;
    /** Sets the test, or lifts it with null. */
    setRowFilter(test: DataGridRowFilter | null): void;
}

/** The distinct values of a column, read by position, as a set filter lists them. */
export interface DataGridDistinctValues {
    /** Rows that hold no value. */
    readonly blanks: number;
    /** Rows read. */
    readonly rows: number;
    readonly length: number;
    count(index: number): number;
    indexOf(value: unknown): number;
    /** Positions of the entries whose text holds `text`. */
    search(text: string): number[];
    text(index: number): string;
    value(index: number): unknown;
}

export interface DataGridDistinctOptions {
    /** Whether to list only the values of the rows other filters keep. */
    otherFilters?: boolean;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Selection                                                                                                                            */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

export type DataGridSelectionMode = 'single' | 'multiple';
export type DataGridSelectionUnit = 'row' | 'cell' | 'range';

/** A rectangle of cells, from a start cell to an end cell. */
export interface DataGridCellRange<TField extends string = string> {
    readonly end: { readonly field: TField; readonly pinned?: 'start' | 'end'; readonly rowKey: DataGridKey };
    readonly start: { readonly field: TField; readonly pinned?: 'start' | 'end'; readonly rowKey: DataGridKey };
}

/** Immutable selection. A row is selected when `all` is false and its key is in `keys`, or `all` is true and its key is not in `keys`. */
export interface DataGridSelection<TField extends string = string> {
    /** Whether all rows are selected. */
    readonly all: boolean;
    /** Keys of the selected rows, or of the rows left out when `all` is true. */
    readonly keys: ReadonlySet<DataGridKey>;
    /** Selected cell ranges. */
    readonly ranges: readonly DataGridCellRange<TField>[];
}

/** A selected row, with its key and row object. */
export interface DataGridSelectedRow<T = unknown> {
    readonly item: T | undefined;
    readonly key: DataGridKey;
}

/** The rows one selection change selected and cleared, by key. */
export interface DataGridSelectionDelta {
    /** `selected` or `cleared` when the change selected or cleared every row at once, false otherwise. */
    readonly all: 'selected' | 'cleared' | false;
    readonly selected: readonly DataGridKey[];
    readonly unselected: readonly DataGridKey[];
}

/** Event handed to the `selectionEvent` output. */
export interface DataGridSelectionChangeEvent {
    originalEvent?: Event;
    type: 'row' | 'checkbox' | 'radio' | 'all';
    /** The selection as the engine holds it, the value `[(selection)]` receives. */
    value: DataGridSelection;
}

/** What `rowSelectable` is asked with. */
export interface DataGridRowSelectableEvent<TRow = unknown> {
    readonly data: TRow;
    readonly index: number;
}

/** Whether a row can be selected. */
export type DataGridRowSelectable<TRow = unknown> = (event: DataGridRowSelectableEvent<TRow>) => boolean;

/** The modifier keys of a click that selects. */
export interface DataGridSelectionModifiers {
    readonly ctrlKey?: boolean;
    readonly metaKey?: boolean;
    readonly shiftKey?: boolean;
    /** The click is the second of a double click: it selects an unselected row and never toggles it off. */
    readonly double?: boolean;
}

export interface DataGridSelectionOptions {
    /** A group header selects the data rows below it. Needs the group plugin; the engine has none, so it does nothing alone. */
    groupSelectsChildren?: boolean;
}

export interface DataGridSelectionApi {
    clearSelection(): void;
    /** Number of data rows selected, across every page. */
    getCount(): number;
    /** Selection state of the data rows below the group header at a view row; `none` while there are no groups. */
    getGroupState(viewIndex: number): 'none' | 'some' | 'all';
    getSelection(): DataGridSelection;
    /** Selection state of the selectable data rows of the view (the page with `selectionPageOnly`). */
    getState(): 'none' | 'some' | 'all';
    isSelectable(key: DataGridKey): boolean;
    isSelected(key: DataGridKey): boolean;
    selectAll(): void;
    selectGroup(viewIndex: number, selected: boolean): boolean;
    selectKeys(keys: Iterable<DataGridKey>, selected: boolean): void;
    selectOnly(key: DataGridKey): void;
    selectsGroups(): boolean;
    /** Replaces the cell ranges and keeps the row keys. */
    setRanges(ranges: readonly DataGridCellRange[]): void;
    /** The rule of which rows can be selected. */
    setRowSelectable(rule: DataGridRowSelectable | undefined): void;
    setSelection(selection: DataGridSelection): void;
    toggle(key: DataGridKey, mode: 'single' | 'multiple'): void;
    toggleGroup(viewIndex: number): boolean;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Pagination and frozen rows                                                                                                           */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** What the paginator shows. */
export interface DataGridPaginationState {
    readonly first: number;
    readonly page: number;
    readonly pageCount: number;
    readonly paginator: boolean;
    readonly rows: number;
    /** What the pages are made of before the page is cut. */
    readonly totalRecords: number;
    /** Rows of the view across every page. */
    readonly viewRows: number;
}

export interface DataGridPaginationOptions {
    /** The page shown, counted from 0. */
    page?: number;
    /** Shows a page of the view instead of all of it. */
    paginator?: boolean;
    /** Rows per page. */
    rows?: number;
}

export interface DataGridPaginationApi {
    configure(options: DataGridPaginationOptions): void;
    getState(): DataGridPaginationState;
    /** Rows of the view before the page is cut, or null while no paginator shows. */
    getUnpagedRows(): RowIndex | null;
    /** The page that shows the row of `key`, or -1 when the view does not hold it. */
    pageOfKey(key: DataGridKey): number;
    /** Goes to a page, and returns false when it is out of range or already shown. */
    setPage(page: number): boolean;
    /** Changes the rows per page and goes back to the first page. */
    setRows(rows: number): boolean;
    /** Number of view rows before the first row of the page. */
    viewOffset(): number;
    /** Rows up to the end of the page asked for, before the view holds that many; 0 while no paginator shows. */
    wantedRows(): number;
}

export interface DataGridFrozenApi {
    /** Rows pinned at the bottom of the view now. */
    getBottomCount(): number;
    /** Rows currently pinned at the top of the view. */
    getCount(): number;
    getFrozen(): readonly DataGridKey[];
    getFrozenBottom(): readonly DataGridKey[];
    /** Pins rows, named by key, to the top of the view. */
    setFrozen(keys: readonly DataGridKey[]): void;
    /** Pins rows, named by key, to the bottom of the view. */
    setFrozenBottom(keys: readonly DataGridKey[]): void;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Viewport, virtualization and scrolling                                                                                               */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** Scroll position and size of the viewport. */
export interface DataGridViewportInput {
    height: number;
    scrollLeft: number;
    scrollTop: number;
    width: number;
}

/** Size of the scroll port. */
export interface DataGridViewportState {
    height: number;
    width: number;
}

/** Rendered window. Row and column ends are exclusive. */
export interface DataGridWindow {
    /** End of the rendered columns, over the center columns. */
    colEnd: number;
    /** First rendered column, over the center columns. */
    colStart: number;
    /** Horizontal offset of the first rendered center column in px. */
    offsetX: number;
    /** Vertical offset of the rendered rows in px. */
    offsetY: number;
    rowEnd: number;
    rowStart: number;
    /** Total height of the scrollable content in px. */
    scrollHeight: number;
    /** Total width of the center columns in px. */
    scrollWidth: number;
}

/** View indexes of the first and last row the body draws. */
export interface DataGridRowWindow {
    readonly first: number;
    readonly last: number;
}

/** A row for `scrollToRow` and `scrollToCell`: a number is a view row index, `{ key }` is the key of a row. */
export type DataGridScrollTarget = number | { readonly key: DataGridKey };

/** Where `scrollToCell` puts the cell. */
export type DataGridScrollAlign = 'start' | 'center' | 'end' | 'nearest';

export interface DataGridScrollToRowOptions {
    /** Where the row ends up in the viewport; the first visible row when unset. */
    readonly align?: DataGridScrollAlign | undefined;
}

export interface DataGridScrollToCellOptions {
    /** Where the cell ends up in the viewport, `nearest` by default. */
    readonly align?: DataGridScrollAlign | undefined;
    /** Also makes the cell the active cell. */
    readonly focus?: boolean | undefined;
}

/** The scroll offsets that put a row or a cell in view. `scrollLeft` is absent for a row target. */
export interface DataGridScrollPosition {
    /** The view row index the target resolved to. */
    readonly index: number;
    readonly scrollLeft?: number;
    readonly scrollTop: number;
}

export type DataGridScrollAnchoring = 'auto' | 'off';

/** The active cell of the grid. */
export interface DataGridActiveCell {
    /** Field of the cell. */
    readonly field: string;
    /** Key of the row of the cell. */
    readonly key: DataGridKey;
}

/** Where the keyboard focus rests: a header row (negative) or a body row of the view, and a column. */
export interface DataGridFocusPosition {
    readonly field: string;
    /** View row index; header rows are -1 (the row nearest the body) and below. */
    readonly row: number;
}

/** The fields of a keyboard event a binding is matched against. */
export interface DataGridKeyInput {
    readonly altKey: boolean;
    readonly code?: string;
    readonly ctrlKey: boolean;
    readonly key: string;
    readonly metaKey: boolean;
    readonly shiftKey: boolean;
}

/** A key binding read from text such as `Mod+Shift+K`. */
export interface DataGridKeyBinding {
    readonly alt: boolean;
    readonly ctrl: boolean;
    readonly key: string;
    readonly meta: boolean;
    readonly mod: boolean;
    readonly shift: boolean;
}

/** Where a key binding of a plugin applies. */
export type DataGridKeyContext = 'grid' | 'header' | 'body';

/** What the grid did with a key. */
export interface DataGridKeyResult {
    /** The command of a plugin keymap the key ran, if any. */
    readonly command?: string;
    /** Whether the grid used the key: the caller calls `preventDefault`. */
    readonly handled: boolean;
    /** The active cell moved to this position. */
    readonly moved?: DataGridFocusPosition | null;
    /** The selection changed. */
    readonly selectionChanged?: boolean;
}

export type DataGridTabNavigation = 'cell' | 'grid';

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Plugins                                                                                                                              */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** Plugin API version the engine speaks. */
export type DataGridPluginApiVersion = 0;

/** What a plugin adds beyond its stage. */
export interface DataGridPluginContributes {
    /** Aggregations the plugin adds, for tools and the docs. */
    aggregations?: readonly string[] | undefined;
    /** The commands the plugin registers with `registerCommand` in its install, each named `<plugin>.<name>`. */
    commands?: readonly string[] | undefined;
    /** Extra command prefixes the plugin may register under, such as `commands` registering `sort.toggle`. */
    commandNamespaces?: readonly string[] | undefined;
    dataTypes?: readonly string[] | undefined;
    filterMatchModes?: readonly string[] | undefined;
    /** Keys per context, such as `{ body: { 'Alt+T': 'topRows.toggle' } }`. */
    keymap?: Readonly<Partial<Record<DataGridKeyContext, Readonly<Record<string, string>>>>> | undefined;
    parts?: readonly string[] | undefined;
    /** Key texts of the keymap that are fallbacks: they may share a key with another plugin and run when that plugin's command did not handle it. */
    sharedKeys?: readonly string[] | undefined;
    stateKeys?: readonly string[] | undefined;
}

/** What a plugin says about itself before it is installed. */
export interface DataGridPluginDeclaration {
    /** Names of the plugins that cannot be installed with this one. */
    conflicts?: readonly string[] | undefined;
    contributes?: DataGridPluginContributes | undefined;
    /** Names of the plugins this one works together with. */
    interactsWith?: readonly string[] | undefined;
    /** Plugins that cannot be installed together with this one in a data mode, by mode. */
    modeConflicts?: Readonly<Partial<Record<DataGridDataMode, readonly string[]>>> | undefined;
    /** The data modes the plugin works in; every mode when omitted, `client` only when the plugin defines a stage. */
    modes?: readonly DataGridDataMode[] | undefined;
    /** The lowest and highest plugin API version the plugin works with; only the version it was built for when omitted. */
    pluginApi?: readonly [min: number, max: number] | undefined;
    /** Names of the plugins that must be installed with this one; they are installed first. */
    requires?: readonly string[] | undefined;
}

/** The declaration of a plugin. */
export interface DataGridPluginDefinition extends DataGridPluginDeclaration {
    /** What a framework runtime adds to the plugin, by kind. */
    readonly runtimes?: Readonly<Record<string, unknown>>;
}

/** How a plugin's own state is saved with the grid state and put back. */
export interface DataGridPluginStateHandlers {
    restore(value: unknown): void;
    save(): unknown;
}

/** What the state of a plugin does when one of its cells is written. */
export interface DataGridStateOptions {
    /** Whether a state is read by the stages, true by default. Off, a write only notifies the listeners of the slice. */
    affectsRows?: boolean;
    /** Whether keys named after a core slice, such as `sort` or `selection`, are that slice. */
    core?: boolean;
}

/** What a command receives when a key runs it. */
export interface DataGridCommandContext {
    /** Arguments of the command by name. */
    readonly args?: Readonly<Record<string, unknown>>;
    /** The active cell, or null on a header cell. */
    readonly cell?: { readonly field: string; readonly key: DataGridKey } | null;
    /** The DOM event of the key that ran the command. */
    readonly originalEvent?: unknown;
}

/** Runs a command and returns `false` when it did nothing. */
export type DataGridCommand = (context: DataGridCommandContext) => unknown;

/** What the commands catalog and the keyboard help show of a command. */
export interface DataGridCommandMeta {
    /** The arguments by name, each with its type in words and a `?` after the name when optional. */
    readonly args?: Readonly<Record<string, string>>;
    readonly description: string;
}

/** One command of the catalog. */
export interface DataGridCommandDescription {
    readonly args: Readonly<Record<string, string>>;
    readonly description: string;
    /** `<plugin>.<name>`. */
    readonly id: string;
    /** The plugin the command needs. */
    readonly plugin: string;
}

/** Called with every columnar source the grid is given. */
export type DataGridColumnarHook = (source: unknown) => void;

/** The context `install` receives. */
export interface DataGridPluginContext<TOptions = unknown, TExpose = unknown> {
    /** A scratch object of the plugin's own, handed to its stages as `cache` and emptied when the data is replaced. */
    readonly cache: Record<string, unknown>;
    /** The grid, the same object as `grid`. */
    readonly engine: DataGridInstance;
    readonly grid: DataGridInstance;
    /** The options of the factory, laid under the options of the `[plugin, options]` pair it is listed with. */
    readonly options: TOptions | undefined;
    /** The plugin of the same name earlier in the list. Reading it keeps the earlier plugin; not reading it replaces it. */
    readonly previous: TExpose;
    /** The API of the plugin as the grid sees it. Complete once `install` returned; reading it earlier throws. */
    readonly self: TExpose;
    /** Called with every columnar source the grid is given. */
    columnar(run: DataGridColumnarHook): void;
    /** A row step of the plugin in a place of the pipeline. */
    defineStage(place: DataGridPluginStage, run: DataGridStage, options?: DataGridStageOptions): void;
    /** State of the plugin, one cell per key; assigning a key writes the slice `<plugin>.<key>` and runs the stages again. */
    defineState<S extends object>(initial: S, options?: DataGridStateOptions): S;
    /** Fields whose values the plugin makes in its own stage. */
    derives(test: (field: string) => boolean): void;
    /** Tells the grid that field values changed without a write to the data. */
    invalidateField(...fields: string[]): void;
    onUnmounted(fn: () => void): void;
    /** Makes `index` the current row index without running the pipeline again. */
    patchOrder(index: RowIndex): void;
    /** Keeps the plugin's state in `getState()` and `applyState()` under `plugins.<name>`. */
    persistState(handlers: DataGridPluginStateHandlers): void;
    /** Reshapes object rows when the data is set, for example flattening nested rows. */
    prepareData(run: (rows: readonly unknown[]) => readonly unknown[]): void;
    /** Registers a command named `<plugin>.<name>` and returns a function that removes it. */
    registerCommand(id: string, command: DataGridCommand, meta?: DataGridCommandMeta): () => void;
    /** Tells the grid the state `persistState` saves has changed. */
    stateChanged(): void;
    /** Notifies the listeners of a slice without invalidating the pipeline. */
    touch(slice: DataGridSlice): void;
}

/** What `install` receives and returns. */
export type DataGridPluginInstall<TOptions, TExpose, TSelf = TExpose> = (context: DataGridPluginContext<TOptions, TSelf>) => TExpose;

/** A plugin: a name, a declaration and an install function. Make one with `defineDataGridPlugin`. */
export interface DataGridPlugin<TOptions = unknown, TExpose = unknown> {
    readonly datagrid: DataGridPluginDefinition;
    /** The options the factory was called with, laid under the options of a pair. */
    readonly defaults?: TOptions | undefined;
    readonly install: DataGridPluginInstall<TOptions, TExpose, TExpose>;
    readonly name: string;
    readonly pluginApiVersion: DataGridPluginApiVersion;
}

/** An entry of the `plugins` list: a plugin, or a `[plugin, options]` pair. */
export type DataGridPluginEntry = DataGridPlugin<any, any> | readonly [DataGridPlugin<any, any>, unknown];

/** The API a plugin's install returns. */
export type DataGridPluginApi<P> = P extends { readonly install: (context: any) => infer TExpose } ? TExpose : never;

/** The options type a plugin takes. */
export type DataGridPluginOptions<P> = P extends { readonly defaults?: infer O } ? Exclude<O, undefined> : never;

/** API of the gesture plugins (`columnResizePlugin`, `columnReorderPlugin`, `tooltipPlugin`, `revealTruncatedPlugin`...). */
export interface DataGridGesturePluginApi {
    /** Whether the plugin is installed. Always true: the member exists so `use(name)` is not undefined. */
    readonly enabled: true;
}

/** API of `columnResizePlugin()`: the drag, the double click and the keys of the resizer, as engine logic. */
export interface DataGridColumnResizeApi extends DataGridGesturePluginApi {
    /** Fits the width of a column: sets it within its limits and, in `fit` mode, gives or takes the difference from the next column of its group. */
    resize(field: string, width: number): DataGridColumnResizeResult | null;
    /** Widens or narrows a column by `delta` pixels: the arrow keys of the resizer use 8 and, with Shift, 32. */
    resizeBy(field: string, delta: number): DataGridColumnResizeResult | null;
    /** The minimum width (`Home` on the resizer). */
    resizeToMin(field: string): DataGridColumnResizeResult | null;
    /** The maximum width, 1000 px or the current width when larger and there is no `maxWidth` (`End` on the resizer). */
    resizeToMax(field: string): DataGridColumnResizeResult | null;
    /**
     * Fits columns (every visible one when none are named) to the widest text `measure` reports for each, as a double click on a resizer does.
     * Each column is measured on its own and reports `columnResizeEnd`; a column `measure` gives null for (not drawn) keeps its width.
     */
    autosize(fields: readonly string[] | undefined, measure: (field: string) => number | null, originalEvent?: Event): DataGridColumnResizeResult[];
    /** Resizes the columns of a group to a total width, shared by the widths they had, each held to its own limits; in `fit` mode the next column gives or takes the difference. */
    resizeGroup(fields: readonly string[], width: number, originalEvent?: Event): DataGridColumnResizeResult[];
    /** Whether the columns fit to their content on the first frame that draws rows (`autosizeOnData`). */
    setAutosizeOnData(on: boolean): void;
    /** Runs the pending `autosizeOnData` once: true when it ran. Call it on the first frame that draws rows. */
    runAutosizeOnData(measure: (field: string) => number | null): boolean;
}

/** What a resize changed. */
export interface DataGridColumnResizeResult {
    readonly columnIndex: number;
    readonly delta: number;
    readonly field: string;
    readonly neighbor: { field: string; width: number } | null;
    readonly previousWidth: number;
    readonly width: number;
}

/** API of `columnReorderPlugin()`: moves of columns as engine logic. */
export interface DataGridColumnReorderApi extends DataGridGesturePluginApi {
    /** Moves several columns, in their order, to the position `toIndex` among the visible columns of their frozen group. */
    moveColumns(fields: readonly string[], toIndex: number): boolean;
    /**
     * Moves a column one place along the display order, as Ctrl or Cmd with Shift and an arrow does. At the edge of its zone it freezes or
     * unfreezes the column (`dragToPin`), never into a frozen zone that holds no column; false when it cannot.
     */
    nudge(field: string, direction: -1 | 1): boolean;
    /** Drops a column at a place of a zone, `start` and `end` being the frozen zones: crossing the boundary freezes or unfreezes it (`dragToPin`). */
    dropColumn(field: string, target: { index: number; zone: 'start' | 'center' | 'end' }, originalEvent?: Event): boolean;
    /** Moves the columns of a column group together, inside their zone. A group that cannot move that way is announced. */
    moveGroup(fields: readonly string[], toIndex: number, label?: string): boolean;
    /** Whether dragging a header across the frozen boundary freezes or unfreezes the column, true by default. */
    setDragToPin(on: boolean): void;
    getDragToPin(): boolean;
}

/** API of `columnVisibilityPlugin()`: columns that hide below a grid width. */
export interface DataGridColumnVisibilityApi extends DataGridGesturePluginApi {
    getContainerWidth(): number | null;
    /** Tells the plugin the width of the grid; a column with `hideBelow` larger than it is hidden. */
    setContainerWidth(width: number): void;
    /** The segments of the column groups over the visible columns: a group split by a frozen boundary or a reorder has one per run. */
    getGroupSegments(): DataGridColumnGroupSegment[];
    isGroupExpanded(id: string): boolean;
    /** Registers a column group; returns how to remove it. A collapsible group hides the columns whose `groupShow` says so. */
    registerGroup(group: DataGridColumnGroupDef): () => void;
    setGroupExpanded(id: string, expanded: boolean): void;
}

/** API of `tooltipPlugin()`. */
export interface DataGridTooltipApi extends DataGridGesturePluginApi {
    /** The description of a column: the tooltip of its header. */
    getColumnDescription(field: string): string | null;
    /** The tooltip of a cell, from the `tooltip` function of its column. */
    getCellTooltip(key: DataGridKey, field: string): string | null;
}

/** API of `revealTruncatedPlugin()`. */
export interface DataGridRevealTruncatedApi extends DataGridGesturePluginApi {
    /** The whole text of a cell, which the UI shows when the cell is truncated. */
    getFullText(key: DataGridKey, field: string): string;
}

/** Event handed to the `rowsAdd` output. */
export interface DataGridRowsAddEvent<T = unknown> {
    index: number;
    origin: 'insert' | 'duplicate';
    originalEvent?: Event;
    rows: T[];
    readonly value: T[];
}

/** Event handed to the `rowsRemove` output. */
export interface DataGridRowsRemoveEvent<T = unknown> {
    keys: DataGridKey[];
    originalEvent?: Event;
    rows: T[];
    readonly value: T[];
}

/** API of `rowCommandsPlugin()`: add, copy and remove rows from code. The grid never changes `data`: it emits `rowsAdd` and `rowsRemove`. */
export interface DataGridRowCommandsApi {
    duplicateRows(keys?: readonly DataGridKey[], originalEvent?: Event): boolean;
    /** Asks for a new row next to the row of `key`. With `edit` the first editable cell of the new row opens once the data holds it. */
    insertRow(position?: 'after' | 'before', key?: DataGridKey, originalEvent?: Event, options?: { edit?: boolean }): boolean;
    removeRows(keys?: readonly DataGridKey[], originalEvent?: Event): boolean;
    /** Makes the rows that `insertRow` and `duplicateRows` add. */
    setNewRow(factory: ((source: unknown) => unknown) | undefined): void;
}

/** Where `stateKey` persists the grid state. */
export interface DataGridStateStorage {
    get(key: string): string | null;
    remove?(key: string): void;
    set(key: string, value: string): void;
}

/** Where `stateKey` keeps the state. */
export type DataGridStateStorageOption = 'local' | 'session' | DataGridStateStorage;

/** A part of the grid state that `getState()`, `applyState()` and `stateKey` carry. */
export type DataGridStateSection = 'columns' | 'sort' | 'filters' | 'globalFilter' | 'pagination' | 'selection' | 'expansion' | 'grouping' | 'density' | 'plugins';

/** The grid state as `getState()` returns it and `stateKey` stores it. */
export interface DataGridStateSnapshot {
    columns?: DataGridColumnState[] | undefined;
    density?: DataGridDensity | undefined;
    /** The `grouping` section for expanded group keys. */
    expandedGroups?: string[] | undefined;
    /** The `expansion` section for open tree nodes. */
    expandedKeys?: DataGridKey[] | undefined;
    /** The `expansion` section for open detail panels. */
    expandedRows?: DataGridKey[] | undefined;
    filterQuery?: DataGridFilterGroup | undefined;
    filters?: DataGridFilterMeta | undefined;
    globalFilter?: string | undefined;
    /** The `grouping` section for grouped fields. */
    groupRowsBy?: string[] | undefined;
    page?: number | undefined;
    plugins?: Record<string, unknown> | undefined;
    rows?: number | undefined;
    selection?: { all: boolean; keys: DataGridKey[]; ranges: DataGridCellRange[] } | undefined;
    sort?: DataGridSortMeta[] | undefined;
    /** Version of the snapshot format. */
    version: 2;
}

/** Event handed to `stateSaveError` when the grid state could not be written to its storage. */
export interface DataGridStateSaveError {
    /** What the storage threw, such as a quota error. */
    readonly error: unknown;
    /** The `stateKey` the state was written under. */
    readonly key: string;
}

export interface DataGridStateOptionsOfPlugin {
    /** Key the sections are saved under. */
    stateKey?: string;
    /** The sections `stateKey` saves and restores, `columns`, `sort` and `filters` when unset. */
    stateSections?: readonly DataGridStateSection[];
    stateStorage?: DataGridStateStorageOption;
    /** Whether the state is read from the storage when the grid is made, true by default. */
    stateRestore?: boolean;
}

/** API of `statePlugin()`: the state kept across visits and reported. */
export interface DataGridStatePersistenceApi {
    /** Forgets what `stateKey` stored. */
    clearState(): void;
    /** Writes the state to the storage now, without waiting for the change to settle. */
    flush(): void;
    /** Reads the stored state and applies it, returning it, or null when there is none. */
    restore(): DataGridStateSnapshot | null;
}

/** The API of every plugin by its name. Third-party plugins add their entry by declaration merging on `@openng/optimus-ui/types/datagrid`. */
export interface DataGridPluginMap {
    changes: DataGridChangesApi;
    columnReorder: DataGridColumnReorderApi;
    columnResize: DataGridColumnResizeApi;
    columnVisibility: DataGridColumnVisibilityApi;
    commands: DataGridCommandsApi;
    detail: DataGridDetailApi;
    editing: DataGridEditingApi;
    export: DataGridExportApi;
    fillHandle: DataGridFillHandleApi;
    filter: DataGridFilterApi;
    flash: DataGridFlashApi;
    frozen: DataGridFrozenApi;
    group: DataGridGroupApi;
    history: DataGridHistoryApi;
    live: DataGridLiveApi;
    pagination: DataGridPaginationApi;
    pivot: DataGridPivotApi;
    revealTruncated: DataGridRevealTruncatedApi;
    rowCommands: DataGridRowCommandsApi;
    rowDrop: DataGridRowDropApi;
    rowFilter: DataGridRowFilterApi;
    rowProxy: DataGridRowProxyApi;
    search: DataGridSearchApi;
    selection: DataGridSelectionApi;
    server: DataGridServerApi;
    sort: DataGridSortApi;
    state: DataGridStatePersistenceApi;
    tooltip: DataGridTooltipApi;
    tree: DataGridTreeApi;
    worker: DataGridWorkerApi;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Settings, events and the engine                                                                                                      */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** Settings a runtime changes after creation. */
export interface DataGridSettings {
    /** The texts a boolean column shows for true and for false, or null for the localeText ones. */
    booleanText?: readonly [yes: string, no: string] | null | undefined;
    /** Locale the grid uses to compare and format values. */
    locale?: string | null | undefined;
    nullOrder?: DataGridNullOrder | undefined;
    /** The IANA time zone for dates whose column `format` names none, or null for the local zone. */
    timeZone?: string | null | undefined;
}

/** How a text is told about a count: a string or one text per plural category. */
export interface DataGridPluralForms {
    readonly few?: string;
    readonly many?: string;
    readonly one?: string;
    readonly other: string;
    readonly two?: string;
    readonly zero?: string;
}

/** A label that is one text, or one text per plural category. */
export type DataGridLabelText = string | DataGridPluralForms;

/** Reason a grid cannot reorder its rows now. */
export type DataGridRowReorderBlock = 'server' | 'columnar' | 'sorted' | 'filtered' | 'grouped' | 'tree' | 'paged' | 'frozen';

/** A message for the live region of the grid. */
export interface DataGridAnnouncement {
    readonly id: number;
    /** `polite` is the status region, `assertive` the alert region. */
    readonly politeness: 'polite' | 'assertive';
    /** The same text as the message before: the UI empties its region and fills it again so a screen reader says it twice. */
    readonly repeated: boolean;
    readonly text: string;
}

/**
 * The outputs of the grid by name, with the payload each carries. The Angular layer forwards them to `output()`s. Names that carry `unknown`
 * belong to a feature the engine does not have yet (its plugin brings the real payload type).
 */
export interface DataGridEmits {
    activeCellChange: DataGridActiveCell | null;
    cellEdit: DataGridCellEditEvent;
    cellEditCancel: DataGridCellEditCompleteEvent;
    cellEditComplete: DataGridCellEditCompleteEvent;
    cellEditInit: DataGridCellEditInitEvent;
    cellsPaste: DataGridPasteEvent;
    cellsRefused: DataGridCellsRefusedEvent;
    columnReorder: DataGridColumnReorderEvent;
    columnResizeEnd: DataGridColumnResizeEndEvent;
    copyRequest: DataGridCopyRequest;
    densityChange: DataGridDensity;
    editingKeysChange: DataGridEditingKeys | undefined;
    endReached: void;
    expandedGroupsChange: readonly string[] | undefined;
    expandedKeysChange: readonly DataGridKey[] | undefined;
    expandedRowsChange: readonly DataGridKey[] | undefined;
    exportRequest: DataGridExportRequest;
    filter: DataGridFilterEvent;
    filterQueryChange: DataGridFilterGroup | null;
    filtersChange: DataGridFilterMeta;
    globalFilterChange: string | undefined;
    groupRowsByChange: readonly string[] | undefined;
    loadEnd: void;
    loadStart: void;
    pageChange: number;
    pivotColumnsChange: readonly (string | { readonly field: string; readonly order?: 1 | -1 })[] | undefined;
    pivotModeChange: boolean | undefined;
    pivotRowsChange: readonly string[] | undefined;
    pivotValuesChange: readonly { readonly aggregation: unknown; readonly field: string; readonly id?: string }[] | undefined;
    pluginError: DataGridPluginErrorEvent;
    printRequest: DataGridPrintRequest;
    ready: void;
    requestError: unknown;
    rowClick: DataGridRowEvent;
    rowCollapse: DataGridRowToggleEvent;
    rowContextMenu: DataGridRowEvent;
    rowDoubleClick: DataGridRowEvent;
    rowDragEnd: DataGridRowDragEndEvent;
    rowDrop: DataGridRowDropEvent;
    rowEditCancel: DataGridRowEditEvent;
    rowEditInit: DataGridRowEditEvent;
    rowEditSave: DataGridRowEditEvent;
    rowExpand: DataGridRowToggleEvent;
    rowMove: DataGridRowMoveEvent;
    rowReorder: DataGridRowReorderEvent;
    rowsAdd: DataGridRowsAddEvent;
    rowsChange: number;
    rowsRemove: DataGridRowsRemoveEvent;
    rowWindowChange: DataGridRowWindow | null;
    selectionEvent: DataGridSelectionChangeEvent;
    sortEvent: DataGridSortEvent;
    stateChange: DataGridStateSnapshot;
    stateRestore: DataGridStateSnapshot;
    stateSaveError: DataGridStateSaveError;

    /* Model changes the Angular layer binds with `model()`; they are not outputs of the contract by name. */
    /** The sort changed, by the user or by code. */
    sortChange: readonly DataGridSortMeta[];
    /** The selection changed, by the user or by code (rows leaving the data included). */
    selectionChange: DataGridSelection;
    /** The columns changed width, order, visibility or frozen edge. */
    columnStateChange: readonly DataGridColumnState[];
    /** The frozen rows changed. */
    frozenValueChange: { readonly bottom: readonly DataGridKey[]; readonly top: readonly DataGridKey[] };
    /** A message for the live regions. */
    announcement: DataGridAnnouncement;
    /** The plugins failed or recovered: the list of failures. */
    pluginErrorChange: readonly DataGridPluginError[];
    /** The row steps that failed: the list of failures. */
    stageErrorChange: readonly DataGridStageError[];
    /** New data reached the grid. */
    dataReplaced: DataGridDataReplacement;
}

/** Event handed to `rowClick`, `rowDoubleClick` and `rowContextMenu`. */
export interface DataGridRowEvent<T = unknown> {
    data: T;
    /** Field of the cell that was clicked, or null. */
    field: string | null;
    index: number;
    key: DataGridKey;
    originalEvent: MouseEvent;
}

/** Event handed to the `columnReorder` output. */
export interface DataGridColumnReorderEvent {
    dragIndex: number;
    dropIndex: number;
    field: string;
    /** Columns moved together when a column group was dragged. */
    fields?: readonly string[];
    /** The edge the column is frozen to after a drag across the frozen boundary. */
    frozen?: false | 'start' | 'end';
    originalEvent?: Event;
}

/** Event handed to the `columnResizeEnd` output. */
export interface DataGridColumnResizeEndEvent {
    /** Position among the visible columns, starting at 0. */
    columnIndex: number;
    /** Pixels the column grew by, negative when it shrank. */
    delta: number;
    field: string;
    neighbor: { field: string; width: number } | null;
    originalEvent?: Event;
    previousWidth: number;
    width: number;
}

/** What the engine takes at creation and in `setOptions`. All of it is optional. */
export interface DataGridEngineOptions<TRow = unknown> {
    /** The columns as data, for a grid with thousands of columns. Header registrations of these fields define nothing. */
    columns?: readonly DataGridColumnDef<TRow>[] | null;
    /** The rows, or a columnar source. */
    data?: readonly TRow[] | import('./datagrid-data.types').ColumnarSource | null;
    dataKey?: DataGridDataKey<TRow>;
    dataMode?: DataGridDataMode;
    density?: DataGridDensity;
    /** Height in px assumed for an `auto` row until it is measured. */
    estimatedRowHeight?: number;
    /** How a column resize affects the neighbouring column, `fit` by default. */
    columnResizeMode?: DataGridColumnResizeMode;
    /** Whether the columns fill the container's width, true by default. */
    fillWidth?: boolean;
    filterQuery?: DataGridFilterGroup | null;
    filters?: DataGridFilterMeta;
    frozenBottomValue?: readonly TRow[];
    frozenValue?: readonly TRow[];
    globalFilter?: string;
    globalFilterFields?: readonly string[];
    /** Number of header rows, 1 by default (column groups add more). */
    headerRows?: number;
    headerRowHeight?: DataGridHeaderRowHeight;
    locale?: string;
    localeText?: Partial<DataGridLocaleText>;
    /** Whether the platform is a Mac, which reads `Mod` as Cmd. Detected from the navigator when absent. */
    mac?: boolean;
    metaKeySelection?: boolean;
    nullOrder?: DataGridNullOrder;
    /** Rows drawn beyond the window, 5 by default. */
    overscan?: number;
    /** Columns drawn beyond the window, 2 by default. */
    overscanColumns?: number;
    page?: number;
    paginator?: boolean;
    /** The plugins added to sort, filter and selection. */
    plugins?: readonly DataGridPluginEntry[];
    /** Makes the rows that `insertRow` and `duplicateRows` add. */
    newRow?: (source: TRow | null) => TRow;
    /** Fits every column to its header and the rows drawn on the first frame that draws rows; needs `columnResizePlugin()`. */
    autosizeOnData?: boolean;
    /** Whether every copy starts with the visible column titles. */
    copyHeaders?: boolean;
    /** Whether dragging a header across the frozen boundary freezes or unfreezes the column, true by default. */
    dragToPin?: boolean;
    /** Whether a cell of an editable column may change in this row; needs `editingPlugin()`. */
    cellEditable?: ((row: TRow, field: string) => boolean) | undefined;
    /** What an open edit does when new data replaces its row, `keep` by default. */
    editOnDataChange?: DataGridEditOnDataChange;
    /** The rows open for editing in row mode. */
    editingKeys?: DataGridEditingKeys | undefined;
    /** Edit mode of the grid; with none nothing edits. */
    editMode?: DataGridEditMode | undefined;
    /** What opens a cell besides Enter, F2 and typing, `click` when unset. */
    editTrigger?: DataGridEditTrigger | undefined;
    /** Most rows an export may hold, 1,000,000 by default. */
    exportLimit?: number;
    /** A history shared with other grids; needs `historyPlugin()`. */
    history?: unknown;
    /** Most rows a print may hold, 100,000 by default. */
    printLimit?: number;
    /** Whether a sorted grid re-sorts an edited row at once, true by default. */
    resortOnEdit?: boolean;
    /** The message for a value a cell must not take, or null; may return a promise. */
    validate?: DataGridValidator | undefined;
    /** Checks a row edit as a whole when it is saved. */
    validateRow?: ((draft: TRow, row: TRow) => Readonly<Record<string, string>> | null | undefined) | undefined;
    /** Key the sections of `stateSections` are saved under; needs `statePlugin()`. */
    stateKey?: string;
    /** Whether the stored state is read when the grid is made, true by default. */
    stateRestore?: boolean;
    /** The sections `stateKey` saves and restores, `columns`, `sort` and `filters` when unset. */
    stateSections?: readonly DataGridStateSection[];
    /** Where `stateKey` keeps the state, `local` by default. */
    stateStorage?: DataGridStateStorageOption;
    /** Where errors of plugins and stages go, in place of `console.error`. */
    reportError?: (error: unknown, message: string) => void;
    removableSort?: boolean;
    /** Whether the writing direction is right to left, which flips the arrow keys. */
    rtl?: boolean;
    /** The grid is rendered on the server: nothing that needs a browser (a worker, a measure) starts. */
    ssr?: boolean;
    rowHeight?: DataGridRowHeight<TRow> | null;
    rowSelectable?: DataGridRowSelectable<TRow>;
    rows?: number;
    rowsPerPageOptions?: readonly number[];
    selection?: DataGridSelection;
    selectionMode?: DataGridSelectionMode | null;
    selectionPageOnly?: boolean;
    selectionUnit?: DataGridSelectionUnit;
    sort?: readonly DataGridSortMeta[];
    sortMode?: DataGridSortMode;
    tabNavigation?: DataGridTabNavigation;
    timeZone?: string | null;
    /** Maximum height of a scrolling element in px, past which the scroll range is scaled. 8,900,000 by default. */
    maxScrollHeight?: number;
    /** Whether the grid takes dropped rows and text; needs `rowDropPlugin()`. */
    acceptDrop?: boolean;
    /** Where rows come from in `server` and `infinite` mode; needs `serverPlugin()`. */
    dataSource?: import('./datagrid-data.types').DataGridBlockSource<any, AbortSignal> | null;
    /** Rows per request in `server` and `infinite` mode: 100, or the page size in a paged server grid. */
    blockSize?: number | undefined;
    /** Blocks kept in memory in `server` and `infinite` mode, 50 when unset. */
    maxBlocks?: number | string | undefined;
    /** Milliseconds the view must stay still before blocks are requested while scrolling, 100 when unset. */
    requestDelay?: number | undefined;
    /** When a change to a sorted column moves its row; needs `liveDataPlugin()`. */
    liveSort?: import('./datagrid-data.types').DataGridLiveSortMode | undefined;
    /** Milliseconds between re-sorts while `liveSort` is `deferred`, 1000 when unset. */
    liveSortInterval?: number | undefined;
    /** How the scroll position reacts when rows are added or removed above the view; needs `liveDataPlugin()`. */
    scrollAnchoring?: DataGridScrollAnchoring | undefined;
    /** Builds the key index while the browser is idle. */
    prepareKeys?: boolean | undefined;
    /** Panels open at first (the first value of `expandedRows`). */
    defaultExpandedRows?: readonly DataGridKey[];
    /** The height assumed for a detail panel until it has been measured, in px, 160 when unset. */
    detailHeight?: number | undefined;
    /** The keys of the groups that are expanded. */
    expandedGroups?: readonly string[] | undefined;
    /** The keys of the open tree nodes (needs `treePlugin()`). */
    expandedKeys?: readonly DataGridKey[] | undefined;
    /** The keys of the rows whose detail panel is open. */
    expandedRows?: readonly DataGridKey[] | undefined;
    /** Field of a group header row that holds the number of rows below the group, `count` when unset. */
    groupCountField?: string | undefined;
    /** The fields rows are grouped by, outermost first; `groupPlugin()` adds group rows, and the first field gives every row a `groupMeta`. */
    groupRowsBy?: readonly string[] | undefined;
    /** Function called with the key of a tree row opened for the first time that has children to load. */
    loadChildren?: ((key: DataGridKey) => unknown) | undefined;
    /** The pivot fields, outermost first. */
    pivotColumns?: readonly (string | { readonly field: string; readonly order?: 1 | -1 })[] | undefined;
    /** Whether pivot mode is on. */
    pivotMode?: boolean | undefined;
    /** The row fields of the pivot, outermost first. */
    pivotRows?: readonly string[] | undefined;
    /** The value fields and their aggregations. */
    pivotValues?: readonly { readonly aggregation: unknown; readonly field: string; readonly id?: string }[] | undefined;
    /** Whether rows can be dragged and moved with the keyboard. */
    reorderableRows?: boolean | undefined;
    /** Keeps the group rows of the first visible row under the header. */
    stickyGroupRows?: boolean | undefined;
    /** Whether the data is tree nodes. */
    treeMode?: boolean | undefined;
}

/** The surface of the engine, with the names of the root's methods and inputs. `DataGridEngine` implements it. */
export interface DataGridInstance {
    readonly columns: DataGridColumnModel;
    /** Announces `message` through the live region. */
    announce(message: string, politeness?: 'polite' | 'assertive'): void;
    /** Runs several changes and notifies the listeners once. */
    batch<T>(fn: () => T): T;
    clearFilters(): void;
    clearSelection(): void;
    /** Changes the locale, the null order or the time zone and runs the pipeline again. */
    configure(settings: DataGridSettings): void;
    /** Releases the rows, the caches and the listeners. */
    destroy(): void;
    /** Runs a command a plugin registered. */
    executeCommand(id: string, context?: DataGridCommandContext | Readonly<Record<string, unknown>>): boolean;
    focusCell(key: DataGridKey, field: string): DataGridFocusPosition | null;
    formatValue(field: string, value: unknown, kind?: 'label' | 'aggregate'): string;
    getActiveCell(): DataGridActiveCell | null;
    getDataKey(): DataGridDataKey;
    getDataMode(): DataGridDataMode;
    /** Data rows in the view whether or not their group is expanded. */
    getDataRowCount(): number;
    getDataVersion(): number;
    getFieldVersion(field: string): number;
    getFilters(): DataGridFilterMeta;
    /** The text of a cell by view row. */
    getFormatted(viewIndex: number, field: string): string;
    getFormattedOfRow(row: number, field: string): string;
    getItem(viewIndex: number): unknown;
    getItemOfKey(key: DataGridKey): unknown;
    getItemOfRow(row: number): unknown;
    getKey(viewIndex: number): DataGridKey;
    getLocale(): string | undefined;
    getPluginErrors(): ReadonlyArray<DataGridPluginError>;
    /** View rows, which are data rows plus the pinned ones. */
    getRowCount(): number;
    /** The row object with `key` in the data, or undefined. */
    getRowData(key: DataGridKey): unknown;
    /** Current view order. */
    getRowIndex(): RowIndex;
    getRowKind(viewIndex: number): DataGridRowKind;
    /** The id the row index holds for a view row. */
    getRowId(viewIndex: number): number;
    /** Level, siblings and expansion of a view row, or null in a flat grid. */
    getRowStructure(viewIndex: number): DataGridRowStructure | null;
    /** View row of the parent of a view row, or -1. */
    getParentRow(viewIndex: number): number;
    /** View rows of the open detail panels, ascending. */
    getDetailRows(): ReadonlyArray<number>;
    getSelectedRows<T = unknown>(): Generator<DataGridSelectedRow<T>, void, undefined>;
    getSelection(): DataGridSelection;
    getSort(): ReadonlyArray<DataGridSortMeta>;
    getSource(): DataGridRowReader;
    getSourceRow(viewIndex: number): number;
    /** Every row that exists, in source order and before any filter. */
    getSourceRows(): RowIndex;
    getStageErrors(): ReadonlyArray<DataGridStageError>;
    getValue(viewIndex: number, field: string): unknown;
    getValueOfKey(key: DataGridKey, field: string): unknown;
    getValueOfRow(row: number, field: string): unknown;
    /** The version of one slice, or of the whole grid. */
    getVersion(slice?: DataGridSlice): number;
    /** The place of the row with `key` in the rows the grid shows, or -1. */
    getViewIndex(key: DataGridKey): number;
    getViewIndexOfKey(key: DataGridKey): number;
    getViewIndexOfRow(row: number): number;
    hasCommand(id: string): boolean;
    isKeyShared(key: DataGridKey): boolean;
    isSelected(key: DataGridKey): boolean;
    /** Moves the active cell by rows and columns. */
    moveActiveCell(rows: number, columns: number): DataGridFocusPosition | null;
    /** Receives a call after every change, with the slices that changed. One notice for everything that changed in a batch. */
    onChange(listener: (dirty: ReadonlySet<DataGridSlice>) => void): () => void;
    onDataReplaced(listener: (kind: DataGridDataReplacement) => void): () => void;
    refresh(): void;
    registerColumn(def: DataGridColumnDef, orderKey?: number): () => void;
    rowOfKey(key: DataGridKey): number;
    setData(data: readonly unknown[] | import('./datagrid-data.types').ColumnarSource | null, dataKey?: DataGridDataKey, reread?: boolean): void;
    setFilters(meta: DataGridFilterMeta): void;
    setSelection(selection: DataGridSelection): void;
    setSort(meta: ReadonlyArray<DataGridSortMeta>): void;
    /** Receives a call when one slice of the state changes. */
    subscribe(slice: DataGridSlice, listener: () => void): () => void;
    /** The API of a plugin by its name or by the plugin object, or undefined while it is not installed. */
    use<N extends keyof DataGridPluginMap>(name: N): DataGridPluginMap[N] | undefined;
    use<P extends { readonly name: string; readonly pluginApiVersion: number }>(plugin: P): DataGridPluginApi<P> | undefined;
}

/** Collected with the rest of the locale texts: see `defaultDataGridLocaleText`. */
export type DataGridLocaleTextKey = keyof DataGridLocaleText;

/** Texts the grid announces or shows itself. See `defaultDataGridLocaleText` for the English defaults. */
export interface DataGridLocaleText {
    autosizeColumn: string;
    /** What a boolean cell shows for false. */
    booleanFalse?: string;
    /** What a boolean cell shows for true. */
    booleanTrue?: string;
    cancelRowEdit: string;
    cellEdited: string;
    /** Announcement after the cells of a range were cleared, the Delete and Backspace keys. */
    cellsCleared?: DataGridLabelText;
    /** Announcement after a copy or cut, with `{count}` for the copied cells. */
    cellsCopied?: DataGridLabelText;
    /** Announcement after a fill from the fill handle or the fill keys. */
    cellsFilled: DataGridLabelText;
    cellsPasted: DataGridLabelText;
    /** Announcement when a late validator refuses cells that a paste, fill or clear already wrote. */
    cellsRefused?: DataGridLabelText;
    /** Announcement after the changes plugin reverted cells to their original values. */
    cellsReverted: DataGridLabelText;
    /** Added to the paste announcement for cells the column could not read or its validator refused. */
    cellsSkipped?: DataGridLabelText;
    clearSort: string;
    collapseGroup: string;
    collapseNamedRow: string;
    collapseRow: string;
    /** Announcement when a column cannot move past the edge of its frozen zone or group. */
    columnCannotMove: string;
    /** The column menu and the toolbar. */
    columnMenu: string;
    columnMenuDone: string;
    /** Name of a column's menu, and the announcement after one of its items ran. */
    columnMenuFor: string;
    columnMoved: string;
    columnMovedFrozenEnd?: string;
    /** Announcements for a move that also froze the column at the start or the end, or released it; `columnMoved` when unset. */
    columnMovedFrozenStart?: string;
    columnMovedUnfrozen?: string;
    columns: string;
    columnsShown: string;
    /** Value text of a column resizer. */
    columnWidth: string;
    comfortable: string;
    compact: string;
    density: string;
    /** Announcement when a pointer action is dropped because the grid changed under it. */
    dragDiscarded: string;
    editRow: string;
    empty: string;
    expandGroup: string;
    /** Button of a tree node or a detail panel when the row has a label of its own. */
    expandNamedRow: string;
    expandRow: string;
    /** Buttons that export the rows. */
    exportCsv: string;
    exportExcel: string;
    /** Announcement once an export is ready. */
    exportReady: DataGridLabelText;
    /** The context menu items that fill the range down and right, and extend the range to the cell the menu opened on. */
    fillDown?: string;
    fillRight?: string;
    filterBuilder?: string;
    /** The buttons that add a condition or a group, and the text of a group with no condition. */
    filterBuilderAddCondition?: string;
    filterBuilderAddGroup?: string;
    filterBuilderAnd?: string;
    filterBuilderCondition?: string;
    filterBuilderEmpty?: string;
    filterBuilderField?: string;
    filterBuilderGroup?: string;
    /** The operator toggle of a group, and its name. */
    filterBuilderJoin?: string;
    filterBuilderMatchMode?: string;
    filterBuilderMove?: string;
    filterBuilderMoveDown?: string;
    filterBuilderMoveGroup?: string;
    filterBuilderMoveInto?: string;
    filterBuilderMoveOut?: string;
    /** The entries of the move menu of a condition or a group. */
    filterBuilderMoveUp?: string;
    filterBuilderOr?: string;
    filterBuilderRemove?: string;
    filterBuilderRemoveGroup?: string;
    filterBuilderValue?: string;
    /** The choices of how a filter menu joins its rules, and the name of that control. */
    filterMatchAll: string;
    filterMatchAny: string;
    /** Texts of the filter menu. */
    filterMenu: string;
    /** Name of the filter button while its column holds a filter. */
    filterMenuActive?: string;
    /** The button that adds a rule, and the names of a rule's controls (`{index}`). */
    filterMenuAddRule: string;
    filterMenuOperator: string;
    filterMenuRemoveRule: string;
    filterMenuRuleMatchMode: string;
    filterMenuRuleValue: string;
    firstPage: string;
    freezeEnd: string;
    freezeStart: string;
    /** Announcements after a level was added, moved or removed. */
    groupAdded?: string;
    groupByColumn: string;
    groupCount: DataGridLabelText;
    groupExpanded: DataGridLabelText;
    groupMoved?: string;
    groupMoveIn?: string;
    /** Buttons of a level that stand in for dragging it. */
    groupMoveOut?: string;
    /** Name of a group header row for assistive technology. */
    groupName: DataGridLabelText;
    groupPanel?: string;
    groupPanelAdd?: string;
    /** The button that opens the list of columns to group by. */
    groupPanelAddColumn?: string;
    groupPanelEmpty?: string;
    groupRemove?: string;
    groupRemoved?: string;
    hideAllColumns?: string;
    hideColumn: string;
    invalidBoolean: string;
    invalidDate: string;
    invalidNumber: string;
    invalidValue: string;
    landmarkFor: string;
    lastPage: string;
    /** The Pause updates toggle button of the live data plugin. */
    livePause?: string;
    /** Announcements when the live data plugin pauses and resumes the updates of a feed. */
    livePaused?: string;
    liveResumed?: string;
    /** Error state of a failed request for rows, and the button that asks again. */
    loadFailed: string;
    loadingRows: string;
    /** Texts of the match modes a filter offers, by mode; an override may name only some modes. */
    matchModes: Partial<Record<DataGridFilterMatchMode, string>>;
    /** The items of the default context menu. */
    menuCopy?: string;
    menuCopyWithHeaders?: string;
    menuCut?: string;
    menuDeleteRow?: string;
    menuHideColumn?: string;
    menuInsertRowAbove?: string;
    menuInsertRowBelow?: string;
    menuPaste?: string;
    menuPinRowBottom?: string;
    menuPinRowTop?: string;
    menuRedo?: string;
    menuUndo?: string;
    menuUnpinRow?: string;
    moveColumnEarlier: string;
    moveColumnLater: string;
    narrowColumn: string;
    /** Control that shows rows which arrived above the view. */
    newRows: DataGridLabelText;
    nextPage: string;
    /** A typed integer column cannot hold the value: `{min}` and `{max}` are its range. */
    outOfRange: string;
    pageChanged: string;
    /** Texts of the paginator. */
    pageReport: string;
    pagination: string;
    /** Name of the aggregation of a value field. */
    pivotAggregationOf?: string;
    /** Names of the aggregations, by name. */
    pivotAggregations?: Record<string, string>;
    /** The header of the column of a missing pivot value. */
    pivotBlank?: string;
    pivotColumns?: string;
    /** Announcements after a field moved to a list or left it. */
    pivotFieldMoved?: string;
    pivotFieldRemoved?: string;
    pivotFields?: string;
    /** The header of the column that holds the row groups when no row field names it. */
    pivotGroupColumn?: string;
    /** Separator that joins the header path texts of a generated column into its accessible name. */
    pivotHeaderSeparator?: string;
    pivotMode?: string;
    pivotMoveDown?: string;
    /** Buttons of a field in a list that stand in for dragging it. */
    pivotMoveUp?: string;
    /** Text of a list that holds no field. */
    pivotNoFields?: string;
    pivotPanel?: string;
    /** The control that puts a field in a list (`{field}`), and its choice for no list. */
    pivotPlacement?: string;
    pivotRemove?: string;
    pivotRows?: string;
    pivotUnused?: string;
    /** Header of a value column. */
    pivotValueHeader?: string;
    pivotValues?: string;
    previousPage: string;
    /** Announcement when several selected ranges are copied or cut and share neither their rows nor their columns. */
    rangesNotCopied?: string;
    redone: string;
    /** Why the rows cannot be reordered, by block; an override may name only some blocks. */
    reorderBlocked: Partial<Record<DataGridRowReorderBlock, string>>;
    /** Name of the handle of a row that can be reordered. */
    reorderRow: string;
    /** Name of a handle that cannot be used. */
    reorderUnavailable: string;
    resetColumn: string;
    resizeColumn: string;
    /** Name of the resizer of a column group. */
    resizeColumnGroup: string;
    retry: string;
    /** Announcement for a tree node asked to move where it cannot go. */
    rowCannotMove: string;
    rowCollapsed: string;
    /** Whether `rowCountOne` is read with a plural text. */
    rowCount: DataGridLabelText;
    rowCountNone: string;
    /** Status bar count under a filter. */
    rowCountOfTotal: string;
    rowCountOne: string;
    /** Announcement after a row or a group was opened or closed. */
    rowExpanded: string;
    /** Announcement after a row was inserted by the row commands; `{position}` is its place in the data. */
    rowInserted?: string;
    /** Announcement after a row moved. */
    rowMoved: string;
    rowMovedAfter: string;
    /** Announcements after a node of a tree moved. */
    rowMovedBefore: string;
    rowMovedInside: string;
    rowMoveDown: string;
    /** Names of the buttons that move the row at a 1 based position one place up or down. */
    rowMoveUp: string;
    rowSaved: string;
    /** Added to the paste announcement for the rows of the block past the last row of the grid. */
    rowsBeyond?: DataGridLabelText;
    /** How many tree rows moved together, put in place of `{row}` in the row moved announcements. */
    rowsMoving?: DataGridLabelText;
    rowsPerPage: string;
    /** Announcement after rows were removed by the row commands. */
    rowsRemoved?: DataGridLabelText;
    saveRow: string;
    search: string;
    selectAll: string;
    selectedCount: DataGridLabelText;
    selectedNone: string;
    /** Name of a row's checkbox when the row has a label of its own. */
    selectNamedRow: string;
    selectRangeToHere?: string;
    selectRow: string;
    setFilterApply?: string;
    setFilterBlanks?: string;
    setFilterClear?: string;
    /** The list a `values` callback was asked for could not be loaded. */
    setFilterLoadError?: string;
    setFilterLoading?: string;
    setFilterNoMatches?: string;
    /** The message while no value is checked, and the buttons of the menu. */
    setFilterNoneChecked?: string;
    setFilterSearch?: string;
    setFilterSelectAll?: string;
    /** Text for how many entries the list shows. */
    setFilterValueCount?: string | DataGridPluralForms;
    setFilterValues?: string;
    showAllColumns?: string;
    /** Items of the column menu. */
    sortAscending: string;
    sortDescending: string;
    sortedAscending: string;
    sortedDescending: string;
    /** Text that joins the columns of a multi sort in its announcement. */
    sortJoin: string;
    /** Description of a sort control in a multi sort. */
    sortPriority: string;
    /** Description of the header of a column sorted after the first, with its priority and direction. */
    sortPriorityAscending?: string;
    sortPriorityDescending?: string;
    sortRemoved: string;
    standard: string;
    statusAverage: string;
    /** Texts of the status bar. */
    statusCount: string;
    statusMax: string;
    statusMin: string;
    statusSum: string;
    /** Names of the toolbar and the paginator, and of the paginator's page size control. */
    toolbar: string;
    /** The name of the panel's region. */
    toolPanel?: string;
    /** Text for how many columns hold a filter. */
    toolPanelActiveFilters?: string | DataGridPluralForms;
    /** Buttons that empty the filter of a column and every filter, and the announcements after them. */
    toolPanelClearFilter?: string;
    toolPanelClearFilters?: string;
    toolPanelFilterCleared?: string;
    /** The name of the list of filters, and of the search over it. */
    toolPanelFilters?: string;
    toolPanelFiltersCleared?: string;
    /** Buttons of a column that move it one place. */
    toolPanelMoveEarlier?: string;
    toolPanelMoveLater?: string;
    /** The search over the list of columns, and the buttons that show or hide every column. */
    toolPanelSearchColumns?: string;
    toolPanelSearchFilters?: string;
    total: string;
    /** Announcement after undo or redo left cells alone because they changed since. */
    undoConflict?: DataGridLabelText;
    undone: string;
    unfreeze: string;
    ungroupColumn: string;
    /** Shown in a cell while a validator that answers later has not answered. */
    validating: string;
    widenColumn: string;
}
