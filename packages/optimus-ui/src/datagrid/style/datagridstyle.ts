import { Injectable } from '@angular/core';
import { style } from '@openng/optimus-ui-styles/datagrid';
import { BaseStyle } from '@openng/optimus-ui/base';

// The state of the grid (selected, sorted, frozen...) is written as data attributes by the parts, not as classes: a class names a
// part and nothing else, which is what the original DOM contract says.
const classes = {
    cell: 'p-data-grid-cell',
    cellEditor: 'p-data-grid-cell-editor',
    cellEditorContent: 'p-data-grid-cell-editor-content',
    cellEditorDisplay: 'p-data-grid-cell-editor-display',
    cellEditorError: 'p-data-grid-cell-editor-error',
    cellEditorInput: 'p-data-grid-cell-editor-input',
    columnDragGhost: 'p-data-grid-column-drag-ghost',
    columnDropIndicator: 'p-data-grid-column-drop-indicator',
    columnGroupCell: 'p-data-grid-column-group-cell',
    columnGroupLabel: 'p-data-grid-column-group-label',
    columnGroupToggle: 'p-data-grid-column-group-toggle',
    columnMenu: 'p-data-grid-column-menu',
    columnReorder: 'p-data-grid-column-reorder',
    columnReorderIndicatorDown: 'p-data-grid-column-reorder-indicator-down',
    columnReorderIndicatorUp: 'p-data-grid-column-reorder-indicator-up',
    columnReorderTarget: 'p-data-grid-column-reorder-target',
    columnResizeIndicator: 'p-data-grid-column-resize-indicator',
    columnResizer: 'p-data-grid-column-resizer',
    columnToggle: 'p-data-grid-column-toggle',
    contextMenu: 'p-data-grid-context-menu',
    detailCell: 'p-data-grid-detail-cell',
    detailRow: 'p-data-grid-detail-row',
    emptyCell: 'p-data-grid-empty-cell',
    emptyTbody: 'p-data-grid-empty-tbody',
    error: 'p-data-grid-error',
    errorRetry: 'p-data-grid-error-retry',
    export: 'p-data-grid-export',
    exportButton: 'p-data-grid-export-button',
    fillHandle: 'p-data-grid-fill-handle',
    fillPreview: 'p-data-grid-fill-preview',
    filter: 'p-data-grid-filter',
    filterBuilder: 'p-data-grid-filter-builder',
    footer: 'p-data-grid-footer',
    footerRow: 'p-data-grid-footer-row',
    frozenBottomTbody: 'p-data-grid-frozen-bottom-tbody',
    frozenTbody: 'p-data-grid-frozen-tbody',
    groupCell: 'p-data-grid-group-cell',
    groupCount: 'p-data-grid-group-count',
    groupFooter: 'p-data-grid-group-footer',
    groupLabel: 'p-data-grid-group-label',
    groupPanel: 'p-data-grid-group-panel',
    groupPanelAction: 'p-data-grid-group-panel-action',
    groupPanelAdd: 'p-data-grid-group-panel-add',
    groupPanelEmpty: 'p-data-grid-group-panel-empty',
    groupPanelItem: 'p-data-grid-group-panel-item',
    groupPanelItemTitle: 'p-data-grid-group-panel-item-title',
    groupPanelList: 'p-data-grid-group-panel-list',
    groupRow: 'p-data-grid-group-row',
    groupValue: 'p-data-grid-group-value',
    header: 'p-data-grid-header',
    liveRegion: 'p-data-grid-live-region',
    loading: 'p-data-grid-loading',
    loadingRow: 'p-data-grid-loading-row',
    newRows: 'p-data-grid-new-rows',
    newRowsButton: 'p-data-grid-new-rows-button',
    overflowReveal: 'p-data-grid-overflow-reveal',
    pagination: 'p-data-grid-pagination',
    pasteField: 'p-data-grid-paste-field',
    pivotAggregation: 'p-data-grid-pivot-aggregation',
    pivotEmpty: 'p-data-grid-pivot-empty',
    pivotField: 'p-data-grid-pivot-field',
    pivotFieldAction: 'p-data-grid-pivot-field-action',
    pivotFieldTitle: 'p-data-grid-pivot-field-title',
    pivotHeader: 'p-data-grid-pivot-header',
    pivotList: 'p-data-grid-pivot-list',
    pivotMode: 'p-data-grid-pivot-mode',
    pivotPanel: 'p-data-grid-pivot-panel',
    pivotPlacement: 'p-data-grid-pivot-placement',
    pivotZone: 'p-data-grid-pivot-zone',
    pivotZoneTitle: 'p-data-grid-pivot-zone-title',
    range: 'p-data-grid-range',
    rangeLayer: 'p-data-grid-range-layer',
    renderZone: 'p-data-grid-render-zone',
    root: 'p-data-grid',
    row: 'p-data-grid-row',
    rowDragSource: 'p-data-grid-row-drag-source',
    rowEditor: 'p-data-grid-row-editor',
    rowEditorButton: 'p-data-grid-row-editor-button',
    rowEditorCancel: 'p-data-grid-row-editor-cancel',
    rowEditorInit: 'p-data-grid-row-editor-init',
    rowEditorSave: 'p-data-grid-row-editor-save',
    rowNumber: 'p-data-grid-row-number',
    rowReorder: 'p-data-grid-row-reorder',
    rowReorderGhost: 'p-data-grid-row-reorder-ghost',
    rowReorderIndicator: 'p-data-grid-row-reorder-indicator',
    rowToggle: 'p-data-grid-row-toggle',
    rowToggleButton: 'p-data-grid-row-toggle-button',
    rowToggleIndicator: 'p-data-grid-row-toggle-indicator',
    selection: 'p-data-grid-selection',
    selectionInput: 'p-data-grid-selection-input',
    setFilter: 'p-data-grid-set-filter',
    setFilterActions: 'p-data-grid-set-filter-actions',
    setFilterList: 'p-data-grid-set-filter-list',
    setFilterOption: 'p-data-grid-set-filter-option',
    setFilterSearch: 'p-data-grid-set-filter-search',
    setFilterSelectAll: 'p-data-grid-set-filter-select-all',
    setFilterStatus: 'p-data-grid-set-filter-status',
    sort: 'p-data-grid-sort',
    sortButton: 'p-data-grid-sort-button',
    sortIndicator: 'p-data-grid-sort-indicator',
    sortPriority: 'p-data-grid-sort-priority',
    spacer: 'p-data-grid-spacer',
    statusBar: 'p-data-grid-status-bar',
    stickyGroups: 'p-data-grid-sticky-groups',
    stickyScrollbar: 'p-data-grid-sticky-scrollbar',
    stickyScrollbarTrack: 'p-data-grid-sticky-scrollbar-track',
    table: 'p-data-grid-table',
    tableContainer: 'p-data-grid-table-container',
    tbody: 'p-data-grid-tbody',
    tfoot: 'p-data-grid-tfoot',
    tfootCell: 'p-data-grid-tfoot-cell',
    tfootRow: 'p-data-grid-tfoot-row',
    thead: 'p-data-grid-thead',
    theadCell: 'p-data-grid-thead-cell',
    theadRow: 'p-data-grid-thead-row',
    theadTitle: 'p-data-grid-thead-title',
    toolbar: 'p-data-grid-toolbar',
    toolPanel: 'p-data-grid-tool-panel',
    tooltip: 'p-data-grid-tooltip'
};

