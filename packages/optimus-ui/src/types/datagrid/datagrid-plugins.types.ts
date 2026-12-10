/**
 * Types of the plugins of the editing, history, changes, commands, clipboard, fill, search, export and column extras. Names and shapes are the
 * contract's (`datagrid.json`). Declaration merging adds each API to `DataGridPluginMap`.
 */
import type { DataGridAggregateFunction, DataGridColumnDef, DataGridEditOrigin, DataGridKey } from './datagrid.types';

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Editing                                                                                                                              */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** `cell` edits one cell at a time, `row` opens every editable cell of a row. */
export type DataGridEditMode = 'cell' | 'row';
/** What an open edit does when new data replaces its row. */
export type DataGridEditOnDataChange = 'keep' | 'commit' | 'cancel';
/** What opens a cell besides Enter, F2 and typing. */
export type DataGridEditTrigger = 'click' | 'dblclick' | 'key';
/** The rows open for editing in row mode, by key. */
export type DataGridEditingKeys = Readonly<Record<string, boolean>>;

/** One cell a change list asks to write. */
export interface DataGridCellChangeOf<F extends string = string, V = unknown> {
    readonly field: F;
    readonly key: DataGridKey;
    readonly oldValue: V;
    readonly value: V;
}

/** A change of one cell. The type parameter is the row type of the data, which the shape does not depend on. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export type DataGridCellChange<_T = unknown> = DataGridCellChangeOf<string, unknown>;

/** The output `(cellEdit)`: the cells an edit, a row save, a paste, a fill, an undo or a redo asks to change. */
export interface DataGridCellEditEvent<T = any> {
    changes: readonly DataGridCellChange<T>[];
    origin: DataGridEditOrigin;
}

/** Event of `(cellEditInit)`. */
export interface DataGridCellEditInitEvent {
    field: string;
    key: DataGridKey;
    originalEvent?: Event;
    rowIndex: number;
}

/** Event of `(cellEditComplete)` and `(cellEditCancel)`. */
export interface DataGridCellEditCompleteEvent<T = unknown> {
    changes: readonly DataGridCellChange[];
    readonly defaultPrevented: boolean;
    field: string;
    key: DataGridKey;
    newRowData: T;
    newValue: unknown;
    originalEvent?: Event;
    rowData: T;
    rowIndex: number;
    /** What ended the edit: `enter`, `tab`, `outside` (a press elsewhere or a commit made in code) or `escape` for a cancel. */
    type: 'enter' | 'tab' | 'outside' | 'escape';
    value: unknown;
    preventDefault(): void;
}

/** Event of `(rowEditInit)`, `(rowEditSave)` and `(rowEditCancel)`. */
export interface DataGridRowEditEvent<T = unknown> {
    changes?: readonly DataGridCellChange[];
    data: T;
    readonly defaultPrevented: boolean;
    index: number;
    key: DataGridKey;
    newData?: T;
    originalEvent?: Event;
    preventDefault(): void;
}

/** A cell refused by a validator that answered after the cell was written. */
export interface DataGridRefusedCell {
    field: string;
    key: DataGridKey;
    message: string;
    rowIndex: number;
    value: unknown;
}

/** Event of `(cellsRefused)`. */
export interface DataGridCellsRefusedEvent {
    cells: readonly DataGridRefusedCell[];
}

/** The message for a value a cell must not take, or null. May be asynchronous. */
export type DataGridValidator = (value: unknown, row: unknown, field: string) => string | null | PromiseLike<string | null>;

/** Texts of the refusals of the built-in editors. */
export interface DataGridEditMessages {
    invalidBoolean: string;
    invalidDate: string;
    invalidNumber: string;
    invalidValue: string;
    outOfRange: string;
}

/** The open edit of the grid. */
export interface DataGridEditing {
    field: string;
    key: DataGridKey;
    mode: DataGridEditMode;
    revision: number;
    text?: string;
    typed: boolean;
}

/** Options of `editingPlugin()`. Most are set by inputs of the root. */
export interface DataGridEditingOptions {
    cellEditable?: ((row: unknown, field: string) => boolean) | null;
    editOnDataChange?: DataGridEditOnDataChange;
    /** Rows open for editing in row mode. */
    editingKeys?: DataGridEditingKeys | undefined;
    messages?: Partial<DataGridEditMessages>;
    mode?: DataGridEditMode | undefined;
    resortOnEdit?: boolean;
    /** What opens a cell besides Enter, F2 and typing, `click` when unset. */
    trigger?: DataGridEditTrigger | undefined;
    validate?: DataGridValidator | null;
    validateRow?: ((draft: Record<string, unknown>, row: unknown) => Readonly<Record<string, string>> | null | undefined) | null;
}

