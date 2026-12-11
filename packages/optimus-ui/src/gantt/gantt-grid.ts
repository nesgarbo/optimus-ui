import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterRenderEffect, computed, effect, inject, input, signal, untracked, viewChild, type Signal } from '@angular/core';
import type { GanttColumn, GanttReadonly, GanttTaskRef } from '@openng/optimus-ui/types/gantt';
import { diagnostic, fail, ok } from './core/diagnostics';
import { GANTT_CELL_CONTEXT, GANTT_HEADER_CONTEXT, GANTT_WORKSPACE, type GanttGridApi, type GanttRow } from './gantt-context';
import { columnHeader, columnMinWidth, columnWidth } from './gantt-columns';
import { cellText, columnValue } from './gantt-format';
import { gridChord, gridNavigate } from './gantt-navigation';
import { GanttDefOutlet } from './gantt-outlet';
import { GanttRoot } from './gantt-root';
import { rowWindow, sameTask, taskKey } from './gantt-rows';

/** Pixels a key moves a column width. */
const RESIZE_STEP = 16;
/** The least width a column resizes to. */
const MIN_COLUMN = 24;
/** Pixels of indent for each level of the outline. */
const INDENT = 16;

/** A column laid out in the Grid. */
interface ColumnBox {
    readonly column: GanttReadonly<GanttColumn>;
    readonly index: number;
    readonly last: boolean;
    readonly locked: boolean;
    readonly name: boolean;
    readonly width: number;
    readonly x: number;
}