/**
 * Renames the classes of a stylesheet: `.p-data-grid-row` becomes `.acme-data-grid-row` for the prefix `acme`. Like the original, it leaves the
 * tokens (`--p-data-grid-*`), the animation names and the `::highlight()` names alone, so a stylesheet that was prefixed still reads the same theme.
 *
 * @param css The stylesheet, the grid's own or a theme file.
 * @param prefix What the class names start with instead of `p`.
 */
export function prefixDataGridCss(css: string, prefix: string): string {
    return prefix === 'p' ? css : css.replace(/\.p-data-grid/g, `.${assertPrefix(prefix)}-data-grid`);
}

/** The class map of the parts with every `p-data-grid` replaced by `<prefix>-data-grid`. */
export function prefixDataGridClasses<T extends Record<string, string>>(map: T, prefix: string): T {
    if (prefix === 'p') return map;

    const start = `${assertPrefix(prefix)}-data-grid`;

    return Object.fromEntries(Object.entries(map).map(([part, name]) => [part, name.replace(/^p-data-grid/, start)])) as T;
}

function assertPrefix(prefix: string): string {
    if (!/^[A-Za-z_][\w-]*$/.test(prefix)) throw new TypeError(`The class prefix "${prefix}" is not a valid class name start`);

    return prefix;
}

@Injectable()
export class DataGridStyle extends BaseStyle {
    // The camel case name is the key of the preset (`components.dataGrid`) and the prefix of the tokens: the theme kebab-cases it to `--p-data-grid-*`.
    name = 'dataGrid';

