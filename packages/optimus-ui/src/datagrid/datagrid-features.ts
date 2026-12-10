import { NgTemplateOutlet } from '@angular/common';
import type { DataGridColumnResizeApi } from '@openng/optimus-ui/types/datagrid';
import { ChangeDetectionStrategy, Component, DestroyRef, output, Directive, ElementRef, effect, viewChild, booleanAttribute, computed, contentChild, forwardRef, inject, input, numberAttribute, signal, type Signal } from '@angular/core';
import {
    DATA_GRID_COLUMN_MENU_CONTEXT,
    DATA_GRID_COLUMN_TOGGLE_CONTEXT,
    DATA_GRID_FILTER_CONTEXT,
    DATA_GRID_PAGINATION_CONTEXT,
    DATA_GRID_ROW_CONTEXT,
    DATA_GRID_SELECTION_CONTEXT,
    DATA_GRID_SORT_CONTEXT,
    DATA_GRID_STATUS_BAR_CONTEXT,
    DATA_GRID_COLUMN_GROUP_CELL_CONTEXT,
    DATA_GRID_THEAD_CELL_CONTEXT,
    DATA_GRID_TOOLBAR_CONTEXT,
    type DataGridColumnMenuContext,
    type DataGridColumnToggleContext,
    type DataGridFilterContext,
    type DataGridPaginationContext,
    type DataGridSelectionContext,
    type DataGridSortContext,
    type DataGridStatusBarContext,
    type DataGridToolbarContext
} from './datagrid-context';
import { DataGridFilterDef, DataGridSortDef, DataGridStatusBarDef } from './datagrid-defs';
import { countText, defaultMatchMode, isActiveRule, matchModesFor, normalizeFieldFilter, prepareFilterTexts } from './core';
import { contributionSignal, runContribution } from './datagrid-contributions';
import { DataGridPartBase } from './datagrid-parts';

/** The id of a column: the field of the row it shows, or the name of a computed column. */
export type DataGridColumnId<_TRow = any, _TComputed = any> = string;

/** A column of the list a column toggle offers. */
export interface DataGridColumnToggleColumn {
    field: string;
    header: string;
}

/** What the output of a column toggle carries after the user shows or hides columns. */
export interface DataGridVisibleFieldsChangeEvent {
    originalEvent?: Event;
    visibleFields: readonly string[];
}

/** A button a plugin adds to the toolbar or the column menu. */
export interface DataGridContribution {
    command: string;
    disabled: boolean;
    icon: string;
    id: string;
    label: string;
    pressed: boolean | undefined;
}

// ---------------------------------------------------------------------------------------------------------------------------------------
// Sort
// ---------------------------------------------------------------------------------------------------------------------------------------

/** The shared code of `p-data-grid-sort` and `[pDataGridSort]`: the sort of one column. */
@Directive({
    standalone: true,
    host: {
        '[attr.data-sorted]': 'order() !== 0 ? "" : null',
        '[attr.data-unsorted]': 'order() === 0 ? "" : null',
        '[attr.data-sort-order]': 'order() === 1 ? "asc" : order() === -1 ? "desc" : null'
    }
})
export abstract class DataGridSortBase extends DataGridPartBase implements DataGridSortContext {
    readonly partName = 'sort';
    private readonly headerCell = inject(DATA_GRID_THEAD_CELL_CONTEXT, { optional: true });

    constructor() {
        super();
        const parts = this.headerCell?.sortParts;
        if (parts) {
            parts.update((count) => count + 1);
            inject(DestroyRef).onDestroy(() => parts.update((count) => count - 1));
        }
    }

    /** The column to sort; the one of the header cell the part sits in when unset. @group Props */
    readonly fieldInput = input<string | undefined>(undefined, { alias: 'field' });
    /** Whether a third click removes the sort. @group Props */
    readonly removable = input<boolean | undefined, unknown>(this.partDefault('sort', 'removable', undefined), { transform: (v: unknown) => (v === undefined || v === null ? undefined : booleanAttribute(v)) });

    readonly field = computed(() => this.fieldInput() ?? this.headerCell?.field() ?? '');
    readonly order = computed<1 | -1 | 0>(() => {
        this.grid.sortTick();
        const meta = this.grid.engine.getSort().find((item) => item.field === this.field());
        return (meta?.order ?? 0) as 1 | -1 | 0;
    });
    readonly active = computed(() => this.order() !== 0);
    readonly sortable = computed(() => {
        this.grid.columnsTick();
        return this.grid.engine.columns.def(this.field())?.sortable !== false;
    });
    readonly priority = computed<number | null>(() => {
        this.grid.sortTick();
        const sort = this.grid.engine.getSort();
        if (sort.length < 2) return null;
        const index = sort.findIndex((item) => item.field === this.field());
        return index < 0 ? null : index + 1;
    });
    readonly ariaSort = computed(() => {
        this.grid.sortTick();
        return this.grid.engine.use('sort')?.getHeaderProps(this.field()).ariaSort;
    });
    protected readonly description = computed(() => {
        this.grid.sortTick();
        return this.grid.engine.use('sort')?.getHeaderProps(this.field()).description ?? null;
    });

    toggle(event?: Event): void {
        if (!this.sortable()) return;
        const mouse = event as Partial<MouseEvent> | undefined;
        if (this.grid.columnDrag.justDragged) return;
        this.grid.engine.toggleSort(this.field(), { ctrlKey: mouse?.ctrlKey ?? false, metaKey: mouse?.metaKey ?? false, shiftKey: mouse?.shiftKey ?? false }, event);
        // A press on the sort button keeps the focus on the button, as in the original, and makes the column the tab stop of the header.
        if (event?.type === 'click') {
            this.grid.engine.focusHeaderCell(this.field());
            const button = event.currentTarget;
            if (button instanceof HTMLElement && button.ownerDocument.activeElement !== button) button.focus({ preventScroll: true });
        }
    }
}

/**
 * The sort of a column: a button that sorts when clicked. Put the title, the indicator and the priority inside.
 *
 * @group Components
 */
@Component({
    selector: 'p-data-grid-sort',
    standalone: true,
    exportAs: 'pDataGridSort',
    imports: [NgTemplateOutlet],
    template: `
        <button #button type="button" tabindex="-1" data-scope="datagrid" data-part="sort-button" [class]="grid.partClassOf('sort-button')" [attr.aria-description]="description()" (click)="toggle($event)">
            @if (def(); as def) {
                <ng-container *ngTemplateOutlet="def.template; context: context()" />
            }
            <ng-content />
        </button>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DATA_GRID_SORT_CONTEXT, useExisting: DataGridSort }]
})
export class DataGridSort extends DataGridSortBase {
    protected readonly def = contentChild(DataGridSortDef);
    private readonly button = viewChild<ElementRef<HTMLButtonElement>>('button');

    constructor() {
        super();
        effect(() => {
            const button = this.button();
            if (button) this.writePassThrough('button', button.nativeElement, 'sortButton');
        });
    }
    protected readonly context = computed(() => ({ $implicit: { order: this.order(), priority: this.priority() }, order: this.order(), priority: this.priority() }));
}

/**
 * The sort of a column on an element of your own, usually a button.
 *
 * @group Directives
 */
@Directive({
    selector: '[pDataGridSort]',
    standalone: true,
    exportAs: 'pDataGridSort',
    providers: [{ provide: DATA_GRID_SORT_CONTEXT, useExisting: DataGridSortDirective }],
    host: { '(click)': 'toggle($event)', '[attr.aria-description]': 'description()' }
})
export class DataGridSortDirective extends DataGridSortBase {}

/** The shared code of `p-data-grid-sort-indicator` and `[pDataGridSortIndicator]`. */
@Directive({
    selector: '[pDataGridSortIndicator]',
    standalone: true,
    exportAs: 'pDataGridSortIndicator',
    host: { 'aria-hidden': 'true', '[attr.data-match]': 'match()', '[attr.hidden]': 'shown() ? null : ""' }
})
export class DataGridSortIndicatorDirective extends DataGridPartBase {
    readonly partName = 'sort-indicator';
    private readonly sort = inject(DATA_GRID_SORT_CONTEXT);
    /** The state the content shows for. @group Props */
    readonly match = input<'unsorted' | 'asc' | 'desc'>('unsorted');
    protected readonly shown = computed(() => {
        const order = this.sort.order();
        return this.match() === 'asc' ? order === 1 : this.match() === 'desc' ? order === -1 : order === 0;
    });
}

/** Shows its content while the column is in the state of `match`: `unsorted`, `asc` or `desc`. @group Components */
@Component({
    selector: 'p-data-grid-sort-indicator',
    standalone: true,
    exportAs: 'pDataGridSortIndicator',
    template: `<ng-content />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridSortIndicatorDirective, useExisting: forwardRef(() => DataGridSortIndicator) }]
})
export class DataGridSortIndicator extends DataGridSortIndicatorDirective {}

