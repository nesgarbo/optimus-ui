import {
    ChangeDetectionStrategy,
    Component,
    Directive,
    Injector,
    TemplateRef,
    Renderer2,
    afterNextRender,
    booleanAttribute,
    computed,
    effect,
    afterEveryRender,
    inject,
    input,
    model,
    numberAttribute,
    output,
    runInInjectionContext,
    signal,
    untracked
} from '@angular/core';
import { isPlatformServer } from '@angular/common';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import type {
    DataGridPivotLayout,
    DataGridChangeTarget,
    DataGridChangesState,
    DataGridColumnState,
    DataGridActiveCell,
    DataGridAnnouncement,
    DataGridColumnDef,
    DataGridColumnReorderEvent,
    DataGridColumnResizeEndEvent,
    DataGridDataKey,
    DataGridDataMode,
    DataGridCsvOptions,
    DataGridDensity,
    DataGridEditMode,
    DataGridExportOptions,
    DataGridExportResult,
    DataGridHtmlOptions,
    DataGridSearchMatch,
    DataGridSearchOptions,
    DataGridSearchQuery,
    DataGridSearchState,
    DataGridTrackedChange,
    DataGridXlsxOptions,
    XlsxSheetInput,
    DataGridEngineOptions,
    DataGridFilterEvent,
    DataGridFilterGroup,
    DataGridFilterMeta,
    DataGridKey,
    DataGridLiveSortMode,
    DataGridLocaleText,
    DataGridPluginEntry,
    DataGridPluginErrorEvent,
    DataGridRowEvent,
    DataGridRowHeight,
    DataGridRowSelectable,
    DataGridRowWindow,
    DataGridRowsAddEvent,
    DataGridRowsRemoveEvent,
    DataGridScrollAlign,
    DataGridScrollTarget,
    DataGridSelection,
    DataGridSelectionChangeEvent,
    DataGridSelectionMode,
    DataGridSelectionUnit,
    DataGridSortEvent,
    DataGridSortMeta,
    DataGridSortMode,
    DataGridTransaction,
    DataGridTransactionResult,
    DataGridStateSaveError,
    DataGridStateSection,
    DataGridStateSnapshot,
    DataGridStateStorageOption
} from '@openng/optimus-ui/types/datagrid';
import { DataGridColumnDragState } from './datagrid-column-drag';
import { DataGridEngine, EMPTY_SELECTION, createDataGridEngine, historyPlugin, isColumnarSource, type DataGridEventName } from './core';
import { DATA_GRID_CONTEXT, DATA_GRID_DEFAULTS, DATA_GRID_PLUGINS, dataGridVarName, type DataGridClassMap, type DataGridPassThroughMergeOptions, type DataGridRootPassThrough } from './datagrid-context';
import { dataGridPrint, type DataGridPrintHandle } from './datagrid-export-parts';
import { DataGridEditController, dataGridEditOptions } from './datagrid-edit-controller';
import { DataGridSearchHighlight } from './datagrid-search-highlight';
import { DataGridRangeController } from './datagrid-range';
import { DataGridStyle } from './style/datagridstyle';
import { requestFrame } from './core/frame';

/** An input that has no engine feature yet: its plugin is not built, so the grid accepts the value and reports the missing plugin. */
type Loose = unknown;

/** The inputs that need a plugin, with the plugin that owns them: setting one with no such plugin logs one console.error naming it. */
const INPUT_PLUGINS: ReadonlyArray<{ readonly input: string; readonly plugin: string; readonly factory: string; readonly feature: string }> = [
    { feature: 'the treeMode input', factory: 'treePlugin', input: 'treeMode', plugin: 'tree' },
    { feature: 'the pivotMode input', factory: 'pivotPlugin', input: 'pivotMode', plugin: 'pivot' },
    { feature: 'the editMode input', factory: 'editingPlugin', input: 'editMode', plugin: 'editing' },
    { feature: 'the cellEditable input', factory: 'editingPlugin', input: 'cellEditable', plugin: 'editing' },
    { feature: 'the validate input', factory: 'editingPlugin', input: 'validate', plugin: 'editing' },
    { feature: 'the history input', factory: 'historyPlugin', input: 'history', plugin: 'history' },
    { feature: 'the dataSource input', factory: 'serverPlugin', input: 'dataSource', plugin: 'server' },
    { feature: 'the liveSort input', factory: 'liveDataPlugin', input: 'liveSortActive', plugin: 'live' },
    { feature: 'the fillHandle input', factory: 'fillHandlePlugin', input: 'fillHandle', plugin: 'fillHandle' },
    { feature: 'the acceptDrop input', factory: 'rowDropPlugin', input: 'acceptDrop', plugin: 'rowDrop' },
    { feature: 'the reorderableColumns input', factory: 'columnReorderPlugin', input: 'reorderableColumns', plugin: 'columnReorder' },
    { feature: 'the resizableColumns input', factory: 'columnResizePlugin', input: 'resizableColumns', plugin: 'columnResize' },
    { feature: 'the revealTruncated input', factory: 'revealTruncatedPlugin', input: 'revealTruncated', plugin: 'revealTruncated' },
    { feature: 'the rowCommands input', factory: 'rowCommandsPlugin', input: 'rowCommands', plugin: 'rowCommands' },
    { feature: 'the paginator input', factory: 'paginationPlugin', input: 'paginator', plugin: 'pagination' },
    { feature: 'the frozenValue input', factory: 'frozenPlugin', input: 'frozenValue', plugin: 'frozen' }
];

/** Where a visible column sits: its place, its frozen edge and the offset it sticks at. */
export interface DataGridColumnInfo {
    /** Place among the visible columns, from 1. */
    index: number;
    /** Offset in px of a frozen column from its edge. */
    inset: number;
    /** Whether the column is the one next to the scrolling columns. */
    seam: boolean;
    side: false | 'start' | 'end';
    width: number;
}

const DENSITY_ROW_HEIGHT: Record<DataGridDensity, number> = { comfortable: 48, compact: 32, standard: 40 };

/** The columns of a grid given as data. */
export type DataGridRootColumn<TRow = any> = DataGridColumnDef<TRow>;

/** The key of a row: the field that holds it or a function that makes it. */
export type DataGridRootDataKey<TRow = any> = DataGridDataKey<TRow>;

/** What the root reads from the rows. */
export type DataGridData<TRow = any> = ReadonlyArray<TRow> | null;

/** The most rows the server draws for `initialRows`. */
const MAX_INITIAL_ROWS = 500;

function sameWindow(a: { rowStart: number; rowEnd: number; colStart: number; colEnd: number; offsetX: number; offsetY: number; scrollHeight: number; scrollWidth: number }, b: typeof a): boolean {
    return a.rowStart === b.rowStart && a.rowEnd === b.rowEnd && a.colStart === b.colStart && a.colEnd === b.colEnd && a.offsetX === b.offsetX && a.offsetY === b.offsetY && a.scrollHeight === b.scrollHeight && a.scrollWidth === b.scrollWidth;
}

/** The parts whose class name is not the part name. */
export const DATA_GRID_PART_CLASS_ALIAS: Readonly<Record<string, string>> = {
    'alert-region': 'live-region',
    'footer-cell': 'group-cell',
    'row-drag-ghost': 'row-reorder-ghost',
    'row-drop-indicator': 'row-reorder-indicator'
};

/** The shared code of `p-data-grid-root` and `[pDataGridRoot]`: the engine, the inputs, the outputs and the methods of the grid. */
@Directive({
    standalone: true,
    host: {
        'data-scope': 'datagrid',
        'data-part': 'root',
        '[class]': 'rootClass()',
        '[attr.data-density]': 'density()',
        '[attr.data-selection-mode]': 'selectionMode()',
        '[attr.data-striped-rows]': 'stripedRows() ? "" : null',
        '[attr.data-show-gridlines]': 'showGridlines() ? "" : null',
        '[attr.data-row-hover]': 'rowHover() ? "" : null',
        '[attr.data-highlight-on-select]': 'highlightOnSelect() ? "" : null',
        '[attr.data-tool-panel]': 'toolPanels() > 0 ? "" : null',
        '[attr.data-resizable-columns]': 'resizableColumns() ? "" : null',
        '[attr.data-column-hover]': 'columnHover() ? "" : null',
        '[attr.data-loading]': 'loadingNow() ? "" : null',
        '[attr.data-computing]': 'computing() ? "" : null',
        '[attr.data-row-height]': 'rowHeightMode()',
        '[attr.data-header-height]': 'headerRowHeight() === "auto" ? "auto" : null',
        '[style.--px-data-grid-row-height]': 'rowHeightVar()',
        '[style.--px-data-grid-header-row-height]': 'headerHeightVar()'
    }
})
export abstract class DataGridRootBase<TRow = any> extends BaseComponent<DataGridRootPassThrough> {
    componentName = 'DataGrid';

    /** @internal */
    _componentStyle = inject(DataGridStyle);

    readonly injector2 = inject(Injector);
    private readonly renderer2 = inject(Renderer2);
    private readonly defaults = inject(DATA_GRID_DEFAULTS, { optional: true });
    /** The defaults of one part by its name in the `pt`. @internal */
    partDefaultsFor(part: string): Record<string, unknown> | undefined {
        return this.defaults?.parts?.[part];
    }

    /** What `provideDataGridDefaults({ parts: { root } })` gives an input the grid leaves unbound. */
    protected partDefault<T>(name: string, fallback: T): T {
        const root = this.defaults?.parts?.['root'];
        return (root && name in root ? root[name] : fallback) as T;
    }
    private readonly pluginsProvider = inject(DATA_GRID_PLUGINS, { optional: true });

    // ----------------------------------------------------------------------------------------------------------------------------------
    // Inputs
    // ----------------------------------------------------------------------------------------------------------------------------------

