import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, Directive, TemplateRef, afterNextRender, booleanAttribute, computed, contentChild, effect, forwardRef, inject, input, model, numberAttribute, signal, untracked } from '@angular/core';
import { DataGridColumnGroups } from './core';
import { DATA_GRID_COLUMN_GROUP_CELL_CONTEXT, DATA_GRID_CONTEXT, type DataGridRootContext } from './datagrid-context';
import { DATA_GRID_GROUP_CELL_FIELDS } from './datagrid-column-drag';
import { DATA_GRID_GENERATED_HEADER } from './datagrid-structure-context';
import { DataGridSort, DataGridSortPriority } from './datagrid-features';
import { DataGridPartBase, DataGridTheadCell, DataGridTheadRow, DataGridTheadRowDirective, DataGridTheadTitle } from './datagrid-parts';
import { DataGridSortIconsUI } from './datagrid-ui';

/**
 * The header parts of column groups and of the pivot: the cell that covers several columns, and the rows the pivot generates.
 *
 * @module datagrid-header-parts
 */

// ---------------------------------------------------------------------------------------------------------------------------------------
// Column groups
// ---------------------------------------------------------------------------------------------------------------------------------------

/** The cells of one header row, in document order: a group cell starts where the ones before it end. @internal */
class HeaderRowGroups {
    readonly cells = signal<ReadonlyArray<DataGridColumnGroupCellDirective>>([]);
    /** Bumped after each render so the order of the cells is read once they are all in the document. */
    readonly version = signal(0);
}

const ROW_GROUPS = new WeakMap<object, HeaderRowGroups>();

function rowGroupsOf(row: object): HeaderRowGroups {
    let groups = ROW_GROUPS.get(row);
    if (!groups) {
        groups = new HeaderRowGroups();
        ROW_GROUPS.set(row, groups);
    }
    return groups;
}

/** The column groups of a grid: the plugin's when it is installed, else one made on demand. */
const GROUP_MODELS = new WeakMap<object, DataGridColumnGroups>();

function groupModelOf(grid: { engine: import('./core').DataGridEngine }): {
    register: DataGridColumnGroups['register'];
    segments: DataGridColumnGroups['segments'];
    isExpanded: DataGridColumnGroups['isExpanded'];
    setExpanded: DataGridColumnGroups['setExpanded'];
} {
    const plugin = grid.engine.use('columnVisibility');
    if (plugin) {
        return {
            isExpanded: (id) => plugin.isGroupExpanded(id),
            register: (def) => plugin.registerGroup(def),
            segments: () => plugin.getGroupSegments(),
            setExpanded: (id, expanded) => plugin.setGroupExpanded(id, expanded)
        };
    }
    let model = GROUP_MODELS.get(grid.engine);
    if (!model) {
        model = new DataGridColumnGroups(grid.engine);
        GROUP_MODELS.set(grid.engine, model);
    }
    const own = model;
    return { isExpanded: (id) => own.isExpanded(id), register: (def) => own.register(def), segments: () => own.segments(), setExpanded: (id, expanded) => own.setExpanded(id, expanded) };
}

let groupCounter = 0;