    style = style;

    classes: Record<string, string> = classes;

    /** What the class names start with instead of `p`; `p` until `setClassPrefix` runs. */
    classPrefix = 'p';

    /**
     * Gives every class of the grid, and the stylesheet that `loadStyle` writes, another start: `acme` gives `acme-data-grid-row`. The original reads
     * `classPrefix` once, with the first inputs of the root, so call this before the first `loadStyle`. Pass `styleName` as the name of the style, so a
     * grid with the default prefix on the same page keeps its own sheet.
     */
    setClassPrefix(prefix: string | undefined): void {
        const next = prefix || 'p';

        if (next === this.classPrefix) return;

        this.classPrefix = next;
        this.classes = prefixDataGridClasses(classes, next);
        this.style = prefixDataGridCss(style as unknown as string, next);
    }

    /** Writes the stylesheet of a prefix other than `p` under its own name: the sheet of the default prefix may already be on the page. */
    loadPrefixedStyle(options: Record<string, unknown> = {}): void {
        const { style: extra } = this.getComponentTheme?.({}) ?? ({} as { style?: string });

        this.loadStyle({ name: `${this.styleName}-style`, ...options }, extra ?? '');
    }

    /** The name to write the stylesheet under: one sheet per prefix. */
    get styleName(): string {
        return this.classPrefix === 'p' ? this.name : `${this.name}-${this.classPrefix}`;
    }
}

/**
 *
 * DataGrid is a compound, plugin-driven data grid. Every part renders data-scope="datagrid", a data-part and its state as attributes.
 *
 * [Live Demo](https://optimus.openng.org/datagrid/)
 *
 * @module datagridstyle
 *
 */