    /** Whether the grid takes dropped rows and text. Needs `rowDropPlugin()`. @group Props */
    readonly acceptDrop = input(this.partDefault('acceptDrop', false), { transform: booleanAttribute });
    /** The accessible name of the grid. @group Props */
    readonly ariaLabel = input<string | undefined>(this.partDefault('ariaLabel', undefined));
    /** Id of an element that names the grid. @group Props */
    readonly ariaLabelledby = input<string | undefined>(this.partDefault('ariaLabelledby', undefined));
    /** Fits every column to its header and the rows drawn on the first frame that draws rows. @group Props */
    readonly autosizeOnData = input(this.partDefault('autosizeOnData', false), { transform: booleanAttribute });
    /** Rows per request in `server` and `infinite` mode. @group Props */
    readonly blockSize = input<number | undefined>(this.partDefault('blockSize', undefined));
    /** Whether a cell can be edited. @group Props */
    readonly cellEditable = input<((row: TRow, field: string) => boolean) | undefined>(this.partDefault('cellEditable', undefined));
    /** Function returning the span of a data cell. @group Props */
    readonly cellSpan = input<Loose>(this.partDefault('cellSpan', undefined));
    /** Application classes by part name, laid over the `classes` of `provideDataGridDefaults`. @group Props */
    readonly classes = input<DataGridClassMap | undefined>(undefined);
    /** Classes added to the part's element after the grid's own. @group Props */
    readonly className = input<string | undefined>(undefined);
    /** What the grid's class names start with instead of `p`. @group Props */
    readonly classPrefix = input<string | undefined>(undefined);
    /** Whether the column under the pointer highlights. @group Props */
    readonly columnHover = input(this.partDefault('columnHover', false), { transform: booleanAttribute });
    /** How a column resize affects the neighbour column. @group Props */
    readonly columnResizeMode = input<'fit' | 'expand'>(this.partDefault('columnResizeMode', 'fit'));
    /** The columns as data. @group Props */
    readonly columns = input<ReadonlyArray<DataGridRootColumn<TRow>> | null>(this.partDefault('columns', null));
    /** Whether a copy writes the header names. @group Props */
    readonly copyHeaders = input(this.partDefault('copyHeaders', false), { transform: booleanAttribute });
    /** The rows. @group Props */
    readonly data = input<DataGridData<TRow> | Loose>(this.partDefault('data', null));
    /** The field that identifies a row, or a function that makes its key. @group Props */
    readonly dataKey = input.required<DataGridRootDataKey<TRow>>();
    /** How the grid gets its rows. @group Props */
    readonly dataMode = input<DataGridDataMode>(this.partDefault('dataMode', 'client'));
    /** Where rows come from in `server` and `infinite` mode. @group Props */
    readonly dataSource = input<Loose>(this.partDefault('dataSource', null));
    /** Height in px of a detail panel. @group Props */
    readonly detailHeight = input<number | undefined>(this.partDefault('detailHeight', undefined));
    /** Whether dragging a column onto an edge freezes it. @group Props */
    readonly dragToPin = input(this.partDefault('dragToPin', true), { transform: booleanAttribute });
    /** What happens to an open edit when the data changes. @group Props */
    readonly editOnDataChange = input<'keep' | 'cancel' | 'commit'>(this.partDefault('editOnDataChange', 'keep'));
    /** Edit mode of the grid. @group Props */
    readonly editMode = input<'cell' | 'row' | undefined>(this.partDefault('editMode', undefined));
    /** What opens an edit. @group Props */
    readonly editTrigger = input<'click' | 'dblclick' | 'key' | undefined>(this.partDefault('editTrigger', undefined));
    /** Height in px assumed for an `auto` row until it is measured. @group Props */
    readonly estimatedRowHeight = input<number | string | undefined>(this.partDefault('estimatedRowHeight', undefined));
    /** Most rows an export may hold. @group Props */
    readonly exportLimit = input(this.partDefault('exportLimit', 1_000_000), { transform: numberAttribute });
    /** Whether the selected range shows a fill handle. @group Props */
    readonly fillHandle = input(this.partDefault('fillHandle', false), { transform: booleanAttribute });
    /** Milliseconds a filter input waits after the last keystroke. @group Props */
    readonly filterDelay = input<number | undefined>(this.partDefault('filterDelay', undefined));
    /** The columns of a grid that has no `provideDataGridDefaults`; whether they fill the width. @group Props */
    readonly fillWidth = input<boolean | undefined>(undefined);
    /** Rows that stay frozen under the header. @group Props */
    readonly frozenValue = input<ReadonlyArray<unknown> | undefined>(this.partDefault('frozenValue', undefined));
    /** Rows that stay frozen above the footer. @group Props */
    readonly frozenBottomValue = input<ReadonlyArray<unknown> | undefined>(this.partDefault('frozenBottomValue', undefined));
    /** The fields the global filter looks at. @group Props */
    readonly globalFilterFields = input<ReadonlyArray<string> | undefined>(this.partDefault('globalFilterFields', undefined));
    /** Field that counts the rows of a group. @group Props */
    readonly groupCountField = input<string | undefined>(this.partDefault('groupCountField', undefined));
    /** Height of the header row. @group Props */
    readonly headerRowHeight = input<string | number | undefined>(this.partDefault('headerRowHeight', undefined));
    /** Selected rows are highlighted. @group Props */
    readonly highlightOnSelect = input(this.partDefault('highlightOnSelect', true), { transform: booleanAttribute });
    /** A history shared with other grids. @group Props */
    readonly history = input<Loose>(this.partDefault('history', undefined));
    /** Rows drawn before the first measure. @group Props */
    readonly initialRows = input(this.partDefault('initialRows', 0), { transform: numberAttribute });
    /** A state the grid starts from. @group Props */
    readonly initialState = input<DataGridStateSnapshot | undefined>(this.partDefault('initialState', undefined));
    /** When a change to a sorted column moves its row. @group Props */
    readonly liveSort = input<DataGridLiveSortMode>(this.partDefault('liveSort', 'immediate'));
    /** Milliseconds of the `interval` live sort. @group Props */
    readonly liveSortInterval = input<number | undefined>(this.partDefault('liveSortInterval', undefined));
    /** Loads the children of a node. @group Props */
    readonly loadChildren = input<((key: DataGridKey) => unknown) | undefined>(this.partDefault('loadChildren', undefined));
    /** Shows the `p-data-grid-loading` part and marks the grid busy. @group Props */
    readonly loading = input(this.partDefault('loading', false), { transform: booleanAttribute });
    /** The locale of formatting, collation and case folding. @group Props */
    readonly locale = input<string | undefined>(undefined);
    /** Texts the grid shows or announces. @group Props */
    readonly localeText = input<Partial<DataGridLocaleText> | undefined>(undefined);
    /** Most blocks the cache keeps. @group Props */
    readonly maxBlocks = input<string | number | undefined>(this.partDefault('maxBlocks', undefined));
    /** Whether a plain click selects one row and Ctrl or Cmd adds. @group Props */
    readonly metaKeySelection = input(this.partDefault('metaKeySelection', false), { transform: booleanAttribute });
    /** Whether rows and columns animate when they move. @group Props */
    readonly motion = input<'auto' | 'on' | 'off'>(this.partDefault('motion', 'auto'));
    /** Makes the rows that `insertRow` and `duplicateRows` add. @group Props */
    readonly newRow = input<((source: TRow | null) => TRow) | undefined>(this.partDefault('newRow', undefined));
    /** The nonce of the content security policy. @group Props */
    readonly nonce = input<string | undefined>(undefined);
    /** Where empty values sort. @group Props */
    readonly nullOrder = input<'first' | 'last' | undefined>(this.partDefault('nullOrder', undefined));
    /** Types the rows of the template contexts. @group Props */
    readonly of = input<Loose>(this.partDefault('of', undefined));
    /** Shows one page of the view. @group Props */
    readonly paginator = input(this.partDefault('paginator', false), { transform: booleanAttribute });
    /** Builds the key index while the browser is idle. @group Props */
    readonly prepareKeys = input(this.partDefault('prepareKeys', false), { transform: booleanAttribute });
    /** Most rows a print may hold. @group Props */
    readonly printLimit = input<number | undefined>(this.partDefault('printLimit', undefined));
    /** Plugins added to sort, filter and selection. @group Props */
    readonly plugins = input<ReadonlyArray<DataGridPluginEntry> | undefined>(this.partDefault('plugins', undefined));
    /** Whether a third click on a sorted column removes the sort. @group Props */
    readonly removableSort = input(this.partDefault('removableSort', false), { transform: booleanAttribute });
    /** Whether columns can be dragged and moved with the keyboard. @group Props */
    readonly reorderableColumns = input(this.partDefault('reorderableColumns', false), { transform: booleanAttribute });
    /** Whether rows can be dragged and moved with the keyboard. @group Props */
    readonly reorderableRows = input(this.partDefault('reorderableRows', false), { transform: booleanAttribute });
    /** Milliseconds a server request waits. @group Props */
    readonly requestDelay = input<number | undefined>(this.partDefault('requestDelay', undefined));
    /** Whether columns can be resized by their handles. @group Props */
    readonly resizableColumns = input(this.partDefault('resizableColumns', false), { transform: booleanAttribute });
    /** Whether a sorted grid re-sorts an edited row at once. @group Props */
    readonly resortOnEdit = input(this.partDefault('resortOnEdit', true), { transform: booleanAttribute });
    /** Whether to show the whole text of a truncated cell on hover. @group Props */
    readonly revealTruncated = input(this.partDefault('revealTruncated', false), { transform: booleanAttribute });
    /** Function returning a class for a row. @group Props */
    readonly rowClassName = input<((row: TRow, index: number) => string | undefined | null) | undefined>(this.partDefault('rowClassName', undefined));
    /** Whether Insert and Delete add and remove rows. @group Props */
    readonly rowCommands = input(this.partDefault('rowCommands', false), { transform: booleanAttribute });
    /** A test of a whole row. @group Props */
    readonly rowFilter = input<((row: TRow) => boolean) | null | undefined>(this.partDefault('rowFilter', undefined));
    /** The height of a row: pixels, a function or `auto`. @group Props */
    readonly rowHeight = input<string | number | ((item: TRow, index: number) => number | null | undefined) | null | undefined>(this.partDefault('rowHeight', 40));
    /** Whether rows highlight under the pointer. @group Props */
    readonly rowHover = input(this.partDefault('rowHover', false), { transform: booleanAttribute });
    /** Which rows can be selected. @group Props */
    readonly rowSelectable = input<DataGridRowSelectable<TRow> | undefined>(this.partDefault('rowSelectable', undefined));
    /** The field whose equal neighbours merge into one tall cell. @group Props */
    readonly rowSpanField = input<string | undefined>(this.partDefault('rowSpanField', undefined));
    /** The page sizes the paginator offers. @group Props */
    readonly rowsPerPageOptions = input<ReadonlyArray<number> | undefined>(this.partDefault('rowsPerPageOptions', undefined));
    /** Whether the view keeps its place when rows are added above. @group Props */
    readonly scrollAnchoring = input<'auto' | 'off'>(this.partDefault('scrollAnchoring', 'auto'));
    /** Whether clicks, select all and the selection keys are on. @group Props */
    readonly selectionMode = input<DataGridSelectionMode | null>(this.partDefault('selectionMode', null));
    /** Whether select all covers the page only. @group Props */
    readonly selectionPageOnly = input(this.partDefault('selectionPageOnly', false), { transform: booleanAttribute });
    /** What a selection holds. @group Props */
    readonly selectionUnit = input<DataGridSelectionUnit>(this.partDefault('selectionUnit', 'row'));
    /** Draws a line between cells and rows. @group Props */
    readonly showGridlines = input(this.partDefault('showGridlines', false), { transform: booleanAttribute });
    /** How a click on a column header changes the sort. @group Props */
    readonly sortMode = input<DataGridSortMode>(this.partDefault('sortMode', 'multiple'));
    /** Key the sections of `stateSections` are saved under. @group Props */
    readonly stateKey = input<string | undefined>(this.partDefault('stateKey', undefined));
    /** The sections the state keeps. @group Props */
    readonly stateSections = input<ReadonlyArray<DataGridStateSection> | undefined>(this.partDefault('stateSections', undefined));
    /** Where `stateKey` keeps the state. @group Props */
    readonly stateStorage = input<DataGridStateStorageOption>(this.partDefault('stateStorage', 'local'));
    /** Keeps the group rows of the first visible row under the header. @group Props */
    readonly stickyGroupRows = input(this.partDefault('stickyGroupRows', false), { transform: booleanAttribute });
    /** Alternates the background of the rows. @group Props */
    readonly stripedRows = input(this.partDefault('stripedRows', false), { transform: booleanAttribute });
    /** How the grid takes the keyboard focus. @group Props */
    readonly tabNavigation = input<'cell' | 'grid'>(this.partDefault('tabNavigation', 'grid'));
    /** The IANA time zone of dates. @group Props */
    readonly timeZone = input<string | undefined>(this.partDefault('timeZone', undefined));
    /** Whether the data is tree nodes. @group Props */
    readonly treeMode = input(this.partDefault('treeMode', false), { transform: booleanAttribute });
    /** The message for a value a cell must not take. @group Props */
    readonly validate = input<Loose>(this.partDefault('validate', undefined));
    /** The message for a row that must not be saved. @group Props */
    readonly validateRow = input<Loose>(this.partDefault('validateRow', undefined));
    /** Keys of the rows with an open edit. @group Props */
    readonly editingKeys = model<Readonly<Record<string, boolean>> | undefined>(this.partDefault('editingKeys', undefined));

    // Models: an input and the output `<name>Change`.