/** The shared code of `p-data-grid-sort-priority` and `[pDataGridSortPriority]`. */
@Directive({
    selector: '[pDataGridSortPriority]',
    standalone: true,
    exportAs: 'pDataGridSortPriority',
    host: { 'aria-hidden': 'true', '[attr.data-sort-index]': 'sort.priority()', '[attr.hidden]': 'sort.priority() === null ? "" : null' }
})
export class DataGridSortPriorityDirective extends DataGridPartBase {
    readonly partName = 'sort-priority';
    protected readonly sort = inject(DATA_GRID_SORT_CONTEXT);
    /** The direction of the sort of the column: 1, -1 or 0. */
    readonly order = this.sort.order;
    /** The position of the column in a sort of several columns, or null. */
    readonly priority = this.sort.priority;
}

/** The position of the column in a sort of several columns. @group Components */
@Component({
    selector: 'p-data-grid-sort-priority',
    standalone: true,
    exportAs: 'pDataGridSortPriority',
    template: `{{ sort.priority() }}`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridSortPriorityDirective, useExisting: forwardRef(() => DataGridSortPriority) }]
})
export class DataGridSortPriority extends DataGridSortPriorityDirective {}

// ---------------------------------------------------------------------------------------------------------------------------------------
// Selection
// ---------------------------------------------------------------------------------------------------------------------------------------

/** The shared code of `p-data-grid-selection` and `[pDataGridSelection]`. */
@Directive({
    selector: '[pDataGridSelection]',
    standalone: true,
    exportAs: 'pDataGridSelection',
    providers: [{ provide: DATA_GRID_SELECTION_CONTEXT, useExisting: forwardRef(() => DataGridSelectionControlDirective) }],
    host: {
        '[attr.data-selected]': 'checked() ? "" : null',
        '[attr.data-indeterminate]': 'indeterminate() ? "" : null',
        '[attr.data-disabled]': 'disabled() ? "" : null'
    }
})
export class DataGridSelectionControlDirective extends DataGridPartBase implements DataGridSelectionContext {
    readonly partName = 'selection';
    private readonly row = inject(DATA_GRID_ROW_CONTEXT, { optional: true });

    readonly mode = computed(() => this.grid.selectionMode());
    readonly state = computed(() => {
        this.grid.selectionTick();
        this.grid.orderTick();
        const api = this.grid.engine.use('selection');
        if (!api) return 'none' as const;
        if (this.row) return api.isSelected(this.row.key()) ? ('all' as const) : ('none' as const);
        return api.getState();
    });
    readonly checked = computed(() => this.state() === 'all');
    readonly indeterminate = computed(() => !this.row && this.state() === 'some');
    readonly disabled = computed(() => {
        this.grid.selectionTick();
        const api = this.grid.engine.use('selection');
        if (!api || this.grid.selectionMode() === null) return true;
        return this.row ? !api.isSelectable(this.row.key()) : false;
    });

    toggle(event?: Event): void {
        if (this.disabled()) return;
        const engine = this.grid.engine;
        if (this.row) {
            const mode = this.grid.selectionMode();
            const changed = engine.selectFromClick(this.row.key(), null, { ctrlKey: true }, mode === 'single' ? 'radio' : 'checkbox');
            if (changed) engine.notifySelectionByUser(mode === 'single' ? 'radio' : 'checkbox', event);
        } else if (this.checked()) engine.clearSelection();
        else engine.selectAll();
    }
}

/**
 * The selection state of a row, or of every row in a header cell. It holds no control: put a checkbox or a radio inside and bind it to the
 * context.
 *
 * @group Components
 */
@Component({
    selector: 'p-data-grid-selection',
    standalone: true,
    exportAs: 'pDataGridSelection',
    template: `<ng-content />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [
        { provide: DATA_GRID_SELECTION_CONTEXT, useExisting: forwardRef(() => DataGridSelectionControl) },
        { provide: DataGridSelectionControlDirective, useExisting: forwardRef(() => DataGridSelectionControl) }
    ]
})
export class DataGridSelectionControl extends DataGridSelectionControlDirective {}

// ---------------------------------------------------------------------------------------------------------------------------------------
// Pagination, status bar, toolbar
// ---------------------------------------------------------------------------------------------------------------------------------------

/** The shared code of `p-data-grid-pagination` and `[pDataGridPagination]`. */
@Directive({
    selector: '[pDataGridPagination]',
    standalone: true,
    exportAs: 'pDataGridPagination',
    providers: [{ provide: DATA_GRID_PAGINATION_CONTEXT, useExisting: forwardRef(() => DataGridPaginationDirective) }],
    host: { '[attr.data-page]': 'page()', '[attr.hidden]': 'hidden() ? "" : null' }
})
export class DataGridPaginationDirective extends DataGridPartBase implements DataGridPaginationContext {
    readonly partName = 'pagination';
    /** Shows the part when there is one page only. @group Props */
    readonly alwaysShow = input(this.partDefault('pagination', 'alwaysShow', true), { transform: booleanAttribute });

    private readonly state = computed(() => {
        this.grid.paginationTick();
        this.grid.orderTick();
        return this.grid.engine.use('pagination')?.getState() ?? { first: 0, page: 0, pageCount: 1, paginator: false, rows: 0, totalRecords: 0, viewRows: 0 };
    });
    readonly first = computed(() => this.state().first);
    readonly page = computed(() => this.state().page);
    readonly pageCount = computed(() => this.state().pageCount);
    readonly rows = computed(() => this.state().rows);
    readonly rowsPerPageOptions = computed(() => this.grid.rowsPerPageOptions());
    readonly totalRecords = computed(() => this.state().totalRecords);
    protected readonly hidden = computed(() => !this.state().paginator || (!this.alwaysShow() && this.state().pageCount <= 1));

    /** Whether there is a page before the current one. */
    readonly canPrev = computed(() => this.page() > 0);
    /** Whether there is a page after the current one. */
    readonly canNext = computed(() => this.page() < this.pageCount() - 1);
    /** The page report: the rows on screen out of all the rows, as the locale text says. */
    readonly report = computed(() => {
        const state = this.state();
        const text = this.grid.engine.localeText().pageReport;
        const total = state.totalRecords;
        const first = total === 0 ? 0 : state.first + 1;
        const last = Math.min(state.first + state.rows, total);
        return text
            .replace('{first}', String(first))
            .replace('{last}', String(last))
            .replace('{total}', String(total))
            .replace('{page}', String(state.page + 1))
            .replace('{pageCount}', String(state.pageCount));
    });

    goFirst(): boolean {
        return this.setPage(0);
    }

    goLast(): boolean {
        return this.setPage(this.pageCount() - 1);
    }

    next(): boolean {
        return this.canNext() ? this.setPage(this.page() + 1) : false;
    }

    prev(): boolean {
        return this.canPrev() ? this.setPage(this.page() - 1) : false;
    }

    setPage(page: number): boolean {
        return this.grid.engine.setPage(page);
    }

    setRows(rows: number): boolean {
        return this.grid.engine.setRows(rows);
    }
}

/** The paginator: it provides the page, the page count and the actions, and shows what is inside it. @group Components */
@Component({
    selector: 'p-data-grid-pagination',
    standalone: true,
    exportAs: 'pDataGridPagination',
    template: `<ng-content />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [
        { provide: DATA_GRID_PAGINATION_CONTEXT, useExisting: forwardRef(() => DataGridPagination) },
        { provide: DataGridPaginationDirective, useExisting: forwardRef(() => DataGridPagination) }
    ]
})
export class DataGridPagination extends DataGridPaginationDirective {}

