import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, Directive, TemplateRef, booleanAttribute, computed, contentChildren, inject, input, model, numberAttribute, output, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { IconField } from '@openng/optimus-ui/iconfield';
import { SearchIcon } from '@openng/optimus-ui/icons/search';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Paginator, type PaginatorState } from '@openng/optimus-ui/paginator';
import { Popover } from '@openng/optimus-ui/popover';
import { RadioButton } from '@openng/optimus-ui/radiobutton';
import type { DataGridColumnDef, DataGridPluginEntry, DataGridSelection, DataGridSelectionMode } from '@openng/optimus-ui/types/datagrid';
import { EMPTY_SELECTION, countText, paginationPlugin, serverPlugin } from './core';
import { DATA_GRID_CELL_CONTEXT, DATA_GRID_CONTEXT, DATA_GRID_ROW_CONTEXT, DATA_GRID_THEAD_CELL_CONTEXT } from './datagrid-context';
import { DataGridRowDef } from './datagrid-defs';
import { DataGridColumnMenu, DataGridColumnResizer, DataGridFilter, DataGridPagination, DataGridSelectionControl, DataGridSort, DataGridSortIndicator, DataGridSortPriority, DataGridStatusBar, DataGridToolbar } from './datagrid-features';
import { DataGridCell, DataGridEmptyTbody, DataGridError, DataGridLoading, DataGridRow, DataGridTable, DataGridTableContainer, DataGridTbody, DataGridThead, DataGridTheadCell, DataGridTheadRow, DataGridTheadTitle } from './datagrid-parts';
import { DataGridRoot } from './datagrid-root';
import { DataGridColumnChooserUI, DataGridContributionsUI, DataGridDensityUI, DataGridExportUI } from './datagrid-toolbar-ui';

/**
 * The UI parts: the controls the parts leave out, drawn with the components of this library. They carry `data-preset="primeone"` and the class
 * `p-data-grid-part-ui`, and read the context of the part they sit in, so they need no input.
 *
 * @module datagrid-ui
 */