    /** The sort. @group Props */
    readonly sort = model<ReadonlyArray<DataGridSortMeta>>(this.partDefault('sort', []));
    /** The selection. @group Props */
    readonly selection = model<DataGridSelection>(this.partDefault('selection', EMPTY_SELECTION));
    /** The column filters. @group Props */
    readonly filters = model<DataGridFilterMeta>(this.partDefault('filters', {}));
    /** The filter query across columns. @group Props */
    readonly filterQuery = model<DataGridFilterGroup | null>(this.partDefault('filterQuery', null));
    /** The text of the global filter. @group Props */
    readonly globalFilter = model<string | undefined>(this.partDefault('globalFilter', undefined));
    /** The page shown, counted from 0. @group Props */
    readonly page = model(this.partDefault('page', 0));
    /** Rows per page. @group Props */
    readonly rows = model(this.partDefault('rows', 10));
    /** Row height preset. @group Props */
    readonly density = model<DataGridDensity>(this.partDefault('density', 'standard'));
    /** The width, order, visibility and frozen edge of every column, to save and restore. Two-way. @group Props */
    readonly columnState = model<DataGridColumnState[] | undefined>(this.partDefault('columnState', undefined));
    /** Keys of the expanded groups. @group Props */
    readonly expandedGroups = model<ReadonlyArray<string> | undefined>(this.partDefault('expandedGroups', undefined));
    /** Keys of the expanded nodes. @group Props */
    readonly expandedKeys = model<ReadonlyArray<DataGridKey> | undefined>(this.partDefault('expandedKeys', undefined));
    /** Keys of the expanded detail rows. @group Props */
    readonly expandedRows = model<ReadonlyArray<DataGridKey> | undefined>(this.partDefault('expandedRows', undefined));
    /** The fields the rows are grouped by. @group Props */
    readonly groupRowsBy = model<ReadonlyArray<string> | undefined>(this.partDefault('groupRowsBy', undefined));
    /** Whether pivot mode is on. @group Props */
    readonly pivotMode = model<boolean | undefined>(this.partDefault('pivotMode', undefined));
    /** The row fields of the pivot. @group Props */
    readonly pivotRows = model<ReadonlyArray<string> | undefined>(this.partDefault('pivotRows', undefined));
    /** The column fields of the pivot. @group Props */
    readonly pivotColumns = model<ReadonlyArray<unknown> | undefined>(this.partDefault('pivotColumns', undefined));
    /** The value fields of the pivot. @group Props */
    readonly pivotValues = model<ReadonlyArray<unknown> | undefined>(this.partDefault('pivotValues', undefined));

    // ----------------------------------------------------------------------------------------------------------------------------------
    // Outputs
    // ----------------------------------------------------------------------------------------------------------------------------------

    /** The active cell changed. @group Emits */
    readonly activeCellChange = output<DataGridActiveCell | null>();
    /** A cell edit is about to apply. @group Emits */
    readonly cellEdit = output<unknown>();
    /** A cell edit was cancelled. @group Emits */
    readonly cellEditCancel = output<unknown>();
    /** A cell edit completed. @group Emits */
    readonly cellEditComplete = output<unknown>();
    /** A cell edit started. @group Emits */
    readonly cellEditInit = output<unknown>();
    /** Cells were pasted. @group Emits */
    readonly cellsPaste = output<unknown>();
    /** Cells refused a value. @group Emits */
    readonly cellsRefused = output<unknown>();
    /** A column was moved. @group Emits */
    readonly columnReorder = output<DataGridColumnReorderEvent>();
    /** A column resize ended. @group Emits */
    readonly columnResizeEnd = output<DataGridColumnResizeEndEvent>();
    /** A copy needs the application. @group Emits */
    readonly copyRequest = output<unknown>();
    /** The last row came into view. @group Emits */
    readonly endReached = output<void>();
    /** An export needs the application. @group Emits */
    readonly exportRequest = output<unknown>();
    /** The user changed a filter. @group Emits */
    readonly filter = output<DataGridFilterEvent>();
    /** A request ended. @group Emits */
    readonly loadEnd = output<void>();
    /** A request started. @group Emits */
    readonly loadStart = output<void>();
    /** A plugin failed. @group Emits */
    readonly pluginError = output<DataGridPluginErrorEvent>();
    /** A print needs the application. @group Emits */
    readonly printRequest = output<unknown>();
    /** The grid drew its rows for the first time. @group Emits */
    readonly ready = output<void>();
    /** A request failed. @group Emits */
    readonly requestError = output<unknown>();
    /** A row was clicked. @group Emits */
    readonly rowClick = output<DataGridRowEvent<TRow>>();
    /** A row collapsed. @group Emits */
    readonly rowCollapse = output<unknown>();
    /** A row was right clicked. @group Emits */
    readonly rowContextMenu = output<DataGridRowEvent<TRow>>();
    /** A row was double clicked. @group Emits */
    readonly rowDoubleClick = output<DataGridRowEvent<TRow>>();
    /** A row drag ended. @group Emits */
    readonly rowDragEnd = output<unknown>();
    /** Rows were dropped. @group Emits */
    readonly rowDrop = output<unknown>();
    /** A row edit was cancelled. @group Emits */
    readonly rowEditCancel = output<unknown>();
    /** A row edit started. @group Emits */
    readonly rowEditInit = output<unknown>();
    /** A row edit was saved. @group Emits */
    readonly rowEditSave = output<unknown>();
    /** A row expanded. @group Emits */
    readonly rowExpand = output<unknown>();
    /** A row moved. @group Emits */
    readonly rowMove = output<unknown>();
    /** Rows were reordered. @group Emits */
    readonly rowReorder = output<unknown>();
    /** Rows were added. @group Emits */
    readonly rowsAdd = output<DataGridRowsAddEvent<TRow>>();
    /** Rows were removed. @group Emits */
    readonly rowsRemove = output<DataGridRowsRemoveEvent<TRow>>();
    /** The window of drawn rows changed. @group Emits */
    readonly rowWindowChange = output<DataGridRowWindow | null>();
    /** The first and last row the body draws, as view indexes, or null while it draws none. @group Props */
    readonly rowWindow = signal<DataGridRowWindow | null>(null);
    /** The user changed the selection. @group Emits */
    readonly selectionEvent = output<DataGridSelectionChangeEvent>();
    /** The user changed the sort. @group Emits */
    readonly sortEvent = output<DataGridSortEvent>();
    /** The state of the sections in `stateSections` once a change settles, with or without a `stateKey`; needs `statePlugin()`. @group Emits */
    readonly stateChange = output<DataGridStateSnapshot>();
    /** A stored state was restored. @group Emits */
    readonly stateRestore = output<DataGridStateSnapshot>();
    /** The state could not be saved. @group Emits */
    readonly stateSaveError = output<DataGridStateSaveError>();

    // ----------------------------------------------------------------------------------------------------------------------------------
    // Reactive state of the engine
    // ----------------------------------------------------------------------------------------------------------------------------------

    /** Changes when the data or the formatting changes. @internal */
    readonly dataTick = signal(0);
    /** Changes when the rows in view change: data, sort, filters, page, frozen rows. @internal */
    readonly orderTick = signal(0);
    /** Changes when the columns change. @internal */
    readonly columnsTick = signal(0);
    /** Changes when the viewport moves or the density changes. @internal */
    readonly viewportTick = signal(0);
    /** @internal */
    readonly selectionTick = signal(0);
    /** @internal */
    readonly focusTick = signal(0);
    /** @internal */
    readonly sortTick = signal(0);
    /** Changes when a request starts or ends, a worker job starts or ends, or the rows that arrived above change. @internal */
    readonly requestTick = signal(0);
    /** @internal */
    readonly filtersTick = signal(0);
    /** @internal */
    readonly paginationTick = signal(0);
    /** Changes when an edit opens or closes, a draft changes, the history moves or the tracked changes change. @internal */
    readonly editTick = signal(0);
    /** Changes when the search finds again or moves to another match. @internal */
    readonly searchTick = signal(0);
    /** How many tool panels sit in the grid: the root lays itself out beside them while there is one. */
    readonly toolPanels = signal(0);
    /** The element that scrolls; set by the table container. @internal */
    readonly container = signal<HTMLElement | null>(null);
    /** The view index of the row under the pointer, or -1. @internal */
    readonly hoverIndex = signal(-1);
    /** The field of the column under the pointer. @internal */
    readonly hoverField = signal<string | null>(null);
    /** Whether the table container scrolls: the rows under the pointer do not highlight then. @internal */
    readonly scrolling = signal(false);
    /** The row template of the body, which the frozen bodies draw too. @internal */
    readonly bodyRowTemplate = signal<TemplateRef<any> | null>(null);
    /** Whether the footer rows draw the totals: set by a footer row. @internal */
    readonly footerMode = signal(false);
    /** Whether a drag (resize, reorder) runs. @internal */
    readonly dragging = signal<'resize' | 'reorder' | null>(null);
    /** What a column drag shares with the indicator parts and the drop targets. @internal */
    readonly columnDrag = new DataGridColumnDragState();

    #engine: DataGridEngine | undefined;
    #columnStateJson = '';
    #regions: { status: HTMLElement; alert: HTMLElement } | null = null;
    #stop: Array<() => void> = [];

    /** The engine of the grid: created at the first read, with the inputs the root has then. */
    get engine(): DataGridEngine {
        if (!this.#engine) {
            // An engine made before the inputs reach the root (a button above the grid reads it) has no plugins: it is made again in `onInit`.
            this.#provisional = !this.#inited;
            this.#engine = this.createEngine();
        }
        return this.#engine;
    }

    #provisional = false;
    #inited = false;

    /** The resolved texts: the defaults, the grid's own. */
    readonly resolvedLocaleText = computed(() => ({ ...(this.defaults?.localeText ?? {}), ...(this.localeText() ?? {}) }) as Partial<DataGridLocaleText>);
    readonly resolvedLocale = computed(() => this.locale() ?? this.defaults?.locale);
    readonly isUnstyled = computed(() => this.unstyled() ?? this.defaults?.unstyled ?? false);
    readonly resolvedClasses = computed<DataGridClassMap>(() => ({ ...(this.defaults?.classes ?? {}), ...(this.classes() ?? {}) }));
    readonly resolvedPt = computed<DataGridRootPassThrough>(() => ({ ...(this.defaults?.pt ?? {}), ...((this.pt() as DataGridRootPassThrough | undefined) ?? {}) }));
    readonly resolvedPtOptions = computed(() => ({ ...(this.defaults?.ptOptions ?? {}), ...((this.ptOptions() as DataGridPassThroughMergeOptions | undefined) ?? {}) }));
    /** Widths a resize drag previews before it commits. @internal */
    readonly previewWidths = signal<ReadonlyMap<string, number> | null>(null);
    /** What the table container says about filling the width; it wins over the root. @internal */
    readonly containerFillWidth = signal<boolean | undefined>(undefined);
    readonly resolvedFillWidth = computed(() => this.containerFillWidth() ?? this.fillWidth() ?? this.defaults?.fillWidth ?? true);

    /** What the class names start with: `p` unless `classPrefix` says otherwise. */
    readonly resolvedClassPrefix = computed(() => this.classPrefix() ?? this.defaults?.classPrefix ?? 'p');

    /** The class names of a part: its own (none while unstyled) and the one `classes` gives it by its name in camel case. @internal */
    partClassOf(part: string): string {
        const alias = DATA_GRID_PART_CLASS_ALIAS[part] ?? part;
        const key = part.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
        const own = this.isUnstyled() ? '' : `${this.resolvedClassPrefix()}-data-grid-${alias}`;
        return [own, this.resolvedClasses()[key] ?? ''].filter(Boolean).join(' ');
    }

    readonly rootClass = computed(() => {
        const classes = this.resolvedClasses();
        return [this.isUnstyled() ? '' : `${this.resolvedClassPrefix() === 'p' ? 'p' : this.resolvedClassPrefix()}-data-grid`, classes['root'] ?? '', this.className() ?? ''].filter(Boolean).join(' ');
    });

    /** `auto` or `function` while the rows are not a fixed height. @internal */
    readonly rowHeightMode = computed(() => {
        const height = this.rowHeight();
        return height === 'auto' ? 'auto' : typeof height === 'function' ? 'function' : null;
    });

    readonly rowHeightVar = computed(() => {
        this.viewportTick();
        return `${this.engine.getBaseRowHeight()}px`;
    });

    readonly headerHeightVar = computed(() => {
        const height = this.headerRowHeight();
        return typeof height === 'number' ? `${height}px` : typeof height === 'string' && height !== 'auto' ? height : null;
    });