/** The shared code of `p-data-grid-status-bar` and `[pDataGridStatusBar]`. */
@Directive({
    selector: '[pDataGridStatusBar]',
    standalone: true,
    exportAs: 'pDataGridStatusBar',
    providers: [{ provide: DATA_GRID_STATUS_BAR_CONTEXT, useExisting: forwardRef(() => DataGridStatusBarDirective) }]
})
export class DataGridStatusBarDirective extends DataGridPartBase implements DataGridStatusBarContext {
    readonly partName = 'status-bar';
    protected readonly def = contentChild(DataGridStatusBarDef);
    private readonly pagination = computed(() => {
        this.grid.paginationTick();
        this.grid.orderTick();
        return this.grid.engine.use('pagination')?.getState();
    });
    readonly filtered = computed(() => {
        this.grid.filtersTick();
        return this.grid.engine.use('filter')?.isFiltered() ?? false;
    });
    readonly first = computed(() => this.pagination()?.first ?? 0);
    readonly page = computed(() => this.pagination()?.page ?? 0);
    readonly pageCount = computed(() => this.pagination()?.pageCount ?? 1);
    readonly rowCount = computed(() => {
        this.grid.orderTick();
        return this.grid.engine.getDataRowCount();
    });
    readonly rows = computed(() => this.pagination()?.rows ?? this.rowCount());
    readonly selectedRows = computed(() => {
        this.grid.selectionTick();
        this.grid.orderTick();
        const engine = this.grid.engine;
        const ranges = engine.getSelection().ranges;
        if (this.grid.selectionUnit() !== 'row' && ranges.length > 0) {
            // A cell or range selection counts the rows its ranges touch.
            const rows = new Set<number>();
            for (const range of ranges) {
                const a = engine.getViewIndexOfKey(range.start.rowKey);
                const b = engine.getViewIndexOfKey(range.end.rowKey);
                if (a < 0 || b < 0) continue;
                for (let row = Math.min(a, b); row <= Math.max(a, b); row++) rows.add(row);
            }
            return rows.size;
        }
        return engine.use('selection')?.getCount() ?? 0;
    });
    /** The rows the grid holds before any filter (the paginator's `totalRecords` while one shows). */
    readonly totalRecords = computed(() => {
        const paged = this.pagination();
        if (paged) return paged.totalRecords;
        this.grid.orderTick();
        return this.grid.engine.getSource().rowCount;
    });
    /** The numbers of the selected cells: how many cells, and the count, sum, mean, smallest and largest of the numeric ones. */
    private readonly stats = computed(() => {
        this.grid.selectionTick();
        this.grid.orderTick();
        const engine = this.grid.engine;
        const fields = engine.columns.visible();
        let cells = 0;
        let count = 0;
        let sum = 0;
        let min = Number.POSITIVE_INFINITY;
        let max = Number.NEGATIVE_INFINITY;
        const seen = new Set<string>();
        for (const range of engine.getSelection().ranges) {
            const a = engine.getViewIndexOfKey(range.start.rowKey);
            const b = engine.getViewIndexOfKey(range.end.rowKey);
            const fa = fields.indexOf(range.start.field);
            const fb = fields.indexOf(range.end.field);
            if (a < 0 || b < 0 || fa < 0 || fb < 0) continue;
            for (let row = Math.min(a, b); row <= Math.max(a, b); row++) {
                for (let col = Math.min(fa, fb); col <= Math.max(fa, fb); col++) {
                    const field = fields[col] as string;
                    const id = `${row}:${field}`;
                    if (seen.has(id)) continue;
                    seen.add(id);
                    cells++;
                    const value = engine.getValue(row, field);
                    if (typeof value === 'number' && Number.isFinite(value)) {
                        count++;
                        sum += value;
                        min = Math.min(min, value);
                        max = Math.max(max, value);
                    }
                }
            }
        }
        return { cells, count, max: count ? max : null, min: count ? min : null, sum: count ? sum : null };
    });
    /** How many cells are selected. */
    readonly selectedCells = computed(() => this.stats().cells);
    /** How many numeric cells are selected. */
    readonly count = computed(() => this.stats().count);
    /** The sum of the numeric selected cells, or null when there are none. */
    readonly sum = computed(() => this.stats().sum);
    /** The mean of the numeric selected cells, or null when there are none. */
    readonly avg = computed(() => {
        const { count, sum } = this.stats();
        return count && sum !== null ? sum / count : null;
    });
    /** The smallest numeric selected cell, or null when there are none. */
    readonly min = computed(() => this.stats().min);
    /** The largest numeric selected cell, or null when there are none. */
    readonly max = computed(() => this.stats().max);
    protected readonly templateContext = computed(() => {
        const context = {
            filtered: this.filtered(),
            first: this.first(),
            page: this.page(),
            pageCount: this.pageCount(),
            rowCount: this.rowCount(),
            rows: this.rows(),
            selectedRows: this.selectedRows(),
            selectedCells: this.selectedCells(),
            count: this.count(),
            sum: this.sum(),
            avg: this.avg(),
            min: this.min(),
            max: this.max(),
            totalRecords: this.totalRecords()
        };
        return { $implicit: context, ...context };
    });
}

/** The status bar: the counts of rows and of the selection. Its template reads the counts. @group Components */
@Component({
    selector: 'p-data-grid-status-bar',
    standalone: true,
    exportAs: 'pDataGridStatusBar',
    imports: [NgTemplateOutlet],
    template: `
        @if (def(); as def) {
            <ng-container *ngTemplateOutlet="def.template; context: templateContext()" />
        } @else if (!projected()) {
            {{ summary() }}
        }
        <ng-content />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [
        { provide: DATA_GRID_STATUS_BAR_CONTEXT, useExisting: forwardRef(() => DataGridStatusBar) },
        { provide: DataGridStatusBarDirective, useExisting: forwardRef(() => DataGridStatusBar) }
    ]
})
export class DataGridStatusBar extends DataGridStatusBarDirective {
    /** Whether the bar has content of its own: a bar with none writes a short text. */
    protected readonly projected = signal(false);

    ngAfterContentInit(): void {
        this.projected.set(Array.from(this.host.nativeElement.childNodes).some((node) => node.nodeType === 1 || (node.nodeType === 3 && (node.textContent ?? '').trim() !== '')));
    }

    /** `100,000 rows, 12 selected, Sum 4,512, Average 376`, with the words of the locale text. */
    protected readonly summary = computed(() => {
        const engine = this.grid.engine;
        const text = engine.localeText();
        const locale = engine.getLocale();
        const number = (value: number | null): string => (value === null ? '' : new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value));
        const parts = [countText(text.rowCount, this.rowCount(), locale)];
        if (this.selectedRows() > 0) parts.push(countText(text.selectedCount, this.selectedRows(), locale));
        if (this.count() > 0) {
            parts.push(text.statusSum.replace('{value}', number(this.sum())));
            parts.push(text.statusAverage.replace('{value}', number(this.avg())));
        }
        return parts.join(', ');
    });
}

/** The shared code of `p-data-grid-toolbar` and `[pDataGridToolbar]`. */
@Directive({
    selector: '[pDataGridToolbar]',
    standalone: true,
    exportAs: 'pDataGridToolbar',
    providers: [{ provide: DATA_GRID_TOOLBAR_CONTEXT, useExisting: forwardRef(() => DataGridToolbarDirective) }],
    host: { role: 'group', '[attr.aria-label]': 'ariaLabelInput() ?? null', '[attr.aria-labelledby]': 'ariaLabelledby() ?? null' }
})
export class DataGridToolbarDirective extends DataGridPartBase implements DataGridToolbarContext {
    readonly partName = 'toolbar';
    /** The accessible name. @group Props */
    readonly ariaLabelInput = input<string | undefined>(undefined, { alias: 'ariaLabel' });
    /** Id of an element that names the toolbar. @group Props */
    readonly ariaLabelledby = input<string | undefined>(undefined);

    readonly columns = computed(() => {
        this.grid.columnsTick();
        return this.grid.engine.columnList();
    });
    readonly density = computed(() => this.grid.density());
    readonly rowCount = computed(() => {
        this.grid.orderTick();
        return this.grid.engine.getDataRowCount();
    });
    readonly search = computed(() => this.grid.globalFilter() ?? '');

    /** The text of the global search. */
    readonly globalFilter = computed(() => this.grid.globalFilter() ?? '');
    /** The rows that are selected. */
    readonly selectedRows = computed(() => {
        this.grid.selectionTick();
        return this.grid.engine.use('selection')?.getCount() ?? 0;
    });
    /** The fields of the columns that show. */
    readonly visibleFields = computed(() => {
        this.grid.columnsTick();
        return this.grid.engine.columns.visible();
    });
    /** The buttons plugins add to the toolbar. */
    readonly contributions = contributionSignal(this.grid, 'toolbar');

    isVisible(field: string): boolean {
        return this.visibleFields().includes(field);
    }

    toggle(_event: Event | null | undefined, field: string): void {
        this.grid.engine.setColumnsHidden([field], this.isVisible(field));
    }

    showAll(_event?: Event): void {
        this.grid.engine.setColumnsHidden(
            this.columns().map((column) => column.field),
            false
        );
    }

    hideAll(_event?: Event): void {
        this.grid.engine.setColumnsHidden(
            this.columns().map((column) => column.field),
            true
        );
    }

    setGlobalFilter(text: string): void {
        this.grid.engine.setGlobalFilter(text);
    }

    runContribution(id: string, _event?: Event): boolean {
        return runContribution(this.grid, this.contributions(), id);
    }

    clearFilters(): void {
        this.grid.engine.clearFilters();
    }

    setDensity(density: 'compact' | 'standard' | 'comfortable'): void {
        this.grid.engine.setDensity(density);
    }

    setHidden(field: string, hidden: boolean): void {
        this.grid.engine.setColumnsHidden([field], hidden);
    }

    setSearch(text: string): void {
        this.grid.engine.setGlobalFilter(text);
    }
}

/** The strip above the table: it provides the search text, the density, the column list and the counts. @group Components */
@Component({
    selector: 'p-data-grid-toolbar',
    standalone: true,
    exportAs: 'pDataGridToolbar',
    template: `<ng-content />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [
        { provide: DATA_GRID_TOOLBAR_CONTEXT, useExisting: forwardRef(() => DataGridToolbar) },
        { provide: DataGridToolbarDirective, useExisting: forwardRef(() => DataGridToolbar) }
    ]
})
export class DataGridToolbar extends DataGridToolbarDirective {}

