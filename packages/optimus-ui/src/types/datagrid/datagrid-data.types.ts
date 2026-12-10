/**
 * Types of the data plugins: server and infinite data (`serverPlugin`), live data (`liveDataPlugin`, `flashPlugin`), the worker
 * (`dataGridWorker`), columnar sources and Apache Arrow, row proxies, and the AI helpers that run in the page. Names and shapes are the
 * contract's (`datagrid.json`); members marked "extra" are the engine's own. Declaration merging adds each API to `DataGridPluginMap`.
 */
import type {
    DataGridCellRange,
    DataGridColumnState,
    DataGridDataKey,
    DataGridDataType,
    DataGridFilterGroup,
    DataGridFilterMeta,
    DataGridGlobalFilter,
    DataGridKey,
    DataGridSelection,
    DataGridSortMeta,
    DataGridStateSection,
    DataGridStateSnapshot,
    DataGridDensity,
    RowIndex
} from './datagrid.types';
import type { DataGridCellChange } from './datagrid-plugins.types';

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Columnar sources                                                                                                                     */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** The typed arrays a number column may hold. */
export type DataGridNumberArray = Float64Array | Float32Array | Int32Array | Uint32Array | Int16Array | Uint16Array | Int8Array | Uint8Array | Uint8ClampedArray;

/** One column of a `ColumnarSource`. */
export type ColumnVector =
    | { readonly nulls?: Uint32Array; readonly type: 'number'; readonly values: DataGridNumberArray }
    | { readonly nulls?: Uint32Array; readonly type: 'bigint'; readonly values: BigInt64Array | BigUint64Array }
    | { readonly nulls?: Uint32Array; readonly type: 'boolean'; readonly values: Uint8Array }
    | { readonly nulls?: Uint32Array; readonly type: 'date'; readonly values: Float64Array }
    | { readonly codes: Uint32Array | Uint16Array | Uint8Array; readonly dictionary: readonly string[]; readonly nulls?: Uint32Array; readonly type: 'string' };

/** Column-oriented data for very large row counts. */
export interface ColumnarSource {
    /** Number of rows in the source. */
    readonly rowCount: number;
    /** Number that changes when the source data changes. */
    readonly version: number;
    /** Returns the vector of a field, or `undefined` when there is none. */
    column: (field: string) => ColumnVector | undefined;
    /** Calls the listener after `version` changed. */
    subscribe?: (listener: () => void) => () => void;
}

export interface ColumnarSourceOptions {
    /** Whether to check every code of a text column against its dictionary, true by default. */
    validateCodes?: boolean;
}

/** What `createColumnarSource` returns: the source and the way to replace one of its columns. */
export type DataGridColumnarSourceHandle = ColumnarSource & { update: (field: string, vector: ColumnVector) => void };

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Apache Arrow                                                                                                                         */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** A column of the Arrow data. */
export interface DataGridArrowField {
    /** The Arrow type as the schema states it. */
    readonly arrowType: string;
    readonly dataType: DataGridDataType;
    readonly name: string;
}

export interface DataGridArrowOptions {
    /** Columns to read, all by default. */
    readonly columns?: readonly string[];
    /** Most bytes the reader may allocate beyond the input. */
    readonly maxBytes?: number;
    /** Most rows the reader accepts, 134,217,728 by default. */
    readonly maxRows?: number;
}