/** The sort arrows of a sort button: one icon for each state. @group Components */
@Component({
    selector: 'p-data-grid-sort-icons-ui',
    standalone: true,
    imports: [DataGridSortIndicator],
    template: `
        <p-data-grid-sort-indicator match="unsorted"
            ><svg data-p-icon="sort-alt" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="p-icon p-icon-sort-alt">
                <path
                    d="M6.0254 2.25098C6.03225 2.25121 6.03907 2.25153 6.04591 2.25195C6.08456 2.25429 6.12233 2.2596 6.15919 2.26758C6.19247 2.2748 6.22461 2.28607 6.25685 2.29785C6.26933 2.30242 6.28277 2.30437 6.29493 2.30957C6.31402 2.31772 6.33113 2.33004 6.34962 2.33984C6.37342 2.35248 6.39774 2.36387 6.41993 2.37891C6.45876 2.40523 6.49589 2.43533 6.53028 2.46973L9.03029 4.96973C9.32314 5.26261 9.32314 5.73739 9.03029 6.03027C8.7374 6.32316 8.26264 6.32314 7.96974 6.03027L6.75001 4.81055V17C6.75001 17.4142 6.4142 17.75 6.00001 17.75C5.5858 17.75 5.25001 17.4142 5.25001 17V4.81055L4.03028 6.03027C3.7374 6.32316 3.26263 6.32314 2.96973 6.03027C2.67684 5.73738 2.67684 5.26262 2.96973 4.96973L5.46974 2.46973L5.52638 2.41797C5.53657 2.40965 5.54808 2.40321 5.5586 2.39551C5.57414 2.38414 5.59004 2.37345 5.60645 2.36328C5.63035 2.34849 5.65462 2.3351 5.6797 2.32324C5.69787 2.31463 5.71642 2.30697 5.73536 2.2998C5.76294 2.28942 5.79095 2.28144 5.81935 2.27441C5.83941 2.26944 5.85923 2.26309 5.87989 2.25977C5.89095 2.25799 5.90199 2.25616 5.9131 2.25488C5.94159 2.2516 5.97064 2.25 6.00001 2.25C6.00851 2.25 6.01697 2.2507 6.0254 2.25098ZM14 2.25C14.4142 2.25003 14.75 2.58581 14.75 3V15.1895L15.9698 13.9697C16.2627 13.6769 16.7374 13.6768 17.0303 13.9697C17.3232 14.2626 17.3232 14.7374 17.0303 15.0303L14.5303 17.5303C14.4984 17.5622 14.4635 17.5893 14.4278 17.6143C14.3836 17.6451 14.3365 17.6715 14.2862 17.6924C14.2541 17.7056 14.2208 17.7141 14.1875 17.7227C14.1744 17.7261 14.1619 17.7317 14.1485 17.7344C14.1426 17.7356 14.1367 17.7363 14.1309 17.7373C14.0883 17.7448 14.0447 17.75 14 17.75L13.9229 17.7461C13.904 17.7442 13.8856 17.7406 13.8672 17.7373C13.8617 17.7363 13.8561 17.7355 13.8506 17.7344C13.8372 17.7317 13.8247 17.7261 13.8115 17.7227C13.7783 17.714 13.745 17.7057 13.7129 17.6924C13.6838 17.6803 13.6571 17.664 13.6299 17.6484C13.5732 17.616 13.5181 17.5787 13.4698 17.5303L10.9697 15.0303C10.6769 14.7374 10.6769 14.2626 10.9697 13.9697C11.2626 13.6769 11.7374 13.6768 12.0303 13.9697L13.25 15.1895V3C13.25 2.58579 13.5858 2.25 14 2.25Z"
                    fill="currentColor"
                ></path></svg
        ></p-data-grid-sort-indicator>
        <p-data-grid-sort-indicator match="asc"
            ><svg data-p-icon="sort-amount-up-alt" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="p-icon p-icon-sort-amount-up-alt">
                <path
                    d="M6.02539 2.25098C6.03224 2.25121 6.03906 2.25153 6.0459 2.25195C6.08456 2.25429 6.12233 2.2596 6.15918 2.26758C6.19246 2.2748 6.22461 2.28607 6.25684 2.29785C6.26932 2.30242 6.28276 2.30437 6.29493 2.30957C6.31401 2.31772 6.33112 2.33004 6.34961 2.33984C6.37341 2.35248 6.39773 2.36387 6.41993 2.37891C6.45875 2.40523 6.49589 2.43533 6.53028 2.46973L9.03028 4.96973C9.32313 5.26261 9.32313 5.73739 9.03028 6.03027C8.73739 6.32316 8.26263 6.32314 7.96973 6.03027L6.75 4.81055V17C6.75 17.4142 6.41419 17.75 6 17.75C5.58579 17.75 5.25 17.4142 5.25 17V4.81055L4.03028 6.03027C3.73739 6.32316 3.26263 6.32314 2.96973 6.03027C2.67684 5.73738 2.67684 5.26262 2.96973 4.96973L5.46973 2.46973L5.52637 2.41797C5.53657 2.40965 5.54808 2.40321 5.5586 2.39551C5.57414 2.38414 5.59004 2.37345 5.60645 2.36328C5.63035 2.34849 5.65462 2.3351 5.67969 2.32324C5.69787 2.31463 5.71641 2.30697 5.73536 2.2998C5.76293 2.28942 5.79094 2.28144 5.81934 2.27441C5.8394 2.26944 5.85922 2.26309 5.87989 2.25977C5.89094 2.25799 5.90198 2.25616 5.91309 2.25488C5.94158 2.2516 5.97063 2.25 6 2.25C6.00851 2.25 6.01696 2.2507 6.02539 2.25098ZM17 16.25C17.4142 16.25 17.75 16.5858 17.75 17C17.75 17.4142 17.4142 17.75 17 17.75H10.5C10.0858 17.75 9.75 17.4142 9.75 17C9.75 16.5858 10.0858 16.25 10.5 16.25H17ZM15 13.25C15.4142 13.25 15.75 13.5858 15.75 14C15.75 14.4142 15.4142 14.75 15 14.75H10.5C10.0858 14.75 9.75 14.4142 9.75 14C9.75 13.5858 10.0858 13.25 10.5 13.25H15ZM13 10.25C13.4142 10.25 13.75 10.5858 13.75 11C13.75 11.4142 13.4142 11.75 13 11.75H10.5C10.0858 11.75 9.75 11.4142 9.75 11C9.75 10.5858 10.0858 10.25 10.5 10.25H13ZM11 7.25C11.4142 7.25003 11.75 7.58581 11.75 8C11.75 8.4142 11.4142 8.74997 11 8.75H10.5C10.0858 8.75 9.75 8.41421 9.75 8C9.75 7.58579 10.0858 7.25 10.5 7.25H11Z"
                    fill="currentColor"
                ></path></svg
        ></p-data-grid-sort-indicator>
        <p-data-grid-sort-indicator match="desc"
            ><svg data-p-icon="sort-amount-down" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="p-icon p-icon-sort-amount-down">
                <path
                    d="M6 2.25C6.41419 2.25003 6.75 2.58581 6.75 3V15.1895L7.96973 13.9697C8.26263 13.6769 8.73739 13.6768 9.03028 13.9697C9.32313 14.2626 9.32313 14.7374 9.03028 15.0303L6.53028 17.5303C6.4984 17.5622 6.46345 17.5893 6.42774 17.6143C6.38361 17.6451 6.3365 17.6715 6.28614 17.6924C6.25408 17.7056 6.22077 17.7141 6.1875 17.7227C6.17438 17.7261 6.16183 17.7317 6.14844 17.7344C6.14261 17.7356 6.13672 17.7363 6.13086 17.7373C6.0883 17.7448 6.04472 17.75 6 17.75L5.92286 17.7461C5.90403 17.7442 5.88558 17.7406 5.86719 17.7373C5.86166 17.7363 5.8561 17.7355 5.85059 17.7344C5.8372 17.7317 5.82465 17.7261 5.81153 17.7227C5.77828 17.714 5.74493 17.7057 5.71289 17.6924C5.68375 17.6803 5.65704 17.664 5.62989 17.6484C5.5732 17.616 5.51813 17.5787 5.46973 17.5303L2.96973 15.0303C2.67684 14.7374 2.67684 14.2626 2.96973 13.9697C3.26263 13.6769 3.73739 13.6768 4.03028 13.9697L5.25 15.1895V3C5.25 2.58579 5.58579 2.25 6 2.25ZM11 11.25C11.4142 11.25 11.75 11.5858 11.75 12C11.75 12.4142 11.4142 12.75 11 12.75H10.5C10.0858 12.75 9.75 12.4142 9.75 12C9.75 11.5858 10.0858 11.25 10.5 11.25H11ZM13 8.25C13.4142 8.25003 13.75 8.58581 13.75 9C13.75 9.4142 13.4142 9.74997 13 9.75H10.5C10.0858 9.75 9.75 9.41421 9.75 9C9.75 8.58579 10.0858 8.25 10.5 8.25H13ZM15 5.25C15.4142 5.25003 15.75 5.58581 15.75 6C15.75 6.4142 15.4142 6.74997 15 6.75H10.5C10.0858 6.75 9.75 6.41421 9.75 6C9.75 5.58579 10.0858 5.25 10.5 5.25H15ZM17 2.25C17.4142 2.25003 17.75 2.58581 17.75 3C17.75 3.41419 17.4142 3.74997 17 3.75H10.5C10.0858 3.75 9.75 3.41421 9.75 3C9.75 2.58579 10.0858 2.25 10.5 2.25H17Z"
                    fill="currentColor"
                ></path></svg
        ></p-data-grid-sort-indicator>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { 'data-scope': 'datagrid', 'data-part': 'sort-icons-ui', 'data-preset': 'primeone', class: 'p-data-grid-part-ui p-data-grid-sort-icons-ui' }
})
export class DataGridSortIconsUI {}

/** The checkbox of a selection part: a checkbox, or a radio button in a single selection grid. @group Components */
@Component({
    selector: 'p-data-grid-selection-checkbox-ui',
    standalone: true,
    imports: [DataGridSelectionControl, Checkbox, RadioButton, FormsModule],
    template: `
        <p-data-grid-selection #selection>
            @if (selection.mode() === 'single') {
                @if (!isHeader) {
                    <p-radiobutton [ngModel]="selection.checked() ? 'on' : null" value="on" [disabled]="selection.disabled()" [ariaLabel]="label()" (onClick)="selection.toggle($event.originalEvent)" />
                }
            } @else {
                <p-checkbox [ngModel]="selection.checked()" [binary]="true" [indeterminate]="selection.indeterminate()" [disabled]="selection.disabled()" [tabindex]="-1" [ariaLabel]="label()" (onChange)="selection.toggle($event.originalEvent)" />
            }
        </p-data-grid-selection>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { 'data-scope': 'datagrid', 'data-part': 'selection-checkbox-ui', 'data-preset': 'primeone', class: 'p-data-grid-part-ui p-data-grid-selection-checkbox-ui' }
})
export class DataGridSelectionCheckboxUI {
    private readonly grid = inject(DATA_GRID_CONTEXT);
    protected readonly isHeader = inject(DATA_GRID_THEAD_CELL_CONTEXT, { optional: true }) !== null;
    private readonly row = inject(DATA_GRID_ROW_CONTEXT, { optional: true });
    private readonly cell = inject(DATA_GRID_CELL_CONTEXT, { optional: true });
    /** The label of the control: "Select all rows", or "Select row" followed by the first value of the row that is not the control's. */
    protected readonly label = computed(() => {
        const text = this.grid.engine.localeText();
        if (this.isHeader) return text.selectAll;
        const row = this.row;
        if (!row) return text.selectRow;
        const own = this.cell?.field();
        // A server row is empty until its block arrives: read the item so the label follows.
        row.item();
        row.version();
        const field = this.grid.engine.columns.visible().find((name) => name !== '__select' && name !== own);
        const value = field === undefined ? '' : this.grid.engine.getFormatted(row.index(), field);
        return value ? `${text.selectRow} ${value}` : text.selectRow;
    });
}