// ---------------------------------------------------------------------------------------------------------------------------------------
// Filter
// ---------------------------------------------------------------------------------------------------------------------------------------

/** One condition of a column filter. */
interface FilterConstraintValue {
    matchMode: string;
    value: unknown;
}

/** What the engine holds for a column filter, or what the part stages: one condition, or conditions joined by an operator. */
interface FilterMetaValue {
    constraints?: ReadonlyArray<FilterConstraintValue>;
    matchMode?: string;
    operator?: 'and' | 'or';
    value?: unknown;
}

/** The shared code of `p-data-grid-filter` and `[pDataGridFilter]`: the conditions of one column, staged until they apply (a menu applies on its button, a row after `filterDelay`). */
@Directive({
    selector: '[pDataGridFilter]',
    standalone: true,
    exportAs: 'pDataGridFilter',
    providers: [{ provide: DATA_GRID_FILTER_CONTEXT, useExisting: forwardRef(() => DataGridFilterDirective) }],
    host: {
        '[attr.data-display]': 'display()',
        '[attr.data-active]': 'active() ? "" : null',
        '[attr.hidden]': 'filterable() ? null : ""',
        '(focusin)': 'onFilterIntent($event)',
        '(pointerover)': 'onFilterIntent($event)'
    }
})
export class DataGridFilterDirective extends DataGridPartBase implements DataGridFilterContext {
    readonly partName = 'filter';
    private readonly headerCell = inject(DATA_GRID_THEAD_CELL_CONTEXT, { optional: true });

    /** The column to filter; the one of the header cell the part sits in when unset. @group Props */
    readonly fieldInput = input<string | undefined>(undefined, { alias: 'field' });
    /** Whether the filter sits in the header (`row`) or in a menu. @group Props */
    readonly display = input<'row' | 'menu'>(this.partDefault('filter', 'display', 'row'));
    /** The data type the filter reads its value as. @group Props */
    readonly dataTypeInput = input<string | undefined>(undefined, { alias: 'dataType' });
    /** The match modes the filter offers, as names or as `{ label, value }` options. @group Props */
    readonly matchModeOptions = input<ReadonlyArray<string | { label: string; value: string }> | undefined>(undefined);
    /** Most conditions a column can hold. @group Props */
    readonly maxConstraints = input(this.partDefault('filter', 'maxConstraints', 2), { transform: numberAttribute });

    readonly field = computed(() => this.fieldInput() ?? this.headerCell?.field() ?? '');
    readonly dataType = computed(() => {
        this.grid.columnsTick();
        this.grid.dataTick();
        return this.dataTypeInput() ?? this.grid.engine.getDataType(this.field());
    });
    /** Same as `dataType`, as the slot context names it. */
    readonly valueType = this.dataType;

    /** What the engine holds for the column, bare values read as `contains`. */
    private readonly held = computed<FilterMetaValue | undefined>(() => {
        this.grid.filtersTick();
        const raw = (this.grid.engine.use('filter')?.getFilters() as Record<string, unknown> | undefined)?.[this.field()];
        if (raw === null || raw === undefined) return undefined;
        return typeof raw === 'object' && !Array.isArray(raw) && !(raw instanceof Date) ? (raw as FilterMetaValue) : { value: raw, matchMode: 'contains' };
    });
    /** What the user typed and did not apply yet, or null. */
    private readonly staged = signal<FilterMetaValue | null>(null);
    private stageTimer: ReturnType<typeof setTimeout> | null = null;

    private isActiveMeta(meta: FilterMetaValue | null | undefined): boolean {
        if (!meta) return false;
        return normalizeFieldFilter(meta, this.dataType() as never)?.rules.some(isActiveRule) ?? false;
    }
    /** The staged conditions, unless they are empty while the column holds a filter; else what the engine holds. */
    private readonly shown = computed<FilterMetaValue | undefined>(() => {
        const staged = this.staged();
        const held = this.held();
        return staged && !this.isActiveMeta(staged) && held && this.isActiveMeta(held) ? held : (staged ?? held);
    });

    /** Whether the column can be filtered: a column with `[filterable]="false"` shows no filter control. @internal */
    readonly filterable = computed(() => {
        this.grid.columnsTick();
        return this.grid.engine.columns.def(this.field())?.filterable !== false;
    });
    readonly enabled = this.filterable;
    /** The modes the filter offers with their labels: the `matchModeOptions` input, or the modes of the data type. */
    readonly modeOptions = computed<ReadonlyArray<{ label: string; value: string }>>(() => {
        const labels = this.grid.engine.localeText().matchModes as Record<string, string> | undefined;
        const own = this.matchModeOptions();
        const names: ReadonlyArray<string | { label: string; value: string }> = own ?? matchModesFor(this.dataType() as never);
        return names.map((mode) => (typeof mode === 'string' ? { label: labels?.[mode] ?? mode, value: mode } : mode));
    });
    readonly matchModes = computed(() => this.modeOptions().map((option) => option.value));
    readonly constraints = computed<ReadonlyArray<FilterConstraintValue>>(() => {
        const meta = this.shown();
        const fallback = defaultMatchMode(this.dataType() as never) as string;
        return meta?.constraints && meta.constraints.length > 0
            ? meta.constraints.map((constraint) => ({ value: constraint.value ?? null, matchMode: constraint.matchMode ?? fallback }))
            : [{ value: meta?.value ?? null, matchMode: meta?.matchMode ?? fallback }];
    });
    readonly value = computed(() => this.constraints()[0]?.value ?? null);
    readonly matchMode = computed(() => String(this.constraints()[0]?.matchMode));
    readonly operator = computed<'and' | 'or'>(() => this.shown()?.operator ?? 'and');
    /** Whether the engine holds a filter for the column. */
    readonly active = computed(() => this.isActiveMeta(this.held()));
    readonly isActive = this.active;
    readonly canAddConstraint = computed(() => this.constraints().length < this.maxConstraints());
    readonly canRemoveConstraint = computed(() => this.constraints().length > 1);

    constructor() {
        super();
        inject(DestroyRef).onDestroy(() => this.clearStageTimer());
    }

    /** What a `pDataGridFilterDef` template reads and calls. @internal */
    readonly slot = computed(() => {
        const props = {
            canAddConstraint: this.canAddConstraint(),
            canRemoveConstraint: this.canRemoveConstraint(),
            constraints: this.constraints(),
            isActive: this.active(),
            matchMode: this.matchMode(),
            matchModeOptions: this.modeOptions(),
            matchModes: this.matchModes(),
            operator: this.operator(),
            value: this.value(),
            valueType: this.dataType(),
            addConstraint: () => this.addConstraint(),
            apply: () => this.apply(),
            clear: () => this.clear(),
            discard: () => this.discard(),
            removeConstraint: (index: number) => this.removeConstraint(index),
            set: (value: unknown, matchMode?: string) => this.set(value, matchMode),
            setConstraint: (index: number, value: unknown, matchMode?: string) => this.setConstraint(index, value, matchMode),
            setConstraintMatchMode: (index: number, matchMode: string) => this.setConstraintMatchMode(index, matchMode),
            setMatchMode: (mode: string) => this.setMatchMode(mode),
            setOperator: (operator: 'and' | 'or') => this.setOperator(operator)
        };
        return { $implicit: props, ...props };
    });

    /** Stages the value of the first condition (and its mode). */
    set(value: unknown, matchMode?: string): void {
        this.setConstraint(0, value, matchMode);
    }

    setValue(value: unknown): void {
        this.set(value);
    }

    setMatchMode(matchMode: string): void {
        this.setConstraintMatchMode(0, matchMode);
    }

    setOperator(operator: 'and' | 'or'): void {
        this.stage({ operator, constraints: this.constraints() }, true);
    }

    setConstraint(index: number, value: unknown, matchMode?: string): void {
        this.stage(this.metaOf(this.constraints().map((constraint, at) => (at === index ? { value, matchMode: matchMode ?? constraint.matchMode } : constraint))), matchMode !== undefined);
    }

    setConstraintMatchMode(index: number, matchMode: string): void {
        this.stage(this.metaOf(this.constraints().map((constraint, at) => (at === index ? { ...constraint, matchMode } : constraint))), true);
    }

    addConstraint(): void {
        if (!this.canAddConstraint()) return;
        this.stage({ operator: this.operator(), constraints: [...this.constraints(), { value: null, matchMode: this.modeOptions()[0]?.value ?? (defaultMatchMode(this.dataType() as never) as string) }] }, true);
    }

    removeConstraint(index: number): void {
        const constraints = this.constraints();
        if (constraints.length <= 1) return;
        this.stage(this.metaOf(constraints.filter((_, at) => at !== index)), true);
    }

    /** Writes the staged conditions to the grid. A row keeps conditions that are not complete; a menu forgets them. */
    apply(): void {
        this.clearStageTimer();
        const staged = this.staged();
        if (staged !== null) this.write(staged);
        this.staged.set(staged !== null && !this.isActiveMeta(staged) && this.display() !== 'menu' ? staged : null);
    }