export interface DataGridArrowData {
    readonly fields: readonly DataGridArrowField[];
    readonly rowCount: number;
    readonly source: ColumnarSource & { update: (field: string, vector: ColumnVector) => void };
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Row proxies                                                                                                                          */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

export interface DataGridRowProxyOptions {
    /** Number of proxies kept at first. */
    capacity?: number;
}

export interface DataGridRowProxyApi {
    /** Maximum number of proxies kept. */
    resize: (capacity: number) => void;
    /** Extra: a row object of a view row for a columnar source (the same object is reused for another row once the row leaves the window). */
    proxyOf?: (slot: number) => unknown;
    /** Extra: the number of proxies the pool keeps. */
    capacity?: () => number;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Server and infinite data                                                                                                             */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** A value of a pivot as a request names it. */
export interface DataGridBlockPivotValue {
    /** The name of the aggregation. */
    readonly aggregation: string;
    /** Field the aggregation reads. */
    readonly field: string;
    /** Names the value in `pivotColumns`. */
    readonly id: string;
}

/** The pivot a block is asked under. */
export interface DataGridBlockPivot {
    /** The pivot fields, outermost first, with the direction of their generated columns. */
    readonly columns: readonly { readonly field: string; readonly order: 1 | -1 }[];
    /** Whether the grid shows a row over every row, sent as `pivotTotal`. */
    readonly grandTotalRow: boolean;
    /** Whether the grid shows a column per value for keys that share their outer values. */
    readonly subtotalColumns: boolean;
    /** Whether the grid shows a column per value over every pivot key. */
    readonly totalColumns: boolean;
    /** The values the pivot aggregates. */
    readonly values: readonly DataGridBlockPivotValue[];
}

/** A generated column of a pivot as the server names it. */
export interface DataGridBlockPivotColumn {
    /** The field of a row that holds the cell. */
    readonly field: string;
    /** The pivot values the column stands for, outermost first. */
    readonly keys: readonly unknown[];
    /** The `id` of the value, as the request names it. */
    readonly value: string;
}

/** What a data source is asked for. */
export interface DataGridBlockRequest<TSignal = unknown> {
    /** One past the last row of the block. */
    readonly end: number;
    /** Filter query across columns, absent while there is none. */
    readonly filterQuery?: DataGridFilterGroup | undefined;
    /** Column filters of the request. */
    readonly filters: DataGridFilterMeta;
    /** The global filter, absent while there is none. */
    readonly globalFilter?: DataGridGlobalFilter | undefined;
    /** The fields rows are grouped by, outermost first. */
    readonly groupBy?: readonly string[] | undefined;
    /** Values of the groups the block is inside, outermost first. */
    readonly groupKeys?: readonly DataGridKey[] | undefined;
    /** Set only while a selection is exported: the keys of the rows to return, whatever `start` and `end` say. */
    readonly keys?: readonly DataGridKey[] | undefined;
    /** The grid's locale. */
    readonly locale?: string | undefined;
    /** Keys of the rows the block is under, outermost first. */
    readonly parentKeys?: readonly DataGridKey[] | undefined;
    /** Present only while pivot mode is on. */
    readonly pivot?: DataGridBlockPivot | undefined;
    /** The selection as it is now. */
    readonly selection?: DataGridSelection | undefined;
    /** Signal aborted when the block is no longer wanted. */
    readonly signal: TSignal;
    /** Sort of the request, one entry per sorted column. */
    readonly sort: readonly DataGridSortMeta[];
    /** First row of the block. */
    readonly start: number;
}

/** What a data source returns for a block. */
export interface DataGridBlockResponse<T = unknown> {
    /** Whether rows exist after this block. */
    readonly hasMore?: boolean | undefined;
    /** The generated columns of a pivot, in display order. */
    readonly pivotColumns?: readonly DataGridBlockPivotColumn[] | undefined;
    /** The row over every row of a pivot. */
    readonly pivotTotal?: T | undefined;
    /** Total rows under the request when known; without it a short block marks the end. */
    readonly rowCount?: number | undefined;
    /** Rows of the block. */
    readonly rows: readonly T[];
}

/** A data source that returns rows block by block. */
export interface DataGridBlockSource<T = unknown, TSignal = unknown> {
    /** Returns the rows of a block. */
    getRows: (request: DataGridBlockRequest<TSignal>) => Promise<DataGridBlockResponse<T>>;
}

/** What the grid asks a data source for. */
export type DataGridRowsRequest = DataGridBlockRequest<AbortSignal>;

/** What a data source returns. */
export type DataGridRowsResponse<T = unknown> = DataGridBlockResponse<T>;

/** Where `dataMode="server"` and `dataMode="infinite"` take their rows from. */
export interface DataGridDataSource<T = unknown> {
    getRows: (request: DataGridRowsRequest) => Promise<DataGridRowsResponse<T>>;
}

/** Handed to the `requestError` output when a block could not be loaded. */
export interface DataGridRequestError {
    /** Index of the block, `blockSize` rows each. */
    block: number;
    error: unknown;
}

/** Options of the server data source. */
export interface DataGridServerOptions {
    /** Rows per request. */
    blockSize?: number | undefined;
    /** Makes the abort controller whose `signal` a request carries. */
    createAbort?: (() => { signal: unknown; abort: () => void }) | undefined;
    /** What identifies a row. */
    dataKey?: DataGridDataKey | undefined;
    /** The field of a group header row that holds the number of rows below it, `count` by default. */
    groupCountField?: string | undefined;
    /** Number of blocks kept in memory. */
    maxBlocks?: number | undefined;
    /** How the row count is known in `server` and `infinite` mode. */
    mode?: 'server' | 'infinite' | undefined;
    /** Called when a block request fails. */
    onError?: ((error: unknown, block: number) => void) | undefined;
    /** Whether the block past the window is requested ahead of scrolling, on by default. */
    prefetch?: boolean | undefined;
    /** Milliseconds the window must stay still before blocks are requested, 100 when unset. */
    requestDelay?: number | undefined;
    /** Runs a callback after a delay and returns how to cancel it. */
    schedule?: ((callback: () => void, delay: number) => () => void) | undefined;
}

/** What the loading and error parts show. */
export interface DataGridServerState {
    /** A request is on its way, or the `loading` prop is set. */
    readonly busy: boolean;
    /** A background job is sorting or filtering. */
    readonly computing: boolean;
    /** The block of the view whose request failed, or null. */
    readonly failure: DataGridRequestError | null;
}

/** The options of the server plugin and the data source, as the root forwards them. */
export interface DataGridServerSettings extends DataGridServerOptions {
    dataSource?: DataGridBlockSource<unknown, AbortSignal> | null | undefined;
}

/** What `create` of the server API is given: where rows come from and what the grid knows. */
export interface DataGridServerConnection {
    /** Called whenever the rows, the total or the state changed. */
    readonly changed: (kind: 'rows' | 'count' | 'state') => void;
    readonly options: DataGridServerOptions;
    readonly request: () => Omit<DataGridBlockRequest, 'end' | 'signal' | 'start'>;
    readonly source: DataGridBlockSource<unknown, unknown>;
}

/** The block cache and request model behind `setDataSource`, as `create` returns it. */
export interface ServerTree {
    /** Number of rows under the request (rows of the top level while grouped, in a tree or a pivot). */
    readonly rowCount: number;
    /** Whether rows may exist beyond the loaded ones. */
    readonly hasMore: boolean;
    dispose: () => void;
}

/** What `applyTransaction` of a server grid says: the same as the client result. */
export type DataGridServerTransactionResult = DataGridTransactionResult;

/** Extra: counters of the requests, for the demos' status lines. */
export interface DataGridServerStats {
    readonly answered: number;
    readonly cancelled: number;
    readonly failed: number;
    /** The rows of the last request as `start` to `end`. */
    readonly last: string;
    readonly received: number;
}

/** The API of `serverPlugin()`. `create`, `refresh` and `replace` are the contract's; the rest is the engine's own (extra). */
export interface DataGridServerApi {
    /** Makes the block cache and request model behind `setDataSource`. */
    create: (connection: DataGridServerConnection) => ServerTree;
    /** Asks the server again for the rows in view and keeps them on screen until the answers arrive. */
    refresh: () => void;
    /** Applies transactions to the loaded rows. */
    replace: (source: unknown, dataKey: DataGridDataKey, transactions: readonly DataGridTransaction[]) => DataGridTransactionResult;
    /** Extra: gives the plugin the root's data inputs (`dataSource`, `blockSize`, `maxBlocks`, `requestDelay`, `groupCountField`...). */
    configure: (options: DataGridServerSettings) => void;
    /** Extra: the block size in use. */
    blockSize: () => number;
    /** Extra: whether the row at a slot (or a view index with `view`) has arrived. */
    isRowLoaded: (viewIndex: number) => boolean;
    /** Extra: whether more rows may exist than the grid knows of (`aria-rowcount` is -1 then). */
    hasMoreRows: () => boolean;
    /** Extra: drops every loaded row, shows loading rows and asks again. */
    reloadRows: () => void;
    /** Extra: asks again for the blocks of the window that failed. */
    retryRequests: () => void;
    /** Extra: tells the plugin which view rows are in view (the engine does it from its own window). */
    setViewWindow: (first: number, last: number) => void;
    /** Extra: sets (or clears with null) the data source. */
    setDataSource: (source: DataGridBlockSource<unknown, AbortSignal> | null) => void;
    /** Extra: the state the loading and error parts read. */
    state: () => DataGridServerState;
    stats: () => DataGridServerStats;
    /** Extra: the rows of the scope, read through `getRows` in requests of `chunk` rows (an export). */
    fetchRows: (options: { chunk?: number; keys?: readonly DataGridKey[]; limit?: number; signal?: AbortSignal; start?: number }) => Promise<unknown[]>;
    /** Extra: marks the grid as busy for a `loading` input or a worker job. */
    setBusy: (busy: boolean, computing?: boolean) => void;
    /** Extra: the block a request failed for last, or null. */
    failure: () => DataGridRequestError | null;
    /** Extra: the number of blocks kept. */
    cachedBlocks: () => number;
    /** Extra: the lists of a grid that groups or shows a tree on the server (the model the group and tree plugins read), or null. */
    hierarchy: () => unknown;
    /** Extra: the keys of the rows that are open on a server grouped, tree or pivot grid (a level asked for again after a change). */
    openKeys: () => readonly string[];
    /** Extra: the generated columns the answers named (display order of the first answer, later names appended) and the total row, `version` changes with them. */
    pivotResult: () => { readonly columns: readonly DataGridBlockPivotColumn[]; readonly total: Record<string, unknown> | null; readonly version: number };
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Transactions, live data and flash                                                                                                    */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** Rows the application added, replaced and removed, in one step. */
export interface DataGridTransaction<T = unknown> {
    /** Rows appended to the grid in this order. */
    add?: readonly T[] | undefined;
    /** Row where the first added row goes, read with a server data source only. */
    addIndex?: number | undefined;
    /** Rows to remove, by key or by a row object that carries the key. */
    remove?: ReadonlyArray<DataGridKey | Partial<T>> | undefined;
    /** New row objects that take the place of rows with the same key. */
    update?: readonly T[] | undefined;
}

/** What the grid did with a transaction. */
export interface DataGridTransactionResult {
    /** Keys of the rows that were added. */
    readonly added: readonly DataGridKey[];
    /** The cells that changed value. */
    readonly cells: readonly DataGridCellChange[];
    /** Keys of the rows that were removed. */
    readonly removed: readonly DataGridKey[];
    /** Entries of the transaction the grid did not apply. */
    readonly skipped: number;
}

/** When a change to a sorted column moves its row. */
export type DataGridLiveSortMode = 'immediate' | 'deferred' | 'paused';

/** The options of `liveDataPlugin()`. */
export interface DataGridLiveOptions {
    /** Whether the toolbar of a preset gets a Pause updates toggle button, off by default. */
    pauseButton?: boolean;
    /** When a sorted row moves, `immediate` by default. */
    liveSort?: DataGridLiveSortMode;
    /** Milliseconds between re-sorts while `liveSort` is `deferred`, 1000 when unset. */
    liveSortInterval?: number;
    /** How the scroll position reacts when rows are added or removed above the view, `auto` by default. */
    scrollAnchoring?: 'auto' | 'off';
    /** Extra: a clock in ms, `Date.now` by default (tests set their own). */
    now?: () => number;
    /** Extra: runs a callback after a delay and returns how to cancel it, `setTimeout` by default. */
    schedule?: (callback: () => void, delay: number) => () => void;
    /** Extra: runs a callback on the next frame and returns how to cancel it, a short timeout when there is no `requestAnimationFrame`. */
    nextFrame?: (callback: () => void) => () => void;
}

/** A row of the view, by its id in the row index and its place in it. */
export interface DataGridAnchorRow {
    readonly id: number;
    readonly index: number;
    /** Extra: the offset of the row's top in px when the rows have heights of their own. */
    readonly offset?: number;
}

/** Rows a scroll position holds on to across a change of the rows. */
export interface DataGridScrollAnchor {
    /** The row of the focused cell while it is in view. */
    readonly focus: DataGridAnchorRow | null;
    /** First row in view, or null while the view is at its top. */
    readonly scroll: DataGridAnchorRow | null;
    /** The `version` of the row index the rows were read from. */
    readonly version: number;
}

/** Where the view stands when the anchor is read. */
export interface DataGridAnchorView {
    /** The row of the focused cell while the focus is inside the grid, else -1. */
    readonly focusRow: number;
    /** The rows of their own heights, or null when every row has `rowHeight`. */
    readonly layout: { rowAtOffset(offset: number): number; offsetOf(row: number): number } | null;
    readonly rowHeight: number;
    readonly rows: RowIndex;
    readonly scrollTop: number;
    readonly viewportHeight: number;
    readonly window: { readonly rowStart: number; readonly offsetY: number };
}

/** The API of `liveDataPlugin()`. */
export interface DataGridLiveApi {
    /** Applies rows the application added, replaced and removed in one step. */
    applyTransaction: (transaction: DataGridTransaction<any>) => DataGridTransactionResult;
    /** Queues a transaction and applies it on the next frame with the others queued. */
    applyTransactionAsync: (transaction: DataGridTransaction<any>) => Promise<DataGridTransactionResult>;
    /** Applies the queued transactions now, null when none is queued (and while paused). */
    flushTransactions: () => DataGridTransactionResult | null;
    /** Whether the feed is paused. */
    isPaused: () => boolean;
    /** Holds the updates that arrive through `applyTransactionAsync`. */
    pause: () => void;
    /** Applies the held updates in one pass. */
    resume: () => void;
    /** Places the rows a hold left behind. */
    releaseLiveSort: () => void;
    /** Extra: how many rows a live sort hold keeps out of their place. */
    pendingRows: () => number;
    /** Extra: the mode in force. */
    getLiveSort: () => DataGridLiveSortMode;
    setLiveSort: (mode: DataGridLiveSortMode, interval?: number) => void;
    setScrollAnchoring: (mode: 'auto' | 'off') => void;
    /** Extra: tells the plugin the pointer is over the grid, or a range is drawn, a press is held... (`paused` and `deferred` read it). */
    setInteraction: (kind: 'pointer' | 'focus' | 'press' | 'range', active: boolean) => void;
    /** Extra: the number of rows that arrived above the view and were not seen (`p-data-grid-new-rows`). */
    newRows: () => number;
    clearNewRows: () => void;
    /** Extra: reads the anchor before a change of the rows and the scroll position that keeps it after. */
    readAnchor: (view: DataGridAnchorView) => DataGridScrollAnchor | null;
    anchorScrollTop: (anchor: DataGridScrollAnchor, view: DataGridAnchorView) => number | null;
    /** Extra: the scroll position the view must take after rows were added or removed above it (written to the scroller), or null. */
    takeScrollAdjust: () => number | null;
    /** Extra: hears every transaction the plugin applied (`flashPlugin` reads the cells here). `flash` is false for what `resume()` released. */
    onTransaction: (listener: (event: { readonly flash: boolean; readonly result: DataGridTransactionResult }) => void) => () => void;
    /** Extra: the transactions the plugin applied and the cells they changed. */
    stats: () => { readonly cells: number; readonly pending: number; readonly transactions: number };
}

export type DataGridFlashDirection = 'up' | 'down' | 'none';

export interface DataGridFlashOptions {
    /** Whether a flash is tinted by the direction a number went, on by default. */
    direction?: boolean;
    /** Maximum number of changed cells kept between two frames. */
    pending?: number;
}

/** A cell that changed. */
export interface DataGridFlashCell {
    /** Direction a number went, or `none` for any other change. */
    readonly direction: DataGridFlashDirection;
    readonly field: string;
    readonly key: DataGridKey;
}

export interface DataGridFlashStats {
    /** Cells that transactions changed. */
    flagged: number;
    flashed: number;
    /** Count of cells that would have flashed but were dropped by a limit. */
    skipped: number;
}

export interface DataGridFlashApi {
    configure: (options: DataGridFlashOptions) => void;
    hasPending: () => boolean;
    stats: () => DataGridFlashStats;
    /** Takes the cells changed since the last call, at most `limit` of them. */
    take: (limit: number, visible?: (key: DataGridKey) => boolean) => DataGridFlashCell[];
    /** Extra: tells the plugin the rows scroll (nothing flashes while they do, and changes flash again 150 ms after they rest). */
    setScrolling: (scrolling: boolean) => void;
    /** Extra: whether cells are held back because the rows scroll. */
    isScrolling: () => boolean;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* The worker                                                                                                                           */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

export interface DataGridWorkerSettings {
    /** How long the worker keeps the arrays it was sent after its last job in ms, 10,000 by default. */
    retainMs?: number;
    /** Main thread work between two gives of the thread in ms, 5 by default. */
    sliceMs?: number;
    /** `false` keeps all work on the main thread, in slices of a few milliseconds. */
    worker?: boolean;
    /** Number of rows from which sorting and filtering leave the main thread, 200,000 by default. */
    workerThreshold?: number;
    /** URL of the module worker the application hosts itself. */
    workerUrl?: string;
}

/** A message channel to the worker: a real `Worker` or a test double. */
export interface ComputeTransport {
    postMessage(message: unknown, transfer?: Transferable[]): void;
    terminate(): void;
    onmessage: ((event: { data: unknown }) => void) | null;
    onerror: ((event: { message?: string; error?: unknown }) => void) | null;
}

export interface DataGridWorkerOptions {
    /** Starts the worker. */
    createWorker?: (() => ComputeTransport) | null;
    /** How long the worker keeps the arrays it was sent after its last job, 10 seconds by default. */
    retainMs?: number;
    /** Main thread work between two gives of the thread in ms, 5 by default. */
    sliceMs?: number;
    /** Number of rows from which sorting and filtering leave the main thread, 200,000 by default. */
    workerThreshold?: number;
    /** A clock in ms, `Date.now` by default. */
    now?: () => number;
    /** Called with the error of a job that failed. */
    onError?: (error: unknown) => void;
    /** Called once when the worker could not run. */
    onFallback?: (error: unknown) => void;
    /** Gives the thread back so the page can paint and take input, a scheduler yield or a message turn by default. */
    yieldNow?: () => Promise<void>;
}

export interface DataGridWorkerStats {
    /** Jobs given up because a newer request replaced them. */
    cancelled: number;
    executor: 'worker' | 'inline' | 'none';
    /** Times the worker failed and the work moved to the main thread. */
    fallbacks: number;
    /** Jobs that ran to the end and were used. */
    jobs: number;
    /** How rows are found by key in the current data. */
    keys: 'sorted' | 'permutation' | 'codes' | null;
    /** Jobs that finished after the data or the request had changed, and were dropped. */
    stale: number;
    threshold: number;
}

/** The API of `dataGridWorker()`. The contract's members are `busy`, `idle`, `keysReady`, `setThreshold` and `stats`; sort, filter, group and pivot take the engine's own shapes. */
export interface DataGridWorkerApi {
    /** Whether a job is running. */
    busy: () => boolean;
    /** Resolves once the order is final. */
    idle: () => Promise<void>;
    /** Resolves once the lookup of rows by key for the current columnar data is built. */
    keysReady: () => Promise<void>;
    /** Changes the row count from which work leaves the main thread. */
    setThreshold: (rows: number) => void;
    stats: () => DataGridWorkerStats;
    /** Extra: finds a slot by key with the lookup the worker side built, or -1. */
    slotOfKey: (key: DataGridKey) => number;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Lookup by key                                                                                                                        */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** Extra: the row lookup `prepareKeys` builds. */
export interface DataGridKeyLookup {
    readonly kind: 'hash' | 'sorted' | 'permutation' | 'codes';
    /** The slot that holds a key, or -1. */
    find: (key: DataGridKey) => number;
    /** Bytes of memory the lookup needs beyond the data. */
    readonly bytes: number;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Why a row is hidden, and the AI helpers                                                                                              */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** One thing that keeps a row out of the view. */
export type DataGridHiddenReason =
    | { readonly kind: 'notFound' }
    | { readonly kind: 'removed' }
    | { readonly field: string; readonly kind: 'columnFilter' }
    | { readonly kind: 'filterQuery' }
    | { readonly kind: 'globalFilter'; readonly value: unknown }
    | { readonly kind: 'collapsed' };

/** What `explainRow` answers. */
export interface DataGridRowExplanation {
    readonly key: DataGridKey;
    /** Empty for a shown row. */
    readonly reasons: readonly DataGridHiddenReason[];
    readonly shown: boolean;
    /** The place of the row in the view, or -1. */
    readonly viewIndex: number;
}

/** A column a request may name. */
export interface DataGridSchemaColumn {
    readonly dataType?: DataGridDataType;
    readonly field: string;
    readonly title?: string;
}

export interface DataGridStateSchemaOptions {
    /** Sections of the state the schema lets a request set. */
    readonly allow: readonly DataGridStateSection[];
    /** The columns a request may name. */
    readonly columns: readonly DataGridSchemaColumn[];
}

export interface DataGridAssistantOptions {
    /** The sections a request may change. */
    readonly allow: readonly DataGridStateSection[];
    /** The columns a request may name, with what the user calls them. */
    readonly columns: readonly (DataGridSchemaColumn & { readonly values?: readonly string[] })[];
    /** The page sizes the page offers, any size from 1 to 1,000 when omitted. */
    readonly pageSizes?: readonly number[];
}

/** What to send to the model. */
export interface DataGridAssistantRequest {
    readonly prompt: string;
    /** A JSON Schema that structured outputs accept as it is. */
    readonly schema: Record<string, unknown>;
    readonly system: string;
}

/** What a model answered. */
export interface DataGridAssistantAnswer {
    /** Outcome of the request, `changed`, `unsupported` or `unclear`. */
    readonly outcome: 'changed' | 'unsupported' | 'unclear';
    /** A short sentence from the model for the user. */
    readonly reply: string;
    readonly state: DataGridStateSnapshot;
}

/** The options of `createColumnFill`. */
export interface DataGridColumnFillOptions<T = unknown> {
    /** Rows per call, 20 by default. */
    batchSize?: number;
    /** Calls at once, 2 by default. */
    concurrency?: number;
    /** The field the fill writes. Leave it out of the data. */
    field: string;
    /** Answers the values in row order; an answer without one value per row fails. */
    fill: (rows: T[], signal: AbortSignal) => Promise<readonly unknown[]>;
    /** Rows asked for over the life of the fill, no limit by default. */
    maxRows?: number;
    /** Hears every failure. */
    onError?: (error: unknown) => void;
    /** Aborts `signal` after this long, 30,000 by default. */
    timeoutMs?: number;
}

export type DataGridColumnFillState = 'queued' | 'loading' | 'failed' | 'done' | 'none';

/** What `createColumnFill` returns. */
export interface DataGridColumnFill {
    /** The rows asked for so far, the measure `maxRows` limits. */
    asked: () => number;
    /** Subscribes to row status changes and returns a function to stop. */
    onChange: (listener: () => void) => () => void;
    /** Aborts what is in flight and forgets the queue. */
    dispose: () => void;
    /** The rows still waiting. */
    pending: () => number;
    /** Asks for rows by view index; rows with a value or already asked are skipped. */
    request: (first: number, last: number) => void;
    /** Asks again for failed rows; a row is otherwise asked once. */
    retry: () => void;
    /** Whether a row is queued, loading or failed. */
    stateOf: (key: DataGridKey) => DataGridColumnFillState;
}

/** The ranges the snapshot of a section carries, re-exported for the helpers that read a state. */
export type DataGridAssistantSelection = { all: boolean; keys: DataGridKey[]; ranges: DataGridCellRange[] };
/** What an assistant answer may hold for the `columns` section. */
export type DataGridAssistantColumns = DataGridColumnState[];
/** What an assistant answer may hold for the `density` section. */
export type DataGridAssistantDensity = DataGridDensity;