export enum DataGridClasses {
    /** Class name of the cell part */
    cell = 'p-data-grid-cell',
    /** Class name of the cell editor part */
    cellEditor = 'p-data-grid-cell-editor',
    /** Class name of the cell editor content part */
    cellEditorContent = 'p-data-grid-cell-editor-content',
    /** Class name of the cell editor display part */
    cellEditorDisplay = 'p-data-grid-cell-editor-display',
    /** Class name of the cell editor error part */
    cellEditorError = 'p-data-grid-cell-editor-error',
    /** Class name of the cell editor input part */
    cellEditorInput = 'p-data-grid-cell-editor-input',
    /** Class name of the column drag ghost part */
    columnDragGhost = 'p-data-grid-column-drag-ghost',
    /** Class name of the column drop indicator part */
    columnDropIndicator = 'p-data-grid-column-drop-indicator',
    /** Class name of the column group cell part */
    columnGroupCell = 'p-data-grid-column-group-cell',
    /** Class name of the column group label part */
    columnGroupLabel = 'p-data-grid-column-group-label',
    /** Class name of the column group toggle part */
    columnGroupToggle = 'p-data-grid-column-group-toggle',
    /** Class name of the column menu part */
    columnMenu = 'p-data-grid-column-menu',
    /** Class name of the column reorder part */
    columnReorder = 'p-data-grid-column-reorder',
    /** Class name of the column reorder indicator down part */
    columnReorderIndicatorDown = 'p-data-grid-column-reorder-indicator-down',
    /** Class name of the column reorder indicator up part */
    columnReorderIndicatorUp = 'p-data-grid-column-reorder-indicator-up',
    /** Class name of the column reorder target part */
    columnReorderTarget = 'p-data-grid-column-reorder-target',
    /** Class name of the column resize indicator part */
    columnResizeIndicator = 'p-data-grid-column-resize-indicator',
    /** Class name of the column resizer part */
    columnResizer = 'p-data-grid-column-resizer',
    /** Class name of the column toggle part */
    columnToggle = 'p-data-grid-column-toggle',
    /** Class name of the context menu part */
    contextMenu = 'p-data-grid-context-menu',
    /** Class name of the detail cell part */
    detailCell = 'p-data-grid-detail-cell',
    /** Class name of the detail row part */
    detailRow = 'p-data-grid-detail-row',
    /** Class name of the empty cell part */
    emptyCell = 'p-data-grid-empty-cell',
    /** Class name of the empty tbody part */
    emptyTbody = 'p-data-grid-empty-tbody',
    /** Class name of the error part */
    error = 'p-data-grid-error',
    /** Class name of the error retry part */
    errorRetry = 'p-data-grid-error-retry',
    /** Class name of the export part */
    export = 'p-data-grid-export',
    /** Class name of the export button part */
    exportButton = 'p-data-grid-export-button',
    /** Class name of the fill handle part */
    fillHandle = 'p-data-grid-fill-handle',
    /** Class name of the fill preview part */
    fillPreview = 'p-data-grid-fill-preview',
    /** Class name of the filter part */
    filter = 'p-data-grid-filter',
    /** Class name of the filter builder part */
    filterBuilder = 'p-data-grid-filter-builder',
    /** Class name of the footer part */
    footer = 'p-data-grid-footer',
    /** Class name of the footer row part */
    footerRow = 'p-data-grid-footer-row',
    /** Class name of the frozen bottom tbody part */
    frozenBottomTbody = 'p-data-grid-frozen-bottom-tbody',
    /** Class name of the frozen tbody part */
    frozenTbody = 'p-data-grid-frozen-tbody',
    /** Class name of the group cell part */
    groupCell = 'p-data-grid-group-cell',
    /** Class name of the group count part */
    groupCount = 'p-data-grid-group-count',
    /** Class name of the group footer part */
    groupFooter = 'p-data-grid-group-footer',
    /** Class name of the group label part */
    groupLabel = 'p-data-grid-group-label',
    /** Class name of the group panel part */
    groupPanel = 'p-data-grid-group-panel',
    /** Class name of the group panel action part */
    groupPanelAction = 'p-data-grid-group-panel-action',
    /** Class name of the group panel add part */
    groupPanelAdd = 'p-data-grid-group-panel-add',
    /** Class name of the group panel empty part */
    groupPanelEmpty = 'p-data-grid-group-panel-empty',
    /** Class name of the group panel item part */
    groupPanelItem = 'p-data-grid-group-panel-item',
    /** Class name of the group panel item title part */
    groupPanelItemTitle = 'p-data-grid-group-panel-item-title',
    /** Class name of the group panel list part */
    groupPanelList = 'p-data-grid-group-panel-list',
    /** Class name of the group row part */
    groupRow = 'p-data-grid-group-row',
    /** Class name of the group value part */
    groupValue = 'p-data-grid-group-value',
    /** Class name of the header part */
    header = 'p-data-grid-header',
    /** Class name of the live region part */
    liveRegion = 'p-data-grid-live-region',
    /** Class name of the loading part */
    loading = 'p-data-grid-loading',
    /** Class name of the loading row part */
    loadingRow = 'p-data-grid-loading-row',
    /** Class name of the new rows part */
    newRows = 'p-data-grid-new-rows',
    /** Class name of the new rows button part */
    newRowsButton = 'p-data-grid-new-rows-button',
    /** Class name of the overflow reveal part */
    overflowReveal = 'p-data-grid-overflow-reveal',
    /** Class name of the pagination part */
    pagination = 'p-data-grid-pagination',
    /** Class name of the paste field part */
    pasteField = 'p-data-grid-paste-field',
    /** Class name of the pivot aggregation part */
    pivotAggregation = 'p-data-grid-pivot-aggregation',
    /** Class name of the pivot empty part */
    pivotEmpty = 'p-data-grid-pivot-empty',
    /** Class name of the pivot field part */
    pivotField = 'p-data-grid-pivot-field',
    /** Class name of the pivot field action part */
    pivotFieldAction = 'p-data-grid-pivot-field-action',
    /** Class name of the pivot field title part */
    pivotFieldTitle = 'p-data-grid-pivot-field-title',
    /** Class name of the pivot header part */
    pivotHeader = 'p-data-grid-pivot-header',
    /** Class name of the pivot list part */
    pivotList = 'p-data-grid-pivot-list',
    /** Class name of the pivot mode part */
    pivotMode = 'p-data-grid-pivot-mode',
    /** Class name of the pivot panel part */
    pivotPanel = 'p-data-grid-pivot-panel',
    /** Class name of the pivot placement part */
    pivotPlacement = 'p-data-grid-pivot-placement',
    /** Class name of the pivot zone part */
    pivotZone = 'p-data-grid-pivot-zone',
    /** Class name of the pivot zone title part */
    pivotZoneTitle = 'p-data-grid-pivot-zone-title',
    /** Class name of the range part */
    range = 'p-data-grid-range',
    /** Class name of the range layer part */
    rangeLayer = 'p-data-grid-range-layer',
    /** Class name of the render zone part */
    renderZone = 'p-data-grid-render-zone',
    /** Class name of the root element */
    root = 'p-data-grid',
    /** Class name of the row part */
    row = 'p-data-grid-row',
    /** Class name of the row drag source part */
    rowDragSource = 'p-data-grid-row-drag-source',
    /** Class name of the row editor part */
    rowEditor = 'p-data-grid-row-editor',
    /** Class name of the row editor button part */
    rowEditorButton = 'p-data-grid-row-editor-button',
    /** Class name of the row editor cancel part */
    rowEditorCancel = 'p-data-grid-row-editor-cancel',
    /** Class name of the row editor init part */
    rowEditorInit = 'p-data-grid-row-editor-init',
    /** Class name of the row editor save part */
    rowEditorSave = 'p-data-grid-row-editor-save',
    /** Class name of the row number part */
    rowNumber = 'p-data-grid-row-number',
    /** Class name of the row reorder part */
    rowReorder = 'p-data-grid-row-reorder',
    /** Class name of the row reorder ghost part */
    rowReorderGhost = 'p-data-grid-row-reorder-ghost',
    /** Class name of the row reorder indicator part */
    rowReorderIndicator = 'p-data-grid-row-reorder-indicator',
    /** Class name of the row toggle part */
    rowToggle = 'p-data-grid-row-toggle',
    /** Class name of the row toggle button part */
    rowToggleButton = 'p-data-grid-row-toggle-button',
    /** Class name of the row toggle indicator part */
    rowToggleIndicator = 'p-data-grid-row-toggle-indicator',
    /** Class name of the selection part */
    selection = 'p-data-grid-selection',
    /** Class name of the selection input part */
    selectionInput = 'p-data-grid-selection-input',
    /** Class name of the set filter part */
    setFilter = 'p-data-grid-set-filter',
    /** Class name of the set filter actions part */
    setFilterActions = 'p-data-grid-set-filter-actions',
    /** Class name of the set filter list part */
    setFilterList = 'p-data-grid-set-filter-list',
    /** Class name of the set filter option part */
    setFilterOption = 'p-data-grid-set-filter-option',
    /** Class name of the set filter search part */
    setFilterSearch = 'p-data-grid-set-filter-search',
    /** Class name of the set filter select all part */
    setFilterSelectAll = 'p-data-grid-set-filter-select-all',
    /** Class name of the set filter status part */
    setFilterStatus = 'p-data-grid-set-filter-status',
    /** Class name of the sort part */
    sort = 'p-data-grid-sort',
    /** Class name of the sort button part */
    sortButton = 'p-data-grid-sort-button',
    /** Class name of the sort indicator part */
    sortIndicator = 'p-data-grid-sort-indicator',
    /** Class name of the sort priority part */
    sortPriority = 'p-data-grid-sort-priority',
    /** Class name of the spacer part */
    spacer = 'p-data-grid-spacer',
    /** Class name of the status bar part */
    statusBar = 'p-data-grid-status-bar',
    /** Class name of the sticky groups part */
    stickyGroups = 'p-data-grid-sticky-groups',
    /** Class name of the sticky scrollbar part */
    stickyScrollbar = 'p-data-grid-sticky-scrollbar',
    /** Class name of the sticky scrollbar track part */
    stickyScrollbarTrack = 'p-data-grid-sticky-scrollbar-track',
    /** Class name of the table part */
    table = 'p-data-grid-table',
    /** Class name of the table container part */
    tableContainer = 'p-data-grid-table-container',
    /** Class name of the tbody part */
    tbody = 'p-data-grid-tbody',
    /** Class name of the tfoot part */
    tfoot = 'p-data-grid-tfoot',
    /** Class name of the tfoot cell part */
    tfootCell = 'p-data-grid-tfoot-cell',
    /** Class name of the tfoot row part */
    tfootRow = 'p-data-grid-tfoot-row',
    /** Class name of the thead part */
    thead = 'p-data-grid-thead',
    /** Class name of the thead cell part */
    theadCell = 'p-data-grid-thead-cell',
    /** Class name of the thead row part */
    theadRow = 'p-data-grid-thead-row',
    /** Class name of the thead title part */
    theadTitle = 'p-data-grid-thead-title',
    /** Class name of the toolbar part */
    toolbar = 'p-data-grid-toolbar',
    /** Class name of the tool panel part */
    toolPanel = 'p-data-grid-tool-panel',
    /** Class name of the tooltip part */
    tooltip = 'p-data-grid-tooltip'
}

export interface DataGridStyle extends BaseStyle {}
