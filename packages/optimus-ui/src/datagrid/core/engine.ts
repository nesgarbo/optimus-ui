/**
 * The DataGrid engine: framework free state and logic of one grid. It holds the rows, the columns, the plugins and the state they write, runs
 * the row pipeline (source, filter, sort, group, paginate, viewport, after), and answers everything a UI needs: the rows to show, the
 * selection, the active cell, the window of rows and columns in view, the texts to announce.
 *
 * The Angular layer creates one engine per grid, feeds it the inputs (`setOptions`), subscribes to `events` and `onChange`, and draws what
 * the engine says. The engine has no Angular and no DOM, so it runs under plain tests and in a worker.
 */
import type {
    ColumnarSource,
    DataGridActiveCell,
    DataGridAnnouncement,
    DataGridCellRange,
    DataGridColumnDef,
    DataGridColumnLayout,
    DataGridCommandContext,
    DataGridDataKey,
    DataGridDataMode,
    DataGridDataReplacement,
    DataGridDataType,
    DataGridDensity,
    DataGridEngineOptions,
    DataGridFilterGroup,
    DataGridFilterMeta,
    DataGridFocusPosition,
    DataGridInstance,
    DataGridKey,
    DataGridKeyInput,
    DataGridKeyResult,
    DataGridLocaleText,
    DataGridNullOrder,
    DataGridPluginApi,
    DataGridPluginEntry,
    DataGridPluginError,
    DataGridPluginErrorEvent,
    DataGridPluginMap,
    DataGridProcessContext,
    DataGridGroupInfo,
    DataGridGroupMeta,
    DataGridComputeHooks,
    DataGridLiveHold,
    DataGridRowDelta,
    DataGridRowKind,
    DataGridRowReader,
    DataGridRowReorderBlock,
    DataGridRowStructure,
    DataGridStickyGroup,
    DataGridRowWindow,
    DataGridScrollAlign,
    DataGridScrollPosition,
    DataGridScrollTarget,
    DataGridSelectedRow,
    DataGridSelection,
    DataGridSelectionModifiers,
    DataGridSettings,
    DataGridSlice,
    DataGridSortMeta,
    DataGridSortModifiers,
    DataGridSortOrder,
    DataGridStageError,
    DataGridTransaction,
    DataGridTransactionResult,
    DataGridStateSection,
    DataGridStateSnapshot,
    DataGridViewportInput,
    DataGridViewRow,
    DataGridWindow,
    RowIndex
} from '@openng/optimus-ui/types/datagrid';
import { DataGridAnnouncer, ROW_COUNT_ANNOUNCE_DELAY, SELECTION_ANNOUNCE_DELAY, type DataGridClock } from './announce';
import { DataGridColumns, fitColumnWidths, layoutColumns } from './columns';
import { DataGridColumnarStore, isColumnarSource, vectorDataType } from './columnar';
import { DataGridEventBus } from './events';
import { filterPlugin, prepareFilterTexts } from './filter';
import { createCollation, DataGridFormatter, inferDataType } from './format';
import { clampPosition, firstTabStop, isMovementKey, moveBy, navigate, type DataGridNavMetrics, type DataGridNavPosition } from './navigation';
import { DataGridPluginRegistry, dataGridError, DATA_GRID_PLUGIN_STAGES, pluginNames, type DataGridCommandHook, type DataGridPluginHost } from './plugin';
import { createRowIndex, defaultAggregation, DataGridRowSource, identityRowIndex, isRowIndex, normalizeKey, type DataGridRowStore } from './rows';
import { reduceAggregation } from './aggregate';
import { computeGroupRuns, groupMetaOf, type DataGridRunTable } from './group';
import { isDataRowId, ROW_ID_DETAIL, ROW_ID_FOOTER, ROW_ID_GROUP, ROW_ID_LOADING, rowIdKind, rowIdPayload, rowKindOfId, structureBaseOf } from './row-structure';
import * as rowActions from './row-actions';
import { reorderRow } from './row-drop';
import { extendRangeTo, EMPTY_SELECTION, selectColumns, selectedRows, selectionClick, selectionPlugin, sameSelection, countSelectedCells } from './selection';
import { normalizeSort, sameSort, sortAnnouncement, sortPlugin, toggleSortMeta } from './sort';
import { countText, defaultDataGridLocaleText, mergeLocaleText } from './text';
import {
    baseRowHeight,
    computeColumnWindow,
    computeRowWindow,
    createRowLayout,
    createScrollScale,
    DEFAULT_OVERSCAN_BEFORE,
    FixedRowLayout,
    holdRowWindow,
    type DataGridHeldRowWindow,
    type DataGridScaleAnchor,
    type DataGridScrollScale,
    DataGridColumnTrack,
    DEFAULT_MAX_SCROLL_HEIGHT,
    rowHeightModeOf,
    rowsPerPage,
    scrollLeftForColumn,
    scrollTopForRow,
    VariableRowLayout,
    type DataGridRowLayout
} from './virtual';
import { forwardPluginOptions, forwardStructureOptions } from './plugin-options';
import { fillText, deepEqual, noop, readPath } from './util';

/** The sections `getState()` reads when none are named. */
export const DATA_GRID_STATE_SECTIONS: readonly DataGridStateSection[] = ['columns', 'sort', 'filters', 'globalFilter', 'pagination', 'selection', 'expansion', 'grouping', 'density', 'plugins'];

/** The options after the engine filled in its defaults. */
export interface DataGridResolvedOptions {
    readonly dataMode: DataGridDataMode;
    readonly density: DataGridDensity;
    readonly estimatedRowHeight: number | undefined;
    readonly fillWidth: boolean;
    readonly globalFilterFields: readonly string[] | undefined;
    readonly headerRows: number;
    readonly headerRowHeight: number | 'auto' | undefined;
    readonly mac: boolean;
    readonly maxScrollHeight: number;
    readonly metaKeySelection: boolean;
    readonly overscan: number | undefined;
    readonly overscanColumns: number | undefined;
    readonly removableSort: boolean;
    readonly rowHeight: DataGridEngineOptions['rowHeight'];
    readonly rowSelectable: DataGridEngineOptions['rowSelectable'];
    readonly rtl: boolean;
    readonly ssr: boolean;
    readonly selectionMode: 'single' | 'multiple' | null;
    readonly selectionPageOnly: boolean;
    readonly selectionUnit: 'row' | 'cell' | 'range';
    readonly stateKey: string | undefined;
    readonly stateRestore: boolean;
    readonly stateSections: readonly DataGridStateSection[] | undefined;
    readonly stateStorage: DataGridEngineOptions['stateStorage'];
    readonly newRow: DataGridEngineOptions['newRow'];
    readonly sortMode: 'single' | 'multiple';
    readonly tabNavigation: 'cell' | 'grid';
    readonly columnResizeMode: 'fit' | 'expand';
    readonly groupCountField: string | undefined;
    readonly groupRowsBy: readonly string[] | undefined;
    readonly reorderableRows: boolean;
    readonly stickyGroupRows: boolean;
}

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

/** What a data replacement did to the keys, for the plugins that follow rows by key. */
export interface DataGridRowsChange {
    readonly added: ReadonlySet<DataGridKey>;
    readonly removed: ReadonlySet<DataGridKey>;
}

function detectMac(): boolean {
    const nav = (globalThis as { navigator?: { platform?: string; userAgent?: string } }).navigator;
    return /mac|iphone|ipad/i.test(nav?.platform ?? nav?.userAgent ?? '');
}

/** The engine of one grid. */
export class DataGridEngine implements DataGridInstance {
    readonly name = 'DataGrid';
    readonly events: DataGridEventBus;
    readonly columns = new DataGridColumns();
    readonly announcer: DataGridAnnouncer;

    /** Where a selection started: the anchor of a Shift click and of a Shift arrow. */
    selectionAnchor: { readonly field: string; readonly key: DataGridKey } | null = null;

    readonly #opts: Mutable<DataGridResolvedOptions>;
    readonly #registry: DataGridPluginRegistry;
    readonly #slices = new Map<string, unknown>();
    readonly #versions = new Map<string, number>();
    readonly #dirty = new Set<DataGridSlice>();
    readonly #subscribers = new Map<string, Set<() => void>>();
    readonly #changeListeners = new Set<(dirty: ReadonlySet<DataGridSlice>) => void>();
    readonly #replacedListeners = new Set<(kind: DataGridDataReplacement) => void>();
    readonly #rowsListeners = new Set<(change: DataGridRowsChange) => void>();
    readonly #dataColumns = new Map<string, () => void>();
    readonly #pluginErrors: DataGridPluginError[] = [];
    readonly #reported = new Set<string>();
    readonly #stageErrors = new Map<string, DataGridStageError>();
    readonly #requestedNames: string[];
    readonly #dataTypes = new Map<string, DataGridDataType>();
    readonly #fieldVersions = new Map<string, number>();
    readonly #heightCache = new Map<DataGridKey, number | null>();
    readonly #measured = new Map<DataGridKey, number>();
    readonly #viewport: DataGridViewportInput = { height: 0, scrollLeft: 0, scrollTop: 0, width: 0 };
    readonly #formatter: DataGridFormatter;
    #batchDepth = 0;
    #flushing = false;
    #version = 0;
    #data: readonly unknown[] = [];
    #dataKey: DataGridDataKey | undefined;
    #source: DataGridRowStore;
    /** Where the scroll bar and a tall list last agreed; see `DataGridScaleAnchor`. */
    #scrollAnchor: DataGridScaleAnchor | null = null;
    /** The rows `getWindow` drew last, for a fixed row height. */
    #heldRows: DataGridHeldRowWindow | null = null;
    #columnarData = false;
    #prepareKeys = false;
    #rowState = 0;
    readonly #removedKeys = new Set<DataGridKey>();
    #deltas: DataGridRowDelta[] = [];
    #liveHold: DataGridLiveHold | null = null;
    #compute: DataGridComputeHooks | null = null;
    #keyIndexPending = false;
    #externalStore: DataGridRowStore | null = null;
    #identity: RowIndex;
    #dataVersion = 0;
    #rowsVersion = 0;
    #index: RowIndex | null = null;
    #pipelineDirty = true;
    #running = false;
    #collation = createCollation(undefined);
    #locale: string | undefined;
    #timeZone: string | null | undefined;
    #booleanText: readonly [string, string] | null = null;
    #localeText: DataGridLocaleText = defaultDataGridLocaleText;
    #formatterVersion = 0;
    #active: { key?: DataGridKey; field: string; header?: number } | null = null;
    #viewPositions: { version: number; positions: Int32Array } | null = null;
    #layoutCache: { key: string; layout: DataGridRowLayout; pinned: number } | null = null;
    #groupPositions: { map: Map<string, number>; version: number } | null = null;
    #ordinals: { table: Int32Array; version: number } | null = null;
    #details: { rows: number[]; version: number } | null = null;
    #runs: (DataGridRunTable & { fieldVersion: number }) | null = null;
    #pageOffset: { count: number; first: number; version: number } | null = null;
    #heightsVersion = 0;
    #lastWindow: DataGridRowWindow | null = null;
    #endReached = false;
    #ready = false;
    #destroyed = false;
    #layoutWidths: { key: string; layout: DataGridColumnLayout } | null = null;
    #unsubscribers: Array<() => void> = [];