/** The shared code of `p-data-grid-column-group-cell` and `[pDataGridColumnGroupCell]`: a header cell over several columns. */
@Directive({
    selector: '[pDataGridColumnGroupCell]',
    standalone: true,
    exportAs: 'pDataGridColumnGroupCell',
    host: {
        role: 'columnheader',
        tabindex: '-1',
        '(focus)': 'onFocus()',
        '(blur)': 'onBlur()',
        '[attr.data-labelled]': 'labelled() ? "" : null',
        '[attr.data-collapsible]': 'collapsible() ? "" : null',
        '[attr.aria-colindex]': 'first()?.index ?? null',
        '[attr.aria-colspan]': 'first()?.colSpan ?? null',
        '[attr.data-placed]': 'first()?.placed ? "" : null',
        '[attr.data-frozen]': 'first()?.frozen || null',
        '[style]': 'style()'
    },
    providers: [{ provide: DATA_GRID_COLUMN_GROUP_CELL_CONTEXT, useExisting: forwardRef(() => DataGridColumnGroupCellDirective) }]
})
export class DataGridColumnGroupCellDirective extends DataGridPartBase {
    readonly partName = 'column-group-cell';
    /** The group cell that has the focus is the tab stop, as in the original. */
    protected onFocus(): void {
        this.host.nativeElement.setAttribute('tabindex', '0');
    }
    protected onBlur(): void {
        this.host.nativeElement.setAttribute('tabindex', '-1');
    }
    private readonly row = inject(DataGridTheadRowDirective, { optional: true });
    private readonly generated = inject(DATA_GRID_GENERATED_HEADER, { optional: true });
    readonly id = `group-${groupCounter++}`;
    readonly labelId = `p-data-grid-column-group-${groupCounter}`;

    /** How many columns the group covers. @group Props */
    readonly colSpan = input(1, { transform: numberAttribute });
    /** Shows a button that expands and collapses the group. @group Props */
    readonly collapsible = input(false, { transform: booleanAttribute });
    /** Whether a collapsible group is expanded. @group Props */
    readonly expanded = model(true);
    /** When a column under a collapsible group is shown. @group Props */
    readonly groupShow = input<'open' | 'closed' | undefined>(undefined);
    /** Field of the first column the group covers; the one after the groups before it when unset. @group Props */
    readonly startField = input<string | undefined>(undefined);

    /** Whether the cell has a label: it always does while it holds content. */
    protected readonly labelled = signal(true);
    /** The segments the group draws over the visible columns, as the host and the cells that continue it. */
    protected readonly segments = computed(() => {
        this.grid.columnsTick();
        this.grid.orderTick();
        this.grid.viewportTick();
        const engine = this.grid.engine;
        const start = this.start();
        const span = Math.max(1, this.colSpan());
        const order = engine.columns.documentOrder();
        const at = start === undefined ? -1 : order.indexOf(start);
        if (at < 0) return [];
        const covered = new Set(order.slice(at, at + span));
        const visible = engine.columns.visible();
        const layout = this.grid.gridLayout();
        const list: Array<{ fields: string[] }> = [];
        let run: string[] = [];
        // A run ends where the columns it covers end, and where the frozen zone ends: a frozen column splits its group.
        const frozenStart = new Set(engine.columns.frozenStart());
        const frozenEnd = new Set(engine.columns.frozenEnd());
        const zone = (field: string) => (frozenStart.has(field) ? 0 : frozenEnd.has(field) ? 2 : 1);
        for (const field of visible) {
            if (covered.has(field) && (run.length === 0 || zone(run[0] as string) === zone(field))) run.push(field);
            else {
                if (run.length > 0) {
                    list.push({ fields: run });
                    run = [];
                }
                if (covered.has(field)) run.push(field);
            }
        }
        if (run.length > 0) list.push({ fields: run });
        return list.map(({ fields }) => this.describe(fields, layout));
    });
    protected readonly first = computed(() => this.segments()[0] ?? null);
    /** The visible columns the group spans, as `DATA_GRID_COLUMN_GROUP_CELL_CONTEXT` says. */
    readonly fields = computed<readonly string[]>(() => this.first()?.fields ?? []);

