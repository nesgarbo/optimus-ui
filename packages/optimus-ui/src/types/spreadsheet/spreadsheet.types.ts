import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * A workbook: its sheets, with the cells of each. It is plain JSON, so it can be stored and restored.
 * @group Interface
 */
export interface SpreadsheetData {
    id?: string;
    name?: string;
    locale?: string;
    sheetOrder?: string[];
    sheets?: Record<string, SpreadsheetSheet>;
    styles?: Record<string, unknown>;
    [key: string]: unknown;
}

/**
 * One sheet of a workbook.
 * @group Interface
 */
export interface SpreadsheetSheet {
    id?: string;
    name?: string;
    rowCount?: number;
    columnCount?: number;
    /** Cells by row, then by column. A cell holds its value in `v` and its formula in `f`. */
    cellData?: Record<number, Record<number, SpreadsheetCell>>;
    /** The width of the columns, in pixels, by the position of the column. The others have the default width. */
    columnData?: Record<number, { w?: number }>;
    /** The height of the rows, in pixels, by the position of the row. The others have the default height. */
    rowData?: Record<number, { h?: number }>;
    /** The ranges of cells that are shown as one cell. */
    mergeData?: SpreadsheetMerge[];
    /** The filter of the sheet: a range whose first row has the drop-downs, and the values that each column hides. */
    filter?: SpreadsheetFilter;
    /** The charts drawn over the sheet. */
    charts?: SpreadsheetChart[];
    [key: string]: unknown;
}

/**
 * A range of cells shown as one cell, the one at its top left. All positions are from 0.
 * @group Interface
 */
export interface SpreadsheetMerge {
    startRow: number;
    endRow: number;
    startColumn: number;
    endColumn: number;
}

/**
 * A filter. The first row of the range holds the drop-downs; the rows below it are hidden when a column hides their value.
 * @group Interface
 */
export interface SpreadsheetFilter extends SpreadsheetMerge {
    /** The values that each column hides, by the position of the column. A blank cell is the empty string. */
    exclude?: Record<number, string[]>;
}

/**
 * A chart drawn over a sheet, from a range of cells: the first column holds the categories and the first row the names of the series.
 * @group Interface
 */
export interface SpreadsheetChart {
    id: string;
    type: SpreadsheetChartType;
    /** The cells it reads, such as `A1:C5`. */
    range: string;
    /** The cell where its top left corner is, from 0. */
    row: number;
    column: number;
    width: number;
    height: number;
}

/**
 * @group Types
 */
export type SpreadsheetChartType = 'bar' | 'line' | 'pie';

/**
 * One cell: `v` is the value, `f` the formula that makes it, `s` the style. A cell with a formula keeps its last result in `v`.
 * @group Interface
 */
export interface SpreadsheetCell {
    v?: string | number | boolean | null;
    f?: string;
    s?: SpreadsheetCellStyle;
    [key: string]: unknown;
}

/**
 * The style of a cell.
 * @group Interface
 */
export interface SpreadsheetCellStyle {
    /** Bold, `1` or `0`. */
    bl?: number;
    /** Italic, `1` or `0`. */
    it?: number;
    /** Horizontal alignment: `1` left, `2` centre, `3` right. */
    ht?: number;
    /** Colour of the text. */
    cl?: { rgb?: string };
    /** Colour of the background. */
    bg?: { rgb?: string };
    /** Number format, such as `0.00` or `#,##0`. */
    n?: { pattern?: string };
    [key: string]: unknown;
}

/**
 * A language tag, such as `en-US` or `es-ES`. It sets how numbers and dates are written.
 * @group Types
 */
export type SpreadsheetLocale = string;

/**
 * The text of the interface.
 * @group Interface
 */
export interface SpreadsheetMessages {
    /** Name of the toolbar. */
    toolbar: string;
    undo: string;
    redo: string;
    bold: string;
    italic: string;
    alignLeft: string;
    alignCenter: string;
    alignRight: string;
    textColor: string;
    fillColor: string;
    /** Name of the number format list. */
    numberFormat: string;
    formatGeneral: string;
    formatNumber: string;
    formatInteger: string;
    formatPercent: string;
    formatCurrency: string;
    formatDate: string;
    /** Name of the box with the address of the cell. */
    address: string;
    /** Name of the box where a formula is written. */
    formula: string;
    /** Name of the grid. */
    grid: string;
    /** Name of the list of sheets. */
    sheets: string;
    addSheet: string;
    merge: string;
    filter: string;
    sortAscending: string;
    sortDescending: string;
    insertChart: string;
    chartBar: string;
    chartLine: string;
    chartPie: string;
    removeChart: string;
    /** Name of a chart that the screen reader reads. */
    chart: string;
    selectAll: string;
    clear: string;
    blank: string;
    /** Name of the drop-down of a filtered column. */
    filterColumn: string;
}

/**
 * Event of `changed`.
 * @group Events
 */
export interface SpreadsheetChangeEvent {
    /** The workbook as it is now. */
    data: SpreadsheetData;
}

/**
 * Pass-through options.
 * @group Interface
 */
export interface SpreadsheetPassThroughOptions {
    root?: PassThroughOption<HTMLElement, any>;
    container?: PassThroughOption<HTMLElement, any>;
    toolbar?: PassThroughOption<HTMLElement, any>;
    formulaBar?: PassThroughOption<HTMLElement, any>;
    grid?: PassThroughOption<HTMLElement, any>;
    footer?: PassThroughOption<HTMLElement, any>;
}

/**
 * @group Interface
 */
export type SpreadsheetPassThrough<I = unknown> = PassThrough<I, SpreadsheetPassThroughOptions>;