    constructor(options: DataGridEngineOptions = {}, clock?: DataGridClock) {
        this.events = new DataGridEventBus((error, name) => this.reportProblem('events', `a listener of "${name}" threw`, error));
        this.announcer = new DataGridAnnouncer(clock);
        this.#opts = {
            columnResizeMode: options.columnResizeMode ?? 'fit',
            groupCountField: options.groupCountField,
            groupRowsBy: options.groupRowsBy,
            reorderableRows: options.reorderableRows === true,
            stickyGroupRows: options.stickyGroupRows === true,
            dataMode: options.dataMode ?? 'client',
            density: options.density ?? 'standard',
            estimatedRowHeight: options.estimatedRowHeight,
            fillWidth: options.fillWidth !== false,
            globalFilterFields: options.globalFilterFields,
            headerRowHeight: options.headerRowHeight,
            headerRows: Math.max(1, options.headerRows ?? 1),
            mac: options.mac ?? detectMac(),
            maxScrollHeight: options.maxScrollHeight ?? DEFAULT_MAX_SCROLL_HEIGHT,
            metaKeySelection: options.metaKeySelection === true,
            overscan: options.overscan,
            overscanColumns: options.overscanColumns,
            removableSort: options.removableSort === true,
            rowHeight: options.rowHeight,
            rowSelectable: options.rowSelectable,
            rtl: options.rtl === true,
            ssr: options.ssr === true,
            selectionMode: options.selectionMode ?? null,
            selectionPageOnly: options.selectionPageOnly === true,
            selectionUnit: options.selectionUnit ?? 'row',
            newRow: options.newRow,
            stateKey: options.stateKey,
            stateRestore: options.stateRestore !== false,
            stateSections: options.stateSections,
            stateStorage: options.stateStorage,
            sortMode: options.sortMode ?? 'multiple',
            tabNavigation: options.tabNavigation ?? 'grid'
        };
        this.#reportError = options.reportError;
        this.#locale = options.locale;
        this.#timeZone = options.timeZone;
        this.#nullOrder = options.nullOrder ?? 'last';
        this.#collation = createCollation(this.#locale);
        this.#localeText = mergeLocaleText(defaultDataGridLocaleText, options.localeText);
        this.#formatter = new DataGridFormatter(
            {
                booleanText: () => this.#booleanText ?? [this.#localeText.booleanTrue ?? 'Yes', this.#localeText.booleanFalse ?? 'No'],
                locale: () => this.#locale,
                timeZone: () => this.#timeZone
            },
            (field, error) => this.reportProblem('formatter', `the valueFormatter of "${field}" threw, so the column is shown without it`, error)
        );
        this.#dataKey = options.dataKey;
        this.#data = [];
        this.#source = this.#makeSource([]);
        this.#identity = identityRowIndex(0);
        this.#requestedNames = pluginNames(options.plugins ?? []);

        this.#registry = new DataGridPluginRegistry(this.#host());
        const list: DataGridPluginEntry[] = [sortPlugin(), filterPlugin(), selectionPlugin(), ...(options.plugins ?? [])];
        this.#registry.install(list);

        this.columns.onChange((kind) => {
            this.#mark('columns', kind === 'structure');
            this.#layoutWidths = null;
        });
        this.#unsubscribers.push(this.subscribe('filters', () => this.#announceRowCount()));

        if (options.columns) this.setColumns(options.columns);
        forwardStructureOptions(this, options);
        this.#applyData((options.data ?? []) as readonly unknown[], options.dataKey, true, true);
        this.#applyInitialState(options);
        forwardPluginOptions(this, options, true);
    }

    #reportError: ((error: unknown, message: string) => void) | undefined;
    #nullOrder: DataGridNullOrder = 'last';

    /** The options the engine runs with, defaults filled in. Change them with `setOptions`. */
    get options(): Readonly<DataGridResolvedOptions> {
        return this.#opts;
    }

    /* ------------------------------------------------------------------------------------------------------------------------------- */
    /* Life                                                                                                                             */
    /* ------------------------------------------------------------------------------------------------------------------------------- */

    /** Tells the engine the grid drew its rows for the first time: announcements start and `ready` is emitted. */
    ready(): void {
        if (this.#ready || this.#destroyed) return;
        this.#ready = true;
        this.announcer.start();
        this.events.emit('ready');
    }

    destroy(): void {
        if (this.#destroyed) return;
        this.#destroyed = true;
        for (const stop of this.#unsubscribers.splice(0)) stop();
        this.#registry.destroy();
        this.announcer.destroy();
        this.events.clear();
        this.#subscribers.clear();
        this.#changeListeners.clear();
        this.#replacedListeners.clear();
        this.#rowsListeners.clear();
        for (const stop of this.#dataColumns.values()) stop();
        this.#dataColumns.clear();
        this.#data = [];
        this.#index = null;
    }

    get destroyed(): boolean {
        return this.#destroyed;
    }

    /** Whether the grid drew its rows for the first time (`ready()` was called). */
    get isReady(): boolean {
        return this.#ready;
    }

    /* ------------------------------------------------------------------------------------------------------------------------------- */
    /* Slices, versions and change notice                                                                                               */
    /* ------------------------------------------------------------------------------------------------------------------------------- */

    batch<T>(fn: () => T): T {
        this.#batchDepth++;
        try {
            return fn();
        } finally {
            this.#batchDepth--;
            if (this.#batchDepth === 0) this.#flush();
        }
    }

    subscribe(slice: DataGridSlice, listener: () => void): () => void {
        let set = this.#subscribers.get(slice);
        if (!set) this.#subscribers.set(slice, (set = new Set()));
        set.add(listener);
        return () => set.delete(listener);
    }

    onChange(listener: (dirty: ReadonlySet<DataGridSlice>) => void): () => void {
        this.#changeListeners.add(listener);
        return () => this.#changeListeners.delete(listener);
    }

    onDataReplaced(listener: (kind: DataGridDataReplacement) => void): () => void {
        this.#replacedListeners.add(listener);
        return () => this.#replacedListeners.delete(listener);
    }

    /** Receives the keys that joined and left the data each time it is replaced. */
    onRowsChanged(listener: (change: DataGridRowsChange) => void): () => void {
        this.#rowsListeners.add(listener);
        return () => this.#rowsListeners.delete(listener);
    }

    getVersion(slice?: DataGridSlice): number {
        return slice === undefined ? this.#version : (this.#versions.get(slice) ?? 0);
    }

    /** Runs the pipeline again at the next read of the rows, for a stage whose own input changed outside a slice. */
    invalidateStages(): void {
        this.#pipelineDirty = true;
        this.#mark('order', true);
    }

    #mark(slice: DataGridSlice, affectsRows: boolean): void {
        if (this.#destroyed) return;
        this.#versions.set(slice, (this.#versions.get(slice) ?? 0) + 1);
        this.#version++;
        this.#dirty.add(slice);
        if (affectsRows) this.#pipelineDirty = true;
        if (this.#batchDepth === 0) this.#flush();
    }

    #flush(): void {
        if (this.#flushing) return;
        this.#flushing = true;
        try {
            let guard = 0;
            while (this.#dirty.size > 0 && guard++ < 100) {
                const dirty = new Set(this.#dirty);
                this.#dirty.clear();
                for (const slice of dirty) {
                    for (const listener of [...(this.#subscribers.get(slice) ?? [])]) this.#safe(listener, `a listener of the slice ${slice}`);
                }
                for (const listener of [...this.#changeListeners]) this.#safe(() => listener(dirty), 'a change listener');
                this.#syncWindowEvents();
            }
        } finally {
            this.#flushing = false;
        }
    }

    #safe(fn: () => void, what: string): void {
        try {
            fn();
        } catch (error) {
            this.reportProblem('engine', `${what} threw`, error);
        }
    }

    #host(): DataGridPluginHost {
        return {
            dataMode: () => this.#opts.dataMode,
            engine: () => this,
            initSlice: (slice, value) => {
                this.#slices.set(slice, value);
            },
            invalidateField: (fields) => {
                for (const field of fields) this.#fieldVersions.set(field, (this.#fieldVersions.get(field) ?? 0) + 1);
                this.#dataTypes.clear();
                this.invalidateStages();
            },
            isMac: () => this.#opts.mac,
            patchOrder: (index) => {
                this.#index = index;
                this.#pipelineDirty = false;
                this.#mark('order', false);
            },
            readSlice: (slice) => this.#slices.get(slice),
            report: (event, message) => this.#reportPluginEvent(event, message),
            stateChanged: () => this.#mark('plugins.state' as DataGridSlice, false),
            touch: (slice) => this.#mark(slice, false),
            writeSlice: (slice, value, affectsRows) => {
                if (Object.is(this.#slices.get(slice), value)) return;
                this.#slices.set(slice, value);
                this.#mark(slice, affectsRows);
            }
        };
    }

    /** The slices of the grid and of its plugins hold the state; this reads one by name. For plugins and tests. */
    getSlice<T = unknown>(slice: DataGridSlice): T {
        return this.#slices.get(slice) as T;
    }

    /* ------------------------------------------------------------------------------------------------------------------------------- */
    /* Errors                                                                                                                           */
    /* ------------------------------------------------------------------------------------------------------------------------------- */

    /** Reports a problem of a plugin or of the engine: to `reportError` or the console, once for each message. */
    reportProblem(plugin: string, message: string, error?: unknown): void {
        const text = `DataGrid: ${message}`;
        if (this.#reported.has(`${plugin}|${text}`)) return;
        this.#reported.add(`${plugin}|${text}`);
        if (this.#reportError) this.#reportError(error ?? new Error(message), text);
        else console.error(text, ...(error === undefined ? [] : [error]));
    }

    #reportPluginEvent(event: DataGridPluginErrorEvent, message: string): void {
        const text = message.startsWith('DataGrid') ? message : `DataGrid: ${message}`;
        const key = `plugin|${event.plugin}|${text}`;
        if (!this.#reported.has(key)) {
            this.#reported.add(key);
            if (this.#reportError) this.#reportError(event.error, text);
            else console.error(text, event.error);
        }
        if (!this.#pluginErrors.some((e) => e.plugin === event.plugin && e.message === text)) {
            this.#pluginErrors.push({ message: text, plugin: event.plugin });
            this.events.emit('pluginErrorChange', [...this.#pluginErrors]);
        }
        this.events.emit('pluginError', event);
    }

    getPluginErrors(): ReadonlyArray<DataGridPluginError> {
        return this.#pluginErrors;
    }

    getStageErrors(): ReadonlyArray<DataGridStageError> {
        return [...this.#stageErrors.values()];
    }

    /* ------------------------------------------------------------------------------------------------------------------------------- */
    /* Plugins                                                                                                                          */
    /* ------------------------------------------------------------------------------------------------------------------------------- */

    use<N extends keyof DataGridPluginMap>(name: N): DataGridPluginMap[N] | undefined;
    use<P extends { readonly name: string; readonly pluginApiVersion: number }>(plugin: P): DataGridPluginApi<P> | undefined;
    use(target: string | { readonly name: string }): unknown {
        return this.#registry.use(target);
    }

    /** Whether a plugin is installed. */
    hasPlugin(name: string): boolean {
        return this.#registry.has(name);
    }

    /** The names of the installed plugins, the built in ones first. */
    getPluginNames(): string[] {
        return this.#registry.names();
    }

    /** The scratch object of the plugin of a name, which its stages and its API share. Undefined while the plugin is not installed. */
    getPluginCache(name: string): Record<string, unknown> | undefined {
        for (const place of DATA_GRID_PLUGIN_STAGES) {
            for (const stage of this.#registry.stages(place)) if (stage.plugin === name) return stage.cache;
        }
        return undefined;
    }

    /**
     * Tells the engine the list of plugins the root was given. The plugins are read once, when the grid is created: a different list after
     * that logs DataGrid error 129 and changes nothing. Returns whether the list is the one the grid was made with.
     */
    setPlugins(entries: readonly DataGridPluginEntry[] | undefined): boolean {
        const names = pluginNames(entries ?? []);
        if (names.length === this.#requestedNames.length && names.every((name, i) => name === this.#requestedNames[i])) return true;
        this.reportProblem(
            'plugins',
            dataGridError(
                129,
                `the plugins of a grid cannot change after it was created. The grid keeps [${this.#requestedNames.join(', ')}] and ignores [${names.join(', ')}]. Keep the list in a field, or make a new grid with @if or @for and a track expression that changes with the list.`
            ).replace(/^DataGrid: /, '')
        );
        return false;
    }

    hasCommand(id: string): boolean {
        return this.#registry.hasCommand(id);
    }

    /** The commands the installed plugins registered, for a palette or a model. */
    listCommands(): ReturnType<DataGridPluginRegistry['listCommands']> {
        return this.#registry.listCommands();
    }

    /** Runs a command a plugin registered. The second argument is the arguments by name, or a command context. */
    executeCommand(id: string, context?: DataGridCommandContext | Readonly<Record<string, unknown>>): boolean {
        const isContext = context !== undefined && ('args' in context || 'cell' in context || 'originalEvent' in context);
        const ctx: DataGridCommandContext = isContext ? (context as DataGridCommandContext) : context ? { args: context as Readonly<Record<string, unknown>> } : {};
        return this.#registry.runCommand(id, { cell: this.getActiveCell(), ...ctx });
    }

    /** Runs a command and returns what it returned. With `rethrow` an error of the command reaches the caller. */
    invokeCommand(id: string, context?: DataGridCommandContext | Readonly<Record<string, unknown>>, rethrow = false): { ran: boolean; result?: unknown } {
        const isContext = context !== undefined && ('args' in context || 'cell' in context || 'originalEvent' in context);
        const ctx: DataGridCommandContext = isContext ? (context as DataGridCommandContext) : context ? { args: context as Readonly<Record<string, unknown>> } : {};
        return this.#registry.invokeCommand(id, { cell: this.getActiveCell(), ...ctx }, rethrow);
    }

    /** Adds hooks around every command run (`commandsPlugin`). Returns the function that removes them. */
    addCommandHook(hook: DataGridCommandHook): () => void {
        return this.#registry.addCommandHook(hook);
    }

    /** Logs a missing plugin once, naming the line to add. */
    warnMissingPlugin(plugin: string, factory: string, feature: string): void {
        this.#registry.warnMissing(plugin, factory, feature);
    }

    /** What the plugins keep in the `plugins` section of the state. */
    getPluginState(): Record<string, unknown> {
        return this.#registry.savePluginState();
    }

    /* ------------------------------------------------------------------------------------------------------------------------------- */
    /* Settings                                                                                                                         */
    /* ------------------------------------------------------------------------------------------------------------------------------- */

    /** Changes the locale, the time zone or the null order and runs the pipeline again. */
    configure(settings: DataGridSettings): void {
        this.batch(() => {
            if ('locale' in settings) {
                this.#locale = settings.locale ?? undefined;
                this.#collation = createCollation(this.#locale);
            }
            if ('timeZone' in settings) this.#timeZone = settings.timeZone;
            if ('booleanText' in settings) this.#booleanText = settings.booleanText ?? null;
            if (settings.nullOrder) this.#nullOrder = settings.nullOrder;
            this.#formatter.reset();
            this.#formatterVersion++;
            this.#dataTypes.clear();
            this.invalidateStages();
        });
    }

    getLocale(): string | undefined {
        return this.#locale;
    }

    getCollation() {
        return this.#collation;
    }

    getFormatterVersion(): number {
        return this.#formatterVersion;
    }

    /** The texts of the grid: the English defaults with the `localeText` of the application on top. */
    localeText(): DataGridLocaleText {
        return this.#localeText;
    }

    /** Replaces single texts of the announcements and the empty state. */
    setLocaleText(text: Partial<DataGridLocaleText> | undefined): void {
        this.#localeText = mergeLocaleText(defaultDataGridLocaleText, text);
        this.#formatterVersion++;
    }

    /**
     * Applies the options the root's inputs carry. Only the options that are present change. The data, the columns and the state models
     * (`sort`, `filters`, `selection`, the page...) go through the same paths as the methods of the engine, so a plugin that wraps them sees them.
     */
    setOptions(options: Partial<DataGridEngineOptions>): void {
        this.batch(() => {
            const o = this.#opts;
            if (options.plugins !== undefined) this.setPlugins(options.plugins);
            if ('localeText' in options) this.setLocaleText(options.localeText);
            if ('locale' in options || 'timeZone' in options || 'nullOrder' in options) {
                this.configure({
                    ...('locale' in options ? { locale: options.locale ?? null } : {}),
                    ...('timeZone' in options ? { timeZone: options.timeZone } : {}),
                    ...('nullOrder' in options ? { nullOrder: options.nullOrder } : {})
                });
            }
            if (options.dataMode !== undefined) o.dataMode = options.dataMode;
            if (options.sortMode !== undefined && options.sortMode !== o.sortMode) {
                o.sortMode = options.sortMode;
                if (options.sortMode === 'single' && this.getSort().length > 1) this.setSort(this.getSort().slice(0, 1));
            }
            if (options.removableSort !== undefined) o.removableSort = options.removableSort;
            if (options.selectionMode !== undefined) o.selectionMode = options.selectionMode;
            if (options.selectionUnit !== undefined) o.selectionUnit = options.selectionUnit;
            if (options.metaKeySelection !== undefined) o.metaKeySelection = options.metaKeySelection;
            if (options.selectionPageOnly !== undefined) o.selectionPageOnly = options.selectionPageOnly;
            if ('rowSelectable' in options) {
                o.rowSelectable = options.rowSelectable;
                this.use('selection')?.setRowSelectable(options.rowSelectable as never);
            }
            if ('groupRowsBy' in options && options.groupRowsBy !== undefined) o.groupRowsBy = options.groupRowsBy;
            if ('groupCountField' in options) o.groupCountField = options.groupCountField;
            if (options.reorderableRows !== undefined) o.reorderableRows = options.reorderableRows;
            if (options.stickyGroupRows !== undefined) o.stickyGroupRows = options.stickyGroupRows;
            if (options.rtl !== undefined) o.rtl = options.rtl;
            if (options.ssr !== undefined) o.ssr = options.ssr;
            if (options.tabNavigation !== undefined) o.tabNavigation = options.tabNavigation;
            if (options.headerRows !== undefined) o.headerRows = Math.max(1, options.headerRows);
            if (options.fillWidth !== undefined) {
                o.fillWidth = options.fillWidth;
                this.#layoutWidths = null;
            }
            if (options.columnResizeMode !== undefined && options.columnResizeMode !== o.columnResizeMode) {
                o.columnResizeMode = options.columnResizeMode;
                this.#layoutWidths = null;
            }
            if (options.mac !== undefined) o.mac = options.mac;
            if ('globalFilterFields' in options) {
                o.globalFilterFields = options.globalFilterFields;
                this.invalidateStages();
            }
            if ('rowHeight' in options || 'estimatedRowHeight' in options || 'headerRowHeight' in options) {
                if ('rowHeight' in options) o.rowHeight = options.rowHeight;
                if ('estimatedRowHeight' in options) o.estimatedRowHeight = options.estimatedRowHeight;
                if ('headerRowHeight' in options) o.headerRowHeight = options.headerRowHeight;
                this.resetRowHeights();
            }
            if (options.overscan !== undefined) o.overscan = options.overscan;
            if (options.overscanColumns !== undefined) o.overscanColumns = options.overscanColumns;
            if (options.maxScrollHeight !== undefined) o.maxScrollHeight = options.maxScrollHeight;
            if (options.density !== undefined) this.setDensity(options.density, false);
            if ('columns' in options) this.setColumns(options.columns ?? null);
            if ('treeMode' in options) forwardStructureOptions(this, { treeMode: options.treeMode });
            if ('data' in options || 'dataKey' in options) {
                const data = ('data' in options ? (options.data ?? []) : this.#data) as readonly unknown[];
                this.#applyData(data, 'dataKey' in options ? options.dataKey : this.#dataKey, false, 'dataKey' in options);
            }
            if (options.sort !== undefined) this.setSort(options.sort);
            if (options.filters !== undefined) this.setFilters(options.filters);
            if ('filterQuery' in options) this.use('filter')?.setFilterQuery(options.filterQuery ?? null);
            if ('globalFilter' in options) this.setGlobalFilter(options.globalFilter ?? '');
            if (options.selection !== undefined) this.setSelection(options.selection);
            this.#applyPaginationOptions(options);
            if ('frozenValue' in options || 'frozenBottomValue' in options) this.#applyFrozenOptions(options);
            forwardPluginOptions(this, options);
        });
    }

    #applyPaginationOptions(options: Partial<DataGridEngineOptions>): void {
        if (options.paginator === undefined && options.page === undefined && options.rows === undefined) return;
        const api = this.use('pagination');
        if (!api) {
            if (options.paginator) this.warnMissingPlugin('pagination', 'paginationPlugin', 'the paginator input');
            return;
        }
        api.configure({
            ...(options.paginator !== undefined ? { paginator: options.paginator } : {}),
            ...(options.page !== undefined ? { page: options.page } : {}),
            ...(options.rows !== undefined ? { rows: options.rows } : {})
        });
    }

    #applyFrozenOptions(options: Partial<DataGridEngineOptions>): void {
        const api = this.use('frozen');
        if (!api) {
            if ((options.frozenValue?.length ?? 0) > 0 || (options.frozenBottomValue?.length ?? 0) > 0) this.warnMissingPlugin('frozen', 'frozenPlugin', 'frozenValue and frozenBottomValue');
            return;
        }
        const keyOf = (row: unknown): DataGridKey | undefined => {
            const key = typeof this.#dataKey === 'function' ? (this.#dataKey as (r: unknown) => DataGridKey)(row) : this.#dataKey === undefined ? undefined : (readPath(row, this.#dataKey) as DataGridKey);
            return key;
        };
        if (options.frozenValue !== undefined) api.setFrozen(options.frozenValue.map(keyOf).filter((k): k is DataGridKey => k !== undefined));
        if (options.frozenBottomValue !== undefined) api.setFrozenBottom(options.frozenBottomValue.map(keyOf).filter((k): k is DataGridKey => k !== undefined));
    }

    #applyInitialState(options: DataGridEngineOptions): void {
        this.events.mute(() => {
            this.setOptions({
                ...(options.sort ? { sort: options.sort } : {}),
                ...(options.filters ? { filters: options.filters } : {}),
                ...(options.filterQuery !== undefined ? { filterQuery: options.filterQuery } : {}),
                ...(options.globalFilter ? { globalFilter: options.globalFilter } : {}),
                ...(options.selection ? { selection: options.selection } : {}),
                ...(options.paginator !== undefined ? { paginator: options.paginator } : {}),
                ...(options.page !== undefined ? { page: options.page } : {}),
                ...(options.rows !== undefined ? { rows: options.rows } : {}),
                ...(options.frozenValue ? { frozenValue: options.frozenValue } : {}),
                ...(options.frozenBottomValue ? { frozenBottomValue: options.frozenBottomValue } : {})
            });
        });
    }

    /* ------------------------------------------------------------------------------------------------------------------------------- */
    /* Data                                                                                                                             */
    /* ------------------------------------------------------------------------------------------------------------------------------- */

    setData(data: readonly unknown[] | ColumnarSource | null, dataKey?: DataGridDataKey, reread = false): void {
        data = data as readonly unknown[] | null;
        this.batch(() => this.#applyData(data ?? [], dataKey ?? this.#dataKey, reread, dataKey !== undefined));
    }

    /** Reads `data` again in full. */
    refresh(): void {
        this.batch(() => this.#applyData(this.#data, this.#dataKey, true, false));
    }

    #makeColumnarStore(source: ColumnarSource): DataGridRowStore {
        const store = new DataGridColumnarStore(source, this.#dataKey);
        store.follow((fields) => this.#columnarChanged(fields));
        return store;
    }

    /** The vectors of a columnar source changed: the fields are read again, once for the changes of one tick. */
    #columnarChanged(fields: readonly string[]): void {
        this.batch(() => {
            this.invalidateFields(fields);
            this.#mark('data', true);
        });
    }

    /** Tells the engine the values of some fields changed without a write to the data. */
    invalidateFields(fields: readonly string[]): void {
        for (const field of fields) this.#fieldVersions.set(field, (this.#fieldVersions.get(field) ?? 0) + 1);
        this.#dataTypes.clear();
        this.invalidateStages();
    }

    /**
     * Puts a row store of a plugin (server blocks, the live data copy) in place of the rows of `data`. While a plugin holds the store, `data`
     * does not replace it. Pass `null` to give the rows back to `data`.
     */
    useRowStore(store: DataGridRowStore | null): void {
        this.batch(() => {
            const old = this.#source;
            if (old instanceof DataGridColumnarStore) old.release();
            this.#externalStore = store;
            if (store === null) {
                this.#applyData(this.#data, this.#dataKey, true, false);
                return;
            }
            this.#source = store;
            this.#columnarData = false;
            this.#identity = identityRowIndex(store.rowCount);
            this.#dataVersion++;
            this.#rowsVersion++;
            this.#rowState++;
            this.#deltas = [];
            this.#dataTypes.clear();
            this.#fieldVersions.clear();
            this.#heightCache.clear();
            this.#viewPositions = null;
            this.#layoutCache = null;
            this.#registry.clearCaches();
            this.#mark('data', true);
            this.events.emit('dataReplaced', 'reset');
        });
    }

    /** Tells the engine the rows of the row store of a plugin changed (`countChanged`: the number of rows did, so the order is made again). */
    rowStoreChanged(countChanged: boolean, fields?: readonly string[]): void {
        if (this.#destroyed) return;
        this.batch(() => {
            this.#dataVersion++;
            this.#rowState++;
            this.#deltas = [];
            if (countChanged) {
                this.#identity = identityRowIndex(this.#source.rowCount);
                this.#rowsVersion++;
                this.#viewPositions = null;
                this.#layoutCache = null;
                this.#mark('data', true);
            } else {
                if (fields) for (const field of fields) this.#fieldVersions.set(field, (this.#fieldVersions.get(field) ?? 0) + 1);
                this.#mark('data', false);
            }
        });
    }

    /** The row store a plugin put in place, or null while `data` holds the rows. */
    getExternalStore(): DataGridRowStore | null {
        return this.#externalStore;
    }

    /** Whether the row at a view index waits for its rows (a block that has not arrived, or a placeholder of a lazy node). */
    isRowLoading(viewIndex: number): boolean {
        const id = this.getRowId(viewIndex);
        if (id < 0) return false;
        if (!isDataRowId(id)) return rowIdKind(id) === ROW_ID_LOADING;
        return this.#source.isLoaded ? !this.#source.isLoaded(id) : false;
    }

    /* ------------------------------------------------------------------------------------------------------------------------------- */
    /* Transactions and the data plugins                                                                                                */
    /* ------------------------------------------------------------------------------------------------------------------------------- */

    /**
     * Applies rows the application added, replaced and removed. A server or infinite grid hands them to `serverPlugin()`, a client grid to
     * `liveDataPlugin()`. Throws an error that names the missing plugin (the root answers a skipped result instead).
     */
    applyTransaction(transaction: DataGridTransaction<any>): DataGridTransactionResult {
        if (this.#opts.dataMode !== 'client') {
            const server = this.use('server');
            if (!server) throw new Error('DataGrid: applyTransaction needs serverPlugin() in the plugins of a grid with dataMode="server" or "infinite".');
            return server.replace(null, this.getDataKey(), [transaction]);
        }
        const live = this.use('live');
        if (!live) throw new Error('DataGrid: applyTransaction needs liveDataPlugin() in the plugins of the grid.');
        return live.applyTransaction(transaction);
    }

    /** Queues a transaction and applies it on the next frame with the others queued. */
    applyTransactionAsync(transaction: DataGridTransaction<any>): Promise<DataGridTransactionResult> {
        if (this.#opts.dataMode !== 'client') return Promise.resolve(this.applyTransaction(transaction));
        const live = this.use('live');
        if (!live) return Promise.reject(new Error('DataGrid: applyTransactionAsync needs liveDataPlugin() in the plugins of the grid.'));
        return live.applyTransactionAsync(transaction);
    }

    /** Applies the queued transactions now, null when none is queued or the live data plugin is missing or paused. */
    flushTransactions(): DataGridTransactionResult | null {
        return this.use('live')?.flushTransactions() ?? null;
    }

    /** Places the rows a live sort hold left behind. */
    releaseLiveSort(): void {
        this.use('live')?.releaseLiveSort();
    }

    /** Asks again for the blocks of the window that failed. */
    retryRequests(): void {
        this.use('server')?.retryRequests();
    }

    /** Whether a row with this key was in the data and left it (a removal or a new array); the last 2,000 keys are remembered. */
    wasRemoved(key: DataGridKey): boolean {
        return this.#removedKeys.has(normalizeKey(key));
    }

    #noteRemoval(removed: ReadonlySet<DataGridKey>, added: ReadonlySet<DataGridKey>): void {
        for (const key of added) this.#removedKeys.delete(key);
        for (const key of removed) {
            this.#removedKeys.add(key);
            if (this.#removedKeys.size > 2000) this.#removedKeys.delete(this.#removedKeys.values().next().value as DataGridKey);
        }
    }

    /** Whether the row of a view index has arrived (always true for rows held in the browser). */
    isRowLoaded(viewIndex: number): boolean {
        return !this.isRowLoading(viewIndex);
    }

    /** Whether more rows may exist than the grid knows of: `aria-rowcount` is -1 then. */
    hasMoreRows(): boolean {
        return this.use('server')?.hasMoreRows() ?? false;
    }

    /** Drops the loaded rows of a server grid and asks again. */
    reloadRows(): void {
        this.use('server')?.reloadRows();
    }

    /** The size and scroll position the grid was told (`setViewport`). */
    getViewport(): Readonly<DataGridViewportInput> {
        return this.#viewport;
    }

    /** Where the in place changes of rows stand: a stage that cached its result at one value may patch it with the delta that follows. */
    getRowState(): number {
        return this.#rowState;
    }

    /** Rows a live sort hold keeps out of their place. */
    getLivePending(): number {
        return this.#liveHold?.pending() ?? 0;
    }

    /** Puts (or removes, with null) the hooks `dataGridWorker()` gives the sort and filter steps. */
    setComputeHooks(hooks: DataGridComputeHooks | null): void {
        this.#compute = hooks;
    }

    /** Puts (or removes, with null) the hold `liveDataPlugin()` keeps on the sort. */
    setLiveHold(hold: DataGridLiveHold | null): void {
        this.#liveHold = hold;
    }

    /**
     * Changes rows in place, for `liveDataPlugin()`: first the `update`s (slot and the new row object), then the slots in `remove`, then the rows
     * in `append`. Only rows held in an array can change. Updates and appends are handed to the sort and filter steps as a delta, so they patch
     * the order they kept instead of making it again; a removal moves the rows after it, so the steps start again.
     * Returns the slots the appended rows got.
     */
    patchRows(patch: { readonly update?: ReadonlyArray<readonly [number, unknown]>; readonly remove?: ReadonlySet<number>; readonly append?: readonly unknown[]; readonly fields?: ReadonlySet<string> }): { readonly appended: number[] } {
        const store = this.#source;
        if (!(store instanceof DataGridRowSource)) throw new Error('DataGrid: only rows held in an array take a transaction; a columnar source takes column updates and a server grid takes them from the server.');
        const appended: number[] = [];
        this.batch(() => {
            const removing = patch.remove && patch.remove.size > 0 ? patch.remove : null;
            const changed = new Set<number>();
            const added = new Set<DataGridKey>();
            const gone = new Set<DataGridKey>();
            for (const [slot, row] of patch.update ?? []) {
                store.replaceItem(slot, row);
                changed.add(slot);
                this.#heightCache.delete(store.getKey(slot));
            }
            if (removing) {
                for (const slot of removing) gone.add(normalizeKey(store.getKey(slot)));
                store.removeSlots(removing);
            }
            const before = store.rowCount;
            if (patch.append && patch.append.length > 0) {
                store.append(patch.append);
                for (let slot = before; slot < store.rowCount; slot++) {
                    appended.push(slot);
                    changed.add(slot);
                    added.add(normalizeKey(store.getKey(slot)));
                }
            }
            const from = this.#rowState++;
            if (removing) {
                this.#deltas = [];
                this.#dataVersion++;
                this.#rowsVersion++;
                this.#fieldVersions.clear();
                this.#heightCache.clear();
                this.#registry.clearCaches();
            } else {
                const fields = new Set(patch.fields ?? []);
                this.#dataVersion++;
                for (const field of fields) this.#fieldVersions.set(field, (this.#fieldVersions.get(field) ?? 0) + 1);
                this.#pushDelta({ fields, from, slots: Uint32Array.from([...changed].sort((a, b) => a - b)), to: this.#rowState });
                if (appended.length > 0) this.#rowsVersion++;
            }
            this.#dataTypes.clear();
            if (appended.length > 0 || removing) this.#identity = identityRowIndex(store.rowCount);
            this.#viewPositions = null;
            this.#layoutCache = null;
            this.#groupPositions = null;
            this.#mark('data', true);
            // Rows that left and joined by key: the selection and the edits follow them.
            const addedKeys = new Set<DataGridKey>([...added].filter((key) => !gone.has(key)));
            const removedKeys = new Set<DataGridKey>([...gone].filter((key) => !added.has(key)));
            this.#noteRemoval(removedKeys, addedKeys);
            for (const listener of [...this.#rowsListeners]) listener({ added: addedKeys, removed: removedKeys });
            for (const listener of [...this.#replacedListeners]) listener('followed');
            this.events.emit('dataReplaced', 'followed');
        });
        return { appended };
    }

    #pushDelta(delta: DataGridRowDelta): void {
        this.#deltas.push(delta);
        if (this.#deltas.length > 32) this.#deltas.shift();
    }

    /** The rows changed in place since `rowState` was `from`, every step after it merged; undefined when a step in between is not known row by row. */
    #deltaSince(from: number): DataGridRowDelta | undefined {
        if (from === this.#rowState) return undefined;
        const start = this.#deltas.findIndex((delta) => delta.from === from);
        if (start < 0) return undefined;
        const fields = new Set<string>();
        const slots = new Set<number>();
        let release = false;
        let to = from;
        for (let i = start; i < this.#deltas.length; i++) {
            const delta = this.#deltas[i] as DataGridRowDelta;
            if (delta.from !== to) return undefined;
            for (const field of delta.fields) fields.add(field);
            for (const slot of delta.slots) slots.add(slot);
            if (delta.release) release = true;
            to = delta.to;
        }
        if (to !== this.#rowState) return undefined;
        return { fields, from, ...(release ? { release } : {}), slots: Uint32Array.from([...slots].sort((a, b) => a - b)), to };
    }

    /** Makes the sort and filter steps place these source rows again, as if their values had just changed (the end of a live sort hold). */
    redoSlots(slots: readonly number[], fields: ReadonlySet<string>): void {
        if (slots.length === 0) return;
        const from = this.#rowState++;
        this.#pushDelta({ fields: new Set(fields), from, release: true, slots: Uint32Array.from([...new Set(slots)].sort((a, b) => a - b)), to: this.#rowState });
        for (const field of fields) this.#fieldVersions.set(field, (this.#fieldVersions.get(field) ?? 0) + 1);
        this.invalidateStages();
    }

    /** Builds the key index while the browser is idle (`prepareKeys`), now and after every replacement of the data. */
    setPrepareKeys(on: boolean): void {
        this.#prepareKeys = on;
        if (on) this.#scheduleKeyIndex();
    }

    #scheduleKeyIndex(): void {
        if (!this.#prepareKeys || this.#keyIndexPending) return;
        this.#keyIndexPending = true;
        const run = (): void => {
            this.#keyIndexPending = false;
            if (this.#destroyed || !this.#prepareKeys) return;
            const store = this.#source;
            if (store instanceof DataGridColumnarStore) store.prepareKeys();
            else store.isKeyShared(-1);
        };
        const idle = (globalThis as { requestIdleCallback?: (cb: () => void) => unknown }).requestIdleCallback;
        if (typeof idle === 'function') idle(run);
        else setTimeout(run, 0);
    }

    /** Whether the rows come from a columnar source. */
    isColumnar(): boolean {
        return this.#columnarData;
    }

    #makeSource(items: readonly unknown[]): DataGridRowStore {
        return new DataGridRowSource({ dataKey: this.#dataKey, items, read: (slot, field) => this.getValueOfRow(slot, field) });
    }

    #applyData(data: readonly unknown[], dataKey: DataGridDataKey | undefined, reread: boolean, keyChanged: boolean): void {
        const keyDiffers = keyChanged && dataKey !== this.#dataKey;
        if (this.#externalStore) {
            // The plugin holds the rows; what `data` says waits for the day it gives them back.
            this.#dataKey = dataKey;
            this.#data = data;
            return;
        }
        if (data === this.#data && !reread && !keyDiffers && this.#dataVersion > 0) return;
        const columnar = isColumnarSource(data);
        const prepared = columnar ? (data as unknown as readonly unknown[]) : this.#registry.prepareData(data);
        const old = this.#source;
        if (old instanceof DataGridColumnarStore) old.release();
        const oldCount = old.rowCount;
        this.#dataKey = dataKey;
        this.#data = data;
        this.#source = columnar ? this.#makeColumnarStore(data as unknown as ColumnarSource) : this.#makeSource(prepared);
        this.#columnarData = columnar;
        this.#identity = identityRowIndex(this.#source.rowCount);
        this.#dataVersion++;
        this.#rowsVersion++;
        this.#rowState++;
        this.#deltas = [];
        this.#dataTypes.clear();
        this.#fieldVersions.clear();
        this.#heightCache.clear();
        this.#viewPositions = null;
        this.#layoutCache = null;
        this.#registry.clearCaches();
        this.#registry.notifyColumnar(prepared);
        const removed = new Set<DataGridKey>();
        const added = new Set<DataGridKey>();
        if (this.#rowsListeners.size > 0 && (oldCount > 0 || this.#source.rowCount > 0) && this.#source.rowCount + oldCount <= 2_000_000) {
            for (let i = 0; i < oldCount; i++) {
                const key = normalizeKey(old.getKey(i));
                if (this.#source.rowOfKey(key) < 0) removed.add(key);
            }
            for (let i = 0; i < this.#source.rowCount; i++) {
                const key = normalizeKey(this.#source.getKey(i));
                if (old.rowOfKey(key) < 0) added.add(key);
            }
        }
        const kind: DataGridDataReplacement = oldCount > 0 && removed.size < oldCount ? 'followed' : 'reset';
        this.#mark('data', true);
        this.#scheduleKeyIndex();
        this.#noteRemoval(removed, added);
        for (const listener of [...this.#rowsListeners]) listener({ added, removed });
        for (const listener of [...this.#replacedListeners]) listener(kind);
        this.events.emit('dataReplaced', kind);
    }

    getDataKey(): DataGridDataKey {
        return (this.#dataKey ?? '') as DataGridDataKey;
    }

    getDataMode(): DataGridDataMode {
        return this.#opts.dataMode;
    }

    getDataVersion(): number {
        return this.#dataVersion;
    }

    getRowSetVersion(): number {
        return this.#rowsVersion;
    }

    getFieldVersion(field: string): number {
        return this.#dataVersion * 1000 + (this.#fieldVersions.get(field) ?? 0);
    }

    getSource(): DataGridRowReader {
        return this.#source;
    }

    getSourceRows(): RowIndex {
        return this.#identity;
    }

    isKeyShared(key: DataGridKey): boolean {
        return this.#source.isKeyShared(key);
    }

    rowOfKey(key: DataGridKey): number {
        return this.#source.rowOfKey(key);
    }

    getItemOfRow(row: number): unknown {
        return this.#source.getItem(row);
    }

    getItemOfKey(key: DataGridKey): unknown {
        const row = this.#source.rowOfKey(key);
        return row < 0 ? undefined : this.#source.getItem(row);
    }

    /** The row object with `key` in the data, or undefined. */
    getRowData(key: DataGridKey): unknown {
        return this.getItemOfKey(key);
    }

    getValueOfRow(row: number, field: string): unknown {
        const def = this.columns.def(field);
        const store = this.#source;
        if (store.hasColumn !== undefined && !def?.valueGetter && store.hasColumn(field)) return (store.readColumn as (row: number, field: string) => unknown)(row, field);
        const item = store.getItem(row);
        if (def?.valueGetter) {
            try {
                return (def.valueGetter as (row: unknown) => unknown)(item);
            } catch (error) {
                this.reportProblem('valueGetter', `the valueGetter of "${field}" threw, so its cells read as empty`, error);
                return undefined;
            }
        }
        return readPath(item, field);
    }

    getValueOfKey(key: DataGridKey, field: string): unknown {
        const row = this.#source.rowOfKey(key);
        return row < 0 ? undefined : this.getValueOfRow(row, field);
    }

    getFormattedOfRow(row: number, field: string): string {
        const value = this.getValueOfRow(row, field);
        return this.#formatter.format(this.columns.def(field), value, this.getDataType(field), 'cell', this.#source.getItem(row));
    }

    /** The text of a value that is not a cell, such as a filter option, a group key or a total. */
    formatValue(field: string, value: unknown, kind: 'label' | 'aggregate' = 'label'): string {
        return this.#formatter.format(this.columns.def(field), value, this.getDataType(field), kind);
    }

    /** The definition a field is registered with, or undefined. */
    getColumnDef(field: string): DataGridColumnDef | undefined {
        return this.columns.def(field);
    }

    /** The data type of a column: the one its definition names, or the one of its first value. */
    getDataType(field: string): DataGridDataType {
        const declared = this.columns.def(field)?.dataType;
        if (declared) return declared;
        let type = this.#dataTypes.get(field);
        if (type) return type;
        const vector = this.#source.vector?.(field);
        if (vector) {
            type = vectorDataType(vector);
            this.#dataTypes.set(field, type);
            return type;
        }
        type = 'string';
        const n = Math.min(this.#source.rowCount, 200);
        for (let i = 0; i < n; i++) {
            const value = this.getValueOfRow(i, field);
            if (value !== null && value !== undefined && value !== '') {
                type = inferDataType(value);
                break;
            }
        }
        this.#dataTypes.set(field, type);
        return type;
    }

    /** The title of a column as its header shows it: its `header`, or the field. */
    titleOf(field: string): string {
        return this.columns.def(field)?.header ?? field;
    }

    /* ------------------------------------------------------------------------------------------------------------------------------- */
    /* The row pipeline                                                                                                                 */
    /* ------------------------------------------------------------------------------------------------------------------------------- */

    /** The view: the rows after the filter, sort, group, page and the frozen rows, in order. Runs the pipeline when something changed. */
    getRowIndex(): RowIndex {
        if (this.#columnarData && !this.#running) {
            const changed = (this.#source as DataGridColumnarStore).sync();
            if (changed.length > 0) {
                this.invalidateFields(changed);
                this.#mark('data', true);
            }
        }
        if (this.#index && !this.#pipelineDirty) return this.#index;
        if (this.#running) return this.#index ?? this.#identity;
        this.#running = true;
        try {
            let index = this.#identity;
            const errors = new Map<string, DataGridStageError>();
            for (const place of DATA_GRID_PLUGIN_STAGES) {
                for (const stage of this.#registry.stages(place)) {
                    const errorKey = `${stage.plugin}|${place}`;
                    try {
                        const result = stage.run(this.createProcessContext(index, stage.cache));
                        if (!isRowIndex(result)) throw new Error('the step returned something that is not a row index');
                        index = result;
                    } catch (error) {
                        const message = error instanceof Error ? error.message : String(error);
                        errors.set(errorKey, { message, plugin: stage.plugin, stage: place });
                        if (!this.#stageErrors.has(errorKey)) {
                            this.reportProblem(stage.plugin, `the ${place} step of the plugin ${stage.plugin} failed: ${message}`, error);
                            this.events.emit('pluginError', { error, plugin: stage.plugin, stage: place });
                        }
                        // Rows that were not filtered must not look filtered: a failed filter step leaves no rows.
                        if (place === 'filter') index = createRowIndex(new Uint32Array(0), 0);
                    }
                }
            }
            const changed = errors.size !== this.#stageErrors.size || [...errors.keys()].some((key) => !this.#stageErrors.has(key));
            this.#stageErrors.clear();
            for (const [key, value] of errors) this.#stageErrors.set(key, value);
            this.#index = index;
            this.#pipelineDirty = false;
            this.#viewPositions = null;
            if (changed) this.events.emit('stageErrorChange', [...errors.values()]);
        } finally {
            this.#running = false;
        }
        return this.#index as RowIndex;
    }

    /** The context a stage receives, for a plugin that runs the same rules outside the pipeline. */
    createProcessContext(input: RowIndex, cache: Record<string, unknown> = {}): DataGridProcessContext {
        const sort = this.getSort().filter((item) => !this.#registry.derives(item.field));
        return {
            cache,
            collation: this.#collation,
            columns: this.columns,
            dataKey: this.getDataKey(),
            dataMode: this.#opts.dataMode,
            dataVersion: this.#dataVersion,
            derives: (field) => this.#registry.derives(field),
            fieldVersion: (field) => this.getFieldVersion(field),
            filters: this.getFilters(),
            formatted: (row, field) => this.getFormattedOfRow(row, field),
            getSlice: <T>(slice: DataGridSlice) => this.#slices.get(slice) as T,
            identity: this.#identity,
            input,
            locale: this.#locale,
            nullOrder: this.#nullOrder,
            rowIndex: (order, length, extras) => createRowIndex(order, length, extras),
            rowOfKey: (key) => this.#source.rowOfKey(key),
            rowState: this.#rowState,
            deltaSince: (from) => this.#deltaSince(from),
            ...(this.#liveHold ? { liveHold: this.#liveHold } : {}),
            ...(this.#compute ? { compute: this.#compute } : {}),
            rowsVersion: this.#rowsVersion,
            sort,
            source: this.#source,
            timeZone: this.#timeZone
        };
    }

    /** View rows: the rows of the page and the pinned rows, with the group headers, footers, detail panels and placeholders among them. */
    getRowCount(): number {
        return this.getRowIndex().length;
    }

    /** The view before the page is cut: the rows the pagination plugin cuts pages from, or the view itself while no paginator shows. */
    getUnpagedRowIndex(): RowIndex {
        return this.use('pagination')?.getUnpagedRows() ?? this.getRowIndex();
    }

    /** Data rows in the view across every page, whether or not their group is expanded. */
    getDataRowCount(): number {
        const rows = this.getUnpagedRowIndex();
        if (rows.structure) return rows.structure.dataRowCount;
        if (!rows.depths) return rows.length;
        let count = 0;
        for (let i = 0; i < rows.length; i++) if (isDataRowId(rows.order[i] as number)) count++;
        return count;
    }

    getRowKind(viewIndex: number): DataGridRowKind {
        const index = this.getRowIndex();
        return viewIndex >= 0 && viewIndex < index.length ? rowKindOfId(index.order[viewIndex] as number) : 'data';
    }

    /** The id the row index holds for a view row: the source row of a data row, else an id made by `makeRowId`. */
    getRowId(viewIndex: number): number {
        const index = this.getRowIndex();
        return viewIndex >= 0 && viewIndex < index.length ? (index.order[viewIndex] as number) : -1;
    }

    /** The source row of a data row, -1 for the rows a plugin adds. */
    getSourceRow(viewIndex: number): number {
        const id = this.getRowId(viewIndex);
        return id >= 0 && isDataRowId(id) ? id : -1;
    }

    /**
     * The key of a view row. A group header answers its group key and a group footer that key and a footer mark; a detail panel answers `\u0001detail:` and the key of
     * its row, a loading row `\u0001loading:` and the key of its row, so every row of the view has a key of its own. `getOwnerKey` gives
     * the key of the row a panel or a placeholder belongs to.
     */
    getKey(viewIndex: number): DataGridKey {
        const id = this.getRowId(viewIndex);
        if (id < 0) return this.#source.getKey(-1);
        if (isDataRowId(id)) return this.#source.getKey(id);
        const kind = rowIdKind(id);
        if (kind === ROW_ID_GROUP || kind === ROW_ID_FOOTER) {
            const key = this.getRowIndex().structure?.groupKey(rowIdPayload(id)) ?? '';
            return kind === ROW_ID_FOOTER ? `${String(key)}\u0001footer` : key;
        }
        return `\u0001${kind === ROW_ID_DETAIL ? 'detail' : 'loading'}:${String(this.#source.getKey(rowIdPayload(id)))}`;
    }

    /** The key of the row a detail panel or a loading row belongs to; for any other row its own key. */
    getOwnerKey(viewIndex: number): DataGridKey {
        const id = this.getRowId(viewIndex);
        const kind = id < 0 ? 0 : rowIdKind(id);
        return kind === ROW_ID_DETAIL || kind === ROW_ID_LOADING ? this.#source.getKey(rowIdPayload(id)) : this.getKey(viewIndex);
    }

    /** The row object of a view row; a detail panel and a loading row answer the object of their row, a group row none. */
    getItem(viewIndex: number): unknown {
        const id = this.getRowId(viewIndex);
        if (id < 0) return undefined;
        const kind = rowIdKind(id);
        if (kind === ROW_ID_GROUP || kind === ROW_ID_FOOTER) return undefined;
        return this.#source.getItem(kind === 0 ? id : rowIdPayload(id));
    }

    /** The value of a cell. A group row answers the aggregate of the field, or its value in the field it groups by. */
    getValue(viewIndex: number, field: string): unknown {
        const id = this.getRowId(viewIndex);
        if (id < 0) return undefined;
        if (isDataRowId(id)) return this.getValueOfRow(id, field);
        const kind = rowIdKind(id);
        if (kind === ROW_ID_GROUP || kind === ROW_ID_FOOTER) {
            const aggregate = this.getRowIndex().structure?.aggregateAt(viewIndex, field);
            if (aggregate !== undefined) return aggregate;
            const info = this.groupInfo(viewIndex);
            return info && info.field === field ? info.value : undefined;
        }
        return undefined;
    }

    getFormatted(viewIndex: number, field: string): string {
        const id = this.getRowId(viewIndex);
        if (id < 0) return '';
        if (isDataRowId(id)) {
            const index = this.getRowIndex();
            const structure = index.structure;
            if (structure?.rollsUp && viewIndex >= (index.pinned ?? 0) && viewIndex < index.length - (index.pinnedBottom ?? 0)) {
                const rolled = structure.aggregateAt(viewIndex, field);
                if (rolled !== undefined) return this.formatValue(field, rolled, 'aggregate');
            }
            return this.getFormattedOfRow(id, field);
        }
        const kind = rowIdKind(id);
        if (kind !== ROW_ID_GROUP && kind !== ROW_ID_FOOTER) return '';
        const value = this.getValue(viewIndex, field);
        if (value === undefined || value === null) return '';
        const info = this.groupInfo(viewIndex) ?? this.use('group')?.describeFooter(viewIndex);
        return this.formatValue(field, value, info && info.field === field && kind === ROW_ID_GROUP ? 'label' : 'aggregate');
    }

    getViewIndexOfRow(row: number): number {
        const index = this.getRowIndex();
        if (row < 0) return -1;
        if (this.#viewPositions?.version !== index.version) {
            const positions = new Int32Array(this.#source.rowCount).fill(-1);
            // A row frozen at the top that is also in the flow (with groups, a tree or detail panels) answers its frozen place.
            for (let i = index.length - 1; i >= 0; i--) {
                const id = index.order[i] as number;
                if (isDataRowId(id)) positions[id] = i;
            }
            this.#viewPositions = { positions, version: index.version };
        }
        return this.#viewPositions.positions[row] ?? -1;
    }

    getViewIndexOfKey(key: DataGridKey): number {
        const row = this.#source.rowOfKey(key);
        if (row >= 0) return this.getViewIndexOfRow(row);
        if (typeof key !== 'string') return -1;
        const index = this.getRowIndex();
        if (!index.structure && !index.depths) return -1;
        if (this.#groupPositions?.version !== index.version) {
            const map = new Map<string, number>();
            const structure = index.structure;
            for (let i = 0; i < index.length; i++) {
                const id = index.order[i] as number;
                const kind = rowIdKind(id);
                if (kind === ROW_ID_GROUP && structure) map.set(String(structure.groupKey(rowIdPayload(id))), i);
                else if (kind === ROW_ID_FOOTER && structure) map.set(`${String(structure.groupKey(rowIdPayload(id)))}\u0001footer`, i);
                else if (kind === ROW_ID_DETAIL) map.set(`\u0001detail:${String(this.#source.getKey(rowIdPayload(id)))}`, i);
                else if (kind === ROW_ID_LOADING) map.set(`\u0001loading:${String(this.#source.getKey(rowIdPayload(id)))}`, i);
            }
            this.#groupPositions = { map, version: index.version };
        }
        return this.#groupPositions.map.get(key) ?? -1;
    }

    /** The place of the row with `key` in the rows the grid shows, or -1. */
    getViewIndex(key: DataGridKey): number {
        return this.getViewIndexOfKey(key);
    }

    /** The data rows the grid shows now, in display order. Group headers, footers and detail panels are left out. */
    *viewRows<T = unknown>(): Generator<DataGridViewRow<T>, void, undefined> {
        const index = this.getRowIndex();
        for (let i = 0; i < index.length; i++) {
            const slot = index.order[i] as number;
            if (!isDataRowId(slot)) continue;
            yield { index: i, item: this.#source.getItem(slot) as T | undefined, key: this.#source.getKey(slot), slot };
        }
    }

    /**
     * Aggregate of a field over every row of the view across pages, whether or not a group is open: the aggregation of its column, a sum for
     * numbers and a count otherwise. In a tree it covers the leaf rows.
     */
    total(field: string): unknown {
        const rows = this.getUnpagedRowIndex();
        const base = structureBaseOf(rows.structure);
        const tree = this.use('tree');
        if (tree && base?.rollsUp !== undefined && this.hasPlugin('tree')) {
            const value = tree.total(field);
            if (value !== undefined || this.columns.def(field)?.aggregate !== undefined) return value;
        }
        const list: number[] = [];
        if (base) for (let i = 0; i < base.dataRows.length; i++) list.push(base.dataRows[i] as number);
        else for (let i = 0; i < rows.length; i++) if (isDataRowId(rows.order[i] as number)) list.push(rows.order[i] as number);
        const values: unknown[] = new Array(list.length);
        for (let i = 0; i < list.length; i++) values[i] = this.getValueOfRow(list[i] as number, field);
        const def = this.columns.def(field);
        const aggregation = def?.aggregate ?? defaultAggregation(this.getDataType(field));
        return reduceAggregation(
            values,
            aggregation,
            {
                field,
                valuesOf: (other) => {
                    const out: unknown[] = new Array(list.length);
                    for (let i = 0; i < list.length; i++) out[i] = this.getValueOfRow(list[i] as number, other);
                    return out;
                }
            },
            'zero'
        );
    }

    /* ------------------------------------------------------------------------------------------------------------------------------- */
    /* Structure of the rows: groups, trees, detail panels, row numbers                                                                 */
    /* ------------------------------------------------------------------------------------------------------------------------------- */

    /** Level, siblings and expansion of a view row, or null in a flat grid and for a frozen row. */
    getRowStructure(viewIndex: number): DataGridRowStructure | null {
        const index = this.getRowIndex();
        if (viewIndex < 0 || viewIndex >= index.length) return null;
        if (viewIndex < (index.pinned ?? 0) || viewIndex >= index.length - (index.pinnedBottom ?? 0)) return null;
        const fromStructure = index.structure?.structureAt(viewIndex);
        if (fromStructure) return fromStructure;
        if (!index.depths) return null;
        const id = index.order[viewIndex] as number;
        const depth = index.depths[viewIndex] as number;
        const kind = rowKindOfId(id);
        if (kind === 'detail' || kind === 'loading') return { expanded: null, kind, level: depth + 1, posInSet: 1, setSize: 1 };
        const table = this.#dataOrdinals(index);
        const detail = this.use('detail');
        return { expanded: detail ? detail.isOpen(this.#source.getKey(id)) : null, kind: 'data', level: depth + 1, posInSet: (table[viewIndex] as number) + 1, setSize: table[index.length] as number };
    }

    /** The data row ordinal of every view row (rows that are not data repeat the last), with the count at `length`. For a view of data and detail rows. */
    #dataOrdinals(index: RowIndex): Int32Array {
        if (this.#ordinals?.version === index.version) return this.#ordinals.table;
        const table = new Int32Array(index.length + 1);
        let count = 0;
        for (let i = 0; i < index.length; i++) {
            table[i] = isDataRowId(index.order[i] as number) ? count++ : Math.max(0, count - 1);
        }
        table[index.length] = count;
        this.#ordinals = { table, version: index.version };
        return table;
    }

    /** View row of the parent of a view row (its group header, its parent node, the row a panel belongs to), or -1. */
    getParentRow(viewIndex: number): number {
        const index = this.getRowIndex();
        if (viewIndex <= 0 || viewIndex >= index.length || !index.depths) return -1;
        if (viewIndex < (index.pinned ?? 0) || viewIndex >= index.length - (index.pinnedBottom ?? 0)) return -1;
        const depth = index.depths[viewIndex] as number;
        if (depth === 0) return -1;
        for (let i = viewIndex - 1; i >= (index.pinned ?? 0); i--) if ((index.depths[i] as number) < depth) return i;
        return -1;
    }

    /** View rows of the open detail panels, ascending. */
    getDetailRows(): ReadonlyArray<number> {
        const index = this.getRowIndex();
        if (this.#details?.version === index.version) return this.#details.rows;
        const rows: number[] = [];
        for (let i = 0; i < index.length; i++) if (rowIdKind(index.order[i] as number) === ROW_ID_DETAIL) rows.push(i);
        this.#details = { rows, version: index.version };
        return rows;
    }

    /** The `groupMeta` of a view row: the run of neighbouring rows that share the value of the first field of `groupRowsBy`. Null for a row that is no data row. */
    getGroupMeta(viewIndex: number): DataGridGroupMeta | null {
        const field = this.#opts.groupRowsBy?.[0];
        if (field === undefined) return null;
        const index = this.getRowIndex();
        if (this.#runs?.version !== index.version || this.#runs.field !== field || this.#runs.fieldVersion !== this.getFieldVersion(field)) {
            const table = computeGroupRuns(index, field, (slot, f) => this.getValueOfRow(slot, f));
            this.#runs = Object.assign(table, { fieldVersion: this.getFieldVersion(field) });
        }
        return groupMetaOf(this.#runs, viewIndex);
    }

    /**
     * The place of a row in the whole view, from 1, for a row number: it counts the data rows only, across pages, after the sort, the filters and
     * the groups. Null for a row that is no data row.
     */
    getRowPosition(viewIndex: number): number | null {
        const index = this.getRowIndex();
        if (viewIndex < 0 || viewIndex >= index.length || !isDataRowId(index.order[viewIndex] as number)) return null;
        const paged = this.use('pagination');
        let before = 0;
        if (paged?.getState().paginator) {
            const unpaged = this.getUnpagedRowIndex();
            const first = paged.viewOffset();
            if (this.#pageOffset?.version !== unpaged.version || this.#pageOffset.first !== first) {
                let count = 0;
                for (let i = 0; i < Math.min(first, unpaged.length); i++) if (isDataRowId(unpaged.order[i] as number)) count++;
                this.#pageOffset = { count, first, version: unpaged.version };
            }
            before = this.#pageOffset.count;
        }
        if (!index.depths && !index.pinned) return before + viewIndex + 1;
        let ordinal = 0;
        for (let i = 0; i <= viewIndex; i++) if (isDataRowId(index.order[i] as number)) ordinal++;
        return before + ordinal;
    }

    /** The group the row at a view index heads (in a pivot, a row group), null for a row that is no group. */
    groupInfo(viewIndex: number): DataGridGroupInfo | null {
        return rowActions.groupInfo(this, viewIndex);
    }

    /** The aggregates of the group row at a view index, by field. */
    groupAggregates(viewIndex: number): Readonly<Record<string, unknown>> {
        return rowActions.groupAggregates(this, viewIndex);
    }

    /** Whether the group or tree node at a view index is open, null for a row with no children. */
    nodeExpanded(viewIndex: number): boolean | null {
        return rowActions.nodeExpanded(this, viewIndex);
    }

    /** Whether the detail panel of the row with `key` is open. */
    detailOpen(key: DataGridKey): boolean {
        return this.use('detail')?.isOpen(key) ?? false;
    }

    /** Opens or closes the group, tree node or detail panel of the row at a view index. With `announce` the live region says so. */
    setRowExpanded(viewIndex: number, expanded: boolean, target?: 'detail' | 'node', announce = false): boolean {
        return rowActions.setRowExpanded(this, viewIndex, expanded, target, announce);
    }

    /** Opens a closed row and closes an open one. */
    toggleRow(viewIndex: number, target?: 'detail' | 'node', announce = false): boolean {
        return rowActions.toggleRow(this, viewIndex, target, announce);
    }

    expandAllRows(): void {
        rowActions.expandAllRows(this);
    }

    collapseAllRows(): void {
        rowActions.collapseAllRows(this);
    }

    /** Opens every ancestor of a node, or of every node of a list. */
    expandTo(key: DataGridKey | readonly DataGridKey[]): boolean {
        return rowActions.expandTo(this, key);
    }

    /** Groups the rows by the fields; needs `groupPlugin()`. */
    setGroupBy(fields: readonly string[]): boolean {
        return rowActions.setGroupBy(this, fields);
    }

    /** The names of the aggregations a pivot value can take. */
    pivotAggregations(): readonly string[] {
        return rowActions.pivotAggregations(this);
    }

    /** Why the rows cannot be reordered now, or null. */
    getRowReorderBlock(): DataGridRowReorderBlock | null {
        return rowActions.rowReorderBlock(this);
    }

    /** Moves the row at a view index one place up (-1) or down (1). */
    moveRow(viewIndex: number, direction: 1 | -1, originalEvent: Event): boolean {
        return rowActions.moveRow(this, viewIndex, direction, originalEvent);
    }

    /** Moves the row with `key` before or after another row of the data, as a drag of its handle does. */
    reorderRow(key: DataGridKey, targetKey: DataGridKey, position: 'before' | 'after', originalEvent: Event): boolean {
        return reorderRow(this, key, targetKey, position, originalEvent);
    }

    /** Moves the tree node at a view index. */
    moveNode(viewIndex: number, direction: 'in' | 'up' | 'down' | 'out', originalEvent: Event): boolean {
        return rowActions.moveNode(this, viewIndex, direction, originalEvent);
    }

    /** The group headers that stay in view at the top while the row at `viewIndex` scrolls (needs `stickyGroupRows`). */
    getStickyGroups(viewIndex: number): readonly DataGridStickyGroup[] {
        return this.#opts.stickyGroupRows ? (this.use('group')?.stickyGroups(viewIndex) ?? []) : [];
    }

    /* ------------------------------------------------------------------------------------------------------------------------------- */
    /* Columns                                                                                                                          */
    /* ------------------------------------------------------------------------------------------------------------------------------- */

    /**
     * Registers a column, as a header cell does. Returns the function that removes it. A field that is a column of `columns` (given as data)
     * defines nothing: the registration is ignored.
     */
    registerColumn(def: DataGridColumnDef, orderKey?: number): () => void {
        if (this.#dataColumns.has(def.field)) return noop;
        return this.columns.register(def, orderKey);
    }

    /** Gives the columns as data, for a grid with thousands of columns. Null takes them back. */
    setColumns(defs: readonly DataGridColumnDef[] | null): void {
        this.batch(() => {
            for (const stop of this.#dataColumns.values()) stop();
            this.#dataColumns.clear();
            for (const [index, def] of (defs ?? []).entries()) {
                this.#dataColumns.set(def.field, this.columns.register(def, index));
            }
        });
    }

    /** Whether a field is a column given as data. */
    isDataColumn(field: string): boolean {
        return this.#dataColumns.has(field);
    }

    /** The fields of the columns given as data that are shown, in order: what a header loop draws. */
    headerColumns(): string[] {
        return this.columns.visible().filter((field) => this.#dataColumns.has(field));
    }

    /** The columns a column chooser offers, in their order. */
    columnList(): Array<{ field: string; header: string; hidden: boolean }> {
        return this.columns.fields().map((field) => ({ field, header: this.titleOf(field), hidden: this.columns.get(field)?.hidden ?? false }));
    }

    setColumnWidth(field: string, width: number): void {
        this.columns.setWidth(field, width);
    }

    setColumnFrozen(field: string, frozen: false | 'start' | 'end'): void {
        this.columns.setFrozen(field, frozen);
    }

    setColumnsHidden(fields: readonly string[], hidden: boolean): void {
        this.columns.setHiddenMany(fields, hidden);
    }

    /** Moves several columns, in their order, to a position: needs `columnReorderPlugin()`. */
    moveColumns(fields: readonly string[], toIndex: number): boolean {
        const api = this.use('columnReorder');
        if (!api) {
            this.warnMissingPlugin('columnReorder', 'columnReorderPlugin', 'moveColumns');
            return false;
        }
        return api.moveColumns(fields, toIndex);
    }

    /** The layout of the visible columns for the width of the grid. Needs a width from `setViewport`. */
    getColumnLayout(): DataGridColumnLayout {
        // In `expand` mode the table grows and shrinks with its columns, so the columns never stretch to fill the grid.
        const fillWidth = this.#opts.fillWidth && this.#opts.columnResizeMode !== 'expand';
        const key = `${this.columns.version}/${this.#viewport.width}/${fillWidth}`;
        if (this.#layoutWidths?.key === key) return this.#layoutWidths.layout;
        const layout = layoutColumns(this.columns, this.#viewport.width, { fillWidth });
        this.#layoutWidths = { key, layout };
        return layout;
    }

    /** The width a visible column has on screen: its laid out width once the grid has a width, its own width before. */
    getColumnWidth(field: string): number {
        if (this.#viewport.width > 0) return this.getColumnLayout().widths.get(field) ?? this.columns.get(field)?.width ?? 0;
        return this.columns.get(field)?.width ?? 0;
    }

    /** Gives the visible columns widths in proportion to the ones they have, so together they fill the grid. Kept as the user's widths. */
    sizeColumnsToFit(containerWidth: number = this.#viewport.width): void {
        if (!(containerWidth > 0)) return;
        this.batch(() => {
            for (const [field, width] of fitColumnWidths(this.columns, containerWidth)) this.columns.setWidth(field, width);
        });
    }

    /** The fields the body draws now, in order: the frozen start columns, the center columns in the window, the frozen end columns. */
    renderedColumns(): string[] {
        const window = this.getWindow();
        return [...this.columns.frozenStart(), ...this.columns.center().slice(window.colStart, window.colEnd), ...this.columns.frozenEnd()];
    }

    /* ------------------------------------------------------------------------------------------------------------------------------- */
    /* Sort                                                                                                                             */
    /* ------------------------------------------------------------------------------------------------------------------------------- */

    getSort(): ReadonlyArray<DataGridSortMeta> {
        return this.use('sort')?.getSort() ?? [];
    }

    setSort(meta: ReadonlyArray<DataGridSortMeta>): void {
        this.use('sort')?.setSort(meta);
    }

    /**
     * Cycles a column through ascending and descending, as a header click does: Shift, Ctrl or Cmd add it to a multi sort. Announces the
     * change and emits `sortEvent`.
     */
    toggleSort(field: string, modifiers: DataGridSortModifiers = {}, originalEvent?: Event): void {
        const api = this.use('sort');
        if (!api || this.columns.def(field)?.sortable === false) return;
        const before = api.getSort();
        const multiple = this.#opts.sortMode === 'multiple' && (modifiers.shiftKey === true || modifiers.ctrlKey === true || modifiers.metaKey === true);
        api.toggle(field, { multiple });
        this.#sortChanged(field, before, multiple, originalEvent);
    }

    /** Sorts by one column or takes that column out of the sort with `0`. Announces the change as a click does. */
    sortColumn(field: string, order: DataGridSortOrder, originalEvent?: Event): void {
        const api = this.use('sort');
        if (!api) return;
        const before = api.getSort();
        if (order === 0) api.setSort(before.filter((item) => item.field !== field));
        else api.setSort([{ field, order }]);
        this.#sortChanged(field, before, false, originalEvent);
    }

    #sortChanged(field: string, before: readonly DataGridSortMeta[], multiple: boolean, originalEvent?: Event): void {
        const after = this.getSort();
        if (sameSort(before, after)) return;
        const current = after.find((item) => item.field === field);
        this.events.emit('sortEvent', {
            field,
            ...(multiple ? { multiSortMeta: after } : {}),
            order: current?.order ?? 0,
            ...(originalEvent ? { originalEvent } : {})
        });
        this.announce(sortAnnouncement(this.#localeText as never, (f) => this.titleOf(f), before, after));
    }

    /* ------------------------------------------------------------------------------------------------------------------------------- */
    /* Filter                                                                                                                           */
    /* ------------------------------------------------------------------------------------------------------------------------------- */

    getFilters(): DataGridFilterMeta {
        return this.use('filter')?.getFilters() ?? {};
    }

    setFilters(meta: DataGridFilterMeta): void {
        this.use('filter')?.setFilters(meta);
    }

    getFilterQuery(): DataGridFilterGroup | null {
        return this.use('filter')?.getFilterQuery() ?? null;
    }

    /** Filters the rows by a text searched in every column the global filter covers. Empty text removes the filter. */
    setGlobalFilter(text: string): void {
        this.use('filter')?.setGlobalFilter(text, this.#opts.globalFilterFields ? [...this.#opts.globalFilterFields] : undefined);
    }

    /** Removes every column filter, the filter query and the global filter. */
    clearFilters(): void {
        this.use('filter')?.clearFilters();
    }

    /** Builds, in advance, what the global filter reads in the columns, so the first search is not the one that pays. */
    prepareFilter(fields?: readonly string[]): void {
        prepareFilterTexts(this, fields);
    }

    /** Empties a live region, for a message that no longer holds (the failed rows are asked for again). */
    clearAnnouncement(politeness: 'polite' | 'assertive' = 'assertive'): void {
        this.announcer.empty(politeness);
    }

    /** Announces the number of rows after a short delay (server data: the total came with an answer). */
    announceRowCount(): void {
        this.#announceRowCount();
    }

    #announceRowCount(): void {
        this.announcer.announceLater(
            'rowCount',
            () => {
                const count = this.getDataRowCount();
                const t = this.#localeText;
                if (count === 0) return t.rowCountNone;
                if (count === 1) return t.rowCountOne;
                return countText(t.rowCount, count, this.#locale);
            },
            ROW_COUNT_ANNOUNCE_DELAY
        );
    }

    /* ------------------------------------------------------------------------------------------------------------------------------- */
    /* Selection                                                                                                                        */
    /* ------------------------------------------------------------------------------------------------------------------------------- */

    getSelection(): DataGridSelection {
        return this.use('selection')?.getSelection() ?? EMPTY_SELECTION;
    }

    /** Sets the selection as the model of the root does: no `selectionEvent`, no announcement. */
    setSelection(selection: DataGridSelection): void {
        this.use('selection')?.setSelection(selection);
    }

    isSelected(key: DataGridKey): boolean {
        return this.use('selection')?.isSelected(key) ?? false;
    }

    /** Clears the selection as a user action: emits `selectionEvent` and announces it. */
    clearSelection(): void {
        this.use('selection')?.clearSelection();
        this.notifySelectionByUser('all');
    }

    /** Selects every row as a user action does, honoring the filters, `rowSelectable` and `selectionPageOnly`. */
    selectAll(): void {
        if (this.#opts.selectionMode !== 'multiple') return;
        const api = this.use('selection');
        if (!api) return;
        if (this.#opts.selectionUnit !== 'row') {
            this.#selectAllCells();
        } else api.selectAll();
        this.notifySelectionByUser('all');
    }

    #selectAllCells(): void {
        const rows = this.getUnpagedRowIndex();
        const fields = this.columns.visible();
        if (rows.length === 0 || fields.length === 0) return;
        let firstSlot = 0;
        while (firstSlot < rows.length && !isDataRowId(rows.order[firstSlot] as number)) firstSlot++;
        let lastSlot = rows.length - 1;
        while (lastSlot >= 0 && !isDataRowId(rows.order[lastSlot] as number)) lastSlot--;
        if (firstSlot > lastSlot) return;
        const first = this.#source.getKey(rows.order[firstSlot] as number);
        const last = this.#source.getKey(rows.order[lastSlot] as number);
        const range: DataGridCellRange = { end: { field: fields[fields.length - 1] as string, rowKey: last }, start: { field: fields[0] as string, rowKey: first } };
        this.use('selection')?.setSelection({ all: false, keys: new Set(), ranges: [range] });
    }

    /** Selects whole columns as ranges: needs `selectionUnit="range"`. Returns false when it selects nothing. */
    selectColumns(fields: readonly string[], add = false): boolean {
        return selectColumns(this, fields, add);
    }

    /** The selected rows with their row objects, read one at a time. */
    getSelectedRows<T = unknown>(): Generator<DataGridSelectedRow<T>, void, undefined> {
        return selectedRows<T>(this);
    }

    /** A click or a control on a row or cell, by the rules of the selection settings. Returns whether the selection changed. */
    selectFromClick(key: DataGridKey, field: string | null, modifiers: DataGridSelectionModifiers = {}, type: 'row' | 'checkbox' | 'radio' = 'row'): boolean {
        return selectionClick(this, key, field, modifiers, type);
    }

    /** Extends the last range to a cell, for a drag. */
    extendSelectionTo(key: DataGridKey, field: string): boolean {
        return extendRangeTo(this, key, field);
    }

    /** Emits `selectionEvent` and announces the selection after a change the user made. */
    notifySelectionByUser(type: 'row' | 'checkbox' | 'radio' | 'all', originalEvent?: Event): void {
        this.events.emit('selectionEvent', { ...(originalEvent ? { originalEvent } : {}), type, value: this.getSelection() });
        this.announceSelection();
    }

    /** Announces how many rows or cells are selected, after a short delay. */
    announceSelection(): void {
        this.announcer.announceLater(
            'selection',
            () => {
                const t = this.#localeText;
                const selection = this.getSelection();
                const cells = this.#opts.selectionUnit !== 'row' && selection.ranges.length > 0;
                const count = cells ? countSelectedCells(this, selection.ranges) : (this.use('selection')?.getCount() ?? 0);
                return count === 0 ? t.selectedNone : countText(t.selectedCount, count, this.#locale);
            },
            SELECTION_ANNOUNCE_DELAY
        );
    }

    /** Whether two selections hold the same rows and ranges. */
    static sameSelection = sameSelection;

    /* ------------------------------------------------------------------------------------------------------------------------------- */
    /* Pagination, frozen rows, density                                                                                                 */
    /* ------------------------------------------------------------------------------------------------------------------------------- */

    /** Goes to a page, and returns false when it is out of range or already shown. Needs `paginationPlugin()`. */
    setPage(page: number): boolean {
        const api = this.use('pagination');
        if (!api) {
            this.warnMissingPlugin('pagination', 'paginationPlugin', 'setPage');
            return false;
        }
        return api.setPage(page);
    }

    /** Changes the rows per page and goes back to the first page. Needs `paginationPlugin()`. */
    setRows(rows: number): boolean {
        const api = this.use('pagination');
        if (!api) {
            this.warnMissingPlugin('pagination', 'paginationPlugin', 'setRows');
            return false;
        }
        return api.setRows(rows);
    }

    /** Number of rows frozen under the header. */
    frozenRowCount(): number {
        return this.use('frozen')?.getCount() ?? 0;
    }

    /** Number of rows frozen at the bottom. */
    frozenBottomRowCount(): number {
        return this.use('frozen')?.getBottomCount() ?? 0;
    }

    getDensity(): DataGridDensity {
        return this.#opts.density;
    }

    /** Sets the density: `compact` 32 px, `standard` the row height of the grid, `comfortable` 48 px. Emits `densityChange`. */
    setDensity(density: DataGridDensity, emit = true): void {
        if (this.#opts.density === density) return;
        (this.#opts as Mutable<DataGridResolvedOptions>).density = density;
        this.#layoutCache = null;
        this.#mark('viewport', false);
        if (emit) this.events.emit('densityChange', density);
    }

    /* ------------------------------------------------------------------------------------------------------------------------------- */
    /* Viewport, window and scrolling                                                                                                   */
    /* ------------------------------------------------------------------------------------------------------------------------------- */

    get viewport(): Readonly<DataGridViewportInput> {
        return this.#viewport;
    }

    /** Gives the engine the size and the scroll position of the viewport. Emits `rowWindowChange` and `endReached` when the window moves. */
    setViewport(input: Partial<DataGridViewportInput>): void {
        const before = { ...this.#viewport };
        Object.assign(this.#viewport, {
            ...(input.height !== undefined ? { height: Math.max(0, input.height) } : {}),
            ...(input.width !== undefined ? { width: Math.max(0, input.width) } : {}),
            ...(input.scrollLeft !== undefined ? { scrollLeft: Math.max(0, input.scrollLeft) } : {}),
            ...(input.scrollTop !== undefined ? { scrollTop: Math.max(0, input.scrollTop) } : {})
        });
        if (before.width === this.#viewport.width && before.height === this.#viewport.height && before.scrollLeft === this.#viewport.scrollLeft && before.scrollTop === this.#viewport.scrollTop) return;
        if (before.width !== this.#viewport.width) this.use('columnVisibility')?.setContainerWidth(this.#viewport.width);
        this.#mark('viewport', false);
    }

    /** Pixel height of a plain row for the density and the `rowHeight` input. */
    getBaseRowHeight(): number {
        const rowHeight = this.#opts.rowHeight;
        return baseRowHeight(this.#opts.density, typeof rowHeight === 'number' ? rowHeight : undefined);
    }

    #headerHeight(): number {
        const h = this.#opts.headerRowHeight;
        return (typeof h === 'number' ? h : this.getBaseRowHeight()) * this.#opts.headerRows;
    }

    /** The layout of the rows that scroll: the view without the frozen rows. Built from `rowHeight` and the heights measured so far. */
    getRowLayout(): DataGridRowLayout {
        return this.#rowLayout().layout;
    }

    #rowLayout(): { layout: DataGridRowLayout; pinned: number } {
        const index = this.getRowIndex();
        const pinned = index.pinned ?? 0;
        const pinnedBottom = index.pinnedBottom ?? 0;
        const count = Math.max(0, index.length - pinned - pinnedBottom);
        const rowHeight = this.#opts.rowHeight;
        let mode = rowHeightModeOf(this.#opts.density === 'standard' ? rowHeight : undefined);
        const panels = this.getDetailRows().length > 0;
        // A detail panel has the height of its content, so a grid with open panels measures or asks for heights even when its rows are fixed.
        if (panels && mode === 'fixed') mode = 'function';
        const base = this.getBaseRowHeight();
        const detailHeight = this.use('detail')?.getDetailHeight() ?? 160;
        const key = `${index.version}/${mode}/${base}/${this.#heightsVersion}/${this.#opts.estimatedRowHeight ?? ''}/${panels ? detailHeight : ''}`;
        if (this.#layoutCache?.key === key) return this.#layoutCache;
        const layout = createRowLayout({
            baseHeight: base,
            count,
            ...(this.#opts.estimatedRowHeight !== undefined ? { estimatedHeight: this.#opts.estimatedRowHeight } : {}),
            ...(mode === 'fixed' ? {} : { heightAt: (i: number) => this.#heightOf(index, pinned + i, mode, rowHeight) }),
            mode
        });
        const entry = { key, layout, pinned };
        this.#layoutCache = entry;
        return entry;
    }

    /** What the measured heights of rows are kept by: the key of a data row, and a text for a row the plugins add. */
    #heightKey(index: RowIndex, viewIndex: number): DataGridKey | string {
        const id = index.order[viewIndex] as number;
        if (isDataRowId(id)) return this.#source.getKey(id);
        return `\u0000${rowIdKind(id)}:${String(this.getKey(viewIndex))}`;
    }

    #heightOf(index: RowIndex, viewIndex: number, mode: 'fixed' | 'function' | 'auto', rowHeight: unknown): number | null | undefined {
        const id = index.order[viewIndex] as number;
        const kind = rowIdKind(id);
        const key = this.#heightKey(index, viewIndex);
        if (kind === ROW_ID_DETAIL) return this.#measured.get(key) ?? this.use('detail')?.getDetailHeight() ?? 160;
        if (mode === 'auto') return this.#measured.get(key);
        if (!isDataRowId(id) || typeof rowHeight !== 'function') return null;
        if (this.#heightCache.has(key)) return this.#heightCache.get(key);
        let height: number | null | undefined;
        try {
            height = (rowHeight as (item: unknown, index: number) => number | null | undefined)(this.#source.getItem(id), id);
        } catch (error) {
            this.reportProblem('rowHeight', 'the rowHeight function threw, so the row has the plain height', error);
        }
        this.#heightCache.set(key as DataGridKey, typeof height === 'number' ? height : null);
        return height;
    }

    /** Tells the engine the measured height of a row that is `auto` high, or of a detail panel, by view row. Keeps scrolling exact as rows are measured. */
    setMeasuredRowHeight(viewIndex: number, height: number): void {
        if (!(height > 0)) return;
        const index = this.getRowIndex();
        const pinned = index.pinned ?? 0;
        if (viewIndex < pinned || viewIndex >= index.length - (index.pinnedBottom ?? 0)) return;
        const key = this.#heightKey(index, viewIndex);
        const panel = rowIdKind(index.order[viewIndex] as number) === ROW_ID_DETAIL;
        const next = panel ? height : Math.max(height, this.getBaseRowHeight());
        if (this.#measured.get(key as DataGridKey) === next) return;
        this.#measured.set(key as DataGridKey, next);
        const cached = this.#layoutCache;
        if (cached && cached.layout instanceof VariableRowLayout) cached.layout.setHeight(viewIndex - pinned, next);
        else this.#heightsVersion++;
        this.#mark('viewport', false);
    }

    /** Asks the row height function again for every row. */
    resetRowHeights(): void {
        this.#heightCache.clear();
        this.#heightsVersion++;
        this.#layoutCache = null;
        this.#mark('viewport', false);
    }

    /** The scroll scale of a tall list. The drawing pass (`anchoring`) holds the anchor at the scroll position when none is near, as the original does. */
    #scrollScale(virtualHeight: number, anchoring: boolean): DataGridScrollScale {
        let scale = createScrollScale(virtualHeight, this.#viewport.height, this.#opts.maxScrollHeight, this.#scrollAnchor);
        if (anchoring && scale.scaled && scale.needsAnchor(this.#viewport.scrollTop)) {
            this.#scrollAnchor = scale.anchorAt(this.#viewport.scrollTop);
            scale = createScrollScale(virtualHeight, this.#viewport.height, this.#opts.maxScrollHeight, this.#scrollAnchor);
        }
        return scale;
    }

    // The scroll range of a tall list is scaled by the height of the whole viewport, header included, as the original does (10M rows of 40 px
    // at 419 px: scroll position 4,449,811 is row 5,000,017, not 4,999,995).
    #bodyHeight(): number {
        const index = this.getRowIndex();
        const base = this.getBaseRowHeight();
        const pinned = (index.pinned ?? 0) + (index.pinnedBottom ?? 0);
        return Math.max(0, this.#viewport.height - this.#headerHeight() - pinned * base);
    }

    /** The rows and columns to draw for the viewport, with the offsets to place them. */
    getWindow(): DataGridWindow {
        const { layout } = this.#rowLayout();
        const bodyHeight = this.#bodyHeight();
        const scale = this.#scrollScale(layout.totalHeight, true);
        const rows = computeRowWindow(layout, { ...(this.#opts.overscan !== undefined ? { overscan: this.#opts.overscan } : {}), scale, scrollTop: this.#viewport.scrollTop, viewportHeight: bodyHeight });
        let rowStart = rows.rowStart;
        let rowEnd = rows.rowEnd;
        let offsetY = rows.offsetY;
        if (layout instanceof FixedRowLayout && this.#opts.overscan === undefined) {
            // Fixed rows keep the rows drawn last while the view stays inside them (the original draws a new set only when it leaves).
            const held = holdRowWindow(layout, { held: this.#heldRows, overscan: DEFAULT_OVERSCAN_BEFORE, rowHeight: layout.heightOf(0), scale, scrollTop: this.#viewport.scrollTop, viewportHeight: this.#viewport.height });
            this.#heldRows = held?.window ?? null;
            if (held) {
                rowStart = held.window.rowStart;
                rowEnd = held.window.rowEnd;
                offsetY = held.offsetY;
            }
        }
        const track = this.#centerTrack();
        const cols = computeColumnWindow(track.track, {
            frozenEndWidth: track.frozenEnd,
            frozenStartWidth: track.frozenStart,
            ...(this.#opts.overscanColumns !== undefined ? { overscan: this.#opts.overscanColumns } : {}),
            scrollLeft: this.#viewport.scrollLeft,
            viewportWidth: this.#viewport.width
        });
        const pinned = this.getRowIndex().pinned ?? 0;
        return {
            colEnd: cols.colEnd,
            colStart: cols.colStart,
            offsetX: cols.offsetX,
            offsetY,
            rowEnd: rowEnd + pinned,
            rowStart: rowStart + pinned,
            scrollHeight: rows.scrollHeight,
            scrollWidth: cols.totalWidth
        };
    }

    #centerTrack(): { track: DataGridColumnTrack; frozenStart: number; frozenEnd: number } {
        const layout = this.#viewport.width > 0 ? this.getColumnLayout() : null;
        const width = (field: string): number => layout?.widths.get(field) ?? this.columns.get(field)?.width ?? 0;
        const sum = (fields: readonly string[]): number => fields.reduce((total, field) => total + width(field), 0);
        return { frozenEnd: sum(this.columns.frozenEnd()), frozenStart: sum(this.columns.frozenStart()), track: new DataGridColumnTrack(this.columns.center().map(width)) };
    }

    /** The first and last view rows really in view (without the overscan), or null while there are none. */
    getRowWindow(): DataGridRowWindow | null {
        const { layout, pinned } = this.#rowLayout();
        if (layout.count === 0) return null;
        const bodyHeight = this.#bodyHeight();
        const scale = this.#scrollScale(layout.totalHeight, false);
        const { range } = computeRowWindow(layout, { overscan: 0, scale, scrollTop: this.#viewport.scrollTop, viewportHeight: bodyHeight });
        return { first: range.first + pinned, last: range.last + pinned };
    }

    #syncWindowEvents(): void {
        if (this.events.listenerCount('rowWindowChange') === 0 && this.events.listenerCount('endReached') === 0) return;
        const next = this.getRowWindow();
        const before = this.#lastWindow;
        if ((next === null) !== (before === null) || (next && before && (next.first !== before.first || next.last !== before.last))) {
            this.#lastWindow = next;
            this.events.emit('rowWindowChange', next);
        }
        const atEnd = next !== null && next.last >= this.getRowCount() - 1 - (this.getRowIndex().pinnedBottom ?? 0);
        if (atEnd && !this.#endReached) this.events.emit('endReached');
        this.#endReached = atEnd;
    }

    /** The scroll offset that brings a view row into view. A row pinned at the top or bottom needs no scroll. Null when the row does not exist. */
    scrollToRow(target: DataGridScrollTarget, options: { align?: DataGridScrollAlign | undefined } = {}): DataGridScrollPosition | null {
        const index = typeof target === 'number' ? target : this.getViewIndexOfKey(target.key);
        const view = this.getRowIndex();
        if (index < 0 || index >= view.length) return null;
        const pinned = view.pinned ?? 0;
        const pinnedBottom = view.pinnedBottom ?? 0;
        if (index < pinned || index >= view.length - pinnedBottom) return { index, scrollTop: this.#viewport.scrollTop };
        const { layout } = this.#rowLayout();
        const bodyHeight = this.#bodyHeight();
        // The original scales a jump to a row over the height of the rows' viewport (header excluded), unlike the drawing pass: the last row lands
        // at the scroll position where the end of the list meets the end of the element (8,899,621 for 10M rows at 419 px, not 8,899,581).
        const scale = createScrollScale(layout.totalHeight, bodyHeight, this.#opts.maxScrollHeight);
        return { index, scrollTop: scrollTopForRow(layout, { align: options.align, index: index - pinned, scale, scrollTop: this.#viewport.scrollTop, viewportHeight: bodyHeight }) };
    }

    /** The scroll offsets that bring a cell into view on both axes, `nearest` by default. With `focus` the cell also becomes active. */
    scrollToCell(target: DataGridScrollTarget, field: string, options: { align?: DataGridScrollAlign | undefined; focus?: boolean | undefined } = {}): DataGridScrollPosition | null {
        if (!this.columns.visible().includes(field)) return null;
        const row = this.scrollToRow(target, { align: options.align ?? 'nearest' });
        if (!row) return null;
        const centerIndex = this.columns.center().indexOf(field);
        let scrollLeft = this.#viewport.scrollLeft;
        if (centerIndex >= 0) {
            const { track, frozenStart, frozenEnd } = this.#centerTrack();
            scrollLeft = scrollLeftForColumn(track, { align: options.align, frozenEndWidth: frozenEnd, frozenStartWidth: frozenStart, index: centerIndex, scrollLeft: this.#viewport.scrollLeft, viewportWidth: this.#viewport.width });
        }
        if (options.focus) this.#setActive(this.#positionOf(row.index, field));
        return { ...row, scrollLeft };
    }

    /* ------------------------------------------------------------------------------------------------------------------------------- */
    /* Active cell and the keyboard                                                                                                     */
    /* ------------------------------------------------------------------------------------------------------------------------------- */

    #metrics(): DataGridNavMetrics {
        const rows = this.getRowCount();
        const index = this.getRowIndex();
        const { layout, pinned } = this.#rowLayout();
        const from = Math.max(0, (this.#currentPosition()?.row ?? 0) - pinned);
        return {
            colCount: this.columns.visible().length,
            headerRows: this.#opts.headerRows,
            pageRows: rows === 0 || index.length === 0 ? 1 : Math.max(1, layout.count === 0 ? 1 : rowsPerPage(layout, from, this.#bodyHeight() || this.getBaseRowHeight() * 10)),
            rowCount: rows,
            rtl: this.#opts.rtl,
            tabNavigation: this.#opts.tabNavigation
        };
    }

    #positionOf(row: number, field: string): DataGridNavPosition {
        return { col: Math.max(0, this.columns.visible().indexOf(field)), row };
    }

    #currentPosition(): DataGridNavPosition | null {
        const a = this.#active;
        if (!a) return null;
        const col = this.columns.visible().indexOf(a.field);
        if (col < 0) return null;
        if (a.header !== undefined) return { col, row: a.header };
        const row = this.getViewIndexOfKey(a.key as DataGridKey);
        return row < 0 ? null : { col, row };
    }

    #setActive(position: DataGridNavPosition | null): DataGridFocusPosition | null {
        const before = this.getActiveCell();
        if (!position) {
            if (this.#active) {
                this.#active = null;
                this.#mark('focus', false);
                if (before) this.events.emit('activeCellChange', null);
            }
            return null;
        }
        const fields = this.columns.visible();
        const field = fields[clampPosition(position, this.#metrics()).col];
        if (field === undefined) return null;
        const row = clampPosition(position, this.#metrics()).row;
        const next = row < 0 ? { field, header: row } : { field, key: this.getKey(row) };
        const same = this.#active && this.#active.field === next.field && this.#active.header === (next as { header?: number }).header && this.#active.key === (next as { key?: DataGridKey }).key;
        this.#active = next;
        if (!same) {
            this.#mark('focus', false);
            const after = this.getActiveCell();
            if (!deepEqual(before, after)) this.events.emit('activeCellChange', after);
        }
        return { field, row };
    }

    /** The active cell by the key of its row and its field. A header cell, or a row the view no longer holds, gives null. */
    getActiveCell(): DataGridActiveCell | null {
        const a = this.#active;
        if (!a || a.header !== undefined || a.key === undefined) return null;
        if (this.getViewIndexOfKey(a.key) < 0 || !this.columns.visible().includes(a.field)) return null;
        return { field: a.field, key: a.key };
    }

    /** Where the keyboard focus rests, header rows included, or null when no cell is active. */
    getFocusPosition(): DataGridFocusPosition | null {
        const position = this.#currentPosition();
        const field = position ? this.columns.visible()[position.col] : undefined;
        return position && field !== undefined ? { field, row: position.row } : null;
    }

    /** The cell that holds the one tab stop: the active cell, or the first header cell. */
    getTabStop(): DataGridFocusPosition | null {
        const fields = this.columns.visible();
        if (fields.length === 0) return null;
        const position = this.#currentPosition() ?? firstTabStop(this.#metrics());
        return { field: fields[position.col] as string, row: position.row };
    }

    /** Makes the cell of `field` in the row of `key` active. In a paged grid it first turns to the page that holds the row. Null when it does not exist. */
    focusCell(key: DataGridKey, field: string): DataGridFocusPosition | null {
        if (!this.columns.visible().includes(field)) return null;
        let row = this.getViewIndexOfKey(key);
        if (row < 0) {
            const api = this.use('pagination');
            const page = api?.pageOfKey(key) ?? -1;
            if (page >= 0 && api?.setPage(page)) row = this.getViewIndexOfKey(key);
        }
        if (row < 0) return null;
        return this.#setActive(this.#positionOf(row, field));
    }

    /** Makes a header cell active. `row` is -1 for the header row nearest the body. */
    focusHeaderCell(field: string, row = -1): DataGridFocusPosition | null {
        if (!this.columns.visible().includes(field)) return null;
        return this.#setActive(this.#positionOf(Math.max(-this.#opts.headerRows, Math.min(-1, row)), field));
    }

    /** Moves the active cell by rows and columns, stopping at the edges. From no active cell it starts at the first cell. */
    moveActiveCell(rows: number, columns: number): DataGridFocusPosition | null {
        const metrics = this.#metrics();
        if (metrics.colCount === 0) return null;
        const position = this.#currentPosition() ?? { col: 0, row: metrics.rowCount > 0 ? 0 : -1 };
        return this.#setActive(moveBy(position, rows, columns, metrics));
    }

    /**
     * Handles a key pressed while a cell has the focus: the movement keys (arrows, Home, End, Ctrl or Cmd with Home and End, Page Up and
     * Down, Tab with `tabNavigation: 'cell'`), the selection keys (Space, Ctrl or Cmd with A, Ctrl or Cmd with Space, Shift with a movement
     * key) and the keys of plugins. Returns what the grid did; when `handled` is true the caller prevents the browser default.
     */
    handleKey(input: DataGridKeyInput): DataGridKeyResult {
        if (!this.#ready && !this.#active && this.columns.visible().length === 0) return { handled: false };
        const metrics = this.#metrics();
        if (metrics.colCount === 0) return { handled: false };
        const current = this.#currentPosition() ?? firstTabStop(metrics);
        const mod = input.ctrlKey || input.metaKey;
        const inBody = current.row >= 0;
        const multiple = this.#opts.selectionMode === 'multiple';

        if (inBody) {
            const structural = rowActions.handleRowStructureKey(this, input, current);
            if (structural) return structural;
            // On a group row the label cell covers the first columns: the arrow that goes on from it lands on the first column it does not cover.
            if (input.key === (this.#opts.rtl ? 'ArrowLeft' : 'ArrowRight') && !input.altKey && !mod && !input.shiftKey && this.getRowKind(current.row) === 'group') {
                const visible = this.columns.visible();
                const pivot = this.use('pivot')?.isActive() === true;
                const aggregated = new Set(pivot ? [] : (this.use('group')?.aggregatedFields() ?? []));
                let end = 1;
                if (!pivot) while (end < visible.length && !aggregated.has(visible[end] as string)) end++;
                if (current.col < end && end < visible.length) return { handled: true, moved: this.#setActive({ col: end, row: current.row }) };
            }
        }

        if (isMovementKey(input) || input.key === 'Tab') {
            const result = navigate(current, input, metrics);
            if (result.kind === 'leave') return { handled: false };
            if (result.kind === 'move') {
                const anchorBefore = this.getActiveCell();
                const moved = this.#setActive(result.position);
                let selectionChanged = false;
                if (input.shiftKey && multiple && inBody && result.position.row >= 0 && input.key !== 'Tab') {
                    if (!this.selectionAnchor && anchorBefore) this.selectionAnchor = { field: anchorBefore.field, key: anchorBefore.key };
                    selectionChanged = this.#extendSelectionByKey(result.position);
                }
                return { handled: true, moved, ...(selectionChanged ? { selectionChanged } : {}) };
            }
        }

        if (this.#opts.selectionMode && inBody && !input.altKey) {
            if (input.key === ' ' && !mod && !input.shiftKey) {
                const cell = this.getActiveCell();
                if (cell && selectionClick(this, cell.key, this.#opts.selectionUnit === 'row' ? null : cell.field, { ctrlKey: this.#opts.selectionUnit === 'row' ? false : false })) return { handled: true, selectionChanged: true };
                return { handled: true };
            }
            if (mod && input.key.toLowerCase() === 'a' && !input.shiftKey && multiple) {
                this.selectAll();
                return { handled: true, selectionChanged: true };
            }
            if (mod && input.key === ' ' && this.#opts.selectionUnit === 'range') {
                const cell = this.getActiveCell();
                if (cell) {
                    const fields = input.shiftKey && this.selectionAnchor ? this.#fieldsBetween(this.selectionAnchor.field, cell.field) : [cell.field];
                    if (this.selectColumns(fields)) this.notifySelectionByUser('row');
                    return { handled: true, selectionChanged: true };
                }
            }
        }

        const commands = this.#registry.matchKeys(inBody ? 'body' : 'header', input);
        for (const command of commands) {
            if (this.executeCommand(command, { cell: this.getActiveCell(), originalEvent: input })) return { command, handled: true };
        }
        if (commands.length > 0) return { command: commands[0] as string, handled: false };
        return { handled: false };
    }

    #fieldsBetween(a: string, b: string): string[] {
        const fields = this.columns.visible();
        const i = fields.indexOf(a);
        const j = fields.indexOf(b);
        if (i < 0 || j < 0) return [b];
        return fields.slice(Math.min(i, j), Math.max(i, j) + 1);
    }

    #extendSelectionByKey(position: DataGridNavPosition): boolean {
        const anchor = this.selectionAnchor;
        const api = this.use('selection');
        if (!anchor || !api) return false;
        const before = api.getSelection();
        const key = this.getKey(position.row);
        const field = this.columns.visible()[position.col] as string;
        if (this.#opts.selectionUnit === 'row') {
            const from = this.getViewIndexOfKey(anchor.key);
            if (from < 0) return false;
            const keys: DataGridKey[] = [];
            for (let i = Math.min(from, position.row); i <= Math.max(from, position.row); i++) {
                if (this.getRowKind(i) !== 'data') continue;
                const k = this.getKey(i);
                if (api.isSelectable(k)) keys.push(k);
            }
            api.setSelection({ all: false, keys: new Set(keys.map(normalizeKey)), ranges: [] });
        } else {
            api.setSelection({ all: false, keys: new Set(), ranges: [{ end: { field, rowKey: key }, start: { field: anchor.field, rowKey: anchor.key } }] });
        }
        const changed = !sameSelection(before, api.getSelection());
        if (changed) this.notifySelectionByUser('row');
        return changed;
    }

    /* ------------------------------------------------------------------------------------------------------------------------------- */
    /* Announcements                                                                                                                    */
    /* ------------------------------------------------------------------------------------------------------------------------------- */

    /** Announces `message` through the live region of the grid. Nothing is announced before the grid is ready. */
    announce(message: string, politeness: 'polite' | 'assertive' = 'polite'): void {
        const announcement = this.announcer.announce(message, politeness);
        if (announcement) this.events.emit('announcement', announcement);
    }

    /** The announcements not read yet. */
    drainAnnouncements(): DataGridAnnouncement[] {
        return this.announcer.drain();
    }

    /* ------------------------------------------------------------------------------------------------------------------------------- */
    /* State                                                                                                                            */
    /* ------------------------------------------------------------------------------------------------------------------------------- */

    /** The grid state of the given sections, as plain data: it can go to storage or a URL. */
    getState(sections: ReadonlyArray<DataGridStateSection> = DATA_GRID_STATE_SECTIONS): DataGridStateSnapshot {
        const wanted = new Set(sections);
        const snapshot: Mutable<DataGridStateSnapshot> = { version: 2 };
        if (wanted.has('columns')) snapshot.columns = this.columns.getState();
        if (wanted.has('sort')) snapshot.sort = this.getSort().map((item) => ({ ...item }));
        if (wanted.has('filters')) {
            snapshot.filters = this.getFilters();
            const query = this.getFilterQuery();
            if (query) snapshot.filterQuery = query;
        }
        if (wanted.has('globalFilter')) {
            const text = this.use('filter')?.getGlobalFilter()?.value;
            if (typeof text === 'string' && text !== '') snapshot.globalFilter = text;
        }
        if (wanted.has('pagination')) {
            const state = this.use('pagination')?.getState();
            if (state) {
                snapshot.page = state.page;
                snapshot.rows = state.rows;
            }
        }
        if (wanted.has('selection')) {
            const selection = this.getSelection();
            snapshot.selection = { all: selection.all, keys: [...selection.keys], ranges: [...selection.ranges] };
        }
        if (wanted.has('density')) snapshot.density = this.#opts.density;
        if (wanted.has('grouping')) {
            const group = this.use('group');
            if (group && group.getGroupBy().length > 0) {
                snapshot.groupRowsBy = [...group.getGroupBy()];
                snapshot.expandedGroups = [...group.getExpandedKeys()];
            }
        }
        if (wanted.has('expansion')) {
            const tree = this.use('tree');
            const detail = this.use('detail');
            if (tree && tree.getExpandedKeys().length > 0) snapshot.expandedKeys = [...tree.getExpandedKeys()];
            if (detail && detail.getExpandedKeys().length > 0) snapshot.expandedRows = [...detail.getExpandedKeys()];
        }
        if (wanted.has('plugins')) {
            const plugins = this.#registry.savePluginState();
            if (Object.keys(plugins).length > 0) snapshot.plugins = plugins;
        }
        return snapshot;
    }

    /** Applies the sections a snapshot holds, as one change: a page restored with the sort is kept. */
    applyState(snapshot: DataGridStateSnapshot): void {
        this.batch(() => {
            if (snapshot.columns) this.columns.applyState(snapshot.columns);
            if (snapshot.sort) this.setSort(snapshot.sort);
            if (snapshot.filters) this.setFilters(snapshot.filters);
            if ('filterQuery' in snapshot) this.use('filter')?.setFilterQuery(snapshot.filterQuery ?? null);
            if ('globalFilter' in snapshot) this.setGlobalFilter(snapshot.globalFilter ?? '');
            if (snapshot.page !== undefined || snapshot.rows !== undefined) {
                this.use('pagination')?.configure({ ...(snapshot.page !== undefined ? { page: snapshot.page } : {}), ...(snapshot.rows !== undefined ? { rows: snapshot.rows } : {}) });
            }
            if (snapshot.selection) this.setSelection({ all: snapshot.selection.all, keys: new Set(snapshot.selection.keys), ranges: snapshot.selection.ranges });
            if (snapshot.density) this.setDensity(snapshot.density);
            if (snapshot.groupRowsBy) this.use('group')?.setGroupBy(snapshot.groupRowsBy);
            if (snapshot.expandedGroups) this.use('group')?.setExpandedKeys(snapshot.expandedGroups);
            if (snapshot.expandedKeys) this.use('tree')?.setExpandedKeys(snapshot.expandedKeys);
            if (snapshot.expandedRows) this.use('detail')?.setExpandedKeys(snapshot.expandedRows);
            if (snapshot.plugins) this.#registry.restorePluginState(snapshot.plugins);
        });
    }

    /** Normalizes a sort as the sort plugin does, for callers that hold a sort model. */
    static normalizeSort = normalizeSort;
    /** The sort after a click, as a pure function. */
    static toggleSortMeta = toggleSortMeta;
    /** Fills a template with parameters. */
    static fillText = fillText;
}

/** Makes an engine. */
export function createDataGridEngine<TRow = unknown>(options: DataGridEngineOptions<TRow> = {}, clock?: DataGridClock): DataGridEngine {
    return new DataGridEngine(options as DataGridEngineOptions, clock);
}