    /** Forgets the staged conditions. */
    discard(): void {
        this.clearStageTimer();
        this.staged.set(null);
    }

    /** Empties the filter of the column. */
    clear(): void {
        this.clearStageTimer();
        this.staged.set(null);
        this.grid.engine.use('filter')?.clearFieldFilter(this.field());
    }

    /** Warms the texts a text filter searches while the pointer or focus is near it. */
    onFilterIntent(event: Event): void {
        const field = this.field();
        if (field && this.filterable() && (event.target as Element | null)?.matches?.('input:not([type]), input[type="search"], input[type="text"], [role="searchbox"], [role="textbox"]')) {
            prepareFilterTexts(this.grid.engine, [field]);
        }
    }

    private metaOf(constraints: ReadonlyArray<FilterConstraintValue>): FilterMetaValue {
        const base = this.shown();
        return constraints.length === 1 && !base?.constraints ? { value: constraints[0]?.value, matchMode: constraints[0]?.matchMode } : { operator: this.operator(), constraints };
    }

    private stage(meta: FilterMetaValue, immediate: boolean): void {
        if (!this.filterable()) return;
        this.staged.set(meta);
        this.clearStageTimer();
        if (this.display() === 'menu') return;
        const delay = this.grid.filterDelay() ?? (this.grid.engine.getDataMode() !== 'client' ? 250 : 0);
        if (immediate || delay <= 0) {
            this.apply();
            return;
        }
        this.stageTimer = setTimeout(() => {
            this.stageTimer = null;
            this.apply();
        }, delay);
    }

    private write(meta: FilterMetaValue): void {
        const field = this.field();
        const api = this.grid.engine.use('filter');
        if (!field || !api) return;
        const held = this.held();
        if (!this.isActiveMeta(meta)) {
            if (held !== undefined) api.setFieldFilter(field, null);
            return;
        }
        if (JSON.stringify(held) !== JSON.stringify(meta)) api.setFieldFilter(field, meta as never);
    }

    private clearStageTimer(): void {
        if (this.stageTimer !== null) clearTimeout(this.stageTimer);
        this.stageTimer = null;
    }
}