/** The three dots button of the column menu: it opens a popover with the actions of the column. @group Components */
@Component({
    selector: 'p-data-grid-column-menu-ui',
    standalone: true,
    imports: [DataGridColumnMenu, Popover, ButtonDirective],
    template: `
        <p-data-grid-column-menu #menu>
            <button
                pButton
                type="button"
                severity="secondary"
                [text]="true"
                [rounded]="true"
                size="small"
                tabindex="-1"
                data-scope="datagrid"
                data-part="column-menu-button"
                class="p-data-grid-column-menu-button"
                aria-haspopup="dialog"
                [attr.aria-label]="label(menu.title())"
                (click)="popover.toggle($event)"
            >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
                    <circle cx="7" cy="2.5" r="1.3" />
                    <circle cx="7" cy="7" r="1.3" />
                    <circle cx="7" cy="11.5" r="1.3" />
                </svg>
            </button>
            <p-popover #popover appendTo="body">
                <div class="flex flex-col gap-1" style="min-width: 11rem">
                    @if (menu.sortable()) {
                        <button pButton type="button" severity="secondary" [text]="true" size="small" class="justify-start" (click)="menu.sortAsc($event); popover.hide()">{{ text().sortAscending }}</button>
                        <button pButton type="button" severity="secondary" [text]="true" size="small" class="justify-start" (click)="menu.sortDesc($event); popover.hide()">{{ text().sortDescending }}</button>
                        @if (menu.sortOrder() !== 0) {
                            <button pButton type="button" severity="secondary" [text]="true" size="small" class="justify-start" (click)="menu.clearSort($event); popover.hide()">{{ text().clearSort }}</button>
                        }
                    }
                    @if (menu.frozen() === false) {
                        <button pButton type="button" severity="secondary" [text]="true" size="small" class="justify-start" (click)="menu.freezeStart(); popover.hide()">{{ text().freezeStart }}</button>
                        <button pButton type="button" severity="secondary" [text]="true" size="small" class="justify-start" (click)="menu.freezeEnd(); popover.hide()">{{ text().freezeEnd }}</button>
                    } @else {
                        <button pButton type="button" severity="secondary" [text]="true" size="small" class="justify-start" (click)="menu.unfreeze(); popover.hide()">Unfreeze</button>
                    }
                    <button pButton type="button" severity="secondary" [text]="true" size="small" class="justify-start" (click)="menu.hide(); popover.hide()">{{ text().hideColumn }}</button>
                </div>
            </p-popover>
        </p-data-grid-column-menu>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { 'data-scope': 'datagrid', 'data-part': 'column-menu-ui', 'data-preset': 'primeone', class: 'p-data-grid-part-ui p-data-grid-column-menu-ui' }
})
export class DataGridColumnMenuUI {
    private readonly grid = inject(DATA_GRID_CONTEXT);
    protected readonly text = computed(() => this.grid.engine.localeText());
    protected label(title: string): string {
        return this.text().columnMenuFor.replace('{column}', title);
    }
}

/** The search box of the toolbar: the text filters every column. @group Components */
@Component({
    selector: 'p-data-grid-filter-input-ui',
    standalone: true,
    exportAs: 'pDataGridFilterInputUI',
    imports: [InputText, IconField, InputIcon, SearchIcon],
    template: `
        <p-iconfield data-scope="datagrid" data-part="filter-input" class="p-data-grid-filter-input">
            <p-inputicon><svg data-p-icon="search" class="p-icon" width="14" height="14" aria-hidden="true"></svg></p-inputicon>
            <input pInputText type="search" [placeholder]="labels().search" [value]="grid.globalFilterText()" [attr.aria-label]="labels().search" (input)="onInput($any($event.target).value)" />
        </p-iconfield>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { 'data-scope': 'datagrid', 'data-part': 'filter-input-ui', 'data-preset': 'primeone', class: 'p-data-grid-part-ui p-data-grid-filter-input-ui' }
})
export class DataGridFilterInputUI {
    /** Milliseconds to wait after the last key before the grid filters. @group Props */
    readonly debounce = input(0, { transform: numberAttribute });
    /** Fewer characters than this clear the filter. @group Props */
    readonly minLength = input(0, { transform: numberAttribute });
    protected readonly grid = inject(DATA_GRID_CONTEXT);
    protected readonly labels = computed(() => this.grid.engine.localeText());
    private timer: ReturnType<typeof setTimeout> | null = null;

