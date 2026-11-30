import { isPlatformBrowser } from '@angular/common';
import {
    afterNextRender,
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    computed,
    DestroyRef,
    effect,
    ElementRef,
    forwardRef,
    inject,
    input,
    model,
    NgModule,
    output,
    PLATFORM_ID,
    signal,
    untracked,
    viewChild,
    ViewEncapsulation
} from '@angular/core';
import { FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { SharedModule } from '@openng/optimus-ui/api';
import { PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { BaseEditableHolder } from '@openng/optimus-ui/baseeditableholder';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { ColorPicker } from '@openng/optimus-ui/colorpicker';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { TabsModule } from '@openng/optimus-ui/tabs';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import type {
    SpreadsheetCell,
    SpreadsheetCellStyle,
    SpreadsheetChangeEvent,
    SpreadsheetChartType,
    SpreadsheetData,
    SpreadsheetLocale,
    SpreadsheetMerge,
    SpreadsheetMessages,
    SpreadsheetPassThrough,
    SpreadsheetSheet
} from '@openng/optimus-ui/types/spreadsheet';
import { columnName, csvField, fromA1, parseCsv, rowsToWorkbook, toA1 } from './spreadsheet-data';
import { displayValue, NUMBER_FORMATS } from './spreadsheet-format';
import { SpreadsheetChartView } from './spreadsheet-chart';
import { chartData, compareForSort, edges, filterKey, hiddenRows, indexAt, mergeAt, overlaps, usedRange } from './spreadsheet-layout';
import { Calculator, SheetError, shiftFormula } from './spreadsheet-formula';
import { SpreadsheetStyle } from './style/spreadsheetstyle';

export const SPREADSHEET_VALUE_ACCESSOR: any = {
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => Spreadsheet),
    multi: true
};

const MESSAGES: SpreadsheetMessages = {
    toolbar: 'Spreadsheet toolbar',
    undo: 'Undo',
    redo: 'Redo',
    bold: 'Bold',
    italic: 'Italic',
    alignLeft: 'Align left',
    alignCenter: 'Align centre',
    alignRight: 'Align right',
    textColor: 'Text colour',
    fillColor: 'Fill colour',
    numberFormat: 'Number format',
    formatGeneral: 'General',
    formatNumber: 'Number',
    formatInteger: 'Integer',
    formatPercent: 'Percent',
    formatCurrency: 'Currency',
    formatDate: 'Date',
    address: 'Cell address',
    formula: 'Cell content',
    grid: 'Sheet',
    sheets: 'Sheets',
    addSheet: 'Add sheet',
    merge: 'Merge or unmerge cells',
    filter: 'Filter',
    sortAscending: 'Sort A to Z',
    sortDescending: 'Sort Z to A',
    insertChart: 'Insert chart',
    chartBar: 'Bar chart',
    chartLine: 'Line chart',
    chartPie: 'Pie chart',
    removeChart: 'Remove chart',
    chart: 'Chart',
    selectAll: 'Select all',
    clear: 'Clear',
    blank: '(Blank)',
    filterColumn: 'Filter column'
};

/** Size of the cells, in pixels. The rows are all as tall as this, which is what lets the grid draw only the rows in view. */
const ROW_HEIGHT = 24;
const DEFAULT_COLUMN_WIDTH = 100;
const MIN_COLUMN_WIDTH = 30;
const MIN_ROW_HEIGHT = 16;
const CHART_WIDTH = 420;
const CHART_HEIGHT = 264;
/** Rows and columns drawn beyond the edge of the view, so that a scroll does not show a blank. */
const OVERSCAN = 3;
/** How many steps `undo` can go back. */
const HISTORY = 100;
/** How long after the last change the value is handed back, in milliseconds. */
const SETTLE_MS = 150;

const DEFAULT_ROWS = 100;
const DEFAULT_COLUMNS = 26;

let counter = 0;

interface Selection {
    /** The active cell, the one that is edited. */
    row: number;
    col: number;
    /** The opposite corner of the selected range. */
    endRow: number;
    endCol: number;
}

interface EditState {
    text: string;
    /** Where it is typed: in the cell or in the formula bar. */
    source: 'cell' | 'bar';
}

interface DrawnCell {
    key: string;
    row: number;
    col: number;
    text: string;
    selected: boolean;
    merged: boolean;
    style: Record<string, string>;
}

interface Rect {
    left: number;
    top: number;
    width: number;
    height: number;
}

const PLAIN_NUMBER = /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?$/;

/** What is typed in a cell, as the cell it makes: a formula, a number, a boolean or text. `null` for nothing. */
function parseInput(text: string): (Pick<SpreadsheetCell, 'v' | 'f'> & { pattern?: string }) | null {
    if (text === '') return null;
    if (text.startsWith('=') && text.length > 1) return { f: text };
    // A leading quote makes what follows text, even if it looks like a number.
    if (text.startsWith("'")) return { v: text.slice(1) };

    const trimmed = text.trim();

    if (PLAIN_NUMBER.test(trimmed) && Number.isFinite(Number(trimmed))) return { v: Number(trimmed) };

    const percent = /^(-?\d+(?:\.\d+)?)%$/.exec(trimmed);

    if (percent) return { v: Number(percent[1]) / 100, pattern: '0%' };
    if (/^(true|false)$/i.test(trimmed)) return { v: trimmed.toLowerCase() === 'true' };

    return { v: text };
}

function clampTo(n: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, n));
}

/**
 * Spreadsheet is a spreadsheet with formulas, number formats, a toolbar and many sheets. It is drawn by the component itself,
 * with no library behind it.
 *
 * The value is the workbook, as plain JSON, so it can be stored and restored; `rowsToWorkbook` makes one from a table of
 * rows. It binds to a signal form with `[formField]`, to a classic form, or two-way with `[(value)]`. `getCell`, `setCell`,
 * `getRows`, `setRows` and `toCsv` read and write cells from code.
 *
 * The grid draws only the rows and columns that are in view, so a sheet can be large. Arrow keys, `Tab` and `Shift` move and
 * extend the selection; typing, `F2` or `Enter` edit the cell, `Delete` clears it, and `Ctrl+C`, `Ctrl+X`, `Ctrl+V`,
 * `Ctrl+D`, `Ctrl+Z`, `Ctrl+Y`, `Ctrl+B` and `Ctrl+I` do what they do in any spreadsheet. A formula starts with `=` and can
 * use cells (`B2`), ranges (`B2:B9`), other sheets (`Sheet2!A1`) and functions such as `SUM`, `AVERAGE`, `IF` and `ROUND`.
 *
 * @group Components
 */