/** The filter of a column: it provides the value, the match mode and the actions. Put an input inside and bind it to the context. @group Components */
@Component({
    selector: 'p-data-grid-filter',
    standalone: true,
    exportAs: 'pDataGridFilter',
    imports: [NgTemplateOutlet],
    template: `
        @if (filterable()) {
            <ng-content />
            @if (def(); as def) {
                <ng-container *ngTemplateOutlet="def.template; context: slot()" />
            }
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [
        { provide: DATA_GRID_FILTER_CONTEXT, useExisting: forwardRef(() => DataGridFilter) },
        { provide: DataGridFilterDirective, useExisting: forwardRef(() => DataGridFilter) }
    ]
})
export class DataGridFilter extends DataGridFilterDirective {
    protected readonly def = contentChild(DataGridFilterDef);
}

// ---------------------------------------------------------------------------------------------------------------------------------------
// Column parts: resizer, reorder, toggle and menu
// ---------------------------------------------------------------------------------------------------------------------------------------

/** The shared code of `p-data-grid-column-resizer` and `[pDataGridColumnResizer]`. */
@Directive({
    selector: '[pDataGridColumnResizer]',
    standalone: true,
    exportAs: 'pDataGridColumnResizer',
    host: {
        role: 'separator',
        'aria-orientation': 'vertical',
        tabindex: '-1',
        '[attr.data-field]': 'field()',
        '[attr.aria-label]': 'label()',
        '[attr.aria-valuenow]': 'width()',
        '[attr.data-width]': 'width()',
        '[attr.aria-valuetext]': 'width() + " pixels"',
        '[attr.aria-valuemin]': 'min()',
        '[attr.aria-valuemax]': 'max()',
        '[attr.hidden]': 'enabled() ? null : ""',
        '[attr.data-active]': 'active() ? "" : null',
        '(pointerdown)': 'onPointerDown($event)',
        '(keydown)': 'onKeydown($event)',
        '(dblclick)': 'onDoubleClick($event)'
    }
})
export class DataGridColumnResizerDirective extends DataGridPartBase {
    readonly partName = 'column-resizer';
    private readonly cell = inject(DATA_GRID_THEAD_CELL_CONTEXT, { optional: true });
    /** Set when the handle sits in a column group cell: it then resizes every column the group spans, together. */
    private readonly group = inject(DATA_GRID_COLUMN_GROUP_CELL_CONTEXT, { optional: true });
    /** Shows the width beside the handle while it is dragged. @group Props */
    readonly showWidth = input(true, { transform: booleanAttribute });

    /** The columns the handle resizes: the ones of its group, or the one of its header cell. */
    private readonly fields = computed<readonly string[]>(() => (this.group ? this.group.fields() : this.cell ? [this.cell.field()] : []));
    readonly field = computed(() => (this.group ? (this.fields()[this.fields().length - 1] ?? '') : (this.cell?.field() ?? '')));
    protected readonly active = signal(false);
    protected readonly enabled = computed(() => {
        this.grid.columnsTick();
        if (this.group) return this.grid.resizableColumns() && this.fields().some((name) => this.grid.engine.columns.def(name)?.resizable !== false);
        return this.grid.resizableColumns() && this.grid.engine.columns.def(this.field())?.resizable !== false;
    });
    protected readonly width = computed(() => {
        this.grid.columnsTick();
        this.grid.viewportTick();
        const preview = this.grid.previewWidths();
        return Math.round(this.fields().reduce((sum, name) => sum + (preview?.get(name) ?? this.grid.engine.getColumnWidth(name)), 0));
    });
    protected readonly min = computed(() => {
        this.grid.columnsTick();
        return this.fields().reduce((sum, name) => sum + (this.grid.engine.columns.get(name)?.minWidth ?? 0), 0);
    });
    protected readonly max = computed(() => {
        this.grid.columnsTick();
        const widths = this.fields().map((name) => this.grid.engine.columns.get(name)?.maxWidth);
        if (widths.some((max) => max === undefined || !Number.isFinite(max))) return 1000;
        return widths.reduce<number>((sum, max) => sum + (max as number), 0);
    });
    protected readonly label = computed(() => {
        if (!this.group) return `Resize ${this.cell?.title()} column`;
        return `Resize ${this.host.nativeElement.closest('[data-part="column-group-cell"]')?.querySelector('[data-part="column-group-label"]')?.textContent?.trim() ?? ''} group`;
    });

    private indicator: HTMLElement | null = null;

    private api() {
        return this.grid.engine.use('columnResize');
    }

    protected onPointerDown(event: PointerEvent): void {
        const api = this.api();
        const container = this.grid.container();
        if (!api || !container || !this.enabled() || event.button !== 0) return;
        event.preventDefault();
        event.stopPropagation();
        const grid = this.grid;
        const engine = grid.engine;
        const field = this.field();
        const rtl = engine.options.rtl;
        const dir = rtl ? -1 : 1;
        const startX = event.clientX;
        if (this.group) {
            this.dragGroup(event, api, this.fields());
            return;
        }
        const startWidth = engine.getColumnWidth(field);
        const column = engine.columns.get(field);
        if (!column) return;
        const zone = engine.columns.position(field);
        const group = zone?.group === 'start' ? engine.columns.frozenStart() : zone?.group === 'end' ? engine.columns.frozenEnd() : engine.columns.center();
        const next = group[group.indexOf(field) + 1];
        const neighbor = engine.options.columnResizeMode === 'fit' && next !== undefined ? engine.columns.get(next) : undefined;
        const neighborStart = neighbor ? engine.getColumnWidth(neighbor.field) : 0;
        const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
        /** The widths the drag would give: the column within its limits, and in `fit` mode the next column giving or taking the difference. */
        const resolve = (dx: number) => {
            let width = clamp(startWidth + dx * dir, column.minWidth, column.maxWidth);
            const widths = new Map<string, number>();
            if (neighbor && neighbor.def.resizable !== false) {
                const given = clamp(neighborStart - (width - startWidth), neighbor.minWidth, neighbor.maxWidth);
                width = clamp(startWidth + (neighborStart - given), column.minWidth, column.maxWidth);
                if (given !== neighborStart) widths.set(neighbor.field, given);
            }
            widths.set(field, width);
            return { widths, width };
        };
        const cell = this.host.nativeElement.closest('[data-part="thead-cell"]') as HTMLElement;
        const handle = this.host.nativeElement;
        let started = false;
        let captured = false;
        let latest = resolve(0);
        let edge = 0;
        let top = 0;
        let height = 0;
        let origin = { x: 0, y: 0 };
        let own: HTMLElement | null = null;
        const place = () => {
            const x = edge + (latest.width - startWidth) * dir;
            for (const indicator of grid.columnDrag.resize) {
                indicator.style.transform = `translate3d(${x - origin.x}px, ${top - origin.y}px, 0px)`;
                indicator.style.height = `${height}px`;
            }
        };
        const begin = () => {
            started = true;
            try {
                handle.setPointerCapture?.(event.pointerId);
                captured = true;
            } catch {
                // A synthetic pointer has nothing to capture.
            }
            if (grid.columnDrag.resize.size === 0) {
                own = this.renderer.createElement('div') as HTMLElement;
                own.className = grid.partClassOf('column-resize-indicator');
                own.setAttribute('data-scope', 'datagrid');
                own.setAttribute('data-part', 'column-resize-indicator');
                own.setAttribute('data-default', '');
                own.setAttribute('data-active', '');
                own.setAttribute('aria-hidden', 'true');
                container.appendChild(own);
                grid.columnDrag.resize.add(own);
            }
            const first = [...grid.columnDrag.resize][0] as HTMLElement;
            const probe = container.ownerDocument.createElement('div');
            probe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:0;visibility:hidden;pointer-events:none';
            (first.parentElement ?? container).appendChild(probe);
            const at = probe.getBoundingClientRect();
            probe.remove();
            origin = { x: at.left, y: at.top };
            const cellBox = cell.getBoundingClientRect();
            edge = rtl ? cellBox.left : cellBox.right;
            top = container.getBoundingClientRect().top;
            height = container.clientHeight;
            this.active.set(true);
            grid.columnDrag.resizing.set(true);
            grid.dragging.set('resize');
            this.indicator = first;
        };
        const move = (e: PointerEvent) => {
            const dx = e.clientX - startX;
            if (!started && Math.abs(dx) < 3) return;
            if (!started) begin();
            latest = resolve(dx);
            grid.previewWidths.set(latest.widths);
            place();
        };
        const finish = (commit: boolean) => {
            document.removeEventListener('pointermove', move);
            document.removeEventListener('pointerup', up);
            document.removeEventListener('pointercancel', cancelled);
            document.removeEventListener('keydown', onKey, true);
            if (captured) {
                try {
                    handle.releasePointerCapture?.(event.pointerId);
                } catch {
                    // The pointer is gone.
                }
            }
            if (!started) return;
            grid.previewWidths.set(null);
            if (own) {
                grid.columnDrag.resize.delete(own);
                own.remove();
                own = null;
            } else {
                for (const indicator of grid.columnDrag.resize) indicator.style.transform = '';
            }
            this.indicator = null;
            this.active.set(false);
            grid.columnDrag.resizing.set(false);
            grid.dragging.set(null);
            if (commit) api.resize(field, latest.width);
        };
        const up = () => finish(true);
        const cancelled = () => finish(false);
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== 'Escape' || !started) return;
            e.preventDefault();
            e.stopPropagation();
            finish(false);
        };
        document.addEventListener('pointermove', move);
        document.addEventListener('pointerup', up);
        document.addEventListener('pointercancel', cancelled);
        document.addEventListener('keydown', onKey, true);
    }

    /** Drags the edge of a group cell: the columns it spans share the new total as `resizeColumnGroup` spreads it. */
    private dragGroup(event: PointerEvent, api: DataGridColumnResizeApi, fields: readonly string[]): void {
        const grid = this.grid;
        const engine = grid.engine;
        const container = grid.container();
        const cell = this.host.nativeElement.closest('[data-part="column-group-cell"]') as HTMLElement | null;
        if (!container || !cell) return;
        const rtl = engine.options.rtl;
        const dir = rtl ? -1 : 1;
        const startX = event.clientX;
        const columns = fields.map((name) => engine.columns.get(name)).filter((column): column is NonNullable<typeof column> => column !== undefined && column.def.resizable !== false);
        if (columns.length === 0) return;
        const before = new Map(columns.map((column) => [column.field, engine.getColumnWidth(column.field)] as const));
        const total = [...before.values()].reduce((sum, width) => sum + width, 0);
        const low = columns.reduce((sum, column) => sum + column.minWidth, 0);
        const high = columns.reduce((sum, column) => sum + column.maxWidth, 0);
        const handle = this.host.nativeElement;
        let width = total;
        let started = false;
        let captured = false;
        let own: HTMLElement | null = null;
        let origin = { x: 0, y: 0 };
        let edge = 0;
        let top = 0;
        let height = 0;
        const place = () => {
            const x = edge + (width - total) * dir;
            for (const indicator of grid.columnDrag.resize) {
                indicator.style.transform = `translate3d(${x - origin.x}px, ${top - origin.y}px, 0px)`;
                indicator.style.height = `${height}px`;
            }
        };
        const begin = () => {
            started = true;
            try {
                handle.setPointerCapture?.(event.pointerId);
                captured = true;
            } catch {
                // A synthetic pointer has nothing to capture.
            }
            if (grid.columnDrag.resize.size === 0) {
                own = this.renderer.createElement('div') as HTMLElement;
                own.className = grid.partClassOf('column-resize-indicator');
                own.setAttribute('data-scope', 'datagrid');
                own.setAttribute('data-part', 'column-resize-indicator');
                own.setAttribute('data-default', '');
                own.setAttribute('data-active', '');
                own.setAttribute('aria-hidden', 'true');
                container.appendChild(own);
                grid.columnDrag.resize.add(own);
            }
            const first = [...grid.columnDrag.resize][0] as HTMLElement;
            const probe = container.ownerDocument.createElement('div');
            probe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:0;visibility:hidden;pointer-events:none';
            (first.parentElement ?? container).appendChild(probe);
            const at = probe.getBoundingClientRect();
            probe.remove();
            origin = { x: at.left, y: at.top };
            const box = cell.getBoundingClientRect();
            edge = rtl ? box.left : box.right;
            top = container.getBoundingClientRect().top;
            height = container.clientHeight;
            this.active.set(true);
            grid.columnDrag.resizing.set(true);
            grid.dragging.set('resize');
        };
        const move = (e: PointerEvent) => {
            const dx = e.clientX - startX;
            if (!started && Math.abs(dx) < 3) return;
            if (!started) begin();
            width = Math.max(low, Math.min(high, total + dx * dir));
            const preview = new Map<string, number>();
            for (const column of columns) preview.set(column.field, Math.max(column.minWidth, Math.min(column.maxWidth, ((before.get(column.field) as number) * width) / (total || 1))));
            grid.previewWidths.set(preview);
            place();
        };
        const finish = (commit: boolean) => {
            document.removeEventListener('pointermove', move);
            document.removeEventListener('pointerup', up);
            document.removeEventListener('pointercancel', cancelled);
            document.removeEventListener('keydown', onKey, true);
            if (captured) {
                try {
                    handle.releasePointerCapture?.(event.pointerId);
                } catch {
                    // The pointer is gone.
                }
            }
            if (!started) return;
            grid.previewWidths.set(null);
            if (own) {
                grid.columnDrag.resize.delete(own);
                own.remove();
                own = null;
            } else {
                for (const indicator of grid.columnDrag.resize) indicator.style.transform = '';
            }
            this.active.set(false);
            grid.columnDrag.resizing.set(false);
            grid.dragging.set(null);
            if (commit) api.resizeGroup(fields, width, event);
        };
        const up = () => finish(true);
        const cancelled = () => finish(false);
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== 'Escape' || !started) return;
            e.preventDefault();
            e.stopPropagation();
            finish(false);
        };
        document.addEventListener('pointermove', move);
        document.addEventListener('pointerup', up);
        document.addEventListener('pointercancel', cancelled);
        document.addEventListener('keydown', onKey, true);
    }

    protected onKeydown(event: KeyboardEvent): void {
        const api = this.api();
        if (!api || !this.enabled()) return;
        const field = this.field();
        const step = event.shiftKey ? 32 : 8;
        const rtl = this.grid.engine.options.rtl;
        let handled = true;
        if (this.group) {
            const sign = event.key === 'ArrowRight' ? (rtl ? -1 : 1) : event.key === 'ArrowLeft' ? (rtl ? 1 : -1) : 0;
            if (sign === 0) return;
            api.resizeGroup(this.fields(), this.width() + sign * step, event);
            event.preventDefault();
            event.stopPropagation();
            return;
        }
        if (event.key === 'ArrowRight') api.resizeBy(field, rtl ? -step : step);
        else if (event.key === 'ArrowLeft') api.resizeBy(field, rtl ? step : -step);
        else if (event.key === 'Home') api.resizeToMin(field);
        else if (event.key === 'End') api.resizeToMax(field);
        else handled = false;
        if (handled) {
            event.preventDefault();
            event.stopPropagation();
        }
    }

    protected onDoubleClick(event: MouseEvent): void {
        if (!this.enabled()) return;
        event.stopPropagation();
        this.grid.autosizeColumns(this.group ? [...this.fields()] : [this.field()], event);
    }
}

/** The handle that resizes the column of its header cell, by pointer or keys. @group Components */
@Component({
    selector: 'p-data-grid-column-resizer',
    standalone: true,
    exportAs: 'pDataGridColumnResizer',
    template: ``,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridColumnResizerDirective, useExisting: forwardRef(() => DataGridColumnResizer) }]
})
export class DataGridColumnResizer extends DataGridColumnResizerDirective {}

/** The shared code of `p-data-grid-column-reorder` and `[pDataGridColumnReorder]`. */
@Directive({
    selector: '[pDataGridColumnReorder]',
    standalone: true,
    exportAs: 'pDataGridColumnReorder',
    host: { 'aria-hidden': 'true', '[attr.hidden]': 'enabled() ? null : ""' }
})
export class DataGridColumnReorderDirective extends DataGridPartBase {
    readonly partName = 'column-reorder';
    private readonly cell = inject(DATA_GRID_THEAD_CELL_CONTEXT, { optional: true });
    /** Whether the column can move: the grip shows its content only then. */
    readonly enabled = computed(() => {
        this.grid.columnsTick();
        const field = this.cell?.field();
        if (!field || !this.grid.reorderableColumns() || !this.grid.engine.use('columnReorder')) return false;
        const position = this.grid.engine.columns.position(field);
        if (!position || this.grid.engine.columns.def(field)?.reorderable === false) return false;
        return position.size >= 2 || (this.grid.dragToPin() && this.grid.engine.columns.visible().length >= 2);
    });
}

/** The grip of a header cell that drags the column. It draws nothing: put an icon inside. It shows its content only while the column can move. @group Components */
@Component({
    selector: 'p-data-grid-column-reorder',
    standalone: true,
    exportAs: 'pDataGridColumnReorder',
    template: `
        @if (enabled()) {
            <ng-content />
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridColumnReorderDirective, useExisting: forwardRef(() => DataGridColumnReorder) }]
})
export class DataGridColumnReorder extends DataGridColumnReorderDirective {}