const escapeAttribute = (value: string): string => value.replace(/["\\]/g, '\\$&');

/**
 * The task Grid: a `treegrid` of the project's rows with its columns, a header, the outline (disclosure buttons), the selection and the keyboard. Rows, columns and the width of
 * the columns are virtualized; locked columns stay at the inline start while the pane scrolls and the last column stretches to the pane.
 *
 * @group Components
 */
@Component({
    selector: 'p-gantt-grid',
    standalone: true,
    imports: [GanttDefOutlet, NgTemplateOutlet],
    template: `
        <div
            #treegrid
            [class]="root.cx('treegrid')"
            role="treegrid"
            tabindex="-1"
            [attr.aria-label]="name()"
            [attr.aria-rowcount]="root.rows().length + 1"
            [attr.aria-colcount]="boxes().length"
            [attr.aria-readonly]="root.readOnly() ? 'true' : 'false'"
            [attr.aria-multiselectable]="root.selectionMode() === 'multiple' ? 'true' : null"
        >
            <div #headerScroll [class]="root.cx('headerScroll')" (wheel)="onWheel($event)">
                <div [style.width.px]="contentWidth()">
                    <div [class]="root.cx('gridHeader')" role="row" aria-rowindex="1">
                        @if (!workspace.gridCollapsed()) {
                            @for (box of visibleBoxes(); track box.column.id) {
                                <div
                                    [class]="root.cx('gridCell', { lastColumn: box.last, locked: box.locked && lockActive() })"
                                    role="columnheader"
                                    [attr.aria-colindex]="box.index + 1"
                                    [attr.tabindex]="hasResizer(box) ? null : -1"
                                    [style.width.px]="boxWidth(box)"
                                    [style.inset-inline-start.px]="box.last ? null : boxStart(box)"
                                    [style.inset-inline-end.px]="box.last ? 0 : null"
                                    (keydown)="onHeaderKeydown($event, box)"
                                >
                                    <div [class]="root.cx('cellContent')">
                                        @if (headerDef(); as def) {
                                            <ng-container [pGanttDefOutlet]="def.template" [pGanttDefOutletToken]="headerToken" [pGanttDefOutletData]="headerData(box)" />
                                        } @else {
                                            <span [title]="headerText(box)">{{ headerText(box) }}</span>
                                        }
                                    </div>
                                    @if (hasResizer(box)) {
                                        <span
                                            [class]="root.cx('columnResizer', { dragging: resizing() === box.column.id })"
                                            role="separator"
                                            aria-orientation="vertical"
                                            [attr.tabindex]="resizerFocus() === box.column.id || resizing() === box.column.id ? 0 : -1"
                                            [attr.aria-label]="resizerLabel(box)"
                                            [attr.aria-valuenow]="box.width"
                                            aria-valuemin="24"
                                            aria-valuemax="9007199254740991"
                                            [attr.aria-valuetext]="box.width + ' px'"
                                            (pointerdown)="onResizerPointerDown($event, box)"
                                            (keydown)="onResizerKeydown($event, box)"
                                            (focus)="resizerFocus.set(box.column.id)"
                                            (blur)="onResizerBlur(box)"
                                        ></span>
                                    }
                                </div>
                            }
                        }
                    </div>
                </div>
            </div>
            <div #bodyScroll [class]="root.cx('gridScroll')" (scroll)="onBodyScroll()" (wheel)="onWheel($event)">
                <div [class]="root.cx('gridContent')" [style.width.px]="contentWidth()" [style.height.px]="root.rowsHeight()">
                    <div [class]="root.cx('gridBackground')" aria-hidden="true">
                        @for (box of visibleBoxes(); track box.column.id) {
                            <div [class]="root.cx('gridCell', { lastColumn: box.last })" [style.width.px]="boxWidth(box)" [style.inset-inline-start.px]="box.last ? null : box.x" [style.inset-inline-end.px]="box.last ? 0 : null"></div>
                        }
                    </div>
                    @for (row of mounted(); track row.ref.taskId) {
                        <div
                            [class]="root.cx('gridRow', { selected: selected(row) })"
                            role="row"
                            [attr.data-task-id]="row.ref.taskId"
                            [attr.aria-rowindex]="row.index + 2"
                            [attr.aria-level]="row.level"
                            [attr.aria-setsize]="row.setSize"
                            [attr.aria-posinset]="row.posInSet"
                            [attr.aria-expanded]="row.expanded === undefined ? null : row.expanded"
                            [attr.aria-selected]="selected(row)"
                            [style.height.px]="row.height"
                            [style.top.px]="row.top"
                            (click)="onRowClick($event, row)"
                            (dblclick)="onRowDblclick($event, row)"
                            (mouseenter)="onRowEnter($event, row)"
                            (mouseleave)="onRowLeave($event, row)"
                        >
                            @for (box of visibleBoxes(); track box.column.id) {
                                <div
                                    [class]="root.cx('gridCell', { lastColumn: box.last, locked: box.locked && lockActive() })"
                                    role="gridcell"
                                    [attr.data-column-id]="box.column.id"
                                    [attr.aria-colindex]="box.index + 1"
                                    [attr.tabindex]="isActive(row, box) ? 0 : -1"
                                    [style.width.px]="boxWidth(box)"
                                    [style.inset-inline-start.px]="box.last ? null : boxStart(box)"
                                    [style.inset-inline-end.px]="box.last ? 0 : null"
                                    (focusin)="onCellFocus(row, box)"
                                    (keydown)="onCellKeydown($event, row, box)"
                                >
                                    @if (box.name) {
                                        <div [class]="root.cx('cellContent', { name: true })" [style.--p-gantt-indent]="(row.level - 1) * indent + 'px'" [style.--_p-gantt-name-width]="box.width + 'px'" [style.max-inline-size]="box.width + 'px'">
                                            @if (row.expanded !== undefined) {
                                                <button type="button" [class]="root.cx('disclosure')" tabindex="-1" [attr.aria-label]="disclosureLabel(row)" [attr.aria-expanded]="row.expanded" (click)="onDisclosure($event, row)">
                                                    @if (row.expanded) {
                                                        <svg
                                                            data-p-icon="chevron-down"
                                                            aria-hidden="true"
                                                            class="p-icon p-icon-chevron-down"
                                                            width="16"
                                                            height="16"
                                                            viewBox="0 0 14 14"
                                                            fill="none"
                                                            xmlns="http://www.w3.org/2000/svg"
                                                            style="--px-icon-size: 16px"
                                                        >
                                                            <path
                                                                d="M7.01744 10.398C6.91269 10.3985 6.8089 10.378 6.71215 10.3379C6.61541 10.2977 6.52766 10.2386 6.45405 10.1641L1.13907 4.84913C1.03306 4.69404 0.985221 4.5065 1.00399 4.31958C1.02276 4.13266 1.10693 3.95838 1.24166 3.82747C1.37639 3.69655 1.55301 3.61742 1.74039 3.60402C1.92777 3.59062 2.11386 3.64382 2.26584 3.75424L7.01744 8.47394L11.769 3.75424C11.9189 3.65709 12.097 3.61306 12.2748 3.62921C12.4527 3.64535 12.6199 3.72073 12.7498 3.84328C12.8797 3.96582 12.9647 4.12842 12.9912 4.30502C13.0177 4.48162 12.9841 4.662 12.8958 4.81724L7.58083 10.1322C7.50996 10.2125 7.42344 10.2775 7.32656 10.3232C7.22968 10.3689 7.12449 10.3944 7.01744 10.398Z"
                                                                fill="currentColor"
                                                            />
                                                        </svg>
                                                    } @else {
                                                        <svg
                                                            data-p-icon="chevron-right"
                                                            aria-hidden="true"
                                                            class="p-icon p-icon-chevron-right"
                                                            width="16"
                                                            height="16"
                                                            viewBox="0 0 14 14"
                                                            fill="none"
                                                            xmlns="http://www.w3.org/2000/svg"
                                                            style="--px-icon-size: 16px"
                                                        >
                                                            <path
                                                                d="M4.38708 13C4.28408 13.0005 4.18203 12.9804 4.08691 12.9409C3.99178 12.9014 3.9055 12.8433 3.83313 12.7701C3.68634 12.6231 3.60388 12.4238 3.60388 12.2161C3.60388 12.0084 3.68634 11.8091 3.83313 11.6622L8.50507 6.99022L3.83313 2.31827C3.69467 2.16968 3.61928 1.97313 3.62287 1.77005C3.62645 1.56698 3.70872 1.37322 3.85234 1.22959C3.99596 1.08597 4.18972 1.00371 4.3928 1.00012C4.59588 0.996539 4.79242 1.07192 4.94102 1.21039L10.1669 6.43628C10.3137 6.58325 10.3962 6.78249 10.3962 6.99022C10.3962 7.19795 10.3137 7.39718 10.1669 7.54416L4.94102 12.7701C4.86865 12.8433 4.78237 12.9014 4.68724 12.9409C4.59212 12.9804 4.49007 13.0005 4.38708 13Z"
                                                                fill="currentColor"
                                                            />
                                                        </svg>
                                                    }
                                                </button>
                                            } @else {
                                                <span [class]="root.cx('disclosureSpacer')" aria-hidden="true"></span>
                                            }
                                            <ng-container *ngTemplateOutlet="cellBody; context: { row: row, box: box }" />
                                        </div>
                                    } @else {
                                        <div [class]="root.cx('cellContent')">
                                            <ng-container *ngTemplateOutlet="cellBody; context: { row: row, box: box }" />
                                        </div>
                                    }
                                </div>
                            }
                        </div>
                    }
                </div>
            </div>
        </div>
        <div #hscroll [class]="root.cx('horizontalScroll')" tabindex="-1" role="region" [attr.aria-label]="hscrollLabel()" [attr.inert]="workspace.gridCollapsed() ? '' : null" (scroll)="onHScroll()">
            <div [style.width.px]="contentWidth()"></div>
        </div>
        @if (workspace.hasTimeline()) {
            <div [class]="root.cx('splitterAnchor')">
                <div
                    #splitter
                    [class]="root.cx('splitter', { collapsed: workspace.gridCollapsed(), dragging: workspace.dragging() })"
                    role="separator"
                    aria-orientation="vertical"
                    tabindex="0"
                    [attr.aria-valuemin]="0"
                    [attr.aria-valuenow]="workspace.paneWidth()"
                    [attr.aria-valuemax]="workspace.gridMax()"
                    [attr.aria-label]="root.resolvedText().gridWidth"
                    [style.height.px]="splitterHeight()"
                    (pointerdown)="workspace.splitterPointerDown($event, splitter)"
                    (keydown)="workspace.splitterKeydown($event)"
                    (blur)="onSplitterBlur(splitter)"
                ></div>
            </div>
        }
        <ng-template #cellBody let-row="row" let-box="box">
            @if (cellDef(box); as def) {
                <ng-container [pGanttDefOutlet]="def.template" [pGanttDefOutletToken]="cellToken" [pGanttDefOutletData]="cellData(row, box)" />
            } @else {
                <span [title]="cellString(row, box)"> {{ cellString(row, box) }}</span>
            }
        </ng-template>
    `,
    host: {
        '[class]': 'root.cx("grid", { collapsed: workspace.gridCollapsed() })'
    },
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class GanttGrid implements GanttGridApi {
    protected readonly root = inject(GanttRoot);
    protected readonly workspace = inject(GANTT_WORKSPACE);
    private readonly destroyRef = inject(DestroyRef);
    private readonly treegrid = viewChild<ElementRef<HTMLElement>>('treegrid');
    private readonly headerScroll = viewChild<ElementRef<HTMLElement>>('headerScroll');
    private readonly bodyScroll = viewChild<ElementRef<HTMLElement>>('bodyScroll');
    private readonly hscroll = viewChild<ElementRef<HTMLElement>>('hscroll');

    /**
     * Accessible grid name.
     * @group Props
     */
    readonly label = input<string | undefined>(undefined);

    protected readonly cellToken = GANTT_CELL_CONTEXT;
    protected readonly headerToken = GANTT_HEADER_CONTEXT;
    protected readonly indent = INDENT;

    protected readonly name = computed(() => this.label() ?? this.root.resolvedText().tasks);
    protected readonly hscrollLabel = computed(() => this.root.resolvedText().formatHorizontalScrollLabel(this.name()));

    // ---- columns --------------------------------------------------------------------------------------------------------------

    /** Widths the user dragged, by column ID. */
    private readonly widths = signal<ReadonlyMap<string, number>>(new Map());
    protected readonly resizing = signal<string | null>(null);
    protected readonly resizerFocus = signal<string | null>(null);
    private readonly scrollLeft = signal(0);

    private readonly columns = computed<readonly GanttReadonly<GanttColumn>[]>(() => {
        const overrides = this.widths();
        return this.root.displayColumns().map((column) => {
            const width = overrides.get(column.id);
            if (width === undefined) return column;
            return Object.assign(Object.create(Object.getPrototypeOf(column)), column, { width });
        });
    });

    private readonly naturalBoxes = computed(() => {
        const columns = this.columns();
        const named = columns.findIndex((column) => column.value.kind === 'builtin' && (column.value as { field?: string }).field === 'name');
        const nameIndex = named >= 0 ? named : 0;
        let x = 0;
        return columns.map((column, index) => {
            const width = columnWidth(column);
            const box: ColumnBox = { column, index, last: index === columns.length - 1, locked: column.locked === true, name: index === nameIndex, width, x };
            x += width;
            return box;
        });
    });

    /** The natural width of the columns. */
    readonly naturalWidth: Signal<number> = computed(() => this.naturalBoxes().reduce((sum, box) => sum + box.width, 0));
    protected readonly contentWidth = computed(() => Math.max(this.naturalWidth(), this.workspace.paneWidth()));
    private readonly lockedWidth = computed(() =>
        this.naturalBoxes()
            .filter((box) => box.locked)
            .reduce((sum, box) => sum + box.width, 0)
    );
    /** Locking pauses while the locked columns are as wide as the pane or wider. */
    protected readonly lockActive = computed(() => {
        const pane = this.workspace.paneWidth();
        return this.lockedWidth() > 0 && (pane <= 0 || this.lockedWidth() < pane);
    });

    /** The columns, the last one stretched to the pane. */
    protected readonly boxes = computed<readonly ColumnBox[]>(() => {
        const content = this.contentWidth();
        return this.naturalBoxes().map((box) => (box.last && box.x + box.width < content ? { ...box, width: content - box.x } : box));
    });

    private readonly viewportColumns = computed(() => {
        const boxes = this.boxes();
        if (!this.root.virtualizationResolved().columns || boxes.length === 0) return boxes;
        const left = Math.abs(this.scrollLeft());
        const right = left + Math.max(this.workspace.paneWidth(), 1);
        let first = boxes.length;
        let last = -1;
        boxes.forEach((box, index) => {
            if (box.x + box.width > left && box.x < right) {
                if (index < first) first = index;
                if (index > last) last = index;
            }
        });
        if (last < 0) return boxes.filter((box) => box.locked);
        const overscan = this.root.overscanResolved().columns;
        const from = Math.max(0, first - overscan);
        const to = Math.min(boxes.length - 1, last + overscan);
        return boxes.filter((box, index) => (index >= from && index <= to) || (box.locked && this.lockActive()));
    });
    protected readonly visibleBoxes = this.viewportColumns;

    protected readonly headerDef = computed(() => this.root.defs.resolve('header', 'grid'));

    // ---- rows -----------------------------------------------------------------------------------------------------------------

    private readonly activeKey = signal<string | null>(null);
    private readonly activeColumn = signal(0);
    private readonly activeRow = computed(() => {
        const rows = this.root.rows();
        const key = this.activeKey();
        const found = key === null ? -1 : rows.findIndex((row) => taskKey(row.ref) === key);
        return found >= 0 ? found : 0;
    });

    protected readonly mounted = computed<readonly GanttRow[]>(() => {
        const rows = this.root.rows();
        const view = this.workspace.viewport();
        const window = rowWindow(rows, view.scrollTop, view.height, this.root.overscanResolved().rows, this.root.virtualizationResolved().rows);
        const list = rows.slice(window.start, window.end);
        const active = this.activeRow();
        if (rows.length > 0 && (active < window.start || active >= window.end)) {
            // The roving cell stays mounted so Tab can reach the Grid.
            return active < window.start ? [rows[active], ...list] : [...list, rows[active]];
        }
        return list;
    });

    protected readonly splitterHeight = computed(() => this.root.rowsHeight() + 64);

    // ---- focus ----------------------------------------------------------------------------------------------------------------

    private readonly pendingCell = signal<{ column: number; id: string } | null>(null);
    private readonly pendingHeader = signal<{ column: number } | null>(null);

    // ---- cache of the payloads of custom cells ----------------------------------------------------------------------------------

    private readonly payloads = new WeakMap<GanttRow, Map<string, Record<string, unknown>>>();
    private readonly headerPayloads = computed(() => {
        const text = this.root.resolvedText();
        const map = new Map<string, Record<string, unknown>>();
        for (const box of this.boxes()) map.set(box.column.id, { actions: this.root.actions, column: box.column, label: columnHeader(box.column, text), range: null, region: 'grid' });
        return map;
    });

    constructor() {
        const off = this.workspace.register('grid', this);
        this.destroyRef.onDestroy(off);
        // `GanttGrid.focus()` and the root's focus requests (the editor closing, a new row).
        effect(() => {
            const request = this.root.focusRequest();
            if (!request || this.root.focusPane !== 'grid') return;
            untracked(() => this.focusRow(request.ref));
        });
        afterRenderEffect(() => {
            this.mounted();
            this.visibleBoxes();
            const cell = this.pendingCell();
            if (cell) {
                const element = this.cellElement(cell.id, cell.column);
                if (element) {
                    element.focus({ preventScroll: true });
                    untracked(() => this.pendingCell.set(null));
                }
            }
            const header = this.pendingHeader();
            if (header) {
                const element = this.headerTarget(header.column);
                if (element) {
                    element.focus({ preventScroll: true });
                    untracked(() => this.pendingHeader.set(null));
                }
            }
        });
    }

    // ---- GanttGridApi ---------------------------------------------------------------------------------------------------------

    focus(): { ok: boolean } {
        const element = this.treegrid()?.nativeElement;
        if (!element || !element.isConnected) return fail('invalid', [diagnostic('grid-unavailable', this.root.resolvedText().timelineRequired, { category: 'capability' })]);
        element.focus();
        return ok(undefined);
    }

    fitWidth(limit: number): number {
        const boxes = this.naturalBoxes();
        if (boxes.length === 0) return Math.max(0, limit);
        let total = 0;
        for (const box of boxes) {
            if (total + box.width > limit) break;
            total += box.width;
        }
        return total > 0 ? total : Math.min(boxes[0].width, Math.max(0, limit));
    }

    focusRow(task: GanttTaskRef, column?: number): void {
        const rows = this.root.rows();
        const index = rows.findIndex((row) => sameTask(row.ref, task));
        if (index < 0) return;
        const row = rows[index];
        const col = Math.max(0, Math.min(column ?? this.activeColumn(), Math.max(0, this.boxes().length - 1)));
        this.workspace.revealRow(task);
        this.activeKey.set(taskKey(row.ref));
        this.activeColumn.set(col);
        this.revealColumn(col);
        this.pendingCell.set({ column: col, id: row.ref.taskId });
        // Already mounted: focus now (the render effect only runs when something changes).
        const element = this.cellElement(row.ref.taskId, col);
        if (element) {
            element.focus({ preventScroll: true });
            this.pendingCell.set(null);
        }
    }

    // ---- DOM lookups ----------------------------------------------------------------------------------------------------------

    private cellElement(taskId: string, column: number): HTMLElement | null {
        const root = this.treegrid()?.nativeElement;
        const box = this.boxes()[column];
        if (!root || !box) return null;
        return root.querySelector<HTMLElement>(`.p-gantt-grid-row[data-task-id="${escapeAttribute(taskId)}"] > [data-column-id="${escapeAttribute(box.column.id)}"]`);
    }

    private headerTarget(column: number): HTMLElement | null {
        const header = this.treegrid()?.nativeElement.querySelector<HTMLElement>('.p-gantt-grid-header');
        const box = this.boxes()[column];
        if (!header || !box) return null;
        const cell = Array.from(header.children).find((child) => child.getAttribute('aria-colindex') === String(box.index + 1)) as HTMLElement | undefined;
        if (!cell) return null;
        return cell.querySelector<HTMLElement>('.p-gantt-column-resizer') ?? cell;
    }

    /** Scrolls the panes along the inline axis until a column is in view. */
    private revealColumn(column: number): void {
        const bar = this.hscroll()?.nativeElement;
        const box = this.boxes()[column];
        if (!bar || !box || box.locked) return;
        const pane = this.workspace.paneWidth();
        const rtl = this.root.direction() === 'rtl';
        const current = Math.abs(bar.scrollLeft);
        const locked = this.lockActive() ? this.lockedWidth() : 0;
        let next = current;
        if (box.x < current + locked) next = Math.max(0, box.x - locked);
        else if (box.x + box.width > current + pane) next = box.x + box.width - pane;
        if (next !== current) bar.scrollLeft = rtl ? -next : next;
    }

    // ---- scrolling ------------------------------------------------------------------------------------------------------------

    protected onHScroll(): void {
        const bar = this.hscroll()?.nativeElement;
        if (!bar) return;
        const left = bar.scrollLeft;
        const header = this.headerScroll()?.nativeElement;
        const body = this.bodyScroll()?.nativeElement;
        if (header && header.scrollLeft !== left) header.scrollLeft = left;
        if (body && body.scrollLeft !== left) body.scrollLeft = left;
        if (this.scrollLeft() !== left) this.scrollLeft.set(left);
    }

    /** The browser scrolling the body to a focused cell: the bar follows. */
    protected onBodyScroll(): void {
        const bar = this.hscroll()?.nativeElement;
        const body = this.bodyScroll()?.nativeElement;
        if (!bar || !body || bar.scrollLeft === body.scrollLeft) return;
        bar.scrollLeft = body.scrollLeft;
    }

    protected onWheel(event: WheelEvent): void {
        const bar = this.hscroll()?.nativeElement;
        if (!bar) return;
        const horizontal = event.shiftKey && event.deltaY !== 0 ? event.deltaY : Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : 0;
        if (horizontal === 0) return;
        event.preventDefault();
        bar.scrollLeft += horizontal;
    }

    // ---- template helpers -----------------------------------------------------------------------------------------------------

    protected boxWidth(box: ColumnBox): number {
        return box.width;
    }

    /** `inset-inline-start` of a cell: a locked cell follows the scroll. */
    protected boxStart(box: ColumnBox): number {
        return box.locked && this.lockActive() ? box.x + Math.abs(this.scrollLeft()) : box.x;
    }

    protected hasResizer(box: ColumnBox): boolean {
        return !(box.last && this.workspace.hasTimeline());
    }

    protected headerText(box: ColumnBox): string {
        return columnHeader(box.column, this.root.resolvedText());
    }

    protected headerData(box: ColumnBox): Record<string, unknown> {
        return this.headerPayloads().get(box.column.id) ?? {};
    }

    protected resizerLabel(box: ColumnBox): string {
        return this.root.resolvedText().formatColumnWidthLabel(this.headerText(box));
    }

    protected selected(row: GanttRow): boolean {
        return this.root.selectedKeys().has(taskKey(row.ref));
    }

    protected isActive(row: GanttRow, box: ColumnBox): boolean {
        return row.index === this.activeRow() && box.index === this.activeColumn();
    }

    protected disclosureLabel(row: GanttRow): string {
        const text = this.root.resolvedText();
        return row.expanded ? text.formatCollapseTaskLabel(row.task.name) : text.formatExpandTaskLabel(row.task.name);
    }

    protected cellDef(box: ColumnBox) {
        return this.root.defs.resolve('cell', box.column.id);
    }

    private cellValue(row: GanttRow, box: ColumnBox) {
        return columnValue(box.column, row.task, row.schedule, this.root.snapshotSignal().model, this.root.formatEnv());
    }

    protected cellString(row: GanttRow, box: ColumnBox): string {
        return cellText(box.column, this.cellValue(row, box), this.root.formatEnv());
    }

    protected cellData(row: GanttRow, box: ColumnBox): Record<string, unknown> {
        let byColumn = this.payloads.get(row);
        if (!byColumn) {
            byColumn = new Map();
            this.payloads.set(row, byColumn);
        }
        let data = byColumn.get(box.column.id);
        if (!data) {
            data = { actions: this.root.actions, column: box.column, schedule: row.schedule, task: row.task, value: this.cellValue(row, box) };
            byColumn.set(box.column.id, data);
        }
        return data;
    }

    // ---- selection and pointer ------------------------------------------------------------------------------------------------

    private activate(row: GanttRow, element: HTMLElement | null, event: MouseEvent | KeyboardEvent): void {
        this.root.taskClick.emit(this.root.taskEvent(row, element, event));
    }

    protected onRowClick(event: MouseEvent, row: GanttRow): void {
        this.root.focusPane = 'grid';
        const target = event.target as HTMLElement | null;
        if (target?.closest('.p-gantt-disclosure')) return;
        this.root.picker.click(row.ref, { ctrl: event.ctrlKey || event.metaKey, shift: event.shiftKey });
        this.activate(row, event.currentTarget as HTMLElement | null, event);
    }

    protected onRowDblclick(event: MouseEvent, row: GanttRow): void {
        const target = event.target as HTMLElement | null;
        if (target?.closest('.p-gantt-disclosure')) return;
        this.root.taskDblclick.emit(this.root.taskEvent(row, event.currentTarget as HTMLElement | null, event));
    }

    protected onRowEnter(event: MouseEvent, row: GanttRow): void {
        this.root.taskMouseenter.emit(this.root.taskEvent(row, event.currentTarget as HTMLElement | null, event));
    }

    protected onRowLeave(event: MouseEvent, row: GanttRow): void {
        this.root.taskMouseleave.emit(this.root.taskEvent(row, event.currentTarget as HTMLElement | null, event));
    }

    protected onDisclosure(event: MouseEvent, row: GanttRow): void {
        event.stopPropagation();
        this.root.toggleRow(row);
    }

    protected onCellFocus(row: GanttRow, box: ColumnBox): void {
        this.root.focusPane = 'grid';
        this.activeKey.set(taskKey(row.ref));
        this.activeColumn.set(box.index);
    }

    // ---- keyboard -------------------------------------------------------------------------------------------------------------

    /** The row action targets: the selection when it holds the focused task, else the focused task. */
    private targetsOf(row: GanttRow): readonly GanttTaskRef[] {
        const selection = this.root.selection();
        return selection.some((ref) => sameTask(ref, row.ref)) ? selection : [row.ref];
    }

    private editable(event: KeyboardEvent): boolean {
        const target = event.target as HTMLElement | null;
        if (target?.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return false;
        return !event.isComposing;
    }

    protected onCellKeydown(event: KeyboardEvent, row: GanttRow, box: ColumnBox): void {
        if (event.defaultPrevented || !this.editable(event)) return;
        const rtl = this.root.direction() === 'rtl';
        const ctrl = event.ctrlKey || event.metaKey;
        const rows = this.root.rows();
        const text = this.root.resolvedText();
        const author = this.root.authoringShortcuts() && this.root.canAuthor;

        // Undo and redo.
        if (ctrl && !event.altKey && this.root.historyShortcuts() && !this.root.readOnly()) {
            const key = event.key.toLowerCase();
            if (key === 'z' && !event.shiftKey) return this.consume(event, () => void this.root.actions.undo());
            if (key === 'y' || (key === 'z' && event.shiftKey)) return this.consume(event, () => void this.root.actions.redo());
        }

        // Row structure chords.
        const chord = gridChord({ alt: event.altKey, code: event.code, ctrl, key: event.key, shift: event.shiftKey }, rtl);
        if (chord) {
            switch (chord) {
                case 'collapse':
                    return this.consume(event, () => {
                        if (row.expanded === true) this.root.toggleRow(row, false);
                    });
                case 'expand':
                    return this.consume(event, () => {
                        if (row.expanded === false) this.root.toggleRow(row, true);
                    });
                case 'expand-all':
                    return this.consume(event, () => this.root.setAllExpanded(true));
                case 'collapse-all':
                    return this.consume(event, () => this.root.setAllExpanded(false));
                case 'indent':
                case 'outdent':
                    if (!author) return;
                    return this.consume(event, () => void (chord === 'indent' ? this.root.authoring.indent(this.targetsOf(row)) : this.root.authoring.outdent(this.targetsOf(row))));
            }
        }
        if (event.altKey && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) return event.preventDefault();

        // Selection.
        if (ctrl && event.key.toLowerCase() === 'a' && !event.altKey) {
            if (this.root.picker.selectAll()) event.preventDefault();
            return;
        }
        if (event.key === 'Escape') {
            if (this.root.picker.clear()) {
                event.preventDefault();
                this.root.announce(text.selectionCleared);
            }
            return;
        }
        if (event.key === 'Enter' && !event.altKey && !event.shiftKey) {
            if (ctrl) {
                if (author) this.consume(event, () => void this.root.authoring.insertTask(row.ref));
                return;
            }
            event.preventDefault();
            this.root.picker.enter(row.ref);
            this.activate(row, (event.currentTarget as HTMLElement | null)?.closest('.p-gantt-grid-row') as HTMLElement | null, event);
            return;
        }
        if ((event.key === ' ' || event.key === 'Spacebar') && !ctrl && !event.altKey) {
            event.preventDefault();
            if (!this.root.picker.space(row.ref)) this.activate(row, (event.currentTarget as HTMLElement | null)?.closest('.p-gantt-grid-row') as HTMLElement | null, event);
            return;
        }
        if (event.key === 'F2') {
            if (!this.root.readOnly()) this.consume(event, () => void this.root.actions.edit(row.ref));
            return;
        }
        if (event.key === 'Insert' && author) return this.consume(event, () => void this.root.authoring.insertTask(row.ref));
        if ((event.key === 'Delete' || event.key === 'Backspace') && author && !ctrl && !event.altKey) {
            return this.consume(event, () => void this.deleteTargets(row));
        }

        // Navigation.
        const move = gridNavigate({ col: box.index, cols: this.boxes().length, row: row.index, rows: rows.length, rtl }, { alt: event.altKey, ctrl, key: event.key, shift: event.shiftKey });
        if (!move) return;
        event.preventDefault();
        if ('header' in move) {
            this.pendingHeader.set({ column: box.index });
            this.revealColumn(box.index);
            const target = this.headerTarget(box.index);
            if (target) {
                target.focus({ preventScroll: true });
                this.pendingHeader.set(null);
            }
            return;
        }
        const next = rows[move.row];
        if (!next) return;
        if (event.shiftKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) this.root.picker.extendTo(next.ref);
        this.focusRow(next.ref, move.col);
    }

    private consume(event: KeyboardEvent, action: () => void): void {
        event.preventDefault();
        action();
    }

    /** Deletes the targets and puts focus on the next row, or the previous one at the end. */
    private async deleteTargets(row: GanttRow): Promise<void> {
        const targets = this.targetsOf(row);
        const rows = this.root.rows();
        const doomed = new Set(targets.map(taskKey));
        const indexes = rows.map((candidate, index) => (doomed.has(taskKey(candidate.ref)) ? index : -1)).filter((index) => index >= 0);
        const lastIndex = indexes.length ? indexes[indexes.length - 1] : row.index;
        const firstIndex = indexes.length ? indexes[0] : row.index;
        const after = rows.slice(lastIndex + 1).find((candidate) => !doomed.has(taskKey(candidate.ref)));
        const before = [...rows.slice(0, firstIndex)].reverse().find((candidate) => !doomed.has(taskKey(candidate.ref)));
        const result = await this.root.authoring.deleteSubtrees(targets);
        const target = after ?? before;
        if ((result.status === 'committed' || result.status === 'pending') && target) this.focusRow(target.ref);
    }

    // ---- header, resizers -----------------------------------------------------------------------------------------------------

    protected onHeaderKeydown(event: KeyboardEvent, box: ColumnBox): void {
        if (event.defaultPrevented || event.target !== event.currentTarget || this.hasResizer(box)) return;
        const rtl = this.root.direction() === 'rtl';
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        switch (event.key) {
            case 'ArrowDown':
                event.preventDefault();
                this.focusFirstRow(box.index);
                return;
            case 'ArrowUp':
                event.preventDefault();
                return;
            case 'ArrowLeft':
            case 'ArrowRight': {
                const toward = (event.key === 'ArrowLeft') !== rtl ? -1 : 1;
                event.preventDefault();
                this.focusHeaderAt(box.index + toward);
                return;
            }
        }
    }

    private focusFirstRow(column: number): void {
        const first = this.root.rows()[0];
        if (first) this.focusRow(first.ref, column);
    }

    private focusHeaderAt(column: number): void {
        const clamped = Math.max(0, Math.min(column, this.boxes().length - 1));
        this.revealColumn(clamped);
        this.pendingHeader.set({ column: clamped });
        const element = this.headerTarget(clamped);
        if (element) {
            element.focus({ preventScroll: true });
            this.pendingHeader.set(null);
        }
    }

    protected onResizerBlur(box: ColumnBox): void {
        if (this.resizerFocus() === box.column.id) this.resizerFocus.set(null);
    }

    protected onResizerKeydown(event: KeyboardEvent, box: ColumnBox): void {
        if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        const rtl = this.root.direction() === 'rtl';
        switch (event.key) {
            case 'ArrowLeft':
            case 'ArrowRight': {
                event.preventDefault();
                const widen = (event.key === 'ArrowRight') !== rtl;
                this.setWidth(box, box.width + (widen ? RESIZE_STEP : -RESIZE_STEP));
                return;
            }
            case 'ArrowDown':
                event.preventDefault();
                this.focusFirstRow(box.index);
                return;
            case 'ArrowUp':
                event.preventDefault();
                return;
        }
    }

    private setWidth(box: ColumnBox, width: number): void {
        const next = Math.max(MIN_COLUMN, columnMinWidth(box.column), Math.round(width));
        this.widths.update((map) => new Map(map).set(box.column.id, next));
    }

    protected onResizerPointerDown(event: PointerEvent, box: ColumnBox): void {
        if (event.button !== 0 || this.resizing() !== null) return;
        event.preventDefault();
        event.stopPropagation();
        const target = event.currentTarget as HTMLElement;
        const rtl = this.root.direction() === 'rtl';
        const startX = event.clientX;
        const startWidth = this.naturalBoxes()[box.index]?.width ?? box.width;
        const hadOverride = this.widths().has(box.column.id);
        const previous = this.widths().get(box.column.id);
        target.setAttribute('data-p-gantt-resizer-pointer-focus', '');
        target.focus({ preventScroll: true });
        try {
            target.setPointerCapture(event.pointerId);
        } catch {
            // A synthetic pointer has nothing to capture.
        }
        this.resizing.set(box.column.id);
        const move = (next: PointerEvent): void => this.setWidth(box, startWidth + (rtl ? -1 : 1) * (next.clientX - startX));
        const key = (next: KeyboardEvent): void => {
            if (next.key !== 'Escape') return;
            next.preventDefault();
            end(true);
        };
        const up = (): void => end(false);
        const end = (cancel: boolean): void => {
            target.removeEventListener('pointermove', move);
            target.removeEventListener('pointerup', up);
            target.removeEventListener('pointercancel', up);
            document.removeEventListener('keydown', key, true);
            this.resizing.set(null);
            if (cancel) {
                this.widths.update((map) => {
                    const copy = new Map(map);
                    if (hadOverride && previous !== undefined) copy.set(box.column.id, previous);
                    else copy.delete(box.column.id);
                    return copy;
                });
            }
        };
        target.addEventListener('pointermove', move);
        target.addEventListener('pointerup', up);
        target.addEventListener('pointercancel', up);
        document.addEventListener('keydown', key, true);
    }

    protected onSplitterBlur(splitter: HTMLElement): void {
        splitter.removeAttribute('data-p-gantt-resizer-pointer-focus');
    }
}