/** An event of the edit session, for the parts that draw the editors. */
export type DataGridEditEvent =
    | { field: string; key: DataGridKey; mode: DataGridEditMode; type: 'start' }
    | DataGridEditCommitEvent
    | { field: string; key: DataGridKey; mode: DataGridEditMode; type: 'cancel' }
    | { field: string; key: DataGridKey; message: string; type: 'invalid' };

export interface DataGridEditCommitEvent {
    changes: readonly DataGridCellChange[];
    readonly defaultPrevented: boolean;
    field: string;
    key: DataGridKey;
    mode: DataGridEditMode;
    type: 'commit';
    preventDefault(): void;
}

/** What a block write (paste, fill, clear) did. */
export interface DataGridBlockResult {
    applied: number;
    /** Cells of the block that fell past the last row or column. */
    clipped?: number;
    rejected: number;
    skipped: number;
}

/** A cell address for the block writes. */
export interface DataGridCellAddress {
    field: string;
    key: DataGridKey;
}

/** The kind of editor a column gets by its data type. */
export type DataGridEditorKind = 'text' | 'number' | 'date' | 'checkbox';

/** API of `editingPlugin()`. */
export interface DataGridEditingApi {
    cancelEdit(key?: DataGridKey, originalEvent?: Event): void;
    /** Validates the draft of the open edit (or the open row of `key`), emits its changes and closes it. */
    commitEdit(value?: unknown, key?: DataGridKey, fill?: ReadonlyArray<DataGridCellAddress> | Event, originalEvent?: Event): boolean;
    /**
     * Commits with what the editor part knows: `type` says what ended the edit (`enter`, `tab`; `outside` when unset) for `cellEditComplete`, and
     * `fill` lists the other cells of a range a Ctrl+Enter writes the same value into. Returns a promise while an asynchronous validator answers.
     */
    commitEditWith(options: { fill?: ReadonlyArray<DataGridCellAddress>; key?: DataGridKey | undefined; originalEvent?: Event | undefined; type?: 'enter' | 'tab' | 'outside'; value?: unknown }): boolean | Promise<boolean>;
    /** Same as `commitEdit`, and waits for an asynchronous validator. */
    commitEditAsync(value?: unknown, key?: DataGridKey, originalEvent?: Event): Promise<boolean>;
    configure(options: DataGridEditingOptions): void;
    /** Copies the value of a cell into other cells, as one change with the origin `fill`. */
    fill(source: DataGridCellAddress, targets: ReadonlyArray<DataGridCellAddress & { value?: unknown }>): DataGridBlockResult;
    /** Clears the editable cells, as one change with the origin `fill`. */
    clear(cells?: ReadonlyArray<DataGridCellAddress>): DataGridBlockResult;
    getDraft(field: string, key?: DataGridKey): unknown;
    getEditing(): DataGridEditing | null;
    getEditingKeys(): readonly DataGridKey[];
    getEditorKind(field: string): DataGridEditorKind;
    getError(field: string, key?: DataGridKey): string | null;
    getErrors(key?: DataGridKey): Readonly<Record<string, string>>;
    getOptions(): Readonly<DataGridEditingOptions>;
    /** Whether a validator is still answering for a cell of the open edit. */
    isChecking(key?: DataGridKey): boolean;
    isEditable(field: string, key?: DataGridKey): boolean;
    isEditing(key: DataGridKey): boolean;
    /** Whether an event of this kind opens a cell (`trigger`: click by default). */
    opensOn(kind: DataGridEditTrigger): boolean;
    paste(target: { field: string; key: DataGridKey; pinned?: 'start' | 'end' }, rows: ReadonlyArray<readonly string[]>, values?: ReadonlyArray<readonly unknown[]>): DataGridBlockResult;
    setDraft(field: string, value: unknown, key?: DataGridKey): string | null;
    setDraftText(field: string, text: string, key?: DataGridKey): string | null;
    setEditingKeys(keys: readonly DataGridKey[] | DataGridEditingKeys): void;
    setValue(key: DataGridKey, field: string, value: unknown, origin?: DataGridEditOrigin): { changes: DataGridCellChange[]; error: string | null; pending?: true };
    /** Writes several cells as one change list. With `typed` a text is read by the data type of its column, as typed text is. */
    setValues(cells: ReadonlyArray<DataGridCellAddress & { typed?: boolean; value: unknown }>, origin?: DataGridEditOrigin): DataGridBlockResult;
    startEdit(key: DataGridKey, field: string, options?: { mode?: DataGridEditMode; originalEvent?: Event; text?: string }): boolean;
    subscribe(listener: (event: DataGridEditEvent) => void): () => void;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* History and changes                                                                                                                  */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

export interface DataGridHistoryOptions {
    /** Cells kept across all transactions, 1,000,000 by default. */
    cellLimit?: number;
    /** What undo and redo do with a cell that changed after the step: `skip` (default) leaves it, `overwrite` writes over it. */
    conflicts?: 'skip' | 'overwrite';
    /** Transactions kept, 100 by default. The oldest goes first. */
    historyLimit?: number;
    onConflict?: (changes: readonly DataGridCellChange[], direction: 'undo' | 'redo') => void;
}

export interface DataGridHistoryCounts {
    redo: number;
    undo: number;
}

export type DataGridHistoryState = DataGridHistoryCounts;

/** One step of a history shared by several grids. */
export interface DataGridHistoryEntry {
    owner?: object;
    redo(): void;
    undo(): void;
}

/** API of `historyPlugin()`. */
export interface DataGridHistoryApi {
    canRedo(): boolean;
    canUndo(): boolean;
    clear(): void;
    configure(options: DataGridHistoryOptions): void;
    getState(): DataGridHistoryState;
    /** Runs `fn` and records the changes it makes as one step. */
    group<T>(fn: () => T): T;
    onConflict(listener: (changes: readonly DataGridCellChange[], direction: 'undo' | 'redo') => void): () => void;
    redo(): boolean;
    undo(): boolean;
}

/** A cell that changed since the data was saved. */
export interface DataGridTrackedChange {
    field: string;
    key: DataGridKey;
    originalValue: unknown;
    value: unknown;
}

/** A cell or a whole row (no field) to accept or revert. */
export interface DataGridChangeTarget {
    field?: string;
    key: DataGridKey;
}

export interface DataGridChangesState {
    cells: number;
    rows: number;
}

/** API of `changesPlugin()`. */
export interface DataGridChangesApi {
    accept(targets?: readonly DataGridChangeTarget[]): number;
    fieldsOf(key: DataGridKey): ReadonlySet<string> | undefined;
    getChangedKeys(): DataGridKey[];
    getChanges(): DataGridTrackedChange[];
    getState(): DataGridChangesState;
    isModified(key: DataGridKey, field?: string): boolean;
    revert(targets?: readonly DataGridChangeTarget[]): number;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Commands                                                                                                                             */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

export type DataGridCommandArgs = Readonly<Record<string, unknown>>;

/** Options of `commandsPlugin(options)`. */
export interface DataGridCommandsOptions {
    after?: (id: string, args: DataGridCommandArgs, result: unknown) => void;
    before?: (id: string, args: DataGridCommandArgs) => boolean | void;
    refused?: (id: string, args: DataGridCommandArgs, reason: string) => void;
}

/** API of `commandsPlugin()`. */
export interface DataGridCommandsApi {
    can(id: string): boolean;
    list(): readonly { readonly args: Readonly<Record<string, string>>; readonly description: string; readonly id: string; readonly plugin: string }[];
    run(id: string, args?: DataGridCommandArgs): unknown;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Clipboard and fill                                                                                                                   */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** Event of `(cellsPaste)`: the clipboard text parsed into rows. */
export interface DataGridPasteEvent {
    readonly defaultPrevented: boolean;
    rows: string[][];
    /** Rows of the block that fall below the last row of the grid. */
    rowsBeyond: string[][];
    target: { field: string; pinned?: 'start' | 'end'; rowKey: DataGridKey } | null;
    values?: unknown[][];
    preventDefault(): void;
}

/** Event of `(copyRequest)`: a copy of more cells than the copy limit was asked for. */
export interface DataGridCopyRequest {
    cells: number;
    columns: number;
    rows: number;
}

export type DataGridFillDirection = 'up' | 'down' | 'left' | 'right';

/** The rectangle a fill grows over, with the source range it grows from. */
export interface DataGridFillExtent {
    colEnd: number;
    colStart: number;
    direction: DataGridFillDirection;
    rowEnd: number;
    rowStart: number;
}

/** A cell the fill computed. */
export interface DataGridFillCell {
    col: number;
    row: number;
    value: unknown;
}

/** `false` writes the text as it is, a function writes each cell in a custom way. */
export type DataGridFormulaGuard = boolean | ((text: string, field: string) => string);

/** What a copy of a range is made of. */
export interface DataGridCopyResult {
    cells: number;
    columns: number;
    html: string;
    rows: number;
    text: string;
}

/** API of `fillHandlePlugin()`. */
export interface DataGridFillHandleApi {
    enabled: boolean;
    /** Fills the cells of the selected range (or `range`) from its first row or column, `Ctrl+D` and `Ctrl+R`. */
    fillSelection(direction: 'down' | 'right', range?: DataGridFillRange): DataGridBlockResult;
    /** Fills down or right from a source range over an extent, as the drag does. `ctrl` copies instead of continuing a series. */
    fillRange(source: DataGridFillRange, extent: DataGridFillRange, options?: { ctrl?: boolean }): DataGridBlockResult;
    /** The rows below a source range that a double click on the handle fills, from the neighbour column. */
    autoFillExtent(source: DataGridFillRange, limit?: number): DataGridFillRange | null;
}

/** A rectangle of the view, by view row and visible column index. */
export interface DataGridFillRange {
    colEnd: number;
    colStart: number;
    rowEnd: number;
    rowStart: number;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Search                                                                                                                               */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

export type DataGridSearchQuery = string | ((cell: { readonly field: string; readonly key: DataGridKey; readonly text: string; readonly value: unknown }) => boolean);

export interface DataGridSearchOptions {
    caseSensitive?: boolean;
    /** Opens the groups and tree nodes that hold a match. */
    expand?: boolean;
    fields?: readonly string[];
    wholeCell?: boolean;
}

export interface DataGridSearchMatch {
    field: string;
    key: DataGridKey;
    length: number;
    start: number;
}

export interface DataGridSearchState {
    count: number;
    index: number;
    scanned: number;
    scanning: boolean;
}

/** API of `searchPlugin()`. */
export interface DataGridSearchApi {
    clear(): void;
    current(): DataGridSearchMatch | null;
    find(query: DataGridSearchQuery, options?: DataGridSearchOptions): number;
    matches(): readonly DataGridSearchMatch[];
    matchesAt(viewIndex: number, field: string): readonly DataGridSearchMatch[];
    matchesOf(key: DataGridKey, field: string): readonly DataGridSearchMatch[];
    next(): DataGridSearchMatch | null;
    onScan(listener: () => void): () => void;
    previous(): DataGridSearchMatch | null;
    replace(text: string, all: boolean): { applied: number; rejected: number; skipped: number };
    replacements(text: string, all: boolean): Array<{ field: string; key: DataGridKey; text: string; unwritable?: true }>;
    state(): DataGridSearchState;
    whenScanned(): Promise<number>;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Export                                                                                                                               */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

export type DataGridExportScope = 'view' | 'page' | 'selection' | 'all';
export type DataGridExportFormat = 'csv' | 'xlsx' | 'html';

export interface DataGridExportOptions {
    exportFunction?: (options: { data: readonly unknown[]; fields: readonly string[] }) => void;
    fields?: readonly string[];
    fileName?: string;
    flat?: boolean;
    formatted?: boolean;
    headers?: Readonly<Record<string, string>>;
    headerText?: 'title' | 'field';
    scope?: DataGridExportScope;
    selectionOnly?: boolean;
    titleOf?: (field: string) => string;
    totalLabel?: string;
}

export interface DataGridCsvOptions extends DataGridExportOptions {
    bom?: boolean;
    chunkRows?: number;
    encoding?: 'utf-8' | 'utf-16le';
    formulaGuard?: DataGridFormulaGuard;
    separator?: string;
}

export interface DataGridCsvResult {
    fileName: string;
    parts: readonly string[];
    rows: number;
}

export interface DataGridHtmlCell {
    class?: string;
    href?: string;
    note?: string;
}

export interface DataGridHtmlOptions extends DataGridExportOptions {
    cell?: (context: { readonly field: string; readonly text: string; readonly value: unknown }) => DataGridHtmlCell | null | undefined;
    formulaGuard?: DataGridFormulaGuard;
    title?: string;
}

export interface DataGridHtmlResult {
    fileName: string;
    rows: number;
    text: string;
}

export type DataGridPrintOptions = DataGridExportOptions;

export interface DataGridPrintResult {
    html: string;
    rows: number;
}

export interface DataGridPrintRequest {
    columns: number;
    limit: number;
    rows: number;
    scope: DataGridExportScope;
}

/** Event of `(exportRequest)`: more rows than `exportLimit` were asked for. */
export interface DataGridExportRequest {
    format: DataGridExportFormat;
    limit: number;
    options: DataGridCsvOptions | DataGridXlsxOptions;
    rows: number;
    scope: DataGridExportScope;
}

export interface DataGridExportResult {
    blob: Blob;
    fileName: string;
    format: DataGridExportFormat;
    rows: number;
}

export interface DataGridExportRows {
    at(index: number): number;
    count: number;
}

export type ZipCompressor = (chunks: readonly Uint8Array[]) => Promise<Uint8Array>;

export interface ZipEntry {
    chunks: readonly Uint8Array[];
    name: string;
}

export type XlsxColumnType = 'string' | 'number' | 'date' | 'boolean' | 'percent';

export interface XlsxColumn {
    field: string;
    format?: string;
    title: string;
    total?: DataGridAggregateFunction | null;
    type: XlsxColumnType;
    utc?: boolean;
    width?: number;
}

export interface XlsxRow {
    back?: number;
    holds?: boolean;
    kind: 'data' | 'group' | 'total';
    level: number;
    members?: (column: number) => readonly unknown[] | undefined;
    own?: readonly boolean[];
    partial?: boolean;
    span?: number;
    values: readonly unknown[];
}

export interface XlsxSheetInput {
    chunkRows?: number;
    columns: readonly XlsxColumn[];
    compress?: ZipCompressor;
    freezeHeader?: boolean;
    labelColumn?: number;
    maxRows?: number;
    name: string;
    row(index: number): XlsxRow;
    rowCount: number;
    yield?: () => Promise<void>;
}

export interface DataGridXlsxOptions extends DataGridExportOptions {
    chunkRows?: number;
    compress?: ZipCompressor;
    sheetName?: string;
    timeZone?: 'local' | 'UTC';
    totals?: boolean;
    writer?: (sheet: XlsxSheetInput) => Uint8Array | Promise<Uint8Array>;
    yield?: () => Promise<void>;
}

export interface DataGridXlsxResult {
    bytes: Uint8Array;
    fileName: string;
    rows: number;
}

export interface DataGridXlsxBytes {
    arrayBuffer(): Promise<ArrayBuffer>;
}

export interface DataGridXlsxReadOptions {
    header?: boolean;
    maxBytes?: number;
    maxCells?: number;
    maxRows?: number;
    sheet?: string | number;
    signal?: { readonly aborted: boolean };
    yield?: () => Promise<void>;
}

export interface DataGridXlsxImport {
    columns: DataGridColumnDef[];
    rows: Record<string, unknown>[];
    sheet: string;
    sheets: readonly string[];
    skipped: number;
}

/** API of `exportPlugin()`. */
export interface DataGridExportApi {
    csv(options?: DataGridCsvOptions): DataGridCsvResult;
    csvChunks(options?: DataGridCsvOptions): Generator<string>;
    data(options?: DataGridExportOptions): { data: readonly unknown[]; fields: readonly string[] };
    fields(options: DataGridExportOptions): readonly string[];
    html(options?: DataGridHtmlOptions): DataGridHtmlResult;
    htmlChunks(options?: DataGridHtmlOptions): Generator<string, number>;
    printable(options?: DataGridPrintOptions): DataGridPrintResult;
    rows(scope: DataGridExportScope): DataGridExportRows;
    /**
     * Writes the file: counts the rows of the scope (an empty scope gives null), emits `exportRequest` past `exportLimit`, hands the rows to
     * `exportFunction` when there is one, and otherwise builds the blob. What `exportCSV`, `exportXLSX` and `exportHTML` of the root do.
     */
    run(format: DataGridExportFormat, options?: DataGridCsvOptions | DataGridXlsxOptions | DataGridHtmlOptions): Promise<DataGridExportResult | null>;
    getLimits(): { exportLimit: number; printLimit: number };
    setLimits(limits: { exportLimit?: number; printLimit?: number }): void;
    xlsx(options?: DataGridXlsxOptions): Promise<DataGridXlsxResult>;
    xlsxSheet(options?: DataGridXlsxOptions): XlsxSheetInput;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Columns                                                                                                                              */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** A header group of columns: `p-data-grid-column-group-cell`. */
export interface DataGridColumnGroupDef {
    collapsible?: boolean;
    colSpan?: number;
    expanded?: boolean;
    groupShow?: 'open' | 'closed' | undefined;
    id: string;
    label?: string;
    /** Field of the first column the group covers. */
    startField: string;
}

/** One run of a group over visible columns: a split group has one segment per run. */
export interface DataGridColumnGroupSegment {
    colSpan: number;
    fields: readonly string[];
    group: string;
    segment: number;
    startField: string;
}

/** Result of a measurement callback: the widest text of a column in px, or null when the column is not drawn. */
export type DataGridMeasureColumn = (field: string) => number | null;