    /** The window of rows and columns to draw. @internal */
    readonly window = computed(
        () => {
            this.viewportTick();
            this.orderTick();
            this.columnsTick();
            this.dataTick();
            const engine = this.engine;
            const window = engine.getWindow();
            // Before the first measure there is no layout to tell how many rows fit (the server never has one): the grid draws the rows of `initialRows`,
            // and none by default. The browser draws the same rows before it measures, so hydration keeps the elements of the server.
            if (engine.viewport.height > 0) return window;
            return { ...window, offsetY: 0, rowEnd: this.#initialRowEnd(), rowStart: 0 };
        },
        { equal: sameWindow }
    );

    /** The view row the unmeasured window ends at: `initialRows` rows, at most 500, of client data with no frozen rows; 0 for any other grid. */
    #initialRowEnd(): number {
        const wanted = Math.min(MAX_INITIAL_ROWS, Math.max(0, Math.floor(this.initialRows())));
        if (wanted === 0 || this.dataMode() !== 'client') return 0;
        const index = this.engine.getRowIndex();
        if ((index.pinned ?? 0) > 0 || (index.pinnedBottom ?? 0) > 0) return 0;
        return Math.min(wanted, index.length);
    }

    /** The cell that holds the one tab stop: the active cell, or the first header cell. @internal */
    readonly tabStop = computed(() => {
        this.focusTick();
        this.columnsTick();
        this.orderTick();
        return this.engine.getTabStop();
    });

    /** The tracks of every row, the custom properties that place each column and the width of the table. @internal */
    readonly gridLayout = computed(() => {
        this.columnsTick();
        this.viewportTick();
        const window = this.window();
        const engine = this.engine;
        const columns = engine.columns;
        const start = columns.frozenStart();
        const center = columns.center();
        const end = columns.frozenEnd();
        const preview = this.previewWidths();
        const width = (field: string) => preview?.get(field) ?? engine.getColumnWidth(field);
        const tracks: string[] = [];
        const vars: Record<string, string> = {};
        const rendered: string[] = [];
        let total = 0;
        for (const field of columns.visible()) total += width(field);
        let index = 0;
        let line = 1;
        const place = (field: string, column: string) => {
            const name = dataGridVarName(field);
            vars[`--px-data-grid-col-${name}`] = column;
            vars[`--px-data-grid-show-${name}`] = 'visible';
            rendered.push(field);
        };
        for (const field of start) {
            tracks.push(`[dg-l${index}] ${width(field)}px`);
            place(field, `dg-l${index}`);
            index++;
            line++;
        }
        let leading = 0;
        for (let i = 0; i < window.colStart && i < center.length; i++) leading += width(center[i] as string);
        tracks.push(`[dg-spacer] ${leading}px`);
        line++;
        const shown = center.slice(window.colStart, window.colEnd);
        for (const field of shown) {
            tracks.push(`[dg-l${index}] ${width(field)}px`);
            place(field, `dg-l${index}`);
            index++;
            line++;
        }
        let trailing = 0;
        for (let i = window.colEnd; i < center.length; i++) trailing += width(center[i] as string);
        tracks.push(`${trailing}px`);
        line++;
        for (const field of end) {
            tracks.push(`[dg-l${index}] ${width(field)}px`);
            place(field, `dg-l${index}`);
            index++;
            line++;
        }
        const template = tracks.join(' ');
        vars['--px-data-grid-row-tracks'] = template;
        const info = new Map<string, DataGridColumnInfo>();
        let at = 0;
        let before = 0;
        for (const field of columns.visible()) {
            const side = start.includes(field) ? 'start' : end.includes(field) ? 'end' : false;
            info.set(field, { index: at + 1, inset: 0, seam: false, side, width: width(field) });
            at++;
        }
        for (const field of start) {
            const entry = info.get(field) as DataGridColumnInfo;
            entry.inset = before;
            entry.seam = field === start[start.length - 1];
            before += entry.width;
        }
        let after = 0;
        for (let i = end.length - 1; i >= 0; i--) {
            const entry = info.get(end[i] as string) as DataGridColumnInfo;
            entry.inset = after;
            entry.seam = i === 0;
            after += entry.width;
        }
        return { columns: info, rendered, tableWidth: total, template, vars };
    });

    // ----------------------------------------------------------------------------------------------------------------------------------