/** The shared code of `p-data-grid-column-reorder-target` and `[pDataGridColumnReorderTarget]`. */
@Directive({
    selector: '[pDataGridColumnReorderTarget]',
    standalone: true,
    exportAs: 'pDataGridColumnReorderTarget',
    host: {
        '[attr.data-drop-active]': 'side() ? "" : null',
        '[attr.data-drop-side]': 'side()',
        '[attr.data-drop-zone]': 'zone()'
    }
})
export class DataGridColumnReorderTargetDirective extends DataGridPartBase {
    readonly partName = 'column-reorder-target';
    private readonly cell = inject(DATA_GRID_THEAD_CELL_CONTEXT, { optional: true });
    /** The column the target stands for; the one of the header cell it sits in when unset. @group Props */
    readonly field = input<string | undefined>(undefined);
    /** Typing aid of the original: the rows type of the grid. @internal */
    set of(_value: unknown) {}

    protected readonly column = computed(() => this.field() ?? this.cell?.field() ?? '');
    /** The side of the target a dragged column would land on, or null. */
    readonly side = computed(() => {
        const target = this.grid.columnDrag.dropTarget();
        return target !== null && target.field === this.column() ? target.side : null;
    });
    /** The zone the dragged column would land in while it lands next to this target, or null. */
    readonly zone = computed(() => {
        const target = this.grid.columnDrag.dropTarget();
        return target !== null && target.field === this.column() ? target.zone : null;
    });
}

/** An area that stands for a column in a drag. While a dragged column would land next to it, it carries `data-drop-active`, `data-drop-side` and `data-drop-zone`. @group Components */
@Component({
    selector: 'p-data-grid-column-reorder-target',
    standalone: true,
    exportAs: 'pDataGridColumnReorderTarget',
    template: `<ng-content />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridColumnReorderTargetDirective, useExisting: forwardRef(() => DataGridColumnReorderTarget) }]
})
export class DataGridColumnReorderTarget extends DataGridColumnReorderTargetDirective {}

/** The shared code of the indicators of a drag: they register their element with the grid, which places it. */
@Directive({
    standalone: true,
    host: { 'aria-hidden': 'true', '[attr.data-active]': 'active() ? "" : null', '[attr.hidden]': 'active() ? null : ""' }
})
export abstract class DataGridColumnDragIndicatorBase extends DataGridPartBase {
    abstract readonly elements: Set<HTMLElement>;
    abstract readonly active: Signal<boolean>;

    constructor() {
        super();
        const element = this.host.nativeElement;
        queueMicrotask(() => this.elements.add(element));
        inject(DestroyRef).onDestroy(() => this.elements.delete(element));
    }
}

/** The shared code of `p-data-grid-column-reorder-indicator-up` and `[pDataGridColumnReorderIndicatorUp]`. */
@Directive({ selector: '[pDataGridColumnReorderIndicatorUp]', standalone: true, exportAs: 'pDataGridColumnReorderIndicatorUp' })
export class DataGridColumnReorderIndicatorUpDirective extends DataGridColumnDragIndicatorBase {
    readonly partName = 'column-reorder-indicator-up';
    readonly elements = this.grid.columnDrag.up;
    readonly active = this.grid.columnDrag.reordering.asReadonly();
}

/** Shows its content above the header row at the gap a dragged column would drop into. @group Components */
@Component({
    selector: 'p-data-grid-column-reorder-indicator-up',
    standalone: true,
    exportAs: 'pDataGridColumnReorderIndicatorUp',
    template: `
        @if (active()) {
            <ng-content />
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridColumnReorderIndicatorUpDirective, useExisting: forwardRef(() => DataGridColumnReorderIndicatorUp) }]
})
export class DataGridColumnReorderIndicatorUp extends DataGridColumnReorderIndicatorUpDirective {}

/** The shared code of `p-data-grid-column-reorder-indicator-down` and `[pDataGridColumnReorderIndicatorDown]`. */
@Directive({ selector: '[pDataGridColumnReorderIndicatorDown]', standalone: true, exportAs: 'pDataGridColumnReorderIndicatorDown' })
export class DataGridColumnReorderIndicatorDownDirective extends DataGridColumnDragIndicatorBase {
    readonly partName = 'column-reorder-indicator-down';
    readonly elements = this.grid.columnDrag.down;
    readonly active = this.grid.columnDrag.reordering.asReadonly();
}

/** Shows its content below the header row at the gap a dragged column would drop into. @group Components */
@Component({
    selector: 'p-data-grid-column-reorder-indicator-down',
    standalone: true,
    exportAs: 'pDataGridColumnReorderIndicatorDown',
    template: `
        @if (active()) {
            <ng-content />
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridColumnReorderIndicatorDownDirective, useExisting: forwardRef(() => DataGridColumnReorderIndicatorDown) }]
})
export class DataGridColumnReorderIndicatorDown extends DataGridColumnReorderIndicatorDownDirective {}

/** The shared code of `p-data-grid-column-resize-indicator` and `[pDataGridColumnResizeIndicator]`. */
@Directive({ selector: '[pDataGridColumnResizeIndicator]', standalone: true, exportAs: 'pDataGridColumnResizeIndicator' })
export class DataGridColumnResizeIndicatorDirective extends DataGridColumnDragIndicatorBase {
    readonly partName = 'column-resize-indicator';
    readonly elements = this.grid.columnDrag.resize;
    readonly active = this.grid.columnDrag.resizing.asReadonly();
}

/** The line that shows the edge a column will end at while its resizer is dragged; with none in the grid the resizer draws its own. @group Components */
@Component({
    selector: 'p-data-grid-column-resize-indicator',
    standalone: true,
    exportAs: 'pDataGridColumnResizeIndicator',
    template: `<ng-content />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridColumnResizeIndicatorDirective, useExisting: forwardRef(() => DataGridColumnResizeIndicator) }]
})
export class DataGridColumnResizeIndicator extends DataGridColumnResizeIndicatorDirective {}

/** The shared code of `p-data-grid-column-toggle` and `[pDataGridColumnToggle]`. */
@Directive({
    selector: '[pDataGridColumnToggle]',
    standalone: true,
    exportAs: 'pDataGridColumnToggle',
    providers: [{ provide: DATA_GRID_COLUMN_TOGGLE_CONTEXT, useExisting: forwardRef(() => DataGridColumnToggleDirective) }]
})
export class DataGridColumnToggleDirective extends DataGridPartBase implements DataGridColumnToggleContext {
    readonly partName = 'column-toggle';
    /** Most columns the list offers. @group Props */
    readonly limit = input(this.partDefault('columnToggle', 'limit', 200), { transform: numberAttribute });
    /** The columns to list, when not every column of the grid. @group Props */
    readonly columnsInput = input<ReadonlyArray<DataGridColumnToggleColumn> | undefined>(this.partDefault('columnToggle', 'columns', undefined), { alias: 'columns' });
    /** The columns the grid shows or hides at the user's request: the visible fields. @group Emits */
    readonly visibleFieldsChange = output<DataGridVisibleFieldsChangeEvent>();