    constructor() {
        inject(DestroyRef).onDestroy(() => this.wait(null));
    }

    protected onInput(text: string): void {
        const value = text.trim().length < this.minLength() ? '' : text;
        this.wait(null);
        if (value === '' || this.debounce() <= 0) this.grid.setGlobalFilter(value);
        else this.wait(() => this.grid.setGlobalFilter(value));
    }

    private wait(run: (() => void) | null): void {
        if (this.timer !== null) clearTimeout(this.timer);
        this.timer = run
            ? setTimeout(() => {
                  this.timer = null;
                  run();
              }, this.debounce())
            : null;
    }
}

/** The paginator under the grid. @group Components */
@Component({
    selector: 'p-data-grid-paginator-ui',
    standalone: true,
    imports: [DataGridPagination, Paginator],
    template: `
        <p-data-grid-pagination #pagination>
            <nav data-scope="datagrid" data-part="paginator" class="p-data-grid-paginator" [attr.aria-label]="ariaLabel() ?? label()">
                <p-paginator
                    [first]="pagination.first()"
                    [rows]="pagination.rows()"
                    [totalRecords]="pagination.totalRecords()"
                    [rowsPerPageOptions]="pagination.rowsPerPageOptions()?.slice()"
                    [showCurrentPageReport]="true"
                    currentPageReportTemplate="{first} to {last} of {totalRecords}"
                    (onPageChange)="onPage(pagination, $event)"
                />
            </nav>
        </p-data-grid-pagination>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { 'data-scope': 'datagrid', 'data-part': 'paginator-ui', 'data-preset': 'primeone', class: 'p-data-grid-part-ui p-data-grid-paginator-ui' }
})
export class DataGridPaginatorUI {
    /** The accessible name of the paginator. @group Props */
    readonly ariaLabel = input<string | undefined>(undefined);
    private readonly grid = inject(DATA_GRID_CONTEXT);
    protected readonly label = computed(() => {
        const text = this.grid.engine.localeText().pagination;
        const name = this.grid.ariaLabel();
        return name ? `${text}, ${name}` : text;
    });

    protected onPage(pagination: DataGridPagination, event: PaginatorState): void {
        const rows = event.rows ?? pagination.rows();
        if (rows !== pagination.rows()) pagination.setRows(rows);
        const page = event.page ?? Math.floor((event.first ?? 0) / Math.max(1, rows));
        pagination.setPage(page);
    }
}

/** The status bar: the row count, the selection and the sum, average, minimum and maximum of the selected numbers. @group Components */
@Component({
    selector: 'p-data-grid-status-bar-ui',
    standalone: true,
    imports: [DataGridStatusBar],
    template: `
        <p-data-grid-status-bar #bar>
            <div data-scope="datagrid" data-part="status" class="p-data-grid-status">
                <span data-scope="datagrid" data-part="status-item" class="p-data-grid-status-item">{{ rows(bar.rowCount(), bar.totalRecords(), bar.filtered()) }}</span>
                @if (bar.selectedRows() > 0) {
                    <span data-scope="datagrid" data-part="status-item" class="p-data-grid-status-item">{{ selected(bar.selectedRows()) }}</span>
                }
                @if (bar.count() > 0) {
                    <span data-scope="datagrid" data-part="status-item" class="p-data-grid-status-item">{{ word('statusCount', bar.count()) }}</span>
                    <span data-scope="datagrid" data-part="status-item" class="p-data-grid-status-item">{{ word('statusSum', bar.sum()) }}</span>
                    <span data-scope="datagrid" data-part="status-item" class="p-data-grid-status-item">{{ word('statusAverage', bar.avg()) }}</span>
                    <span data-scope="datagrid" data-part="status-item" class="p-data-grid-status-item">{{ word('statusMin', bar.min()) }}</span>
                    <span data-scope="datagrid" data-part="status-item" class="p-data-grid-status-item">{{ word('statusMax', bar.max()) }}</span>
                }
            </div>
        </p-data-grid-status-bar>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { 'data-scope': 'datagrid', 'data-part': 'status-bar-ui', 'data-preset': 'primeone', class: 'p-data-grid-part-ui p-data-grid-status-bar-ui' }
})
export class DataGridStatusBarUI {
    private readonly grid = inject(DATA_GRID_CONTEXT);