@Component({
    selector: 'p-spreadsheet',
    standalone: true,
    imports: [FormsModule, SharedModule, Bind, ButtonModule, Checkbox, ColorPicker, InputText, Select, TabsModule, Tooltip, SpreadsheetChartView],
    template: `
        <div [class]="cx('container')" [pBind]="ptm('container')">
            @if (toolbar()) {
                <div [class]="cx('toolbar')" role="toolbar" [attr.aria-label]="text().toolbar" [pBind]="ptm('toolbar')">
                    <div [class]="cx('toolbarGroup')">
                        <p-button icon="pi pi-undo" severity="secondary" [text]="true" size="small" [ariaLabel]="text().undo" [pTooltip]="text().undo" tooltipPosition="bottom" [disabled]="locked() || !canUndo()" (onClick)="undo()" />
                        <p-button
                            icon="pi pi-undo p-spreadsheet-icon-flip"
                            severity="secondary"
                            [text]="true"
                            size="small"
                            [ariaLabel]="text().redo"
                            [pTooltip]="text().redo"
                            tooltipPosition="bottom"
                            [disabled]="locked() || !canRedo()"
                            (onClick)="redo()"
                        />
                    </div>
                    <div [class]="cx('toolbarGroup')">
                        <p-button
                            label="B"
                            [text]="!(activeStyle().bl === 1)"
                            [outlined]="activeStyle().bl === 1"
                            [severity]="activeStyle().bl === 1 ? 'primary' : 'secondary'"
                            size="small"
                            [ariaLabel]="text().bold"
                            [pTooltip]="text().bold"
                            tooltipPosition="bottom"
                            [attr.aria-pressed]="activeStyle().bl === 1"
                            [disabled]="locked()"
                            (onClick)="setStyle('bl', activeStyle().bl !== 1)"
                            styleClass="font-bold"
                        />
                        <p-button
                            label="I"
                            [text]="!(activeStyle().it === 1)"
                            [outlined]="activeStyle().it === 1"
                            [severity]="activeStyle().it === 1 ? 'primary' : 'secondary'"
                            size="small"
                            [ariaLabel]="text().italic"
                            [pTooltip]="text().italic"
                            tooltipPosition="bottom"
                            [attr.aria-pressed]="activeStyle().it === 1"
                            [disabled]="locked()"
                            (onClick)="setStyle('it', activeStyle().it !== 1)"
                            styleClass="p-spreadsheet-italic"
                        />
                    </div>
                    <div [class]="cx('toolbarGroup')">
                        <p-button
                            icon="pi pi-align-left"
                            [text]="!(activeStyle().ht === 1)"
                            [outlined]="activeStyle().ht === 1"
                            [severity]="activeStyle().ht === 1 ? 'primary' : 'secondary'"
                            size="small"
                            [ariaLabel]="text().alignLeft"
                            [pTooltip]="text().alignLeft"
                            tooltipPosition="bottom"
                            [attr.aria-pressed]="activeStyle().ht === 1"
                            [disabled]="locked()"
                            (onClick)="align(activeStyle().ht === 1 ? null : 1)"
                        />
                        <p-button
                            icon="pi pi-align-center"
                            [text]="!(activeStyle().ht === 2)"
                            [outlined]="activeStyle().ht === 2"
                            [severity]="activeStyle().ht === 2 ? 'primary' : 'secondary'"
                            size="small"
                            [ariaLabel]="text().alignCenter"
                            [pTooltip]="text().alignCenter"
                            tooltipPosition="bottom"
                            [attr.aria-pressed]="activeStyle().ht === 2"
                            [disabled]="locked()"
                            (onClick)="align(activeStyle().ht === 2 ? null : 2)"
                        />
                        <p-button
                            icon="pi pi-align-right"
                            [text]="!(activeStyle().ht === 3)"
                            [outlined]="activeStyle().ht === 3"
                            [severity]="activeStyle().ht === 3 ? 'primary' : 'secondary'"
                            size="small"
                            [ariaLabel]="text().alignRight"
                            [pTooltip]="text().alignRight"
                            tooltipPosition="bottom"
                            [attr.aria-pressed]="activeStyle().ht === 3"
                            [disabled]="locked()"
                            (onClick)="align(activeStyle().ht === 3 ? null : 3)"
                        />
                    </div>
                    <div [class]="cx('toolbarGroup')">
                        <p-select
                            [options]="formatOptions()"
                            optionLabel="label"
                            optionValue="pattern"
                            size="small"
                            [ariaLabel]="text().numberFormat"
                            appendTo="body"
                            [ngModel]="activeStyle().n?.pattern ?? ''"
                            [disabled]="locked()"
                            (ngModelChange)="setFormat($event)"
                        />
                        <p-colorpicker [ngModel]="activeStyle().cl?.rgb ?? '#000000'" appendTo="body" [pTooltip]="text().textColor" tooltipPosition="bottom" [disabled]="locked()" (ngModelChange)="setColor('cl', $event)" />
                        <p-colorpicker [ngModel]="activeStyle().bg?.rgb ?? '#ffffff'" appendTo="body" [pTooltip]="text().fillColor" tooltipPosition="bottom" [disabled]="locked()" (ngModelChange)="setColor('bg', $event)" />
                    </div>
                    <div [class]="cx('toolbarGroup')">
                        <p-button
                            icon="pi pi-objects-column"
                            [text]="!activeMerged()"
                            [outlined]="activeMerged()"
                            [severity]="activeMerged() ? 'primary' : 'secondary'"
                            size="small"
                            [ariaLabel]="text().merge"
                            [pTooltip]="text().merge"
                            tooltipPosition="bottom"
                            [attr.aria-pressed]="activeMerged()"
                            [disabled]="locked()"
                            (onClick)="toggleMerge()"
                        />
                        <p-button
                            icon="pi pi-filter"
                            [text]="!hasFilter()"
                            [outlined]="hasFilter()"
                            [severity]="hasFilter() ? 'primary' : 'secondary'"
                            size="small"
                            [ariaLabel]="text().filter"
                            [pTooltip]="text().filter"
                            tooltipPosition="bottom"
                            [attr.aria-pressed]="hasFilter()"
                            [disabled]="locked()"
                            (onClick)="toggleFilter()"
                        />
                        <p-button
                            icon="pi pi-sort-amount-up-alt"
                            severity="secondary"
                            [text]="true"
                            size="small"
                            [ariaLabel]="text().sortAscending"
                            [pTooltip]="text().sortAscending"
                            tooltipPosition="bottom"
                            [disabled]="locked()"
                            (onClick)="sortBy(selection().col, false)"
                        />
                        <p-button
                            icon="pi pi-sort-amount-down"
                            severity="secondary"
                            [text]="true"
                            size="small"
                            [ariaLabel]="text().sortDescending"
                            [pTooltip]="text().sortDescending"
                            tooltipPosition="bottom"
                            [disabled]="locked()"
                            (onClick)="sortBy(selection().col, true)"
                        />
                    </div>
                    <div [class]="cx('toolbarGroup')">
                        <p-button icon="pi pi-chart-bar" severity="secondary" [text]="true" size="small" [ariaLabel]="text().chartBar" [pTooltip]="text().chartBar" tooltipPosition="bottom" [disabled]="locked()" (onClick)="addChart('bar')" />
                        <p-button icon="pi pi-chart-line" severity="secondary" [text]="true" size="small" [ariaLabel]="text().chartLine" [pTooltip]="text().chartLine" tooltipPosition="bottom" [disabled]="locked()" (onClick)="addChart('line')" />
                        <p-button icon="pi pi-chart-pie" severity="secondary" [text]="true" size="small" [ariaLabel]="text().chartPie" [pTooltip]="text().chartPie" tooltipPosition="bottom" [disabled]="locked()" (onClick)="addChart('pie')" />
                    </div>
                </div>
            }
            @if (formulaBar()) {
                <div [class]="cx('formulaBar')" [pBind]="ptm('formulaBar')">
                    <span [class]="cx('address')" [attr.aria-label]="text().address">{{ address() }}</span>
                    <span [class]="cx('fx')" aria-hidden="true">fx</span>
                    <input
                        pInputText
                        type="text"
                        pSize="small"
                        [class]="cx('formulaInput')"
                        [attr.aria-label]="text().formula"
                        [value]="editing()?.text ?? rawOfActive()"
                        [readOnly]="locked()"
                        spellcheck="false"
                        autocomplete="off"
                        (input)="onBarInput($any($event.target).value)"
                        (keydown)="onEditorKeydown($event, 'bar')"
                        (blur)="onEditorBlur('bar')"
                    />
                </div>
            }
            <div [class]="cx('grid')" [pBind]="ptm('grid')">
                <div [class]="cx('corner')"></div>
                <div [class]="cx('columnHeaders')">
                    <div class="p-spreadsheet-headers-inner" [style.width.px]="contentWidth()" [style.transform]="'translateX(' + -scrollLeft() + 'px)'">
                        @for (c of visibleColumns(); track c) {
                            <div [class]="cx('columnHeader', { active: isColumnSelected(c) })" [style.left.px]="columnLefts()[c]" [style.width.px]="columnWidths()[c]" (mousedown)="onColumnHeaderDown($event, c)">
                                {{ columnLabel(c) }}<span class="p-spreadsheet-resize p-spreadsheet-resize-column" (mousedown)="onResizeDown($event, 'column', c)"></span>
                            </div>
                        }
                    </div>
                </div>
                <div [class]="cx('rowHeaders')">
                    <div class="p-spreadsheet-headers-inner" [style.height.px]="contentHeight()" [style.transform]="'translateY(' + -scrollTop() + 'px)'">
                        @for (r of visibleRows(); track r) {
                            <div [class]="cx('rowHeader', { active: isRowSelected(r) })" [style.top.px]="rowTops()[r]" [style.height.px]="rowHeights()[r]" (mousedown)="onRowHeaderDown($event, r)">
                                {{ r + 1 }}<span class="p-spreadsheet-resize p-spreadsheet-resize-row" (mousedown)="onResizeDown($event, 'row', r)"></span>
                            </div>
                        }
                    </div>
                </div>
                <div
                    #scroller
                    [class]="cx('scroller')"
                    role="grid"
                    tabindex="0"
                    [attr.aria-label]="ariaLabel() ?? text().grid"
                    [attr.aria-rowcount]="rowCount()"
                    [attr.aria-colcount]="columnCount()"
                    [attr.aria-readonly]="locked()"
                    [attr.aria-activedescendant]="activeId()"
                    (scroll)="onScroll()"
                    (keydown)="onKeydown($event)"
                    (copy)="onCopy($event, false)"
                    (cut)="onCopy($event, true)"
                    (paste)="onPaste($event)"
                >
                    <div [class]="cx('content')" [style.width.px]="contentWidth()" [style.height.px]="contentHeight()" (mousedown)="onCellDown($event)" (dblclick)="onCellDoubleClick($event)">
                        @for (cell of cells(); track cell.key) {
                            <div
                                role="gridcell"
                                [id]="idOf(cell.row, cell.col)"
                                [class]="cx('cell', { merged: cell.merged })"
                                [style]="cell.style"
                                [attr.aria-rowindex]="cell.row + 1"
                                [attr.aria-colindex]="cell.col + 1"
                                [attr.aria-selected]="cell.selected"
                                [textContent]="cell.text"
                            ></div>
                        }
                        @if (!singleCell()) {
                            <div [class]="cx('range')" [style.left.px]="rangeRect().left" [style.top.px]="rangeRect().top" [style.width.px]="rangeRect().width" [style.height.px]="rangeRect().height"></div>
                        }
                        <div [class]="cx('active')" [style.left.px]="activeRect().left" [style.top.px]="activeRect().top" [style.width.px]="activeRect().width" [style.height.px]="activeRect().height"></div>
                        @if (editing()?.source === 'cell') {
                            <input
                                #editor
                                type="text"
                                [class]="cx('editor')"
                                [attr.aria-label]="text().formula"
                                [style.left.px]="activeRect().left"
                                [style.top.px]="activeRect().top"
                                [style.min-width.px]="activeRect().width"
                                [style.height.px]="activeRect().height"
                                [value]="editing()!.text"
                                spellcheck="false"
                                autocomplete="off"
                                (input)="onEditorInput($any($event.target).value)"
                                (keydown)="onEditorKeydown($event, 'cell')"
                                (blur)="onEditorBlur('cell')"
                            />
                        }
                        @for (b of filterButtons(); track b.col) {
                            <p-button
                                [class]="cx('filterButton')"
                                [icon]="b.active ? 'pi pi-filter-fill' : 'pi pi-filter'"
                                severity="secondary"
                                [text]="true"
                                [rounded]="true"
                                size="small"
                                [ariaLabel]="text().filterColumn + ' ' + columnLabel(b.col)"
                                [attr.aria-expanded]="filterOpen() === b.col"
                                [style.left.px]="b.left"
                                [style.top.px]="b.top"
                                (mousedown)="$event.stopPropagation()"
                                (onClick)="openFilter(b.col)"
                            />
                        }
                        @if (filterPanel(); as panel) {
                            <div
                                [class]="cx('filterPanel')"
                                role="dialog"
                                [attr.aria-label]="text().filterColumn + ' ' + columnLabel(panel.col)"
                                [style.left.px]="panel.left"
                                [style.top.px]="panel.top"
                                (mousedown)="$event.stopPropagation()"
                                (dblclick)="$event.stopPropagation()"
                            >
                                <div [class]="cx('filterActions')">
                                    <p-button icon="pi pi-sort-amount-up-alt" severity="secondary" [text]="true" size="small" [ariaLabel]="text().sortAscending" [pTooltip]="text().sortAscending" (onClick)="sortBy(panel.col, false)" />
                                    <p-button icon="pi pi-sort-amount-down" severity="secondary" [text]="true" size="small" [ariaLabel]="text().sortDescending" [pTooltip]="text().sortDescending" (onClick)="sortBy(panel.col, true)" />
                                    <p-button severity="secondary" [text]="true" size="small" [label]="text().selectAll" (onClick)="setAllFilter(panel.col, true)" />
                                    <p-button severity="secondary" [text]="true" size="small" [label]="text().clear" (onClick)="setAllFilter(panel.col, false)" />
                                </div>
                                <div [class]="cx('filterValues')">
                                    @for (v of panel.values; track v.value) {
                                        <label [class]="cx('filterValue')"><p-checkbox [binary]="true" size="small" [ngModel]="v.checked" (ngModelChange)="toggleFilterValue(panel.col, v.value)" />{{ v.label }}</label>
                                    }
                                </div>
                            </div>
                        }
                        @for (v of chartViews(); track v.chart.id) {
                            <div
                                [class]="cx('chart')"
                                role="figure"
                                [attr.aria-label]="text().chart"
                                [style.left.px]="v.left"
                                [style.top.px]="v.top"
                                [style.width.px]="v.chart.width"
                                [style.height.px]="v.chart.height"
                                (mousedown)="$event.stopPropagation()"
                                (dblclick)="$event.stopPropagation()"
                            >
                                @if (v.data; as data) {
                                    @defer (on immediate) {
                                        <p-spreadsheet-chart [type]="v.chart.type" [categories]="data.categories" [values]="data.series" [height]="v.chart.height - 8" [label]="text().chart" />
                                    }
                                }
                                @if (!locked()) {
                                    <p-button
                                        [class]="cx('chartRemove')"
                                        icon="pi pi-times"
                                        severity="secondary"
                                        [text]="true"
                                        [rounded]="true"
                                        size="small"
                                        [ariaLabel]="text().removeChart"
                                        [pTooltip]="text().removeChart"
                                        (onClick)="removeChart(v.chart.id)"
                                    />
                                }
                            </div>
                        }
                    </div>
                </div>
            </div>
            @if (footer()) {
                <div [class]="cx('footer')" [pBind]="ptm('footer')">
                    <p-tabs [value]="activeSheetId()" [scrollable]="true" (valueChange)="selectSheet($any($event))">
                        <p-tablist [attr.aria-label]="text().sheets">
                            @for (s of sheetList(); track s.id) {
                                <p-tab [value]="s.id">{{ s.name }}</p-tab>
                            }
                        </p-tablist>
                    </p-tabs>
                    <p-button icon="pi pi-plus" severity="secondary" [text]="true" size="small" [ariaLabel]="text().addSheet" [pTooltip]="text().addSheet" tooltipPosition="top" [disabled]="locked()" (onClick)="addSheet()" />
                </div>
            }
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [SpreadsheetStyle, SPREADSHEET_VALUE_ACCESSOR, { provide: PARENT_INSTANCE, useExisting: Spreadsheet }],
    host: { '[class]': 'cx("root")', 'data-scope': 'spreadsheet', 'data-part': 'root' },
    hostDirectives: [Bind]
})
export class Spreadsheet extends BaseEditableHolder<SpreadsheetPassThrough> {
    componentName = 'Spreadsheet';

    /** @internal */
    _componentStyle = inject(SpreadsheetStyle);

    private readonly bindDirectiveInstance = inject(Bind, { self: true });
    private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
    private readonly destroyRef = inject(DestroyRef);
    private readonly scroller = viewChild.required<ElementRef<HTMLElement>>('scroller');
    private readonly editor = viewChild<ElementRef<HTMLInputElement>>('editor');
    private readonly uid = `p-spreadsheet-${counter++}`;

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }

    // ---------------------------------------------------------------------------------------------
    // Props
    // ---------------------------------------------------------------------------------------------

    /**
     * The workbook: its sheets, cells, formulas and formats, as plain JSON. Supports `[(value)]`, `[formField]`, `formControl` and `ngModel`.
     * @group Props
     */
    readonly value = model<SpreadsheetData | null>(null);
    /**
     * Language tag that sets how numbers and dates are written, such as `es-ES`. The browser's language when empty.
     * @group Props
     */
    readonly locale = input<SpreadsheetLocale | undefined>(undefined);
    /**
     * Lets the workbook be read and not changed.
     * @group Props
     */
    readonly readonly = input(false, { transform: booleanAttribute });
    /**
     * Shows the toolbar.
     * @group Props
     */
    readonly toolbar = input(true, { transform: booleanAttribute });
    /**
     * Shows the bar where a formula is written.
     * @group Props
     */
    readonly formulaBar = input(true, { transform: booleanAttribute });
    /**
     * Shows the bar with the tabs of the sheets.
     * @group Props
     */
    readonly footer = input(true, { transform: booleanAttribute });
    /**
     * Name for assistive technology.
     * @group Props
     */
    readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });
    /**
     * The text of the interface. A text that is not set is in English.
     * @group Props
     */
    readonly messages = input<Partial<SpreadsheetMessages>>({});

    // ---------------------------------------------------------------------------------------------
    // Events
    // ---------------------------------------------------------------------------------------------

    /**
     * Emitted when the spreadsheet is ready, with the component.
     * @group Emits
     */
    readonly created = output<Spreadsheet>();
    /**
     * Emitted a moment after the workbook changes, with the workbook as it is.
     * @group Emits
     */
    readonly changed = output<SpreadsheetChangeEvent>();
    /**
     * Emitted when the control loses focus, for signal forms.
     * @group Emits
     */
    readonly touch = output<void>();

    /** `true` when the spreadsheet is ready. */
    readonly ready = signal(false);
    /** `true` when nothing can be changed. @internal */
    readonly locked = computed(() => this.readonly() || this.$disabled());

    /** @internal */
    readonly text = computed<SpreadsheetMessages>(() => ({ ...MESSAGES, ...this.messages() }));
    /** @internal */
    /** @internal */
    protected readonly formatOptions = computed(() => NUMBER_FORMATS.map((f) => ({ pattern: f.pattern, label: this.formatLabel(f.id) })));
    /** @internal */

    // The workbook is kept as it is shown and changed in place; `version` tells what depends on it that it changed.
    private book: SpreadsheetData = rowsToWorkbook([]);
    private readonly version = signal(0);
    readonly activeSheetId = signal('');
    protected readonly selection = signal<Selection>({ row: 0, col: 0, endRow: 0, endCol: 0 });
    /** @internal */
    protected readonly editing = signal<EditState | null>(null);
    private readonly scrollTop = signal(0);
    private readonly scrollLeft = signal(0);
    private readonly viewWidth = signal(800);
    private readonly viewHeight = signal(400);
    private readonly undoStack = signal<SpreadsheetData[]>([]);
    private readonly redoStack = signal<SpreadsheetData[]>([]);

    private lastEmitted: SpreadsheetData | null | undefined = undefined;
    /** The id the data had when it came in, put back when it is read out. */
    private dataId: string | undefined;
    private timer: ReturnType<typeof setTimeout> | undefined;
    private clip: { text: string; cells: (SpreadsheetCell | null)[][]; row: number; col: number } | null = null;
    private removeDrag: (() => void) | undefined;
    private destroyed = false;

    // ---------------------------------------------------------------------------------------------
    // Derived state
    // ---------------------------------------------------------------------------------------------

    // The sheet is changed in place, so it is the same object after a change: it must not be taken as unchanged, or what reads it would not be calculated again.
    private readonly sheet = computed<SpreadsheetSheet | null>(
        () => {
            this.version();

            return this.sheetById(this.activeSheetId());
        },
        { equal: () => false }
    );
    private readonly calc = computed(() => {
        this.version();

        return new Calculator(this.book);
    });
    /** @internal */
    readonly sheetList = computed(() => {
        this.version();

        return this.sheetIds().map((id) => ({ id, name: this.book.sheets![id].name ?? id }));
    });
    /** @internal */
    protected readonly rowCount = computed(() => this.sheet()?.rowCount ?? DEFAULT_ROWS);
    /** @internal */
    protected readonly columnCount = computed(() => this.sheet()?.columnCount ?? DEFAULT_COLUMNS);
    /** @internal */
    protected readonly columnWidths = computed(() => {
        const sheet = this.sheet();

        return Array.from({ length: this.columnCount() }, (_, c) => sheet?.columnData?.[c]?.w ?? DEFAULT_COLUMN_WIDTH);
    });
    /** @internal */
    protected readonly columnLefts = computed(() => {
        const lefts: number[] = [];
        let x = 0;

        for (const w of this.columnWidths()) {
            lefts.push(x);
            x += w;
        }

        lefts.push(x);

        return lefts;
    });
    /** @internal */
    protected readonly contentWidth = computed(() => this.columnLefts()[this.columnCount()] ?? 0);
    private readonly calcHidden = computed(() => {
        const sheet = this.sheet();
        const calc = this.calc();

        return hiddenRows(sheet, (r, c) => calc.value(sheet, r, c));
    });
    /** @internal */
    protected readonly rowHeights = computed(() => {
        const sheet = this.sheet();
        const hidden = this.calcHidden();

        return Array.from({ length: this.rowCount() }, (_, r) => (hidden.has(r) ? 0 : (sheet?.rowData?.[r]?.h ?? ROW_HEIGHT)));
    });
    /** @internal */
    protected readonly rowTops = computed(() => edges(this.rowHeights()));
    /** @internal */
    protected readonly contentHeight = computed(() => this.rowTops()[this.rowCount()] ?? 0);
    private readonly merges = computed<SpreadsheetMerge[]>(() => this.sheet()?.mergeData ?? []);
    /** @internal */
    protected readonly activeMerged = computed(() => !!mergeAt(this.merges(), this.selection().row, this.selection().col));
    /** @internal */
    protected readonly hasFilter = computed(() => !!this.sheet()?.filter);
    /** The column whose filter list is open. @internal */
    protected readonly filterOpen = signal<number | null>(null);
    /** @internal */
    protected readonly visibleRows = computed(() => {
        const tops = this.rowTops();
        const count = this.rowCount();
        const hidden = this.calcHidden();
        const first = Math.max(0, indexAt(tops, this.scrollTop()) - OVERSCAN);
        const last = Math.min(count - 1, indexAt(tops, this.scrollTop() + this.viewHeight()) + OVERSCAN);
        const rows: number[] = [];

        for (let r = first; r <= last; r++) if (!hidden.has(r)) rows.push(r);

        return rows;
    });
    /** @internal */
    protected readonly visibleColumns = computed(() => {
        const lefts = this.columnLefts();
        const count = this.columnCount();
        const from = this.scrollLeft();
        const to = from + this.viewWidth();
        let first = 0;

        while (first < count - 1 && lefts[first + 1] <= from) first++;

        let last = first;

        while (last < count - 1 && lefts[last + 1] < to) last++;

        first = Math.max(0, first - OVERSCAN);
        last = Math.min(count - 1, last + OVERSCAN);

        return Array.from({ length: Math.max(0, last - first + 1) }, (_, i) => first + i);
    });
    private readonly bounds = computed(() => {
        const s = this.selection();

        return { r1: Math.min(s.row, s.endRow), r2: Math.max(s.row, s.endRow), c1: Math.min(s.col, s.endCol), c2: Math.max(s.col, s.endCol) };
    });
    /** @internal */
    protected readonly cells = computed<DrawnCell[]>(() => {
        const sheet = this.sheet();
        const calc = this.calc();
        const locale = this.locale();
        const b = this.bounds();
        const widths = this.columnWidths();
        const lefts = this.columnLefts();
        const tops = this.rowTops();
        const merges = this.merges();
        const columns = this.visibleColumns();
        const rows = this.visibleRows();
        const out: DrawnCell[] = [];
        const drawn = new Set<string>();
        const draw = (row: number, col: number, merge?: SpreadsheetMerge) => {
            const cell = sheet?.cellData?.[row]?.[col];
            const value = calc.value(sheet, row, col);
            const style = cell?.s;
            const width = merge ? (lefts[merge.endColumn + 1] ?? 0) - lefts[col] : widths[col];
            const height = merge ? (tops[merge.endRow + 1] ?? 0) - tops[row] : (tops[row + 1] ?? 0) - tops[row];
            const style$: Record<string, string> = { left: `${lefts[col]}px`, top: `${tops[row]}px`, width: `${width}px`, height: `${height}px`, 'line-height': `${Math.max(0, height - 1)}px` };

            if (style?.bl === 1) style$['font-weight'] = '700';
            if (style?.it === 1) style$['font-style'] = 'italic';
            if (style?.cl?.rgb) style$['color'] = style.cl.rgb;
            if (style?.bg?.rgb) style$['background'] = style.bg.rgb;

            const align = style?.ht === 1 ? 'left' : style?.ht === 2 ? 'center' : style?.ht === 3 ? 'right' : typeof value === 'number' ? 'right' : typeof value === 'boolean' || value instanceof SheetError ? 'center' : 'left';

            style$['text-align'] = align;

            const area = merge ?? { startRow: row, endRow: row, startColumn: col, endColumn: col };

            drawn.add(`${row},${col}`);
            out.push({
                key: `${row},${col}`,
                row,
                col,
                text: displayValue(value, style?.n?.pattern, locale),
                selected: overlaps(area, { startRow: b.r1, endRow: b.r2, startColumn: b.c1, endColumn: b.c2 }),
                merged: !!merge,
                style: style$
            });
        };

        for (const row of rows) {
            for (const col of columns) {
                const merge = merges.length ? mergeAt(merges, row, col) : undefined;

                if (merge && (row !== merge.startRow || col !== merge.startColumn)) continue;

                draw(row, col, merge);
            }
        }

        // A merged cell whose top left is out of view is still drawn where it reaches into the view.
        if (rows.length && columns.length) {
            for (const merge of merges) {
                if (drawn.has(`${merge.startRow},${merge.startColumn}`)) continue;
                if (merge.endRow < rows[0] || merge.startRow > rows[rows.length - 1] || merge.endColumn < columns[0] || merge.startColumn > columns[columns.length - 1]) continue;

                draw(merge.startRow, merge.startColumn, merge);
            }
        }

        return out;
    });
    /** @internal */
    protected readonly rangeRect = computed<Rect>(() => {
        const b = this.bounds();
        const lefts = this.columnLefts();

        const tops = this.rowTops();

        return { left: lefts[b.c1] ?? 0, top: tops[b.r1] ?? 0, width: (lefts[b.c2 + 1] ?? 0) - (lefts[b.c1] ?? 0), height: (tops[b.r2 + 1] ?? 0) - (tops[b.r1] ?? 0) };
    });
    /** @internal */
    protected readonly activeRect = computed<Rect>(() => {
        const s = this.selection();
        const lefts = this.columnLefts();

        const tops = this.rowTops();
        const merge = mergeAt(this.merges(), s.row, s.col);
        const endRow = merge?.endRow ?? s.row;
        const endCol = merge?.endColumn ?? s.col;

        return { left: lefts[s.col] ?? 0, top: tops[s.row] ?? 0, width: (lefts[endCol + 1] ?? 0) - (lefts[s.col] ?? 0), height: (tops[endRow + 1] ?? 0) - (tops[s.row] ?? 0) };
    });
    /** @internal */
    protected readonly filterButtons = computed(() => {
        const filter = this.sheet()?.filter;

        if (!filter) return [];

        const lefts = this.columnLefts();
        const top = (this.rowTops()[filter.startRow] ?? 0) + 2;

        return this.visibleColumns()
            .filter((c) => c >= filter.startColumn && c <= filter.endColumn)
            .map((col) => ({ col, left: (lefts[col + 1] ?? 0) - 22, top, active: !!filter.exclude?.[col]?.length }));
    });
    /** @internal */
    protected readonly filterPanel = computed(() => {
        const col = this.filterOpen();
        const sheet = this.sheet();
        const filter = sheet?.filter;

        if (col === null || !filter) return null;

        const calc = this.calc();
        const seen = new Set<string>();

        for (let r = filter.startRow + 1; r <= filter.endRow; r++) seen.add(filterKey(calc.value(sheet, r, col)));

        const excluded = new Set(filter.exclude?.[col] ?? []);
        const blank = this.text().blank;
        const values = [...seen]
            .sort((a, b) => (a === '' ? 1 : b === '' ? -1 : a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })))
            .slice(0, 500)
            .map((value) => ({ value, label: value === '' ? blank : value, checked: !excluded.has(value) }));

        return { col, left: Math.max(0, (this.columnLefts()[col + 1] ?? 0) - 230), top: this.rowTops()[filter.startRow + 1] ?? 0, values };
    });
    /** @internal */
    protected readonly chartViews = computed(() => {
        const sheet = this.sheet();
        const calc = this.calc();
        const lefts = this.columnLefts();
        const tops = this.rowTops();

        return (sheet?.charts ?? []).map((chart) => ({ chart, left: lefts[chart.column] ?? 0, top: tops[chart.row] ?? 0, data: chartData(chart, (r, c) => calc.value(sheet, r, c)) }));
    });
    /** @internal */
    protected readonly singleCell = computed(() => {
        const b = this.bounds();

        return (b.r1 === b.r2 && b.c1 === b.c2) || this.activeMerged();
    });
    /** @internal */
    protected readonly address = computed(() => toA1(this.selection().row, this.selection().col));
    /** @internal */
    protected readonly activeId = computed(() => this.idOf(this.selection().row, this.selection().col));
    /** @internal */
    protected readonly activeStyle = computed<SpreadsheetCellStyle>(() => {
        this.version();

        const s = this.selection();

        return this.sheet()?.cellData?.[s.row]?.[s.col]?.s ?? {};
    });
    /** What is in the active cell as it is written: the formula, or the value. @internal */
    protected readonly rawOfActive = computed(() => {
        this.version();

        const s = this.selection();

        return this.rawText(this.sheet()?.cellData?.[s.row]?.[s.col]);
    });
    /** @internal */
    protected readonly canUndo = computed(() => this.undoStack().length > 0);
    /** @internal */
    protected readonly canRedo = computed(() => this.redoStack().length > 0);

    constructor() {
        super();

        // A workbook from outside -- a form, a binding -- replaces the one that is open.
        effect(() => {
            const next = this.value();

            untracked(() => {
                if (next !== this.lastEmitted) this.load(next);
            });
        });

        afterNextRender(() => {
            const scroller = this.scroller().nativeElement;
            const measure = () => {
                this.viewWidth.set(scroller.clientWidth || 800);
                this.viewHeight.set(scroller.clientHeight || 400);
            };

            measure();

            if (typeof ResizeObserver !== 'undefined') {
                const observer = new ResizeObserver(measure);

                observer.observe(scroller);
                this.destroyRef.onDestroy(() => observer.disconnect());
            }

            scroller.addEventListener('focusout', (e) => {
                const root = scroller.closest('.p-spreadsheet');

                if (!this.destroyed && !root?.contains(e.relatedTarget as Node | null)) {
                    this.onModelTouched();
                    this.touch.emit();
                }
            });

            this.ready.set(true);
            this.created.emit(this);
        });

        this.destroyRef.onDestroy(() => {
            this.destroyed = true;
            clearTimeout(this.timer);
            this.removeDrag?.();
        });
    }

    /** What a classic form writes in: the workbook, which the sheet then shows. */
    override writeControlValue(value: SpreadsheetData | null): void {
        this.value.set(value ?? null);
        this.cd.markForCheck();
    }

    // ---------------------------------------------------------------------------------------------
    // The workbook
    // ---------------------------------------------------------------------------------------------

    private sheetIds(): string[] {
        const sheets = this.book.sheets ?? {};
        const order = (this.book.sheetOrder ?? []).filter((id) => sheets[id]);

        return [...order, ...Object.keys(sheets).filter((id) => !order.includes(id))];
    }

    private sheetById(id: string): SpreadsheetSheet | null {
        return this.book.sheets?.[id] ?? null;
    }

    /** A sheet by its position, its id or its name. The one that is open when none is named. */
    private sheetOf(which?: number | string): SpreadsheetSheet | null {
        if (which == null) return this.sheet();

        const ids = this.sheetIds();

        if (typeof which === 'number') return this.sheetById(ids[which]);

        return this.sheetById(which) ?? ids.map((id) => this.book.sheets![id]).find((s) => s.name === which) ?? null;
    }

    /** Opens a workbook, in place of the one that is there. An empty value is a new blank workbook. */
    private load(data: SpreadsheetData | null): void {
        clearTimeout(this.timer);
        this.timer = undefined;
        this.editing.set(null);

        const book: SpreadsheetData = data ? structuredClone(data) : rowsToWorkbook([]);

        if (!book.sheets || !Object.keys(book.sheets).length) {
            book.sheets = rowsToWorkbook([]).sheets;
            book.sheetOrder = Object.keys(book.sheets!);
        }

        for (const [id, sheet] of Object.entries(book.sheets!)) sheet.id ??= id;

        this.dataId = data?.id;
        this.book = book;
        this.lastEmitted = data;
        this.undoStack.set([]);
        this.redoStack.set([]);
        this.version.update((v) => v + 1);

        const first = this.sheetIds()[0];

        this.activeSheetId.set(first);
        this.selection.set({ row: 0, col: 0, endRow: 0, endCol: 0 });
        this.scrollTop.set(0);
        this.scrollLeft.set(0);
    }

    /**
     * Changes the workbook. The state before the change goes to the undo list, and the new value is handed back a moment later,
     * so that a run of changes -- typing, pasting -- is one value and not many.
     */
    private mutate(change: () => void): void {
        if (this.locked()) return;

        this.undoStack.update((stack) => [...stack.slice(-(HISTORY - 1)), structuredClone(this.book)]);
        this.redoStack.set([]);
        change();
        this.markChanged();
    }

    private markChanged(): void {
        this.version.update((v) => v + 1);
        clearTimeout(this.timer);
        this.timer = setTimeout(() => this.publish(), SETTLE_MS);
    }

    private publish(): void {
        clearTimeout(this.timer);
        this.timer = undefined;

        const snapshot = this.getSnapshot();

        this.lastEmitted = snapshot;
        this.value.set(snapshot);
        this.onModelChange(snapshot);
        this.changed.emit({ data: snapshot });
        this.cd.markForCheck();
    }

    /** The cell, made if it is not there, and the sheet made large enough to hold it. */
    private ensureCell(sheet: SpreadsheetSheet, row: number, col: number): SpreadsheetCell {
        sheet.cellData ??= {};
        sheet.cellData[row] ??= {};
        sheet.cellData[row][col] ??= {};
        sheet.rowCount = Math.max(sheet.rowCount ?? DEFAULT_ROWS, row + 1);
        sheet.columnCount = Math.max(sheet.columnCount ?? DEFAULT_COLUMNS, col + 1);

        return sheet.cellData[row][col];
    }

    /** A cell with nothing in it and no style is not kept. */
    private tidy(sheet: SpreadsheetSheet, row: number, col: number): void {
        const cell = sheet.cellData?.[row]?.[col];

        if (cell && cell.v === undefined && !cell.f && !cell.s) delete sheet.cellData![row][col];
    }

    private writeRaw(sheet: SpreadsheetSheet, row: number, col: number, text: string): void {
        const parsed = parseInput(text);

        if (!parsed) {
            const cell = sheet.cellData?.[row]?.[col];

            if (cell) {
                delete cell.v;
                delete cell.f;
                this.tidy(sheet, row, col);
            }

            return;
        }

        const cell = this.ensureCell(sheet, row, col);

        delete cell.v;
        delete cell.f;

        if (parsed.f !== undefined) cell.f = parsed.f;
        else cell.v = parsed.v;

        if (parsed.pattern && !cell.s?.n?.pattern) cell.s = { ...cell.s, n: { pattern: parsed.pattern } };
    }

    private rawText(cell: SpreadsheetCell | undefined): string {
        if (!cell) return '';
        if (cell.f) return cell.f;
        if (cell.v === undefined || cell.v === null) return '';
        if (typeof cell.v === 'boolean') return cell.v ? 'TRUE' : 'FALSE';

        // Text that would read back as something else is kept as text with a leading quote.
        if (typeof cell.v === 'string' && (parseInput(cell.v)?.v !== cell.v || cell.v.startsWith('=') || cell.v.startsWith("'"))) return `'${cell.v}`;

        return String(cell.v);
    }

    // ---------------------------------------------------------------------------------------------
    // Methods
    // ---------------------------------------------------------------------------------------------

    /** The workbook as it is now, with the results of its formulas in the cells that have one. */
    getSnapshot(): SpreadsheetData {
        const snapshot = structuredClone(this.book);
        const calc = new Calculator(this.book);

        for (const id of this.sheetIds()) {
            const live = this.book.sheets![id];
            const copy = snapshot.sheets![id];

            for (const [r, row] of Object.entries(copy.cellData ?? {})) {
                for (const [c, cell] of Object.entries(row)) {
                    if (!cell.f) continue;

                    const value = calc.value(live, Number(r), Number(c));

                    if (value instanceof SheetError) delete cell.v;
                    else cell.v = value;
                }
            }
        }

        if (this.dataId === undefined) delete snapshot.id;
        else snapshot.id = this.dataId;

        return snapshot;
    }

    /** The value of a cell, by its address (`B2`). It is the result for a cell with a formula, and the code of the error for one that fails. */
    getCell(address: string, sheet?: number | string): string | number | boolean | null {
        const at = fromA1(address);
        const s = this.sheetOf(sheet);

        if (!at || !s) return null;

        const value = this.calc().value(s, at.row, at.column);

        return value instanceof SheetError ? value.code : value;
    }

    /** Puts a value in a cell, or a formula when it starts with `=`. `null` empties the cell. */
    setCell(address: string, value: string | number | boolean | null, sheet?: number | string): void {
        this.setRows([[value]], address, sheet);
    }

    /** The values of a range as a table of rows. Without a range, everything that is filled in. */
    getRows(range?: string, sheet?: number | string): (string | number | boolean | null)[][] {
        const s = this.sheetOf(sheet);

        if (!s) return [];

        let r1 = 0;
        let c1 = 0;
        let r2 = -1;
        let c2 = -1;

        if (range) {
            const [a, b] = range.split(':');
            const from = fromA1(a);
            const to = fromA1(b ?? a);

            if (!from || !to) return [];

            r1 = Math.min(from.row, to.row);
            c1 = Math.min(from.column, to.column);
            r2 = Math.max(from.row, to.row);
            c2 = Math.max(from.column, to.column);
        } else {
            for (const [r, row] of Object.entries(s.cellData ?? {})) {
                for (const [c, cell] of Object.entries(row)) {
                    if (cell.v === undefined && !cell.f) continue;

                    r2 = Math.max(r2, Number(r));
                    c2 = Math.max(c2, Number(c));
                }
            }
        }

        const calc = this.calc();

        return Array.from({ length: Math.max(0, r2 - r1 + 1) }, (_, i) =>
            Array.from({ length: Math.max(0, c2 - c1 + 1) }, (_, j) => {
                const v = calc.value(s, r1 + i, c1 + j);

                return v instanceof SheetError ? v.code : v;
            })
        );
    }

    /** Writes a table of rows from a cell, `A1` by default. A string that starts with `=` is a formula. */
    setRows(rows: readonly (readonly unknown[])[], from = 'A1', sheet?: number | string): void {
        const s = this.sheetOf(sheet);
        const start = fromA1(from);

        if (!s || !start || !rows.length) return;

        this.mutate(() =>
            rows.forEach((row, r) =>
                row.forEach((value, c) => {
                    if (value === undefined) return;

                    const text = value === null ? '' : value instanceof Date ? value.toISOString().slice(0, 10) : String(value);

                    // A string is written as a string, even if it looks like a number, and a number as a number.
                    if (typeof value === 'string' && !value.startsWith('=')) {
                        if (value === '') this.writeRaw(s, start.row + r, start.column + c, '');
                        else {
                            const cell = this.ensureCell(s, start.row + r, start.column + c);

                            delete cell.f;
                            cell.v = value;
                        }
                    } else this.writeRaw(s, start.row + r, start.column + c, text);
                })
            )
        );
    }

    /** A sheet as CSV. The sheet that is open when none is named. */
    toCsv(sheet?: number | string, separator = ','): string {
        return this.getRows(undefined, sheet)
            .map((row) => row.map((v) => csvField(v, separator)).join(separator))
            .join('\n');
    }

    /** The CSV as a `Blob`. */
    toCsvBlob(sheet?: number | string): Blob {
        // The byte order mark makes Excel read the file as UTF-8.
        return new Blob(['﻿', this.toCsv(sheet)], { type: 'text/csv;charset=utf-8' });
    }

    /** Fills a sheet from CSV text, from `A1` or the cell given. */
    fromCsv(csv: string, from = 'A1', separator = ',', sheet?: number | string): void {
        this.setRows(parseCsv(csv, separator), from, sheet);
    }

    /** Moves the focus into the sheet. A signal form calls it to focus the field. */
    focus(): void {
        this.scroller().nativeElement.focus({ preventScroll: true });
    }

    /** Undoes the last change. */
    undo(): void {
        const stack = this.undoStack();

        if (this.locked() || !stack.length) return;

        this.redoStack.update((r) => [...r, structuredClone(this.book)]);
        this.book = stack[stack.length - 1];
        this.undoStack.set(stack.slice(0, -1));
        this.afterHistory();
    }

    /** Does again the change that was undone. */
    redo(): void {
        const stack = this.redoStack();

        if (this.locked() || !stack.length) return;

        this.undoStack.update((u) => [...u, structuredClone(this.book)]);
        this.book = stack[stack.length - 1];
        this.redoStack.set(stack.slice(0, -1));
        this.afterHistory();
    }

    private afterHistory(): void {
        if (!this.sheetById(this.activeSheetId())) this.activeSheetId.set(this.sheetIds()[0]);

        this.editing.set(null);
        this.markChanged();
    }

    // ---------------------------------------------------------------------------------------------
    // Sheets
    // ---------------------------------------------------------------------------------------------

    /** @internal */
    selectSheet(id: string): void {
        if (id === this.activeSheetId()) return;

        this.commitEdit();
        this.activeSheetId.set(id);
        this.selection.set({ row: 0, col: 0, endRow: 0, endCol: 0 });
        this.scroller().nativeElement.scrollTo(0, 0);
        this.scrollTop.set(0);
        this.scrollLeft.set(0);
    }

    /** @internal */
    addSheet(): void {
        let n = this.sheetIds().length + 1;
        let id = `sheet-${n}`;

        while (this.book.sheets![id]) id = `sheet-${++n}`;

        const names = new Set(this.sheetList().map((s) => s.name));
        let name = `Sheet${n}`;

        while (names.has(name)) name = `Sheet${++n}`;

        this.mutate(() => {
            this.book.sheets![id] = { id, name, rowCount: DEFAULT_ROWS, columnCount: DEFAULT_COLUMNS, cellData: {} };
            this.book.sheetOrder = [...this.sheetIds().filter((x) => x !== id), id];
        });
        this.selectSheet(id);
    }

    // ---------------------------------------------------------------------------------------------
    // Selection
    // ---------------------------------------------------------------------------------------------

    /** @internal */
    protected idOf(row: number, col: number): string {
        return `${this.uid}-${row}-${col}`;
    }

    /** @internal */
    protected columnLabel(c: number): string {
        return columnName(c);
    }

    /** @internal */
    protected isColumnSelected(c: number): boolean {
        const b = this.bounds();

        return c >= b.c1 && c <= b.c2;
    }

    /** @internal */
    protected isRowSelected(r: number): boolean {
        const b = this.bounds();

        return r >= b.r1 && r <= b.r2;
    }

    /** @internal */
    protected formatLabel(id: string): string {
        const key = ('format' + id.charAt(0).toUpperCase() + id.slice(1)) as keyof SpreadsheetMessages;

        return this.text()[key];
    }

    private select(row: number, col: number, extend = false): void {
        const r = clampTo(row, 0, this.rowCount() - 1);
        const c = clampTo(col, 0, this.columnCount() - 1);

        if (extend) {
            this.selection.update((s) => ({ ...s, endRow: r, endCol: c }));

            return;
        }

        // A click in a merged cell selects all of it, with its top left as the active cell.
        const merge = mergeAt(this.merges(), r, c);

        this.selection.set(merge ? { row: merge.startRow, col: merge.startColumn, endRow: merge.endRow, endCol: merge.endColumn } : { row: r, col: c, endRow: r, endCol: c });
    }

    /** Scrolls so that a cell is in view. */
    private reveal(row: number, col: number): void {
        const el = this.scroller().nativeElement;
        const lefts = this.columnLefts();
        const tops = this.rowTops();
        const top = tops[row] ?? 0;
        const bottom = tops[row + 1] ?? top + ROW_HEIGHT;
        const left = lefts[col] ?? 0;
        const right = lefts[col + 1] ?? left;

        if (top < el.scrollTop) el.scrollTop = top;
        else if (bottom > el.scrollTop + el.clientHeight) el.scrollTop = bottom - el.clientHeight;

        if (left < el.scrollLeft) el.scrollLeft = left;
        else if (right > el.scrollLeft + el.clientWidth) el.scrollLeft = right - el.clientWidth;

        this.onScroll();
    }

    private cellAt(event: MouseEvent): { row: number; col: number } {
        const content = event.currentTarget instanceof HTMLElement && event.currentTarget.classList.contains('p-spreadsheet-content') ? event.currentTarget : this.scroller().nativeElement.firstElementChild!;
        const rect = content.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        const lefts = this.columnLefts();
        let col = 0;

        while (col < this.columnCount() - 1 && lefts[col + 1] <= x) col++;

        return { row: clampTo(indexAt(this.rowTops(), y), 0, this.rowCount() - 1), col };
    }

    /** @internal */
    protected onCellDown(event: MouseEvent): void {
        if (event.button !== 0) return;

        this.commitEdit();
        this.filterOpen.set(null);

        const { row, col } = this.cellAt(event);

        this.select(row, col, event.shiftKey);
        this.focus();
        event.preventDefault();
        this.startDrag((e) => {
            const at = this.cellAt(e);

            this.select(at.row, at.col, true);
        });
    }

    private startDrag(move: (e: MouseEvent) => void): void {
        this.removeDrag?.();

        const up = () => {
            this.removeDrag?.();
        };

        window.addEventListener('mousemove', move);
        window.addEventListener('mouseup', up);
        this.removeDrag = () => {
            window.removeEventListener('mousemove', move);
            window.removeEventListener('mouseup', up);
            this.removeDrag = undefined;
        };
    }

    /** @internal */
    protected onColumnHeaderDown(event: MouseEvent, col: number): void {
        this.commitEdit();
        this.selection.update((s) => (event.shiftKey ? { ...s, endRow: this.rowCount() - 1, endCol: col } : { row: 0, col, endRow: this.rowCount() - 1, endCol: col }));
        this.focus();
        event.preventDefault();
    }

    /** @internal */
    protected onRowHeaderDown(event: MouseEvent, row: number): void {
        this.commitEdit();
        this.selection.update((s) => (event.shiftKey ? { ...s, endRow: row, endCol: this.columnCount() - 1 } : { row, col: 0, endRow: row, endCol: this.columnCount() - 1 }));
        this.focus();
        event.preventDefault();
    }

    /** @internal */
    protected onScroll(): void {
        const el = this.scroller().nativeElement;

        this.scrollTop.set(el.scrollTop);
        this.scrollLeft.set(el.scrollLeft);
    }

    // ---------------------------------------------------------------------------------------------
    // Editing
    // ---------------------------------------------------------------------------------------------

    /** @internal */
    protected onCellDoubleClick(event: MouseEvent): void {
        const { row, col } = this.cellAt(event);

        this.select(row, col);
        this.startEdit();
    }

    private startEdit(replacement?: string): void {
        if (this.locked()) return;

        this.editing.set({ text: replacement ?? this.rawOfActive(), source: 'cell' });
        this.reveal(this.selection().row, this.selection().col);
        queueMicrotask(() => {
            const input = this.editor()?.nativeElement;

            if (!input) return;

            input.focus({ preventScroll: true });
            input.setSelectionRange(input.value.length, input.value.length);
        });
    }

    /** @internal */
    protected onEditorInput(text: string): void {
        this.editing.update((e) => (e ? { ...e, text } : e));
    }

    /** @internal */
    protected onBarInput(text: string): void {
        if (this.locked()) return;

        this.editing.set({ text, source: 'bar' });
    }

    /** @internal */
    protected onEditorBlur(source: 'cell' | 'bar'): void {
        if (this.editing()?.source === source) this.commitEdit();
    }

    /** @internal */
    protected onEditorKeydown(event: KeyboardEvent, source: 'cell' | 'bar'): void {
        event.stopPropagation();

        if (event.key === 'Enter') {
            event.preventDefault();
            this.commitEdit();
            this.move(event.shiftKey ? -1 : 1, 0, false);
            this.focus();
        } else if (event.key === 'Tab') {
            if (source === 'bar' && !this.editing()) return;

            event.preventDefault();
            this.commitEdit();
            this.move(0, event.shiftKey ? -1 : 1, false);
            this.focus();
        } else if (event.key === 'Escape') {
            event.preventDefault();
            this.editing.set(null);
            this.focus();
        }
    }

    private commitEdit(): void {
        const edit = this.editing();

        if (!edit) return;

        this.editing.set(null);

        const s = this.selection();
        const sheet = this.sheet();

        if (!sheet || edit.text === this.rawOfActive()) return;

        this.mutate(() => this.writeRaw(sheet, s.row, s.col, edit.text));
    }

    // ---------------------------------------------------------------------------------------------
    // Keyboard
    // ---------------------------------------------------------------------------------------------

    /** The row that is some steps from another, passing over the rows a filter hides. */
    private stepRow(row: number, delta: number): number {
        const hidden = this.calcHidden();
        const direction = Math.sign(delta);
        let at = row;

        for (let left = Math.abs(delta); left > 0; left--) {
            let next = at + direction;

            while (next >= 0 && next < this.rowCount() && hidden.has(next)) next += direction;

            if (next < 0 || next >= this.rowCount()) break;

            at = next;
        }

        return at;
    }

    private move(rows: number, cols: number, extend: boolean, edge = false): void {
        const s = this.selection();
        let row = extend ? s.endRow : s.row;
        let col = extend ? s.endCol : s.col;

        // From a merged cell, a move starts at the edge of it that faces the way it goes.
        const merge = extend ? undefined : mergeAt(this.merges(), s.row, s.col);

        if (merge) {
            if (rows > 0) row = merge.endRow;
            if (cols > 0) col = merge.endColumn;
        }

        if (edge) {
            row = rows < 0 ? 0 : rows > 0 ? this.rowCount() - 1 : row;
            col = cols < 0 ? 0 : cols > 0 ? this.columnCount() - 1 : col;
        } else {
            row = this.stepRow(row, rows);
            col += cols;
        }

        this.select(row, col, extend);
        this.reveal(clampTo(row, 0, this.rowCount() - 1), clampTo(col, 0, this.columnCount() - 1));
    }

    /** @internal */
    protected onKeydown(event: KeyboardEvent): void {
        if (this.editing()) return;

        const mod = event.ctrlKey || event.metaKey;
        const page = Math.max(1, Math.floor(this.scroller().nativeElement.clientHeight / ROW_HEIGHT) - 1);

        if (mod) {
            switch (event.key.toLowerCase()) {
                case 'z':
                    event.preventDefault();
                    if (event.shiftKey) this.redo();
                    else this.undo();
                    return;
                case 'y':
                    event.preventDefault();
                    this.redo();
                    return;
                case 'b':
                    event.preventDefault();
                    this.setStyle('bl', this.activeStyle().bl !== 1);
                    return;
                case 'i':
                    event.preventDefault();
                    this.setStyle('it', this.activeStyle().it !== 1);
                    return;
                case 'd':
                    event.preventDefault();
                    this.fillDown();
                    return;
                case 'a':
                    event.preventDefault();
                    this.selection.set({ row: 0, col: 0, endRow: this.rowCount() - 1, endCol: this.columnCount() - 1 });
                    return;
                default:
                    break;
            }
        }

        switch (event.key) {
            case 'ArrowUp':
                this.move(-1, 0, event.shiftKey, mod);
                break;
            case 'ArrowDown':
                this.move(1, 0, event.shiftKey, mod);
                break;
            case 'ArrowLeft':
                this.move(0, -1, event.shiftKey, mod);
                break;
            case 'ArrowRight':
                this.move(0, 1, event.shiftKey, mod);
                break;
            case 'PageUp':
                this.move(-page, 0, event.shiftKey);
                break;
            case 'PageDown':
                this.move(page, 0, event.shiftKey);
                break;
            case 'Home':
                this.move(mod ? -this.rowCount() : 0, -this.columnCount(), event.shiftKey);
                break;
            case 'End':
                this.move(mod ? this.rowCount() : 0, this.columnCount(), event.shiftKey);
                break;
            case 'Tab':
                this.move(0, event.shiftKey ? -1 : 1, false);
                break;
            case 'Enter':
            case 'F2':
                this.startEdit();
                break;
            case 'Escape':
                if (this.filterOpen() === null) return;

                this.filterOpen.set(null);
                break;
            case 'Delete':
            case 'Backspace':
                this.clearSelection();
                break;
            default:
                // A key that makes a character starts a new content for the cell.
                if (event.key.length === 1 && !mod && !event.altKey) {
                    this.startEdit(event.key);
                    break;
                }

                return;
        }

        event.preventDefault();
    }

    // ---------------------------------------------------------------------------------------------
    // Clipboard and ranges
    // ---------------------------------------------------------------------------------------------

    private clearSelection(): void {
        const sheet = this.sheet();
        const b = this.bounds();

        if (!sheet) return;

        this.mutate(() => {
            for (let r = b.r1; r <= b.r2; r++) {
                for (let c = b.c1; c <= b.c2; c++) this.writeRaw(sheet, r, c, '');
            }
        });
    }

    private fillDown(): void {
        const sheet = this.sheet();
        const b = this.bounds();

        if (!sheet || b.r1 === b.r2) return;

        this.mutate(() => {
            for (let c = b.c1; c <= b.c2; c++) {
                const source = sheet.cellData?.[b.r1]?.[c];

                for (let r = b.r1 + 1; r <= b.r2; r++) this.copyCell(sheet, source, r, c, r - b.r1, 0);
            }
        });
    }

    /** Puts a copy of a cell in another place; a formula is moved by the distance. */
    private copyCell(sheet: SpreadsheetSheet, source: SpreadsheetCell | null | undefined, row: number, col: number, dRow: number, dCol: number): void {
        if (!source) {
            const cell = sheet.cellData?.[row]?.[col];

            if (cell) {
                delete cell.v;
                delete cell.f;
                delete cell.s;
                this.tidy(sheet, row, col);
            }

            return;
        }

        const cell = this.ensureCell(sheet, row, col);

        delete cell.v;
        delete cell.f;
        delete cell.s;

        if (source.f) cell.f = shiftFormula(source.f, dRow, dCol);
        else if (source.v !== undefined) cell.v = source.v;
        if (source.s) cell.s = structuredClone(source.s);

        this.tidy(sheet, row, col);
    }

    /** @internal */
    protected onCopy(event: ClipboardEvent, cut: boolean): void {
        if (this.editing()) return;

        const sheet = this.sheet();
        const b = this.bounds();

        if (!sheet || !event.clipboardData) return;

        const calc = this.calc();
        const cells: (SpreadsheetCell | null)[][] = [];
        const lines: string[] = [];

        for (let r = b.r1; r <= b.r2; r++) {
            const line: string[] = [];
            const row: (SpreadsheetCell | null)[] = [];

            for (let c = b.c1; c <= b.c2; c++) {
                const value = calc.value(sheet, r, c);
                const cell = sheet.cellData?.[r]?.[c];

                row.push(cell ? structuredClone(cell) : null);
                line.push(displayValue(value, undefined, this.locale()).replace(/[\t\r\n]+/g, ' '));
            }

            cells.push(row);
            lines.push(line.join('\t'));
        }

        const text = lines.join('\n');

        this.clip = { text, cells, row: b.r1, col: b.c1 };
        event.clipboardData.setData('text/plain', text);
        event.preventDefault();

        if (cut) this.clearSelection();
    }

    /** @internal */
    protected onPaste(event: ClipboardEvent): void {
        if (this.editing() || this.locked()) return;

        const text = event.clipboardData?.getData('text/plain');
        const sheet = this.sheet();

        if (text === undefined || !sheet) return;

        event.preventDefault();

        const b = this.bounds();
        const clip = this.clip && this.clip.text === text.replace(/\r\n?/g, '\n') ? this.clip : null;

        this.mutate(() => {
            if (clip) {
                clip.cells.forEach((row, i) => row.forEach((cell, j) => this.copyCell(sheet, cell, b.r1 + i, b.c1 + j, b.r1 + i - clip.row, b.c1 + j - clip.col)));
            } else {
                const rows = text.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n');

                rows.forEach((line, i) => line.split('\t').forEach((value, j) => this.writeRaw(sheet, b.r1 + i, b.c1 + j, value)));
            }
        });

        // The pasted range is the new selection.
        const height = clip ? clip.cells.length : text.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n').length;
        const width = clip ? (clip.cells[0]?.length ?? 1) : Math.max(...text.split('\n').map((l) => l.split('\t').length));

        this.selection.set({ row: b.r1, col: b.c1, endRow: Math.min(b.r1 + height - 1, this.rowCount() - 1), endCol: Math.min(b.c1 + width - 1, this.columnCount() - 1) });
    }

    // ---------------------------------------------------------------------------------------------
    // Size, merged cells, filter, sort and charts
    // ---------------------------------------------------------------------------------------------

    /** @internal */
    protected onResizeDown(event: MouseEvent, kind: 'column' | 'row', index: number): void {
        event.preventDefault();
        event.stopPropagation();

        const sheet = this.sheet();

        if (!sheet || this.locked()) return;

        // One undo step for the whole drag.
        this.mutate(() => undefined);

        const origin = kind === 'column' ? event.clientX : event.clientY;
        const initial = kind === 'column' ? this.columnWidths()[index] : this.rowHeights()[index];

        this.startDrag((e) => {
            const size = Math.max(kind === 'column' ? MIN_COLUMN_WIDTH : MIN_ROW_HEIGHT, Math.round(initial + (kind === 'column' ? e.clientX : e.clientY) - origin));

            if (kind === 'column') {
                sheet.columnData ??= {};
                (sheet.columnData[index] ??= {}).w = size;
            } else {
                sheet.rowData ??= {};
                (sheet.rowData[index] ??= {}).h = size;
            }

            this.markChanged();
        });
    }

    /** Merges the selected cells into one, or splits the merged cells that the selection touches. */
    toggleMerge(): void {
        const sheet = this.sheet();
        const b = this.bounds();

        if (!sheet) return;

        const area: SpreadsheetMerge = { startRow: b.r1, endRow: b.r2, startColumn: b.c1, endColumn: b.c2 };

        if (this.merges().some((m) => overlaps(m, area))) {
            this.mutate(() => {
                sheet.mergeData = (sheet.mergeData ?? []).filter((m) => !overlaps(m, area));

                if (!sheet.mergeData.length) delete sheet.mergeData;
            });

            return;
        }

        if (b.r1 === b.r2 && b.c1 === b.c2) return;

        this.mutate(() => {
            sheet.mergeData = [...(sheet.mergeData ?? []), area];

            // Only the top left cell keeps its content.
            for (let r = b.r1; r <= b.r2; r++) {
                for (let c = b.c1; c <= b.c2; c++) if (r !== b.r1 || c !== b.c1) this.writeRaw(sheet, r, c, '');
            }
        });
        this.select(b.r1, b.c1);
    }

    /** Turns the filter of the sheet on, over the selected cells or over all the data, or off. */
    toggleFilter(): void {
        const sheet = this.sheet();

        if (!sheet) return;

        if (sheet.filter) {
            this.mutate(() => delete sheet.filter);
            this.filterOpen.set(null);

            return;
        }

        const b = this.bounds();
        const used = usedRange(sheet);
        const single = b.r1 === b.r2 && b.c1 === b.c2;
        const range: SpreadsheetMerge | null = single ? used : { startRow: b.r1, endRow: used ? Math.min(b.r2, used.endRow) : b.r2, startColumn: b.c1, endColumn: b.c2 };

        if (!range || range.endRow <= range.startRow) return;

        this.mutate(() => (sheet.filter = { ...range }));
    }

    /** @internal */
    protected openFilter(col: number): void {
        this.commitEdit();
        this.filterOpen.update((open) => (open === col ? null : col));
    }

    /** Hides or shows the rows that have a value in a filtered column. @internal */
    protected toggleFilterValue(col: number, value: string): void {
        const filter = this.sheet()?.filter;

        if (!filter) return;

        this.mutate(() => {
            const hidden = new Set(filter.exclude?.[col] ?? []);

            if (hidden.has(value)) hidden.delete(value);
            else hidden.add(value);

            this.setExclude(filter, col, [...hidden]);
        });
    }

    /** Shows all the rows of a filtered column, or hides all of them. @internal */
    protected setAllFilter(col: number, show: boolean): void {
        const filter = this.sheet()?.filter;
        const panel = this.filterPanel();

        if (!filter) return;

        this.mutate(() => this.setExclude(filter, col, show ? [] : (panel?.values.map((v) => v.value) ?? [])));
    }

    private setExclude(filter: NonNullable<SpreadsheetSheet['filter']>, col: number, values: string[]): void {
        filter.exclude ??= {};

        if (values.length) filter.exclude[col] = values;
        else delete filter.exclude[col];

        if (!Object.keys(filter.exclude).length) delete filter.exclude;
    }

    /**
     * Sorts the rows by a column. With a filter on, it sorts the rows under the filter; with a range selected, the selected rows;
     * and with one cell, all the data, leaving out a first row of titles.
     */
    sortBy(column: number, descending = false): void {
        const sheet = this.sheet();

        if (!sheet || this.locked()) return;

        const calc = this.calc();
        const b = this.bounds();
        const used = usedRange(sheet);
        let range: SpreadsheetMerge | null;

        if (sheet.filter) range = { ...sheet.filter, startRow: sheet.filter.startRow + 1 };
        else if (b.r1 !== b.r2 || b.c1 !== b.c2) range = { startRow: b.r1, endRow: b.r2, startColumn: b.c1, endColumn: b.c2 };
        else if (used) {
            // A first row of text over a row that is not all text is taken to be titles.
            const row = (r: number) => Array.from({ length: used.endColumn + 1 }, (_, c) => calc.value(sheet, r, c)).filter((v) => v !== null);
            const titles = row(0).length > 0 && row(0).every((v) => typeof v === 'string') && row(1).some((v) => typeof v !== 'string');

            range = { ...used, startRow: titles ? 1 : 0 };
        } else range = null;

        if (!range || column < range.startColumn || column > range.endColumn || range.endRow <= range.startRow) return;

        const rows: { from: number; key: ReturnType<Calculator['value']>; cells: (SpreadsheetCell | null)[] }[] = [];

        for (let r = range.startRow; r <= range.endRow; r++) {
            rows.push({
                from: r,
                key: calc.value(sheet, r, column),
                cells: Array.from({ length: range.endColumn - range.startColumn + 1 }, (_, i) => {
                    const cell = sheet.cellData?.[r]?.[range.startColumn + i];

                    return cell ? structuredClone(cell) : null;
                })
            });
        }

        // The sort is stable, so rows with the same value keep their order.
        const sorted = [...rows].sort((x, y) => compareForSort(x.key, y.key, descending));

        if (sorted.every((row, i) => row === rows[i])) return;

        this.mutate(() => {
            sorted.forEach((row, i) => {
                const target = range.startRow + i;

                row.cells.forEach((cell, j) => this.copyCell(sheet, cell, target, range.startColumn + j, target - row.from, 0));
            });
        });
    }

    /** @internal */
    protected onChartPick(event: Event): void {
        const select = event.target as HTMLSelectElement;
        const type = select.value as SpreadsheetChartType | '';

        select.value = '';

        if (type) this.addChart(type);
    }

    /**
     * Draws a chart over the sheet, from a range of cells: the first column holds the categories, and the first row the names of the series.
     * Without a range it uses the selection, or all the data if one cell is selected. It goes to the right of the data.
     * Returns the id of the chart, or `null` when there is nothing to draw.
     */
    addChart(type: SpreadsheetChartType, range?: string, sheetRef?: number | string): string | null {
        const sheet = this.sheetOf(sheetRef);

        if (!sheet || this.locked()) return null;

        let area: SpreadsheetMerge | null = null;

        if (range) {
            const [a, z] = range.split(':');
            const from = fromA1(a);
            const to = fromA1(z ?? a);

            if (from && to) area = { startRow: Math.min(from.row, to.row), endRow: Math.max(from.row, to.row), startColumn: Math.min(from.column, to.column), endColumn: Math.max(from.column, to.column) };
        } else {
            const b = this.bounds();

            area = b.r1 === b.r2 && b.c1 === b.c2 ? usedRange(sheet) : { startRow: b.r1, endRow: b.r2, startColumn: b.c1, endColumn: b.c2 };
        }

        if (!area || area.endColumn <= area.startColumn) return null;

        let n = (sheet.charts?.length ?? 0) + 1;

        while (sheet.charts?.some((c) => c.id === `chart-${n}`)) n++;

        const id = `chart-${n}`;

        this.mutate(() => {
            sheet.charts = [
                ...(sheet.charts ?? []),
                {
                    id,
                    type,
                    range: `${toA1(area.startRow, area.startColumn)}:${toA1(area.endRow, area.endColumn)}`,
                    row: area.startRow,
                    column: Math.min(area.endColumn + 2, (sheet.columnCount ?? DEFAULT_COLUMNS) - 1),
                    width: CHART_WIDTH,
                    height: CHART_HEIGHT
                }
            ];
            sheet.columnCount = Math.max(sheet.columnCount ?? DEFAULT_COLUMNS, area.endColumn + 2 + Math.ceil(CHART_WIDTH / DEFAULT_COLUMN_WIDTH));
        });

        return id;
    }

    /** Takes a chart off the sheet. */
    removeChart(id: string, sheetRef?: number | string): void {
        const sheet = this.sheetOf(sheetRef);

        if (!sheet?.charts?.some((c) => c.id === id)) return;

        this.mutate(() => {
            sheet.charts = sheet.charts!.filter((c) => c.id !== id);

            if (!sheet.charts.length) delete sheet.charts;
        });
    }

    // ---------------------------------------------------------------------------------------------
    // Format
    // ---------------------------------------------------------------------------------------------

    private styleSelection(change: (style: SpreadsheetCellStyle) => void): void {
        const sheet = this.sheet();
        const b = this.bounds();

        if (!sheet) return;

        this.mutate(() => {
            for (let r = b.r1; r <= b.r2; r++) {
                for (let c = b.c1; c <= b.c2; c++) {
                    const cell = this.ensureCell(sheet, r, c);
                    const style: SpreadsheetCellStyle = { ...cell.s };

                    change(style);

                    if (Object.keys(style).length) cell.s = style;
                    else delete cell.s;

                    this.tidy(sheet, r, c);
                }
            }
        });
        this.focus();
    }

    /** @internal */
    setStyle(key: 'bl' | 'it', on: boolean): void {
        if ((this.activeStyle()[key] === 1) === on) return;

        this.styleSelection((s) => {
            if (on) s[key] = 1;
            else delete s[key];
        });
    }

    /** @internal */
    align(ht: number | null): void {
        this.styleSelection((s) => {
            if (ht) s.ht = ht;
            else delete s.ht;
        });
    }

    /** @internal */
    setFormat(pattern: string): void {
        this.styleSelection((s) => {
            if (pattern) s.n = { pattern };
            else delete s.n;
        });
    }

    /** @internal */
    setColor(key: 'cl' | 'bg', rgb: string): void {
        this.styleSelection((s) => {
            s[key] = { rgb };
        });
    }
}

/**
 * @group Modules
 */
@NgModule({
    imports: [Spreadsheet, SharedModule],
    exports: [Spreadsheet, SharedModule]
})
export class SpreadsheetModule {}