    readonly columns = computed<ReadonlyArray<DataGridColumnToggleColumn & { hidden: boolean }>>(() => {
        this.grid.columnsTick();
        const engine = this.grid.engine;
        const own = this.columnsInput();
        const all = engine.columnList();
        if (own) return own.map((column) => ({ ...column, hidden: engine.columns.get(column.field)?.hidden ?? false }));
        return all;
    });
    /** What the user typed in the search of the list. */
    readonly query = signal('');
    private readonly matches = computed(() => {
        const query = this.query().trim().toLocaleLowerCase();
        const columns = this.columns();
        return query ? columns.filter((column) => column.header.toLocaleLowerCase().includes(query) || column.field.toLocaleLowerCase().includes(query)) : columns;
    });
    /** How many columns match the search. */
    readonly matched = computed(() => this.matches().length);
    /** The columns the list draws: the matches, up to `limit`. */
    readonly shown = computed(() => this.matches().slice(0, this.limit()));
    /** The text that says how many matches the list leaves out, empty when none. */
    readonly more = computed(() => {
        const left = this.matched() - this.shown().length;
        return left > 0 ? this.grid.engine.localeText().columnsShown.replace('{count}', String(this.shown().length)).replace('{total}', String(this.matched())) : '';
    });
    /** The fields of the columns that show. */
    readonly visibleFields = computed(() => {
        this.grid.columnsTick();
        return this.grid.engine.columns.visible();
    });

    isVisible(field: string): boolean {
        return this.visibleFields().includes(field);
    }

    setQuery(text: string): void {
        this.query.set(text);
    }

    setHidden(field: string, hidden: boolean, event?: Event): void {
        this.grid.engine.setColumnsHidden([field], hidden);
        this.visibleFieldsChange.emit({ ...(event ? { originalEvent: event } : {}), visibleFields: this.visibleFields() });
    }

    toggle(event: Event | null | undefined, field: string): void {
        this.setHidden(field, this.isVisible(field), event ?? undefined);
    }

    showAll(event?: Event): void {
        this.grid.engine.setColumnsHidden(
            this.columns().map((column) => column.field),
            false
        );
        this.visibleFieldsChange.emit({ ...(event ? { originalEvent: event } : {}), visibleFields: this.visibleFields() });
    }

    hideAll(event?: Event): void {
        this.grid.engine.setColumnsHidden(
            this.columns().map((column) => column.field),
            true
        );
        this.visibleFieldsChange.emit({ ...(event ? { originalEvent: event } : {}), visibleFields: this.visibleFields() });
    }
}

/** The list of columns with a switch for each: its template reads the columns. @group Components */
@Component({
    selector: 'p-data-grid-column-toggle',
    standalone: true,
    exportAs: 'pDataGridColumnToggle',
    template: `<ng-content />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [
        { provide: DATA_GRID_COLUMN_TOGGLE_CONTEXT, useExisting: forwardRef(() => DataGridColumnToggle) },
        { provide: DataGridColumnToggleDirective, useExisting: forwardRef(() => DataGridColumnToggle) }
    ]
})
export class DataGridColumnToggle extends DataGridColumnToggleDirective {}

/** The shared code of `p-data-grid-column-menu` and `[pDataGridColumnMenu]`. */
@Directive({
    selector: '[pDataGridColumnMenu]',
    standalone: true,
    exportAs: 'pDataGridColumnMenu',
    providers: [{ provide: DATA_GRID_COLUMN_MENU_CONTEXT, useExisting: forwardRef(() => DataGridColumnMenuDirective) }],
    host: { '[attr.data-field]': 'field()' }
})
export class DataGridColumnMenuDirective extends DataGridPartBase implements DataGridColumnMenuContext {
    readonly partName = 'column-menu';
    private readonly cell = inject(DATA_GRID_THEAD_CELL_CONTEXT, { optional: true });
    /** The column; the one of the header cell when unset. @group Props */
    readonly menuField = input<string | undefined>(undefined);
    readonly field: Signal<string> = computed(() => this.menuField() ?? this.cell?.field() ?? '');
    readonly title = computed(() => {
        this.grid.columnsTick();
        return this.grid.engine.titleOf(this.field());
    });
    readonly frozen = computed(() => {
        this.grid.columnsTick();
        return this.grid.engine.columns.get(this.field())?.frozen ?? false;
    });
    readonly hidden = computed(() => {
        this.grid.columnsTick();
        return this.grid.engine.columns.get(this.field())?.hidden ?? false;
    });
    readonly sortable = computed(() => {
        this.grid.columnsTick();
        return this.grid.engine.columns.def(this.field())?.sortable !== false;
    });
    readonly sortOrder = computed<1 | -1 | 0>(() => {
        this.grid.sortTick();
        return (this.grid.engine.getSort().find((item) => item.field === this.field())?.order ?? 0) as 1 | -1 | 0;
    });

    readonly column = computed(() => {
        this.grid.columnsTick();
        return this.grid.engine.columns.get(this.field());
    });
    private readonly place = computed(() => {
        this.grid.columnsTick();
        const position = this.grid.engine.columns.position(this.field());
        const reorderable = this.grid.engine.columns.def(this.field())?.reorderable !== false;
        return { position, reorderable };
    });
    /** Whether the column can move one place toward the start. */
    readonly canMoveEarlier = computed(() => {
        const { position, reorderable } = this.place();
        return !!this.grid.engine.use('columnReorder') && reorderable && !!position && position.index > 0;
    });
    /** Whether the column can move one place toward the end. */
    readonly canMoveLater = computed(() => {
        const { position, reorderable } = this.place();
        return !!this.grid.engine.use('columnReorder') && reorderable && !!position && position.index < position.size - 1;
    });
    /** Whether the column can be resized, by a step or to fit its content. */
    readonly canResize = computed(() => {
        this.grid.columnsTick();
        return !!this.grid.engine.use('columnResize') && this.grid.engine.columns.def(this.field())?.resizable !== false;
    });
    /** Whether the user changed the width, the edge or the visibility of the column. */
    readonly canReset = computed(() => {
        this.grid.columnsTick();
        const columns = this.grid.engine.columns;
        const def = columns.def(this.field());
        return columns.isResized(this.field()) || (columns.get(this.field())?.frozen ?? false) !== (def?.frozen ?? false) || columns.isUserHidden(this.field()) !== (def?.hidden ?? false);
    });
    /** The buttons plugins add to the menu: none without a plugin that contributes. */
    readonly contributions = contributionSignal(this.grid, 'columnMenu', () => ({ field: this.field() }));
    /** Whether the column is a row group: needs the group plugin. */
    readonly grouped = signal(false);
    readonly canGroup = signal(false);

    moveEarlier(event?: Event): void {
        this.nudge(-1, event);
    }

    moveLater(event?: Event): void {
        this.nudge(1, event);
    }

    private nudge(direction: -1 | 1, event?: Event): void {
        const api = this.grid.engine.use('columnReorder');
        const position = this.grid.engine.columns.position(this.field());
        if (!api || !position) return;
        api.moveColumns([this.field()], position.index + direction);
        void event;
    }

    widen(event?: Event): void {
        this.grid.engine.use('columnResize')?.resizeBy(this.field(), 32);
        void event;
    }

    narrow(event?: Event): void {
        this.grid.engine.use('columnResize')?.resizeBy(this.field(), -32);
        void event;
    }

    autosize(event?: Event): void {
        this.grid.autosizeColumns([this.field()], event);
    }

    reset(event?: Event): void {
        const engine = this.grid.engine;
        const def = engine.columns.def(this.field());
        engine.columns.setFrozen(this.field(), (def?.frozen as false | 'start' | 'end' | undefined) ?? false);
        engine.columns.setHidden(this.field(), def?.hidden ?? false);
        const width = def?.width;
        if (typeof width === 'number') engine.columns.setWidth(this.field(), width);
        else this.autosize(event);
    }

    groupBy(): void {
        // Needs the group plugin.
    }

    ungroup(): void {
        // Needs the group plugin.
    }

    runContribution(id: string, _event?: Event): boolean {
        return runContribution(this.grid, this.contributions(), id, { field: this.field() });
    }

    clearSort(event?: Event): void {
        this.grid.engine.sortColumn(this.field(), 0, event);
    }

    freezeEnd(): void {
        this.grid.engine.setColumnFrozen(this.field(), 'end');
    }

    freezeStart(): void {
        this.grid.engine.setColumnFrozen(this.field(), 'start');
    }

    hide(): void {
        this.grid.engine.setColumnsHidden([this.field()], true);
    }

    sortAsc(event?: Event): void {
        this.grid.engine.sortColumn(this.field(), 1, event);
    }

    sortDesc(event?: Event): void {
        this.grid.engine.sortColumn(this.field(), -1, event);
    }

    unfreeze(): void {
        this.grid.engine.setColumnFrozen(this.field(), false);
    }
}

/** The menu of the column of a header cell: the actions on that column. Put the controls inside and bind them to the context. @group Components */
@Component({
    selector: 'p-data-grid-column-menu',
    standalone: true,
    exportAs: 'pDataGridColumnMenu',
    template: `<ng-content />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [
        { provide: DATA_GRID_COLUMN_MENU_CONTEXT, useExisting: forwardRef(() => DataGridColumnMenu) },
        { provide: DataGridColumnMenuDirective, useExisting: forwardRef(() => DataGridColumnMenu) }
    ]
})
export class DataGridColumnMenu extends DataGridColumnMenuDirective {}