    constructor() {
        super();
        effect(() => this.pushOptions());
        // The column state the application sets is applied unless the grid wrote it itself.
        effect(() => {
            const state = this.columnState();
            if (!state) return;
            const json = JSON.stringify(state);
            if (json === untracked(() => this.#columnStateJson)) return;
            untracked(() => {
                this.#columnStateJson = json;
                this.engine.columns.applyState(state);
            });
        });
        effect(() => {
            this.checkInputPlugins();
        });
        effect(() => {
            this.autosizeOnData();
            this.window();
            untracked(() => this.#autosizeOnData());
        });
        afterNextRender(() => {
            this.engine.ready();
        });
        // Nothing flashes while the rows scroll: the cells wait and flash 150 ms after they rest.
        effect(() => {
            const scrolling = this.scrolling();
            untracked(() => {
                this.engine.use('flash')?.setScrolling(scrolling);
                if (!scrolling) this.scheduleFlash();
            });
        });
        afterEveryRender(() => {
            if (this.#engine?.use('flash')?.hasPending()) this.flashChangedCells();
            this.#highlight?.update();
        });
    }

    /** The class prefix is read once, with the first inputs, because the stylesheet is written with it. */
    override ngOnInit(): void {
        const prefix = untracked(() => this.resolvedClassPrefix());
        this._componentStyle.setClassPrefix(prefix);
        super.ngOnInit();
        if (prefix !== 'p') this._componentStyle.loadPrefixedStyle(this.$styleOptions);
        // The attribute of the pass-through id of the base component is not part of the DOM of the grid.
        this.el.nativeElement.removeAttribute(this.$attrSelector);
    }

    override onInit(): void {
        // Reading the engine here makes it with the inputs the grid was given.
        if (this.#engine && this.#provisional) {
            for (const stop of this.#stop.splice(0)) stop();
            this.#engine.destroy();
            this.#engine = undefined;
            const ticks = [this.dataTick, this.orderTick, this.columnsTick, this.viewportTick, this.selectionTick, this.focusTick, this.sortTick, this.filtersTick, this.paginationTick, this.editTick, this.searchTick];
            queueMicrotask(() => ticks.forEach((tick) => tick.update((n) => n + 1)));
        }
        this.#inited = true;
        this.#provisional = false;
        const engine = this.engine;
        this.setupRegions();
        // The announcer is the source: a message that waits for its delay (the selection, the row count) never goes through `engine.announce`.
        this.#stop.push(engine.announcer.subscribe((announcement) => this.writeAnnouncement(announcement)));
        this.listenInteraction();
        this.#edit = new DataGridEditController(this, this.el.nativeElement as HTMLElement);
        this.#range = new DataGridRangeController(this, this.el.nativeElement as HTMLElement);
        this.#highlight = new DataGridSearchHighlight(this, this.el.nativeElement as HTMLElement);
        this.pushOptions();
    }

    #edit: DataGridEditController | undefined;
    #range: DataGridRangeController | undefined;
    #highlight: DataGridSearchHighlight | undefined;

    override onDestroy(): void {
        this.#highlight?.destroy();
        this.#edit?.destroy();
        this.#range?.destroy();
        clearTimeout(this.#flashTimer);
        for (const stop of this.#stop.splice(0)) stop();
        this.#engine?.destroy();
    }

    /** A grid given a shared `history` needs no `historyPlugin()` of its own: it gets one. */
    private sharedHistoryPlugin(listed: readonly DataGridPluginEntry[]): DataGridPluginEntry[] {
        if (!untracked(() => this.history()) || listed.some((entry) => (Array.isArray(entry) ? entry[0] : entry).name === 'history')) return [];
        return [historyPlugin()];
    }

    private createEngine(): DataGridEngine {
        const injector = this.injector2;
        const fromProvider = this.pluginsProvider ? runInInjectionContext(injector, this.pluginsProvider) : [];
        const own = [...(untracked(() => this.plugins()) ?? []), ...this.sharedHistoryPlugin([...fromProvider, ...(untracked(() => this.plugins()) ?? [])])];
        const options = untracked(() => this.engineOptions());
        const engine = createDataGridEngine({ ...options, plugins: [...fromProvider, ...own] });
        this.bindEngine(engine);
        return engine;
    }

    private bindEngine(engine: DataGridEngine): void {
        // What read the plugins' state before the engine existed (a button outside the grid) reads it again now.
        queueMicrotask(() => {
            this.editTick.update((n) => n + 1);
            this.searchTick.update((n) => n + 1);
        });
        const bump = (tick: { update(fn: (n: number) => number): void }) => tick.update((n) => n + 1);
        const rowSlices = new Set(['data', 'sort', 'filters', 'pagination', 'frozen', 'order', 'group', 'detail']);
        engine.onChange((dirty) => {
            let rows = false;
            for (const slice of dirty) {
                if (rowSlices.has(slice)) rows = true;
                switch (slice) {
                    case 'data':
                        bump(this.dataTick);
                        break;
                    case 'columns':
                        bump(this.columnsTick);
                        break;
                    case 'viewport':
                        bump(this.viewportTick);
                        break;
                    case 'selection':
                        bump(this.selectionTick);
                        break;
                    case 'focus':
                        bump(this.focusTick);
                        break;
                    case 'sort':
                        bump(this.sortTick);
                        break;
                    case 'filters':
                        bump(this.filtersTick);
                        break;
                    case 'pagination':
                        bump(this.paginationTick);
                        break;
                    case 'editing':
                    case 'history':
                    case 'changes':
                        bump(this.editTick);
                        break;
                    default:
                        if (slice.startsWith('search')) bump(this.searchTick);
                        else if (slice.startsWith('editing') || slice.startsWith('history') || slice.startsWith('changes')) bump(this.editTick);
                    case 'server.state':
                    case 'worker.busy':
                        bump(this.requestTick);
                        break;
                }
            }
            if (rows) {
                bump(this.orderTick);
                if (dirty.has('data') || dirty.has('order')) this.applyScrollAdjust();
            }
        });
        const events = engine.events;
        const forward = <K extends DataGridEventName>(name: K, emit: (payload: never) => void) => this.#stop.push(events.on(name, emit as never));
        const emitters: Record<string, { emit(value: never): void }> = {
            activeCellChange: this.activeCellChange,
            cellEdit: this.cellEdit,
            cellEditCancel: this.cellEditCancel,
            cellEditComplete: this.cellEditComplete,
            cellEditInit: this.cellEditInit,
            cellsPaste: this.cellsPaste,
            cellsRefused: this.cellsRefused,
            columnReorder: this.columnReorder,
            columnResizeEnd: this.columnResizeEnd,
            copyRequest: this.copyRequest,
            endReached: this.endReached,
            exportRequest: this.exportRequest,
            filter: this.filter,
            loadEnd: this.loadEnd,
            loadStart: this.loadStart,
            pluginError: this.pluginError,
            printRequest: this.printRequest,
            ready: this.ready,
            requestError: this.requestError,
            rowClick: this.rowClick,
            rowCollapse: this.rowCollapse,
            rowContextMenu: this.rowContextMenu,
            rowDoubleClick: this.rowDoubleClick,
            rowDragEnd: this.rowDragEnd,
            rowDrop: this.rowDrop,
            rowEditCancel: this.rowEditCancel,
            rowEditInit: this.rowEditInit,
            rowEditSave: this.rowEditSave,
            rowExpand: this.rowExpand,
            rowMove: this.rowMove,
            rowReorder: this.rowReorder,
            rowsAdd: this.rowsAdd,
            rowsRemove: this.rowsRemove,
            rowWindowChange: this.rowWindowChange,
            selectionEvent: this.selectionEvent,
            sortEvent: this.sortEvent,
            stateChange: this.stateChange,
            stateRestore: this.stateRestore,
            stateSaveError: this.stateSaveError
        };
        for (const [name, emitter] of Object.entries(emitters)) forward(name as DataGridEventName, (payload) => emitter.emit(payload));
        this.#stop.push(events.on('rowWindowChange', (value) => this.rowWindow.set(value)));
        // The models follow the engine: a change by the user or by code updates the model, which a binding reads back.
        this.#stop.push(events.on('sortChange', (value) => this.sort.set(value)));
        this.#stop.push(events.on('selectionChange', (value) => this.selection.set(value)));
        this.#stop.push(events.on('filtersChange', (value) => this.filters.set(value)));
        this.#stop.push(events.on('filterQueryChange', (value) => this.filterQuery.set(value)));
        this.#stop.push(events.on('globalFilterChange', (value) => this.globalFilter.set(value)));
        this.#stop.push(events.on('pageChange', (value) => this.page.set(value)));
        this.#stop.push(events.on('rowsChange', (value) => this.rows.set(value)));
        this.#stop.push(events.on('densityChange', (value) => this.density.set(value)));
        this.#stop.push(events.on('editingKeysChange', (value) => this.editingKeys.set(value as Readonly<Record<string, boolean>>)));
        this.#stop.push(events.on('expandedGroupsChange', (value) => this.expandedGroups.set(value)));
        this.#stop.push(events.on('expandedKeysChange', (value) => this.expandedKeys.set(value)));
        this.#stop.push(events.on('expandedRowsChange', (value) => this.expandedRows.set(value)));
        this.#stop.push(events.on('groupRowsByChange', (value) => this.groupRowsBy.set(value)));
        this.#stop.push(events.on('pivotModeChange', (value) => this.pivotMode.set(value)));
        this.#stop.push(events.on('pivotRowsChange', (value) => this.pivotRows.set(value)));
        this.#stop.push(events.on('pivotColumnsChange', (value) => this.pivotColumns.set(value)));
        this.#stop.push(events.on('pivotValuesChange', (value) => this.pivotValues.set(value)));
        // The column state follows the model both ways; a state the grid wrote itself is not applied back.
        this.#stop.push(
            engine.columns.onChange(() => {
                const next = JSON.stringify(engine.columns.getState());
                if (next === this.#columnStateJson) return;
                this.#columnStateJson = next;
                this.columnState.set(JSON.parse(next));
            })
        );
    }

    /** The options of the group, tree, detail, pivot and row drop plugins: only the inputs that were given. */
    private structureOptions(): Partial<DataGridEngineOptions<TRow>> {
        const options: Partial<DataGridEngineOptions<TRow>> = {};
        const groupBy = this.groupRowsBy();
        if (groupBy !== undefined) options.groupRowsBy = groupBy;
        if (this.groupCountField() !== undefined) options.groupCountField = this.groupCountField();
        options.stickyGroupRows = this.stickyGroupRows();
        if (this.expandedGroups() !== undefined) options.expandedGroups = this.expandedGroups();
        if (this.expandedKeys() !== undefined) options.expandedKeys = this.expandedKeys();
        if (this.expandedRows() !== undefined) options.expandedRows = this.expandedRows();
        if (this.detailHeight() !== undefined) options.detailHeight = this.detailHeight() as number;
        options.treeMode = this.treeMode();
        if (this.loadChildren()) options.loadChildren = this.loadChildren() as (key: DataGridKey) => unknown;
        if (this.pivotMode() !== undefined) options.pivotMode = this.pivotMode();
        if (this.pivotRows() !== undefined) options.pivotRows = this.pivotRows();
        if (this.pivotColumns() !== undefined) options.pivotColumns = this.pivotColumns() as DataGridEngineOptions['pivotColumns'];
        if (this.pivotValues() !== undefined) options.pivotValues = this.pivotValues() as DataGridEngineOptions['pivotValues'];
        options.reorderableRows = this.reorderableRows();
        options.acceptDrop = this.acceptDrop();
        return options;
    }

    /** The key of the rows. A part that asks for the engine before the inputs of the grid are bound gets an engine that takes the key at the next push. */
    private readDataKey(): DataGridDataKey<TRow> {
        try {
            return this.dataKey() as DataGridDataKey<TRow>;
        } catch {
            return 'id' as DataGridDataKey<TRow>;
        }
    }

    /** The options the engine takes, read from the inputs. */
    private engineOptions(): DataGridEngineOptions<TRow> {
        const rowHeight = this.rowHeight();
        const header = this.headerRowHeight();
        const estimated = this.estimatedRowHeight();
        const toNumber = (value: unknown) => (typeof value === 'number' ? value : typeof value === 'string' && value !== '' && !Number.isNaN(Number(value)) ? Number(value) : undefined);
        const data = this.data() as readonly TRow[] | null;
        const options: DataGridEngineOptions<TRow> = {
            columnResizeMode: this.columnResizeMode(),
            data: isColumnarSource(data) ? (data as unknown as readonly TRow[]) : data && !Array.isArray(data) && typeof (data as { length?: unknown }).length !== 'number' ? ([] as readonly TRow[]) : (data as readonly TRow[] | null),
            dataKey: this.readDataKey(),
            dataMode: this.dataMode(),
            liveSort: this.liveSort(),
            prepareKeys: this.prepareKeys(),
            scrollAnchoring: this.scrollAnchoring(),
            density: this.density(),
            fillWidth: this.resolvedFillWidth(),
            metaKeySelection: this.metaKeySelection(),
            removableSort: this.removableSort(),
            rowSelectable: this.rowSelectable(),
            selectionMode: this.selectionMode(),
            selectionPageOnly: this.selectionPageOnly(),
            selectionUnit: this.selectionUnit(),
            sortMode: this.sortMode(),
            tabNavigation: this.tabNavigation(),
            ...(this.columns() !== null ? { columns: this.columns() } : {}),
            ...(rowHeight === 'auto' || typeof rowHeight === 'function' || typeof toNumber(rowHeight) === 'number' || rowHeight === null
                ? { rowHeight: (typeof rowHeight === 'string' && rowHeight !== 'auto' ? toNumber(rowHeight) : rowHeight) as DataGridRowHeight<TRow> | null }
                : {}),
            ...(estimated !== undefined && toNumber(estimated) !== undefined ? { estimatedRowHeight: toNumber(estimated) as number } : {}),
            ...(header === 'auto' ? { headerRowHeight: 'auto' as const } : toNumber(header) !== undefined ? { headerRowHeight: toNumber(header) as number } : {}),
            dataSource: (this.dataSource() ?? null) as never,
            ...(this.blockSize() !== undefined ? { blockSize: this.blockSize() as number } : {}),
            ...(this.maxBlocks() !== undefined ? { maxBlocks: Number(this.maxBlocks()) } : {}),
            ...(this.requestDelay() !== undefined ? { requestDelay: this.requestDelay() as number } : {}),
            ...(this.liveSortInterval() !== undefined ? { liveSortInterval: this.liveSortInterval() as number } : {}),
            ...this.structureOptions(),
            ...dataGridEditOptions(this),
            ...(this.globalFilterFields() ? { globalFilterFields: this.globalFilterFields() as readonly string[] } : {}),
            ...(this.resolvedLocale() ? { locale: this.resolvedLocale() as string } : {}),
            ...(this.timeZone() ? { timeZone: this.timeZone() as string } : {}),
            ...(this.nullOrder() ? { nullOrder: this.nullOrder() as 'first' | 'last' } : {}),
            ...(this.stateKey() ? { stateKey: this.stateKey() as string, stateStorage: this.stateStorage() } : {}),
            ...(this.stateSections() ? { stateSections: this.stateSections() as readonly DataGridStateSection[] } : {}),
            ...(this.newRow() ? { newRow: this.newRow() as (source: TRow | null) => TRow } : {}),
            ...(Object.keys(this.resolvedLocaleText()).length > 0 ? { localeText: this.resolvedLocaleText() } : {}),
            ...(this.sort()?.length ? { sort: this.sort() } : {}),
            ...(Object.keys(this.filters() ?? {}).length ? { filters: this.filters() } : {}),
            ...(this.filterQuery() ? { filterQuery: this.filterQuery() } : {}),
            ...(this.globalFilter() ? { globalFilter: this.globalFilter() as string } : {}),
            ...(this.selection() && this.selection() !== EMPTY_SELECTION ? { selection: this.selection() } : {}),
            ...(this.paginator() ? { paginator: true, page: this.page(), rows: this.rows() } : {}),
            ...(this.frozenValue() ? { frozenValue: this.frozenValue() as readonly TRow[] } : {}),
            ...(this.frozenBottomValue() ? { frozenBottomValue: this.frozenBottomValue() as readonly TRow[] } : {}),
            ...(this.rowsPerPageOptions() ? { rowsPerPageOptions: this.rowsPerPageOptions() as readonly number[] } : {}),
            rtl: this.document.documentElement.dir === 'rtl' || this.el.nativeElement.closest?.('[dir="rtl"]') != null,
            ssr: isPlatformServer(this.platformId)
        };
        return options;
    }

    /** Pushes the inputs to the engine each time one changes. */
    private pushOptions(): void {
        const options = this.engineOptions();
        const columnsInput = this.columns();
        const initialPlugins = this.plugins();
        const dragToPin = this.dragToPin();
        // Before `onInit` the engine may be the provisional one a part read early: `onInit` pushes the options to the engine it makes.
        if (!this.#inited) return;
        const engine = this.engine;
        untracked(() => {
            const listed = [...(this.pluginsProvider ? runInInjectionContext(this.injector2, this.pluginsProvider) : []), ...(initialPlugins ?? [])];
            engine.setPlugins([...listed, ...this.sharedHistoryPlugin(listed)]);
            const partial: Partial<DataGridEngineOptions> = { ...(options as Partial<DataGridEngineOptions>) };
            // These read the models as the single source of what the grid shows now.
            partial.sort = this.sort() ?? [];
            partial.filters = this.filters() ?? {};
            partial.filterQuery = this.filterQuery();
            partial.globalFilter = this.globalFilter() ?? '';
            partial.selection = this.selection() ?? EMPTY_SELECTION;
            partial.columns = columnsInput as readonly DataGridColumnDef[] | null;
            delete (partial as { plugins?: unknown }).plugins;
            engine.setOptions(partial);
            if (this.paginator()) engine.setOptions({ page: this.page(), paginator: true, rows: this.rows() });
            this.writeLocale();
            engine.use('columnReorder')?.setDragToPin(dragToPin);
        });
    }

    // ----------------------------------------------------------------------------------------------------------------------------------
    // Live data: interaction, scroll anchoring and the flash of changed cells
    // ----------------------------------------------------------------------------------------------------------------------------------

    #flashTimer: ReturnType<typeof setTimeout> | undefined;

    /** Tells `liveDataPlugin()` when the pointer, the focus or a press is in the grid, so a held live sort waits for them to leave. */
    private listenInteraction(): void {
        const host = this.el.nativeElement as HTMLElement;
        const live = () => this.#engine?.use('live');
        const doc = this.document;
        const on = (target: EventTarget, name: string, fn: (event: any) => void) => {
            target.addEventListener(name, fn, { passive: true });
            this.#stop.push(() => target.removeEventListener(name, fn));
        };
        on(host, 'pointerenter', () => live()?.setInteraction('pointer', true));
        on(host, 'pointerleave', () => live()?.setInteraction('pointer', false));
        on(host, 'focusin', () => live()?.setInteraction('focus', true));
        on(host, 'focusout', (event: FocusEvent) => {
            if (!event.relatedTarget || !host.contains(event.relatedTarget as Node)) live()?.setInteraction('focus', false);
        });
        on(host, 'pointerdown', () => live()?.setInteraction('press', true));
        for (const name of ['pointerup', 'pointercancel']) on(doc, name, () => live()?.setInteraction('press', false));
    }

    /** Moves the scroller by the rows that arrived above the view, so what the reader looks at stays where it is. */
    private applyScrollAdjust(): void {
        const live = this.#engine?.use('live');
        if (!live) return;
        const target = live.takeScrollAdjust();
        const container = this.container();
        if (target === null || target === undefined || !container) return;
        if (container.scrollTop !== target) container.scrollTop = target;
    }

    private scheduleFlash(): void {
        clearTimeout(this.#flashTimer);
        if (!this.#engine?.use('flash')) return;
        this.#flashTimer = setTimeout(() => this.flashChangedCells(), 0);
    }

    /** Marks the cells a transaction changed with `data-flash`; only cells on screen, at most 500 in a frame. */
    private flashChangedCells(): void {
        const engine = this.#engine;
        const flash = engine?.use('flash');
        const motion = this.motion();
        if (!engine || !flash) return;
        if (motion === 'off') {
            flash.take(Number.MAX_SAFE_INTEGER);
            return;
        }
        const window = untracked(() => this.window());
        const visible = (key: DataGridKey): boolean => {
            const index = engine.getViewIndexOfKey(key);
            return index >= window.rowStart && index < window.rowEnd;
        };
        const cells = flash.take(500, visible);
        if (cells.length === 0) return;
        const reduced = motion === 'auto' && typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
        const duration = this.flashDuration();
        for (const cell of cells) {
            const element = this.getCellElement(engine.getViewIndexOfKey(cell.key), cell.field);
            if (!element) continue;
            const again = element.hasAttribute('data-flash');
            element.setAttribute('data-flash', cell.direction);
            if (again) element.toggleAttribute('data-flash-again');
            if (reduced) {
                element.setAttribute('data-flash-hold', '');
                const held = element as HTMLElement & { __dgFlash?: ReturnType<typeof setTimeout> };
                clearTimeout(held.__dgFlash);
                held.__dgFlash = setTimeout(() => this.clearFlash(element), duration);
            } else {
                element.removeAttribute('data-flash-hold');
                element.addEventListener('animationend', () => this.clearFlash(element), { once: true });
            }
        }
    }

    private clearFlash(element: Element): void {
        element.removeAttribute('data-flash');
        element.removeAttribute('data-flash-again');
        element.removeAttribute('data-flash-hold');
    }

    private flashDuration(): number {
        const raw = getComputedStyle(this.el.nativeElement as HTMLElement)
            .getPropertyValue('--p-data-grid-flash-duration')
            .trim();
        if (!raw) return 700;
        const value = parseFloat(raw);
        return Number.isNaN(value) ? 700 : raw.endsWith('ms') ? value : raw.endsWith('s') ? value * 1000 : value;
    }

    private writeLocale(): void {
        const text = this.resolvedLocaleText();
        if (Object.keys(text).length > 0) this.engine.setLocaleText(text);
    }

    /** Logs one console.error per plugin an input needs and the grid lacks. */
    private checkInputPlugins(): void {
        const values: Record<string, unknown> = {
            acceptDrop: this.acceptDrop(),
            cellEditable: this.cellEditable(),
            dataSource: this.dataSource(),
            editMode: this.editMode(),
            fillHandle: this.fillHandle(),
            frozenValue: (this.frozenValue()?.length ?? 0) > 0 ? true : (this.frozenBottomValue()?.length ?? 0) > 0,
            groupRowsBy: (this.groupRowsBy()?.length ?? 0) > 0,
            history: false,
            liveSortActive: this.liveSort() !== 'immediate',
            paginator: this.paginator(),
            pivotMode: this.pivotMode(),
            reorderableColumns: this.reorderableColumns(),
            resizableColumns: this.resizableColumns(),
            revealTruncated: this.revealTruncated(),
            rowCommands: this.rowCommands(),
            treeMode: this.treeMode(),
            validate: this.validate()
        };
        untracked(() => {
            for (const entry of INPUT_PLUGINS) {
                if (!values[entry.input]) continue;
                if (this.engine.hasPlugin(entry.plugin)) continue;
                this.engine.warnMissingPlugin(entry.plugin, entry.factory, entry.feature);
            }
        });
    }

    // ----------------------------------------------------------------------------------------------------------------------------------
    // Live regions
    // ----------------------------------------------------------------------------------------------------------------------------------

    private setupRegions(): void {
        const host = this.el.nativeElement as HTMLElement;
        if (this.#regions) return;
        const make = (part: string, role: string, live: string) => {
            const element = this.renderer2.createElement('div') as HTMLElement;
            this.renderer2.setAttribute(element, 'data-scope', 'datagrid');
            this.renderer2.setAttribute(element, 'data-part', part);
            this.renderer2.setAttribute(element, 'role', role);
            this.renderer2.setAttribute(element, 'aria-live', live);
            this.renderer2.setAttribute(element, 'aria-atomic', 'true');
            this.renderer2.addClass(element, `${this.resolvedClassPrefix()}-data-grid-live-region`);
            this.renderer2.appendChild(host, element);
            return element;
        };
        const status = make('live-region', 'status', 'polite');
        this.#regions = { alert: make('alert-region', 'alert', 'assertive'), status };
    }

    private writeAnnouncement(announcement: DataGridAnnouncement): void {
        const element = announcement.politeness === 'assertive' ? this.#regions?.alert : this.#regions?.status;
        if (!element) return;
        if (announcement.repeated) {
            element.textContent = '';
            queueMicrotask(() => (element.textContent = announcement.text));
        } else element.textContent = announcement.text;
    }

    // ----------------------------------------------------------------------------------------------------------------------------------
    // DOM helpers for the parts
    // ----------------------------------------------------------------------------------------------------------------------------------

    /** The element of a cell of the body by view index and field, while it is drawn. */
    getCellElement(index: number, field: string): HTMLElement | null {
        const host = this.el.nativeElement as HTMLElement;
        const cell = host.querySelector<HTMLElement>(`[data-part="row"][data-index="${index}"] [data-part="cell"][data-field="${CSS.escape(field)}"]`);
        if (cell) return cell;
        // A group row, a group footer and a detail panel hold one cell that stands for the row: the label cell covers the first columns.
        const own = host.querySelector<HTMLElement>(`:is([data-part="group-row"], [data-part="group-footer"], [data-part="detail-row"])[data-index="${index}"]`);
        if (!own) return null;
        const driven = own.querySelector<HTMLElement>(`[data-part="cell"][data-field="${CSS.escape(field)}"]:not([data-skip])`);
        return driven ?? own.querySelector<HTMLElement>('[data-part="group-cell"], [data-part="detail-cell"]');
    }

    /** The element of a body row by view index, while it is drawn. */
    getRowElement(index: number): HTMLElement | null {
        return (this.el.nativeElement as HTMLElement).querySelector<HTMLElement>(`:is([data-part="row"], [data-part="group-row"], [data-part="group-footer"], [data-part="detail-row"])[data-index="${index}"]`);
    }

    /** The header cell of a column. */
    headerElement(field: string): Element | undefined {
        return (this.el.nativeElement as HTMLElement).querySelector(`[data-part="thead-cell"][data-field="${CSS.escape(field)}"]`) ?? undefined;
    }

    /** Moves the browser focus to the active cell once it is drawn. @internal */
    focusActive(): void {
        const engine = this.engine;
        const position = engine.getFocusPosition();
        if (!position) return;
        const container = this.container();
        if (position.row >= 0 && container) this.scrollIntoView(position.row, position.field);
        const focus = () => {
            const target = position.row < 0 ? (this.headerElement(position.field) as HTMLElement | undefined) : this.getCellElement(position.row, position.field);
            if (!target) return;
            // A click opens an editor in the cell while this callback is queued: the focus is inside the open editor already (the original leaves it there).
            const inside = document.activeElement;
            if (target.hasAttribute('data-editing') && inside && inside !== target && target.contains(inside)) return;
            target.focus({ preventScroll: true });
        };
        // The cell may need a draw first: the window moves with the scroll.
        afterNextRender(focus, { injector: this.injector2 });
    }

    /** Moves the focus to the tab stop of the grid (the active cell, or the first header cell) once it is drawn. @internal */
    focusGrid(): void {
        const host = this.el.nativeElement as HTMLElement;
        afterNextRender(
            () => {
                const target = host.querySelector<HTMLElement>('[data-part="cell"][tabindex="0"], [data-part="thead-cell"][tabindex="0"]');
                target?.focus({ preventScroll: true });
            },
            { injector: this.injector2 }
        );
    }

    #physicalScrollLeft(container: HTMLElement, logical: number): number {
        return container.ownerDocument.defaultView?.getComputedStyle(container).direction === 'rtl' ? -logical : logical;
    }

    /** Scrolls the container so a cell is in view. @internal */
    scrollIntoView(viewIndex: number, field: string, align: DataGridScrollAlign = 'nearest'): void {
        const container = this.container();
        if (!container) return;
        const scroll = this.engine.scrollToCell(viewIndex, field, { align });
        if (!scroll) return;
        if (scroll.scrollTop !== container.scrollTop) container.scrollTop = scroll.scrollTop;
        // In a right-to-left grid the browser counts the scroll from the right edge, towards negative numbers; the engine counts it from the start edge.
        const left = scroll.scrollLeft === undefined ? undefined : this.#physicalScrollLeft(container, scroll.scrollLeft);
        if (left !== undefined && left !== container.scrollLeft) container.scrollLeft = left;
    }

    // ----------------------------------------------------------------------------------------------------------------------------------
    // Methods of the grid
    // ----------------------------------------------------------------------------------------------------------------------------------

    /** The fields of the columns the body draws now, in order. */
    renderedColumns(): ReadonlyArray<string> {
        return this.gridLayout().rendered;
    }

    /** The fields of the columns the header draws now, in order: the ones in the column window. */
    readonly headerColumns = computed<ReadonlyArray<string>>(() => this.gridLayout().rendered);
    /** Whether a filter, the search or the query narrows the rows. */
    readonly filtered = computed(() => {
        this.filtersTick();
        return this.engine.use('filter')?.isFiltered() ?? false;
    });
    /** What the server plugin says: a request is on its way, or the last one failed. @internal */
    readonly serverState = computed(() => {
        this.requestTick();
        return this.engine.use('server')?.state() ?? null;
    });
    /** Whether the `loading` input is on or a request is on its way. @internal */
    readonly loadingNow = computed(() => this.loading() || (this.serverState()?.busy ?? false));
    /** Whether a sort or a filter computes in the worker. */
    readonly computing = computed(() => {
        this.requestTick();
        return this.engine.use('worker')?.busy() ?? false;
    });
    /** Whether the grid loads or computes. */
    readonly busy = computed(() => this.loadingNow() || this.computing());
    /** The text of the global search. */
    readonly globalFilterText = computed(() => (typeof this.globalFilter() === 'string' ? (this.globalFilter() as string) : ''));

    /** Goes to a page. */
    setPage(page: number): boolean {
        return this.engine.setPage(page);
    }

    /** Changes the rows per page. */
    setRows(rows: number): boolean {
        return this.engine.setRows(rows);
    }

    frozenRowCount(): number {
        return this.engine.frozenRowCount();
    }

    frozenBottomRowCount(): number {
        return this.engine.frozenBottomRowCount();
    }

    setDensity(density: DataGridDensity): void {
        this.engine.setDensity(density);
    }

    setGlobalFilter(text: string): void {
        this.engine.setGlobalFilter(text);
    }

    clearFilters(): void {
        this.engine.clearFilters();
    }

    prepareFilter(fields?: ReadonlyArray<string>): void {
        this.engine.prepareFilter(fields);
    }

    sortColumn(field: string, order: 0 | 1 | -1, originalEvent?: Event): void {
        this.engine.sortColumn(field, order, originalEvent);
    }

    toggleSort(field: string, event?: Pick<MouseEvent, 'shiftKey' | 'ctrlKey' | 'metaKey'>): void {
        this.engine.toggleSort(field, event ?? {});
    }

    columnList(): ReadonlyArray<{ field: string; header: string; hidden: boolean }> {
        return this.engine.columnList();
    }

    total(field: string): unknown {
        return this.engine.total(field);
    }

    refresh(): void {
        this.engine.refresh();
    }

    resetRowHeights(): void {
        this.engine.resetRowHeights();
    }

    getActiveCell(): DataGridActiveCell | null {
        return this.engine.getActiveCell();
    }

    executeCommand(id: string, args?: Readonly<Record<string, unknown>>): boolean {
        return this.engine.executeCommand(id, args);
    }

    /** Makes a cell active, scrolls it into view and moves the focus there. */
    focusCell(key: DataGridKey, field: string): Promise<HTMLElement | null> {
        const position = this.engine.focusCell(key, field);
        if (!position) return Promise.resolve(null);
        this.focusActive();
        return new Promise((resolve) => {
            afterNextRender(() => resolve(this.getCellElement(position.row, position.field)), { injector: this.injector2 });
        });
    }

    getViewIndex(key: DataGridKey): number {
        return this.engine.getViewIndex(key);
    }

    getRowData(key: DataGridKey): TRow | undefined {
        return this.engine.getRowData(key) as TRow | undefined;
    }

    moveActiveCell(rows: number, columns: number): void {
        this.engine.moveActiveCell(rows, columns);
        this.focusActive();
    }

    titleOf(field: string): string {
        return this.engine.titleOf(field);
    }

    announce(message: string): void {
        this.engine.announce(message);
    }

    isDataColumn(field: string): boolean {
        return this.engine.isDataColumn(field);
    }

    sizeColumnsToFit(): void {
        this.engine.sizeColumnsToFit();
    }

    setColumnWidth(field: string, width: number): void {
        this.engine.setColumnWidth(field, width);
    }

    /** Fits columns to their content: the widest of the header and the rows drawn now. */
    /**
     * Fits columns to their content: the widest formatted text among the rows on screen and up to 1,000 other rows spread evenly over the
     * data, with the padding of the cell. A header counts the room of a sort icon. A column whose header is not drawn keeps its width.
     */
    autosizeColumns(fields?: ReadonlyArray<string>, originalEvent?: Event): void {
        const api = this.engine.use('columnResize');
        if (!api) return;
        const measure = this.columnMeasure();
        if (!measure) return;
        api.autosize(fields ?? this.engine.columns.visible(), measure, originalEvent);
    }

    /** What `autosizeOnData` fits: once, on the first frame that draws rows. */
    #autosizeOnDataDone = false;

    #autosizeOnData(): void {
        if (this.#autosizeOnDataDone || !this.autosizeOnData()) return;
        const window = this.window();
        if (window.rowEnd <= window.rowStart) return;
        this.#autosizeOnDataDone = true;
        const host = this.el.nativeElement as HTMLElement;
        const run = (attempt: number): void => {
            // The rows of the first frame are drawn after this render; wait for the cells before they are measured.
            if (!host.querySelector('[data-part="cell"]') && attempt < 20) {
                requestFrame(() => run(attempt + 1));
                return;
            }
            const api = this.engine.use('columnResize');
            const measure = api ? this.columnMeasure() : null;
            if (!api || !measure) return;
            api.setAutosizeOnData(true);
            api.runAutosizeOnData(measure);
        };
        afterNextRender(() => run(0), { injector: this.injector2 });
    }

    /** Measures the width a column needs: the widest of the header and the rows drawn now. @internal */
    private columnMeasure(): ((field: string) => number | null) | null {
        const host = this.el.nativeElement as HTMLElement;
        const engine = this.engine;
        const canvas = this.document.createElement('canvas').getContext('2d');
        if (!canvas) return null;
        const count = engine.getRowCount();
        const window = this.window();
        const sampled: number[] = [];
        const seen = new Set<number>();
        for (let i = window.rowStart; i < Math.min(window.rowEnd, count); i++) {
            sampled.push(i);
            seen.add(i);
        }
        const step = Math.max(1, Math.floor(count / 1000));
        for (let i = 0; i < count && sampled.length < 1000 + (window.rowEnd - window.rowStart); i += step) if (!seen.has(i)) sampled.push(i);
        const fontOf = (element: Element): string => {
            const styles = getComputedStyle(element);
            return `${styles.fontStyle} ${styles.fontWeight} ${styles.fontSize} ${styles.fontFamily}`;
        };
        const paddingOf = (element: Element): number => {
            const styles = getComputedStyle(element);
            return parseFloat(styles.paddingLeft) + parseFloat(styles.paddingRight) + parseFloat(styles.borderLeftWidth) + parseFloat(styles.borderRightWidth);
        };
        const widthOf = (text: string, font: string, letterSpacing: string): number => {
            canvas.font = font;
            canvas.letterSpacing = letterSpacing === 'normal' ? '0px' : letterSpacing;
            return canvas.measureText(text).width;
        };
        const measure = (field: string): number | null => {
            const selector = CSS.escape(field);
            const header = host.querySelector<HTMLElement>(`[data-part="thead-cell"][data-field="${selector}"]`);
            if (!header) return null;
            const body = host.querySelector<HTMLElement>(`[data-part="cell"][data-field="${selector}"]`);
            let widest = 0;
            if (body) {
                const font = fontOf(body);
                const spacing = getComputedStyle(body).letterSpacing;
                for (const index of sampled) {
                    const text = engine.getFormatted(index, field);
                    if (text) widest = Math.max(widest, widthOf(text, font, spacing));
                }
                widest += paddingOf(body);
            }
            const title = header.querySelector<HTMLElement>('[data-part="thead-title"]');
            const label = (title ?? header).textContent?.trim() ?? '';
            const headerFont = fontOf(title ?? header);
            let titleWidth = widthOf(label, headerFont, getComputedStyle(title ?? header).letterSpacing) + paddingOf(header);
            const sort = header.querySelector<HTMLElement>('[data-part="sort"]');
            if (sort && title) {
                const room = sort.getBoundingClientRect().width - title.getBoundingClientRect().width;
                if (room > 0) titleWidth += room;
            }
            return Math.max(widest, titleWidth);
        };
        return measure;
    }

    moveColumns(fields: ReadonlyArray<string>, toIndex: number, _originalEvent?: Event, _title?: string): void {
        this.engine.moveColumns(fields, toIndex);
    }

    clearSelection(): void {
        this.engine.clearSelection();
    }

    selectColumns(fields: ReadonlyArray<string>, add?: boolean, _originalEvent?: Event): boolean {
        return this.engine.selectColumns(fields, add);
    }

    getSelectedRows() {
        return this.engine.getSelectedRows<TRow>();
    }

    setColumnFrozen(field: string, frozen: false | 'start' | 'end'): void {
        this.engine.setColumnFrozen(field, frozen);
    }

    setColumnsHidden(fields: ReadonlyArray<string>, hidden: boolean): void {
        this.engine.setColumnsHidden(fields, hidden);
    }

    scrollToRow(target: DataGridScrollTarget, options?: { align?: DataGridScrollAlign }): Promise<HTMLElement | null> {
        const container = this.container();
        const scroll = this.engine.scrollToRow(target, options);
        if (!scroll || !container) return Promise.resolve(null);
        container.scrollTop = scroll.scrollTop;
        return new Promise((resolve) => afterNextRender(() => resolve(this.getRowElement(scroll.index)), { injector: this.injector2 }));
    }

    scrollToCell(target: DataGridScrollTarget, field: string, options?: { align?: DataGridScrollAlign; focus?: boolean }): Promise<HTMLElement | null> {
        const container = this.container();
        const scroll = this.engine.scrollToCell(target, field, options);
        if (!scroll || !container) return Promise.resolve(null);
        container.scrollTop = scroll.scrollTop;
        if (scroll.scrollLeft !== undefined) container.scrollLeft = this.#physicalScrollLeft(container, scroll.scrollLeft);
        if (options?.focus) this.focusActive();
        return new Promise((resolve) => afterNextRender(() => resolve(this.getCellElement(scroll.index, field)), { injector: this.injector2 }));
    }

    getState(sections?: ReadonlyArray<DataGridStateSection>): DataGridStateSnapshot {
        return this.engine.getState(sections);
    }

    applyState(snapshot: DataGridStateSnapshot): void {
        this.engine.applyState(snapshot);
    }

    clearState(): void {
        const api = this.engine.use('state');
        if (!api) this.engine.warnMissingPlugin('state', 'statePlugin', 'clearState');
        else api.clearState();
    }

    // ---- Methods whose plugin is not installed: one console.error naming it, then the empty result. ----

    private missing<T>(plugin: string, factory: string, feature: string, empty: T): T {
        this.engine.warnMissingPlugin(plugin, factory, feature);
        return empty;
    }

    /** Exports the rows of the scope as CSV. Resolves with the file, which is not saved; `downloadDataGridExport` saves it. */
    exportCSV(options?: DataGridCsvOptions): Promise<DataGridExportResult | null> {
        const api = this.engine.use('export');
        return api ? api.run('csv', options) : Promise.resolve(this.missing('export', 'exportPlugin', 'exportCSV', null));
    }

    /** Exports the rows of the scope as an Excel workbook. */
    exportXLSX(options?: DataGridXlsxOptions): Promise<DataGridExportResult | null> {
        const api = this.engine.use('export');
        return api ? api.run('xlsx', options) : Promise.resolve(this.missing('export', 'exportPlugin', 'exportXLSX', null));
    }

    /** Exports the rows of the scope as an HTML document. */
    exportHTML(options?: DataGridHtmlOptions): Promise<DataGridExportResult | null> {
        const api = this.engine.use('export');
        return api ? api.run('html', options) : Promise.resolve(this.missing('export', 'exportPlugin', 'exportHTML', null));
    }

    /** The sheet `exportXLSX` writes. */
    xlsxSheet(options?: DataGridXlsxOptions): XlsxSheetInput | null {
        const api = this.engine.use('export');
        return api ? api.xlsxSheet(options) : this.missing('export', 'exportPlugin', 'xlsxSheet', null);
    }

    /** Prints the rows of the scope as one table from a hidden frame. */
    print(options?: DataGridExportOptions & { dialog?: boolean; landscape?: boolean; title?: string }): DataGridPrintHandle | null {
        const api = this.engine.use('export');
        if (!api) return this.missing('export', 'exportPlugin', 'print', null);
        return dataGridPrint(this, api, options);
    }

    pivotAggregations(): ReadonlyArray<string> {
        return this.engine.hasPlugin('pivot') ? this.engine.pivotAggregations() : this.missing('pivot', 'pivotPlugin', 'pivotAggregations', []);
    }

    /** The generated columns and header rows of the pivot; empty while pivot mode is off or there is no pivot plugin. Read in a template or a computed, it follows the pivot. */
    pivotLayout(): DataGridPivotLayout {
        this.orderTick();
        this.columnsTick();
        this.pivotMode();
        const pivot = this.engine.use('pivot');
        return pivot?.isActive() ? pivot.layout() : { columns: [], headerRows: [] };
    }

    /** Opens a closed group, node or panel and closes an open one. */
    toggleRow(viewIndex: number, target?: 'detail' | 'node', announce?: boolean): boolean {
        return this.hasStructure() ? this.engine.toggleRow(viewIndex, target, announce) : this.missing('group', 'groupPlugin, treePlugin or detailPlugin', 'toggleRow', false);
    }

    setRowExpanded(viewIndex: number, expanded: boolean, target?: 'detail' | 'node', announce?: boolean): boolean {
        return this.hasStructure() ? this.engine.setRowExpanded(viewIndex, expanded, target, announce) : this.missing('group', 'groupPlugin, treePlugin or detailPlugin', 'setRowExpanded', false);
    }

    expandAllRows(): void {
        if (this.hasStructure()) this.engine.expandAllRows();
        else this.missing('group', 'groupPlugin, treePlugin or detailPlugin', 'expandAllRows', undefined);
    }

    collapseAllRows(): void {
        if (this.hasStructure()) this.engine.collapseAllRows();
        else this.missing('group', 'groupPlugin, treePlugin or detailPlugin', 'collapseAllRows', undefined);
    }

    expandTo(key: DataGridKey | ReadonlyArray<DataGridKey>): boolean {
        return this.engine.hasPlugin('tree') ? this.engine.expandTo(key) : this.missing('tree', 'treePlugin', 'expandTo', false);
    }

    nodeExpanded(viewIndex: number): boolean | null {
        return this.engine.hasPlugin('tree') ? this.engine.nodeExpanded(viewIndex) : this.missing('tree', 'treePlugin', 'nodeExpanded', null);
    }

    detailOpen(key: DataGridKey): boolean {
        return this.engine.hasPlugin('detail') ? this.engine.detailOpen(key) : this.missing('detail', 'detailPlugin', 'detailOpen', false);
    }

    groupInfo(viewIndex: number): ReturnType<DataGridEngine['groupInfo']> {
        return this.engine.hasPlugin('group') || this.engine.hasPlugin('pivot') ? this.engine.groupInfo(viewIndex) : this.missing('group', 'groupPlugin', 'groupInfo', null);
    }

    groupAggregates(viewIndex: number): Readonly<Record<string, unknown>> {
        return this.engine.hasPlugin('group') || this.engine.hasPlugin('pivot') ? this.engine.groupAggregates(viewIndex) : this.missing('group', 'groupPlugin', 'groupAggregates', {});
    }

    setGroupBy(fields: ReadonlyArray<string>): boolean {
        return this.engine.hasPlugin('group') ? this.engine.setGroupBy(fields) : this.missing('group', 'groupPlugin', 'setGroupBy', false);
    }

    /** Whether a plugin that opens and closes rows is installed. @internal */
    hasStructure(): boolean {
        const engine = this.engine;
        return engine.hasPlugin('group') || engine.hasPlugin('tree') || engine.hasPlugin('detail');
    }

    /** Adds, updates and removes rows in one pass; a client grid needs `liveDataPlugin()`, a server grid `serverPlugin()`. */
    applyTransaction(transaction: DataGridTransaction<TRow>): DataGridTransactionResult | { skipped: true } {
        const engine = this.engine;
        const plugin = this.dataMode() === 'client' ? 'live' : 'server';
        if (!engine.hasPlugin(plugin)) return this.missing(plugin, plugin === 'live' ? 'liveDataPlugin' : 'serverPlugin', 'applyTransaction', { skipped: true as const });
        return engine.applyTransaction(transaction);
    }

    /** Queues a transaction and applies it on the next frame with the others queued. */
    applyTransactionAsync(transaction: DataGridTransaction<TRow>): Promise<DataGridTransactionResult | { skipped: true }> {
        const engine = this.engine;
        const plugin = this.dataMode() === 'client' ? 'live' : 'server';
        if (!engine.hasPlugin(plugin)) return Promise.resolve(this.missing(plugin, plugin === 'live' ? 'liveDataPlugin' : 'serverPlugin', 'applyTransactionAsync', { skipped: true as const }));
        return engine.applyTransactionAsync(transaction);
    }

    /** Applies the queued transactions now. */
    flushTransactions(): DataGridTransactionResult | null {
        if (!this.engine.hasPlugin('live')) return this.missing('live', 'liveDataPlugin', 'flushTransactions', null);
        return this.engine.flushTransactions();
    }

    /** Places the rows a held live sort left behind. */
    releaseLiveSort(): void {
        if (!this.engine.hasPlugin('live')) return this.missing('live', 'liveDataPlugin', 'releaseLiveSort', undefined);
        this.engine.releaseLiveSort();
    }

    /** Asks again for the blocks that failed. */
    retryRequests(): void {
        if (!this.engine.hasPlugin('server')) return this.missing('server', 'serverPlugin', 'retryRequests', undefined);
        this.engine.retryRequests();
    }

    /** Whether the row of `key` has an open edit session. */
    isRowEditing(key: DataGridKey): boolean {
        const api = this.engine.use('editing');
        return api ? api.isEditing(key) : this.missing('editing', 'editingPlugin', 'isRowEditing', false);
    }

    /** Opens a session on an editable cell. */
    startEdit(key: DataGridKey, field: string, options?: { mode?: DataGridEditMode; originalEvent?: Event; text?: string }): boolean {
        const api = this.engine.use('editing');
        return api ? api.startEdit(key, field, options) : this.missing('editing', 'editingPlugin', 'startEdit', false);
    }

    /** Validates the draft of the active session, emits its changes and closes it. */
    commitEdit(value?: unknown, key?: DataGridKey, originalEvent?: Event): boolean {
        const api = this.engine.use('editing');
        return api ? api.commitEdit(value, key, originalEvent) : this.missing('editing', 'editingPlugin', 'commitEdit', false);
    }

    /** Closes the open edit without writing anything. */
    cancelEdit(key?: DataGridKey, originalEvent?: Event): void {
        const api = this.engine.use('editing');
        if (api) api.cancelEdit(key, originalEvent);
        else this.missing('editing', 'editingPlugin', 'cancelEdit', undefined);
    }

    /** Writes `value` to the cell of `field` in the row with `key` as a user edit. */
    setCellValue(key: DataGridKey, field: string, value: unknown): boolean {
        const api = this.engine.use('editing');
        if (!api) return this.missing('editing', 'editingPlugin', 'setCellValue', false);
        const result = api.setValue(key, field, value, 'api');
        return result.error === null && (result.changes.length > 0 || result.pending === true);
    }

    /** Takes back the last change. */
    undo(): boolean {
        const api = this.engine.use('history');
        return api ? api.undo() : this.missing('history', 'historyPlugin', 'undo', false);
    }

    /** Puts back the change `undo` took back. */
    redo(): boolean {
        const api = this.engine.use('history');
        return api ? api.redo() : this.missing('history', 'historyPlugin', 'redo', false);
    }

    /** Whether there is a change to take back. */
    readonly canUndo = computed(() => {
        this.editTick();
        return this.#engine?.use('history')?.canUndo() ?? false;
    });

    /** Whether there is a change to put back. */
    readonly canRedo = computed(() => {
        this.editTick();
        return this.#engine?.use('history')?.canRedo() ?? false;
    });

    /** The cells and rows that differ from their values before the first change. */
    readonly pendingChanges = computed<DataGridChangesState>(() => {
        this.editTick();
        return this.#engine?.use('changes')?.getState() ?? { cells: 0, rows: 0 };
    });

    /** Number of cells matching the last `search` and the current position. */
    readonly searchState = computed<DataGridSearchState>(() => {
        this.searchTick();
        return this.#engine?.use('search')?.state() ?? { count: 0, index: -1, scanned: 0, scanning: false };
    });

    /** Every changed cell with its original value. */
    getChanges(): Array<DataGridTrackedChange> {
        const api = this.engine.use('changes');
        return api ? api.getChanges() : this.missing('changes', 'changesPlugin', 'getChanges', []);
    }

    /** Asks for the original values of the named cells back. */
    revertChanges(targets?: ReadonlyArray<DataGridChangeTarget>): number {
        const api = this.engine.use('changes');
        return api ? api.revert(targets) : this.missing('changes', 'changesPlugin', 'revertChanges', 0);
    }

    /** Forgets the changes of the named cells. */
    acceptChanges(targets?: ReadonlyArray<DataGridChangeTarget>): number {
        const api = this.engine.use('changes');
        return api ? api.accept(targets) : this.missing('changes', 'changesPlugin', 'acceptChanges', 0);
    }

    /** Resizes the columns together to a total width. */
    resizeColumnGroup(fields: ReadonlyArray<string>, width: number, originalEvent?: Event): void {
        const api = this.engine.use('columnResize');
        if (!api) return this.missing('columnResize', 'columnResizePlugin', 'resizeColumnGroup', undefined);
        api.resizeGroup(fields, width, originalEvent);
    }

    moveRow(viewIndex: number, direction: 1 | -1, originalEvent: Event): boolean {
        return this.engine.hasPlugin('rowDrop') ? this.engine.moveRow(viewIndex, direction, originalEvent) : this.missing('rowDrop', 'rowDropPlugin', 'moveRow', false);
    }

    moveNode(viewIndex: number, direction: 'in' | 'up' | 'down' | 'out', originalEvent: Event): boolean {
        return this.engine.hasPlugin('tree') ? this.engine.moveNode(viewIndex, direction, originalEvent) : this.missing('tree', 'treePlugin', 'moveNode', false);
    }

    insertRow(position?: 'after' | 'before', key?: DataGridKey, originalEvent?: Event, _options?: { edit?: boolean }): boolean {
        const api = this.engine.use('rowCommands');
        return api ? api.insertRow(position, key, originalEvent) : this.missing('rowCommands', 'rowCommandsPlugin', 'insertRow', false);
    }

    duplicateRows(keys?: ReadonlyArray<DataGridKey>, originalEvent?: Event): boolean {
        const api = this.engine.use('rowCommands');
        return api ? api.duplicateRows(keys, originalEvent) : this.missing('rowCommands', 'rowCommandsPlugin', 'duplicateRows', false);
    }

    removeRows(keys?: ReadonlyArray<DataGridKey>, originalEvent?: Event): boolean {
        const api = this.engine.use('rowCommands');
        return api ? api.removeRows(keys, originalEvent) : this.missing('rowCommands', 'rowCommandsPlugin', 'removeRows', false);
    }

    /** Finds and marks the cells matching a query without filtering the rows. */
    search(query: DataGridSearchQuery, options?: DataGridSearchOptions): number {
        const api = this.engine.use('search');
        return api ? api.find(query, options) : this.missing('search', 'searchPlugin', 'search', 0);
    }

    /** Makes the next match the current one. */
    searchNext(): DataGridSearchMatch | null {
        const api = this.engine.use('search');
        return api ? this.revealMatch(api.next()) : this.missing('search', 'searchPlugin', 'searchNext', null);
    }

    /** Makes the previous match the current one. */
    searchPrevious(): DataGridSearchMatch | null {
        const api = this.engine.use('search');
        return api ? this.revealMatch(api.previous()) : this.missing('search', 'searchPlugin', 'searchPrevious', null);
    }

    /** Scrolls a match into view. */
    private revealMatch(match: DataGridSearchMatch | null): DataGridSearchMatch | null {
        if (match) {
            // The original also makes the match the active cell (its tab stop) while the browser focus stays on the button that moved on.
            this.engine.focusCell(match.key, match.field);
            void this.scrollToCell({ key: match.key }, match.field, { align: 'nearest' });
        }
        return match;
    }

    /** Replaces the current match with `text`. */
    replaceMatch(text: string): { applied: number; rejected: number; skipped: number } {
        const api = this.engine.use('search');
        return api ? api.replace(text, false) : this.missing('search', 'searchPlugin', 'replaceMatch', { applied: 0, rejected: 0, skipped: 0 });
    }

    /** Replaces every match with `text`. */
    replaceAllMatches(text: string): { applied: number; rejected: number; skipped: number } {
        const api = this.engine.use('search');
        return api ? api.replace(text, true) : this.missing('search', 'searchPlugin', 'replaceAllMatches', { applied: 0, rejected: 0, skipped: 0 });
    }

    /** Removes the marks of the last `search` and its current match. */
    clearSearch(): void {
        const api = this.engine.use('search');
        if (api) api.clear();
        else this.missing('search', 'searchPlugin', 'clearSearch', undefined);
    }

    /** Keeps the items whose column group is in the window: with no column groups every item stays. */
    columnGroupsInView<T>(items: ReadonlyArray<T>, _start: (item: T) => string | undefined, _span: (item: T) => number): ReadonlyArray<T> {
        return items;
    }

    /** The height in px of the header rows. @internal */
    headerHeight(): number {
        this.viewportTick();
        const height = this.headerRowHeight();
        const engine = this.engine;
        return (typeof height === 'number' ? height : engine.getBaseRowHeight()) * engine.options.headerRows;
    }

    /** Measures a row whose height is `auto` and tells the engine. @internal */
    observeRow(element: HTMLElement, index: () => number): void {
        if (typeof ResizeObserver === 'undefined') return;
        const observer = new ResizeObserver(() => this.engine.setMeasuredRowHeight(index(), element.getBoundingClientRect().height));
        observer.observe(element);
        this.#stop.push(() => observer.disconnect());
    }

    /** The row height in px of the density: the base of every row. @internal */
    baseRowHeight(): number {
        return DENSITY_ROW_HEIGHT[this.density()];
    }
}

/**
 * The root of a grid: holds the engine and the state, and every other part reads it. Put the toolbar, the table container and the paginator
 * inside it.
 *
 * @group Components
 */
@Component({
    selector: 'p-data-grid-root',
    standalone: true,
    exportAs: 'pDataGrid',
    template: `<ng-content />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [DataGridStyle, { provide: PARENT_INSTANCE, useExisting: DataGridRoot }, { provide: DATA_GRID_CONTEXT, useExisting: DataGridRoot }]
})
export class DataGridRoot<TRow = any> extends DataGridRootBase<TRow> {}

/**
 * The root of a grid as an attribute: any element becomes the grid.
 *
 * @group Directives
 */
@Directive({
    selector: '[pDataGridRoot]',
    standalone: true,
    exportAs: 'pDataGrid',
    providers: [DataGridStyle, { provide: PARENT_INSTANCE, useExisting: DataGridRootDirective }, { provide: DATA_GRID_CONTEXT, useExisting: DataGridRootDirective }]
})
export class DataGridRootDirective<TRow = any> extends DataGridRootBase<TRow> {}