    private number(value: number | null): string {
        return value === null ? '' : new Intl.NumberFormat(this.grid.engine.getLocale(), { maximumFractionDigits: 2 }).format(value);
    }

    /** `N rows`, or `N of M rows` while a filter holds a value. */
    protected rows(rows: number, total: number, filtered: boolean): string {
        const engine = this.grid.engine;
        const text = engine.localeText();
        const locale = engine.getLocale();
        if (!filtered || rows === total) return countText(text.rowCount, rows, locale);
        return countText(text.rowCount, total, locale).replace(this.number(total), `${this.number(rows)} of ${this.number(total)}`);
    }

    protected selected(count: number): string {
        const engine = this.grid.engine;
        return countText(engine.localeText().selectedCount, count, engine.getLocale());
    }

    /** A statistic written with the words of the locale text: `Sum 537.73`. */
    protected word(key: 'statusAverage' | 'statusCount' | 'statusMax' | 'statusMin' | 'statusSum', value: number | null): string {
        return (this.grid.engine.localeText()[key] ?? '{value}').replace('{value}', this.number(value));
    }
}

/** The strip above the grid: the search, the column chooser, the density and the export buttons. @group Components */
@Component({
    selector: 'p-data-grid-toolbar-ui',
    standalone: true,
    exportAs: 'pDataGridToolbarUI',
    imports: [DataGridToolbar, DataGridFilterInputUI, DataGridColumnChooserUI, DataGridDensityUI, DataGridExportUI, DataGridContributionsUI],
    template: `
        <p-data-grid-toolbar [ariaLabel]="label()">
            <p-data-grid-filter-input-ui />
            <span data-scope="datagrid" data-part="toolbar-spacer" class="p-data-grid-toolbar-spacer"></span>
            <p-data-grid-column-chooser-ui />
            <p-data-grid-density-ui />
            <p-data-grid-export-ui [fileName]="fileName() ?? 'export'" />
            <p-data-grid-contributions-ui />
            <ng-content />
        </p-data-grid-toolbar>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { 'data-scope': 'datagrid', 'data-part': 'toolbar-ui', 'data-preset': 'primeone', class: 'p-data-grid-part-ui p-data-grid-toolbar-ui', '[attr.filename]': 'fileName() ?? null' }
})
export class DataGridToolbarUI {
    private readonly grid = inject(DATA_GRID_CONTEXT);
    /** The accessible name. @group Props */
    readonly ariaLabel = input<string | undefined>(undefined);
    /** The file name an export uses. @group Props */
    readonly fileName = input<string | undefined>(undefined);
    /** The text of the search box while it is empty. @group Props */
    readonly placeholder = input('Search');
    /** The name of the toolbar: its label and the name of the grid. */
    protected readonly label = computed(() => {
        const engine = this.grid.engine;
        const label = this.ariaLabel() ?? 'Grid tools';
        const name = this.grid.ariaLabel();
        return name ? engine.localeText().landmarkFor.replace('{label}', label).replace('{grid}', name) : label;
    });
}

// ---------------------------------------------------------------------------------------------------------------------------------------
// The ready-made grid
// ---------------------------------------------------------------------------------------------------------------------------------------

/** The content of a cell of `p-data-grid-ui`, for one field: `<ng-template pDataGridUICellDef="price" let-value>`. @group Directives */
@Directive({ selector: '[pDataGridUICellDef]', standalone: true })
export class DataGridUICellDef<TRow = any> {
    readonly template = inject<TemplateRef<any>>(TemplateRef);
    /** The field of the cells the template draws. @group Props */
    readonly field = input.required<string>({ alias: 'pDataGridUICellDef' });
    /** The rows, given only to type the context. @group Props */
    readonly of = input<readonly TRow[] | null | undefined>(undefined, { alias: 'pDataGridUICellDefOf' });
}

/** Draws the template of a custom cell of the ready-made grid with the context of the cell it sits in. @internal */
@Component({
    selector: 'p-data-grid-ui-cell-outlet',
    standalone: true,
    imports: [NgTemplateOutlet],
    template: `<ng-container *ngTemplateOutlet="template(); context: context()" />`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DataGridUICellOutlet {
    readonly template = input.required<TemplateRef<any>>();
    private readonly cell = inject(DATA_GRID_CELL_CONTEXT);
    protected readonly context = computed(() => {
        const base = { field: this.cell.field(), formatted: this.cell.formatted(), index: this.cell.index(), item: this.cell.item(), value: this.cell.value() };
        return { $implicit: base, ...base };
    });
}

/** A column of `p-data-grid-ui`: the field, or the full definition. */
export type DataGridUIColumn<TRow = unknown> = string | (DataGridColumnDef<TRow> & { title?: string });

/**
 * A complete grid in one tag: give it rows and a `columns` array. Sorting, selection, filtering, the column menu and pages are inputs.
 *
 * @group Components
 */
@Component({
    selector: 'p-data-grid-ui',
    standalone: true,
    imports: [
        DataGridRoot,
        DataGridTableContainer,
        DataGridTable,
        DataGridThead,
        DataGridTheadRow,
        DataGridTheadCell,
        DataGridTheadTitle,
        DataGridTbody,
        DataGridRow,
        DataGridCell,
        DataGridSort,
        DataGridSortPriority,
        DataGridColumnResizer,
        DataGridRowDef,
        DataGridEmptyTbody,
        DataGridError,
        DataGridLoading,
        DataGridSortIconsUI,
        DataGridSelectionCheckboxUI,
        DataGridColumnMenuUI,
        DataGridFilterInputUI,
        DataGridPaginatorUI,
        DataGridToolbarUI,
        DataGridUICellOutlet
    ],
    template: `
        <p-data-grid-root
            #root
            [data]="dataSource() ? null : data()"
            [dataKey]="dataKey()"
            [dataMode]="dataSource() ? 'server' : 'client'"
            [dataSource]="dataSource()"
            [plugins]="resolvedPlugins()"
            [ariaLabel]="ariaLabel()"
            [selectionMode]="selectionMode()"
            [(selection)]="selection"
            [(rows)]="rows"
            [paginator]="paginator()"
            [rowsPerPageOptions]="rowsPerPageOptions()"
            [resizableColumns]="resizable()"
            [stripedRows]="stripedRows()"
            [showGridlines]="showGridlines()"
            [density]="density()"
            [headerRowHeight]="filterable() ? 'auto' : undefined"
            [loading]="loading()"
            (cellEdit)="cellEdit.emit($event)"
        >
            @if (toolbar()) {
                <p-data-grid-toolbar-ui />
            }
            <p-data-grid-table-container [style.height]="height() ?? (paginator() ? null : '24rem')">
                <p-data-grid-loading />
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @if (checkboxSelection() && selectionMode()) {
                                <p-data-grid-thead-cell field="__select" [width]="52" frozen="start" align="center" [sortable]="false" [resizable]="false" [reorderable]="false" [filterable]="false">
                                    <p-data-grid-selection-checkbox-ui />
                                </p-data-grid-thead-cell>
                            }
                            @for (column of resolvedColumns(); track column.field) {
                                <p-data-grid-thead-cell
                                    [field]="column.field"
                                    [dataType]="column.dataType"
                                    [width]="column.width"
                                    [flex]="column.flex"
                                    [minWidth]="column.minWidth"
                                    [maxWidth]="column.maxWidth"
                                    [format]="column.format"
                                    [valueFormatter]="column.valueFormatter"
                                    [valueGetter]="column.valueGetter"
                                    [comparator]="column.comparator"
                                    [sortable]="column.sortable"
                                    [frozen]="column.frozen"
                                    [hidden]="column.hidden"
                                    [align]="column.align"
                                >
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                    </p-data-grid-sort>
                                    @if (columnMenu()) {
                                        <p-data-grid-column-menu-ui />
                                    }
                                    @if (filterable() && column.filterable !== false) {
                                        <p-data-grid-filter-input-ui [placeholder]="column.title" />
                                    }
                                    @if (columnMenu()) {
                                        <p-data-grid-column-resizer />
                                    }
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            @if (checkboxSelection() && selectionMode()) {
                                <p-data-grid-cell field="__select"><p-data-grid-selection-checkbox-ui /></p-data-grid-cell>
                            }
                            @for (column of resolvedColumns(); track column.field) {
                                <p-data-grid-cell [field]="column.field">
                                    @if (cellDef(column.field); as def) {
                                        <p-data-grid-ui-cell-outlet [template]="def.template" />
                                    }
                                </p-data-grid-cell>
                            }
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                    <p-data-grid-empty-tbody>No rows to show</p-data-grid-empty-tbody>
                </p-data-grid-table>
                <p-data-grid-error />
            </p-data-grid-table-container>
            @if (paginator()) {
                <p-data-grid-paginator-ui />
            }
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { 'data-scope': 'datagrid', 'data-part': 'grid-ui', 'data-preset': 'primeone', class: 'p-data-grid-part-ui p-data-grid-ui', style: 'display: block' }
})
export class DataGridUI<TRow = any> {
    /** The accessible name of the grid. @group Props */
    readonly ariaLabel = input<string | undefined>(undefined);
    /** Adds a checkbox column. @group Props */
    readonly checkboxSelection = input(false, { transform: booleanAttribute });
    /** Adds a column menu to every header. @group Props */
    readonly columnMenu = input(false, { transform: booleanAttribute });
    /** The columns: a field, or a definition. @group Props */
    readonly columns = input<readonly DataGridUIColumn<TRow>[]>([]);
    /** The rows. @group Props */
    readonly data = model<readonly TRow[] | null>(null);
    /** The field that identifies a row. @group Props */
    readonly dataKey = input.required<string | ((row: TRow) => string | number | bigint)>();
    /** Where rows come from in `server` mode. @group Props */
    readonly dataSource = input<unknown>(null);
    /** Makes the cells editable. Needs `editingPlugin()`. @group Props */
    readonly editable = input(false, { transform: booleanAttribute });
    /** Adds a filter to every column. @group Props */
    readonly filterable = input(false, { transform: booleanAttribute });
    /** The height of the grid. @group Props */
    readonly height = input<string | undefined>(undefined);
    /** Shows a paginator. @group Props */
    readonly paginator = input(false, { transform: booleanAttribute });
    /** Plugins added to the grid. @group Props */
    readonly plugins = input<readonly DataGridPluginEntry[] | undefined>(undefined);
    /** Rows per page. @group Props */
    readonly rows = model(10);
    /** The page sizes of the paginator. @group Props */
    readonly rowsPerPageOptions = input<readonly number[] | undefined>(undefined);
    /** The selection. @group Props */
    readonly selection = model<DataGridSelection>(EMPTY_SELECTION);
    /** How rows are selected. @group Props */
    readonly selectionMode = input<DataGridSelectionMode | null>(null);
    /** Shows a search box and the counts above the grid. @group Props */
    readonly toolbar = input(false, { transform: booleanAttribute });
    /** Lets columns be resized; needs `columnResizePlugin()`. @group Props */
    readonly resizable = input(false, { transform: booleanAttribute });
    /** Alternates the background of the rows. @group Props */
    readonly stripedRows = input(false, { transform: booleanAttribute });
    /** Draws a line between cells. @group Props */
    readonly showGridlines = input(false, { transform: booleanAttribute });
    /** Row height preset. @group Props */
    readonly density = input<'compact' | 'standard' | 'comfortable'>('standard');
    /** Shows the loading overlay. @group Props */
    readonly loading = input(false, { transform: booleanAttribute });
    /** A cell edit completed. @group Emits */
    readonly cellEdit = output<unknown>();

    private readonly cellDefs = contentChildren(DataGridUICellDef);
    /** The grid inside. @group Props */
    readonly grid = viewChild.required<DataGridRoot<TRow>>('root');

    protected readonly resolvedPlugins = computed<readonly DataGridPluginEntry[] | undefined>(() => {
        const own = this.plugins() ?? [];
        const all = [...(this.paginator() ? [paginationPlugin()] : []), ...(this.dataSource() ? [serverPlugin()] : []), ...own];
        return all.length ? all : undefined;
    });

    protected readonly resolvedColumns = computed(() =>
        this.columns().map((column) => {
            const def = (typeof column === 'string' ? { field: column } : column) as DataGridColumnDef<TRow> & { title?: string };
            return { ...def, title: def.title ?? def.header ?? humanize(def.field) };
        })
    );

    protected cellDef(field: string): DataGridUICellDef | undefined {
        return this.cellDefs().find((def) => def.field() === field);
    }
}

function humanize(field: string): string {
    const last = field.split('.').pop() ?? field;
    return last.charAt(0).toUpperCase() + last.slice(1).replace(/([a-z])([A-Z])/g, '$1 $2');
}