    /** The field the group starts at: its own, or where the groups before it in the row end. */
    protected readonly start = computed<string | undefined>(() => {
        const own = this.startField();
        if (own !== undefined) return own;
        if (!this.row) return undefined;
        const groups = rowGroupsOf(this.row);
        groups.version();
        const ordered = [...groups.cells()].sort((a, b) => (a.host.nativeElement.compareDocumentPosition(b.host.nativeElement) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
        let before = 0;
        for (const cell of ordered) {
            if (cell === this) break;
            before += Math.max(1, cell.colSpan());
        }
        return this.grid.engine.columns.documentOrder()[before];
    });

    private describe(fields: string[], layout: ReturnType<DataGridRootContext['gridLayout']>) {
        const first = layout.columns.get(fields[0] as string);
        const placed = fields.filter((field) => layout.rendered.includes(field));
        const frozen = first?.side || false;
        const name = (field: string) => layout.vars[`--px-data-grid-col-${field.replace(/[^a-zA-Z0-9_-]/g, (c) => `_${c.charCodeAt(0).toString(16)}_`)}`];
        return {
            colSpan: fields.length,
            fields,
            frozen,
            inset: first?.inset ?? 0,
            index: first?.index ?? 1,
            line: placed.length > 0 ? name(placed[0] as string) : undefined,
            placed: placed.length > 0,
            span: placed.length
        };
    }

    protected readonly style = computed(() => {
        const first = this.first();
        const style: Record<string, string> = {};
        if (first?.placed && first.line) {
            style['grid-column'] = `${first.line} / span ${first.span}`;
            if (first.frozen === 'start') style['inset-inline-start'] = `${first.inset}px`;
            else if (first.frozen === 'end') style['inset-inline-end'] = `${first.inset}px`;
        }
        return style;
    });

    /** The width of the frozen columns at the start and at the end: a label that scrolls stays clear of them. */
    protected readonly labelInset = computed(() => this.insetOf(this.first()));

    /** The inset of the label of a segment: none for a frozen segment, else the room the frozen columns take on both sides. */
    private insetOf(segment: { frozen: boolean | 'start' | 'end' } | null): string | null {
        if (!segment || segment.frozen) return null;
        const layout = this.grid.gridLayout();
        const columns = this.grid.engine.columns;
        const width = (fields: readonly string[]) => fields.reduce((sum, field) => sum + (layout.columns.get(field)?.width ?? 0), 0);
        const start = width(columns.frozenStart());
        const end = width(columns.frozenEnd());
        return start === 0 && end === 0 ? null : `${start}px ${end}px`;
    }

    protected toggle(): void {
        const next = !this.expanded();
        this.expanded.set(next);
    }

    constructor() {
        super();
        DATA_GRID_GROUP_CELL_FIELDS.set(this.host.nativeElement, () => this.fields());
        if (this.row && !this.generated) {
            const groups = rowGroupsOf(this.row);
            groups.cells.update((list) => [...list, this]);
            inject(DestroyRef).onDestroy(() => groups.cells.update((list) => list.filter((cell) => cell !== this)));
            // The cells are all in the document after the first render: the order they start at is read then.
            afterNextRender(() => groups.version.update((n) => n + 1));
        }
        // The group is registered with the column model so a collapsed group hides the columns it takes away.
        effect((onCleanup) => {
            const start = this.start();
            if (start === undefined || !this.collapsible()) return;
            const model = groupModelOf(this.grid);
            const stop = untracked(() => model.register({ collapsible: true, colSpan: this.colSpan(), expanded: this.expanded(), groupShow: this.groupShow(), id: this.id, startField: start }));
            onCleanup(stop);
        });
        effect(() => {
            if (!this.collapsible()) return;
            const model = groupModelOf(this.grid);
            const expanded = this.expanded();
            untracked(() => model.setExpanded(this.id, expanded));
        });
        // The segments after the first are plain elements next to the cell: a frozen column or a reorder splits a group.
        const extra = new Map<number, HTMLElement>();
        effect(() => {
            const segments = this.segments();
            const label = this.host.nativeElement.querySelector<HTMLElement>('[data-part="column-group-label"]')?.textContent ?? '';
            untracked(() => this.drawContinued(extra, segments.slice(1), label));
        });
        inject(DestroyRef).onDestroy(() => {
            for (const element of extra.values()) element.remove();
            extra.clear();
        });
    }

    private drawContinued(extra: Map<number, HTMLElement>, segments: ReadonlyArray<ReturnType<DataGridColumnGroupCellDirective['describe']>>, label: string): void {
        const host = this.host.nativeElement;
        let anchor: HTMLElement = host;
        segments.forEach((segment, i) => {
            let element = extra.get(i);
            if (!element) {
                element = host.ownerDocument.createElement('div');
                element.setAttribute('role', 'columnheader');
                element.setAttribute('data-scope', 'datagrid');
                element.setAttribute('data-part', 'column-group-cell');
                element.setAttribute('tabindex', '-1');
                element.setAttribute('data-continued', '');
                element.setAttribute('data-labelled', '');
                const text = host.ownerDocument.createElement('span');
                text.setAttribute('data-scope', 'datagrid');
                text.setAttribute('data-part', 'column-group-label');
                element.appendChild(text);
                extra.set(i, element);
            }
            element.className = this.grid.partClassOf('column-group-cell');
            element.setAttribute('aria-colindex', String(segment.index));
            element.setAttribute('aria-colspan', String(segment.colSpan));
            if (segment.placed) element.setAttribute('data-placed', '');
            else element.removeAttribute('data-placed');
            if (segment.frozen) element.setAttribute('data-frozen', String(segment.frozen));
            else element.removeAttribute('data-frozen');
            element.style.cssText = segment.placed && segment.line ? `grid-column: ${segment.line} / span ${segment.span};` : '';
            const text = element.firstElementChild as HTMLElement;
            text.className = this.grid.partClassOf('column-group-label');
            text.textContent = label;
            text.style.insetInline = this.insetOf(segment) ?? '';
            if (anchor.nextElementSibling !== element) anchor.after(element);
            anchor = element;
        });
        for (const [i, element] of [...extra]) {
            if (i < segments.length) continue;
            element.remove();
            extra.delete(i);
        }
    }
}

/** A header cell that covers several columns. Put it in a header row above the row of the column cells. @group Components */
@Component({
    selector: 'p-data-grid-column-group-cell',
    standalone: true,
    exportAs: 'pDataGridColumnGroupCell',
    template: `<span data-scope="datagrid" data-part="column-group-label" [class]="grid.partClassOf('column-group-label')" [attr.id]="labelId" [style.inset-inline]="labelInset()"><ng-content /></span>
        @if (collapsible()) {
            <button type="button" data-scope="datagrid" data-part="column-group-toggle" tabindex="-1" [class]="grid.partClassOf('column-group-toggle')" [attr.aria-expanded]="expanded()" [attr.aria-labelledby]="labelId" (click)="toggle()"></button>
        }`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [
        { provide: DataGridColumnGroupCellDirective, useExisting: forwardRef(() => DataGridColumnGroupCell) },
        { provide: DATA_GRID_COLUMN_GROUP_CELL_CONTEXT, useExisting: forwardRef(() => DataGridColumnGroupCell) }
    ]
})
export class DataGridColumnGroupCell extends DataGridColumnGroupCellDirective {}

// ---------------------------------------------------------------------------------------------------------------------------------------
// Pivot header
// ---------------------------------------------------------------------------------------------------------------------------------------

/** What the template of a generated header cell reads. */
export interface DataGridPivotHeaderCellViewContext {
    $implicit: { column: unknown; title: string };
    column: unknown;
    title: string;
}

/**
 * The content of a generated header cell in place of its sort button: `<ng-template pDataGridPivotHeaderCellDef let-column="column" let-title="title">`.
 *
 * @group Directives
 */
@Directive({ selector: '[pDataGridPivotHeaderCellDef]', standalone: true })
export class DataGridPivotHeaderCellDef {
    readonly template = inject<TemplateRef<DataGridPivotHeaderCellViewContext>>(TemplateRef);

    static ngTemplateContextGuard(_directive: DataGridPivotHeaderCellDef, _context: unknown): _context is DataGridPivotHeaderCellViewContext {
        return true;
    }
}

/** The shared code of `p-data-grid-pivot-header` and `[pDataGridPivotHeader]`. */
@Directive({ selector: '[pDataGridPivotHeader]', standalone: true, exportAs: 'pDataGridPivotHeader' })
export class DataGridPivotHeaderDirective extends DataGridPartBase {
    readonly partName = 'pivot-header';
    /** Whether the generated columns can be resized by a handle. @group Props */
    readonly resizable = input<boolean | undefined>(undefined);

    protected readonly active = computed(() => {
        this.grid.columnsTick();
        this.grid.orderTick();
        return this.grid.engine.use('pivot')?.isActive() === true;
    });
    protected readonly layout = computed(() => {
        this.grid.columnsTick();
        this.grid.orderTick();
        this.grid.dataTick();
        return this.active() ? (this.grid.engine.use('pivot')?.layout() ?? { columns: [], headerRows: [] }) : { columns: [], headerRows: [] };
    });
    protected readonly def = contentChild(DataGridPivotHeaderCellDef);
    /** The rows of group cells: the last level of the pivot columns is the title of the column header cells, not a row of its own. */
    protected readonly groupRows = computed(() => this.layout().headerRows.slice(0, -1));
}

/**
 * The header of a pivot: the rows the pivot generates, a cell for each value of the pivot columns over the columns it covers, and a header
 * cell for each generated column. Put it in the header after the declared row.
 *
 * @group Components
 */
@Component({
    selector: 'p-data-grid-pivot-header',
    standalone: true,
    exportAs: 'pDataGridPivotHeader',
    imports: [NgTemplateOutlet, DataGridTheadRow, DataGridTheadCell, DataGridTheadTitle, DataGridColumnGroupCell, DataGridSort, DataGridSortPriority, DataGridSortIconsUI],
    viewProviders: [{ provide: DATA_GRID_GENERATED_HEADER, useValue: true }],
    template: `
        @if (active()) {
            @for (row of groupRows(); track $index) {
                <p-data-grid-thead-row>
                    @for (cell of row; track $index) {
                        <p-data-grid-column-group-cell [startField]="cell.start" [colSpan]="cell.colSpan" [attr.data-pivot-kind]="cell.kind">{{ cell.title }}</p-data-grid-column-group-cell>
                    }
                </p-data-grid-thead-row>
            }
            <p-data-grid-thead-row>
                @for (column of layout().columns; track column.field) {
                    <p-data-grid-thead-cell [field]="column.field" [attr.data-pivot-kind]="column.kind" [attr.aria-label]="column.kind === 'group' ? null : column.headerPath.join(', ')">
                        @if (def(); as def) {
                            <ng-container *ngTemplateOutlet="def.template; context: { $implicit: { column: column, title: column.title }, column: column, title: column.title }" />
                        } @else {
                            <p-data-grid-sort>
                                <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                <p-data-grid-sort-icons-ui />
                                <p-data-grid-sort-priority />
                            </p-data-grid-sort>
                        }
                    </p-data-grid-thead-cell>
                }
            </p-data-grid-thead-row>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridPivotHeaderDirective, useExisting: forwardRef(() => DataGridPivotHeader) }]
})
export class DataGridPivotHeader extends DataGridPivotHeaderDirective {
    protected readonly context = inject(DATA_GRID_CONTEXT);
}

/** The column group and pivot header parts as tags. */
export const DataGridHeaderParts = [DataGridColumnGroupCell, DataGridPivotHeader, DataGridPivotHeaderCellDef] as const;

/** The column group and pivot header parts as attribute directives. */
export const DataGridHeaderPrimitive = [DataGridColumnGroupCellDirective, DataGridPivotHeaderDirective, DataGridPivotHeaderCellDef] as const;
