import { NgTemplateOutlet } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    ComponentRef,
    DestroyRef,
    Directive,
    EmbeddedViewRef,
    TemplateRef,
    ViewContainerRef,
    ViewRef,
    afterNextRender,
    computed,
    contentChild,
    effect,
    forwardRef,
    inject,
    input,
    signal,
    untracked,
    viewChild,
    type ElementRef
} from '@angular/core';
import { countText, fillText, type DataGridRowToggleTarget } from './core';
import { DATA_GRID_CONTEXT, DATA_GRID_ROW_CONTEXT, type DataGridRootContext } from './datagrid-context';
import {
    DATA_GRID_DRIVEN_CELLS,
    DATA_GRID_GROUP_ROW_CONTEXT,
    DATA_GRID_ROW_TOGGLE_CONTEXT,
    type DataGridDrivenCells,
    type DataGridDetailViewContext,
    type DataGridGroupViewContext,
    type DataGridRowToggleContextValue,
    type DataGridRowToggleViewContext
} from './datagrid-structure-context';
import { DATA_GRID_KIND_RENDERERS, DataGridCell, DataGridPartBase, type DataGridRowEntry } from './datagrid-parts';

/**
 * The parts of the group, tree and detail rows: group rows and footers, the row toggle with its indicators, detail rows, row numbers and the
 * templates that replace them.
 *
 * @module datagrid-structure-parts
 */

// ---------------------------------------------------------------------------------------------------------------------------------------
// Templates (the *Def directives)
// ---------------------------------------------------------------------------------------------------------------------------------------

/** The templates the body and the toggles of one grid read. @internal */
export class DataGridStructureRegistry {
    readonly groupRows = signal<ReadonlyArray<DataGridGroupRowDef>>([]);
    readonly groupFooters = signal<ReadonlyArray<DataGridGroupFooterDef>>([]);
    readonly detailRows = signal<ReadonlyArray<DataGridDetailRowDef>>([]);

    /** The template for a group: the one whose `field` names the group field, else the one with no `field`. */
    groupRowFor(field: string | undefined): DataGridGroupRowDef | null {
        return pickByField(this.groupRows(), field);
    }

    groupFooterFor(field: string | undefined): DataGridGroupFooterDef | null {
        return pickByField(this.groupFooters(), field);
    }
}

function pickByField<T extends { fields(): readonly string[] }>(defs: ReadonlyArray<T>, field: string | undefined): T | null {
    let fallback: T | null = null;
    for (const def of defs) {
        const fields = def.fields();
        if (fields.length === 0) fallback ??= def;
        else if (field !== undefined && fields.includes(field)) return def;
    }
    return fallback;
}

const REGISTRIES = new WeakMap<object, DataGridStructureRegistry>();

/** The structure registry of a grid. @internal */
export function dataGridStructureRegistry(grid: object): DataGridStructureRegistry {
    let registry = REGISTRIES.get(grid);
    if (!registry) {
        registry = new DataGridStructureRegistry();
        REGISTRIES.set(grid, registry);
    }
    return registry;
}

function fieldsOf(value: string | readonly string[] | undefined): readonly string[] {
    return value === undefined || value === '' ? [] : typeof value === 'string' ? [value] : value;
}

/**
 * The template of every group row: `<ng-template pDataGridGroupRowDef let-group="group" let-count="count">`. Put a `p-data-grid-group-row` in it. With a
 * `field`, the template draws the groups of that field only.
 *
 * @group Directives
 */
@Directive({ selector: '[pDataGridGroupRowDef]', standalone: true })
export class DataGridGroupRowDef<T = any> {
    readonly template = inject<TemplateRef<DataGridGroupViewContext>>(TemplateRef);
    /** The field or fields the template draws the groups of; every group when empty. @group Props */
    readonly field = input<string | readonly string[] | undefined>(undefined);
    /** The rows, given only to type the group. @group Props */
    readonly pDataGridGroupRowDefOf = input<readonly T[] | null | undefined>(undefined);
    readonly fields = computed(() => fieldsOf(this.field()));

    constructor() {
        const registry = dataGridStructureRegistry(inject(DATA_GRID_CONTEXT));
        registry.groupRows.update((list) => [...list, this]);
        inject(DestroyRef).onDestroy(() => registry.groupRows.update((list) => list.filter((def) => def !== this)));
    }

    static ngTemplateContextGuard(_directive: DataGridGroupRowDef, _context: unknown): _context is DataGridGroupViewContext {
        return true;
    }
}

/**
 * The template of every group footer: `<ng-template pDataGridGroupFooterDef let-group="group">`. Declaring it turns the footers on.
 *
 * @group Directives
 */
@Directive({ selector: '[pDataGridGroupFooterDef]', standalone: true })
export class DataGridGroupFooterDef<T = any> {
    readonly template = inject<TemplateRef<DataGridGroupViewContext>>(TemplateRef);
    /** The field or fields the template draws the footers of; every group when empty. @group Props */
    readonly field = input<string | readonly string[] | undefined>(undefined);
    /** The rows, given only to type the group. @group Props */
    readonly pDataGridGroupFooterDefOf = input<readonly T[] | null | undefined>(undefined);
    readonly fields = computed(() => fieldsOf(this.field()));

    constructor() {
        const grid = inject(DATA_GRID_CONTEXT);
        const registry = dataGridStructureRegistry(grid);
        registry.groupFooters.update((list) => [...list, this]);
        // Declaring the template turns the footers on. The engine is read in an effect: it exists once the inputs of the root are bound.
        effect(() => untracked(() => grid.engine.use('group')?.configure({ footers: true })));
        inject(DestroyRef).onDestroy(() => registry.groupFooters.update((list) => list.filter((def) => def !== this)));
    }

    static ngTemplateContextGuard(_directive: DataGridGroupFooterDef, _context: unknown): _context is DataGridGroupViewContext {
        return true;
    }
}

/**
 * The content of the detail row of an open row: `<ng-template pDataGridDetailRowDef let-item>`. The grid draws the row and its cell, the template fills it.
 *
 * @group Directives
 */
@Directive({ selector: '[pDataGridDetailRowDef]', standalone: true })
export class DataGridDetailRowDef<T = any> {
    readonly template = inject<TemplateRef<DataGridDetailViewContext<T>>>(TemplateRef);
    /** The rows, given only to type the item. @group Props */
    readonly pDataGridDetailRowDefOf = input<readonly T[] | null | undefined>(undefined);

    constructor() {
        const registry = dataGridStructureRegistry(inject(DATA_GRID_CONTEXT));
        registry.detailRows.update((list) => [...list, this]);
        inject(DestroyRef).onDestroy(() => registry.detailRows.update((list) => list.filter((def) => def !== this)));
    }

    static ngTemplateContextGuard<T>(_directive: DataGridDetailRowDef<T>, _context: unknown): _context is DataGridDetailViewContext<T> {
        return true;
    }
}

/**
 * The content of a row toggle in place of its indicators: `<ng-template pDataGridRowToggleDef let-expanded="expanded">`.
 *
 * @group Directives
 */
@Directive({ selector: '[pDataGridRowToggleDef]', standalone: true })
export class DataGridRowToggleDef {
    readonly template = inject<TemplateRef<DataGridRowToggleViewContext>>(TemplateRef);

    static ngTemplateContextGuard(_directive: DataGridRowToggleDef, _context: unknown): _context is DataGridRowToggleViewContext {
        return true;
    }
}

// ---------------------------------------------------------------------------------------------------------------------------------------
// Row toggle
// ---------------------------------------------------------------------------------------------------------------------------------------

/** The shared code of `p-data-grid-row-toggle` and `[pDataGridRowToggle]`. */
@Directive({
    selector: '[pDataGridRowToggle]',
    standalone: true,
    exportAs: 'pDataGridRowToggle',
    providers: [{ provide: DATA_GRID_ROW_TOGGLE_CONTEXT, useFactory: () => inject(DataGridRowToggleDirective) }],
    host: {
        '[attr.data-expanded]': 'expanded() === true ? "" : null',
        '[attr.data-expandable]': 'expanded() === null ? null : ""',
        '[style.margin-inline-start]': 'indent()'
    }
})
export class DataGridRowToggleDirective extends DataGridPartBase implements DataGridRowToggleContextValue {
    readonly partName = 'row-toggle';
    protected readonly row = inject(DATA_GRID_ROW_CONTEXT);
    protected readonly groupRow = inject(DATA_GRID_GROUP_ROW_CONTEXT, { optional: true });

    /** What the toggle opens: `detail` for the panel of the row; empty for the node of the row, or its panel when the row is no node. @group Props */
    readonly target = input<DataGridRowToggleTarget | undefined>(undefined);

    /** What opens or closes the row now: a group, a tree node, a detail panel, or nothing. */
    protected readonly owner = computed<'group' | 'tree' | 'detail' | null>(() => {
        this.grid.orderTick();
        this.grid.dataTick();
        const engine = this.grid.engine;
        const index = this.row.index();
        const kind = engine.getRowKind(index);
        if (kind === 'group') return 'group';
        if (kind !== 'data') return null;
        const target = this.target();
        if (target === 'detail') return engine.hasPlugin('detail') ? 'detail' : null;
        const tree = engine.use('tree');
        if (target === 'node' || tree) {
            const node = tree?.describe(index);
            if (node && node.childCount + (node.lazy ? 1 : 0) > 0) return 'tree';
            if (target === 'node') return null;
        }
        return engine.hasPlugin('detail') ? 'detail' : null;
    });

    /** Whether the row is open; null while it cannot open. */
    readonly expanded = computed<boolean | null>(() => {
        this.grid.orderTick();
        this.grid.dataTick();
        const owner = this.owner();
        if (owner === null) return null;
        const engine = this.grid.engine;
        if (owner === 'detail') return engine.detailOpen(this.row.key());
        const open = engine.getRowStructure(this.row.index())?.expanded;
        return open === undefined ? null : open;
    });

    /** The depth of the row, 0 for the first level. */
    readonly level = computed(() => {
        this.grid.orderTick();
        const structure = this.grid.engine.getRowStructure(this.row.index());
        return this.owner() === 'detail' || !structure ? 0 : Math.max(0, structure.level - 1);
    });

    protected readonly indent = computed(() => (this.level() > 0 ? `calc(var(--p-data-grid-tree-indent, 20px) * ${this.level()})` : null));

    protected readonly label = computed(() => {
        const text = this.grid.engine.localeText();
        const open = this.expanded() === true;
        if (this.owner() === 'group') return fillText(open ? text.collapseGroup : text.expandGroup, { value: this.groupRow?.valueText() ?? '' });
        return open ? text.collapseRow : text.expandRow;
    });

    toggle(event?: Event): void {
        const owner = this.owner();
        if (owner === null) return;
        this.grid.engine.toggleRow(this.row.index(), owner === 'detail' ? 'detail' : this.target(), true);
        // The press makes the cell of the toggle the tab stop of the grid, though the focus stays on the button (as in the original).
        const field = (event?.target as HTMLElement | null)?.closest?.('[data-field]')?.getAttribute('data-field');
        if (field) this.grid.engine.focusCell(this.row.key(), field);
        event?.stopPropagation?.();
    }
}

/** The open and close button of a group, a tree node or a detail panel. Project `p-data-grid-row-toggle-indicator` in it. @group Components */
@Component({
    selector: 'p-data-grid-row-toggle',
    standalone: true,
    exportAs: 'pDataGridRowToggle',
    imports: [NgTemplateOutlet],
    template: `<button
        type="button"
        tabindex="-1"
        data-scope="datagrid"
        data-part="row-toggle-button"
        [class]="grid.partClassOf('row-toggle-button')"
        [attr.aria-expanded]="expanded() === null ? null : expanded()"
        [attr.aria-label]="label()"
        (click)="toggle($event)"
    >
        @if (def(); as def) {
            <ng-container *ngTemplateOutlet="def.template; context: defContext()" />
        } @else {
            <ng-content />
        }
    </button>`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [
        { provide: DataGridRowToggleDirective, useExisting: forwardRef(() => DataGridRowToggle) },
        { provide: DATA_GRID_ROW_TOGGLE_CONTEXT, useExisting: forwardRef(() => DataGridRowToggle) }
    ]
})
export class DataGridRowToggle extends DataGridRowToggleDirective {
    protected readonly def = contentChild(DataGridRowToggleDef);
    protected readonly defContext = computed<DataGridRowToggleViewContext>(() => ({ $implicit: this, expanded: this.expanded(), level: this.level(), toggle: (event?: Event) => this.toggle(event) }));
}

/** The shared code of `p-data-grid-row-toggle-indicator` and `[pDataGridRowToggleIndicator]`. */
@Directive({
    selector: '[pDataGridRowToggleIndicator]',
    standalone: true,
    exportAs: 'pDataGridRowToggleIndicator',
    host: { 'aria-hidden': 'true', '[attr.data-match]': 'match()', '[attr.hidden]': 'shown() ? null : ""' }
})
export class DataGridRowToggleIndicatorDirective extends DataGridPartBase {
    readonly partName = 'row-toggle-indicator';
    private readonly toggle = inject(DATA_GRID_ROW_TOGGLE_CONTEXT);
    /** The state the content shows for: `expanded`, `collapsed` or `always`. @group Props */
    readonly match = input<'expanded' | 'collapsed' | 'always'>('always');
    protected readonly shown = computed(() => {
        const match = this.match();
        const expanded = this.toggle.expanded();
        return match === 'expanded' ? expanded === true : match === 'collapsed' ? expanded === false : true;
    });
}

/** Shows its content while the row is in the state of `match`. Put it inside `p-data-grid-row-toggle`. @group Components */
@Component({
    selector: 'p-data-grid-row-toggle-indicator',
    standalone: true,
    exportAs: 'pDataGridRowToggleIndicator',
    template: `<ng-content />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridRowToggleIndicatorDirective, useExisting: forwardRef(() => DataGridRowToggleIndicator) }]
})
export class DataGridRowToggleIndicator extends DataGridRowToggleIndicatorDirective {}

// ---------------------------------------------------------------------------------------------------------------------------------------
// Row number
// ---------------------------------------------------------------------------------------------------------------------------------------

/** The shared code of `p-data-grid-row-number` and `[pDataGridRowNumber]`. */
@Directive({ selector: '[pDataGridRowNumber]', standalone: true, exportAs: 'pDataGridRowNumber' })
export class DataGridRowNumberDirective extends DataGridPartBase {
    readonly partName = 'row-number';
    private readonly row = inject(DATA_GRID_ROW_CONTEXT);
    /** The place of the row in the view, from 1, across pages. Null for a row that is no data row. */
    readonly position = computed(() => {
        this.grid.orderTick();
        this.grid.dataTick();
        this.grid.paginationTick();
        return this.grid.engine.getRowPosition(this.row.index());
    });
}

/** The number of the row in the view, counted across pages. Put it in a cell. @group Components */
@Component({
    selector: 'p-data-grid-row-number',
    standalone: true,
    exportAs: 'pDataGridRowNumber',
    template: `{{ position() }}`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridRowNumberDirective, useExisting: forwardRef(() => DataGridRowNumber) }]
})
export class DataGridRowNumber extends DataGridRowNumberDirective {}

// ---------------------------------------------------------------------------------------------------------------------------------------
// Group rows and footers
// ---------------------------------------------------------------------------------------------------------------------------------------

/** The shared code of the group row and the group footer: the label cell over the first columns and one cell per column for the aggregates. */
@Directive({
    standalone: true,
    host: {
        role: 'row',
        '[attr.aria-rowindex]': 'ariaRowIndex()',
        '[attr.data-index]': 'row.index()',
        '[attr.data-key]': 'row.key()',
        '[attr.aria-level]': 'group.structure()?.level ?? null',
        '[attr.aria-setsize]': 'group.structure()?.setSize ?? null',
        '[attr.aria-posinset]': 'group.structure()?.posInSet ?? null',
        '[style.--px-data-grid-row-tracks]': 'tracks()',
        '[style.grid-template-columns]': 'tracks()'
    }
})
export abstract class DataGridGroupRowBase extends DataGridPartBase implements DataGridDrivenCells {
    protected readonly row = inject(DATA_GRID_ROW_CONTEXT);
    protected readonly group = inject(DATA_GRID_GROUP_ROW_CONTEXT);

    protected readonly tracks = computed(() => this.grid.gridLayout().template);
    protected readonly ariaRowIndex = computed(() => {
        this.grid.viewportTick();
        return this.grid.engine.options.headerRows + this.row.position();
    });
    /** The columns drawn now. */
    protected readonly fields = computed(() => this.grid.gridLayout().rendered);
    /** The visible columns the label cell covers: the first one and the ones after it up to the first with an aggregate. */
    protected readonly covered = computed<ReadonlyArray<string>>(() => {
        this.grid.columnsTick();
        this.grid.orderTick();
        const engine = this.grid.engine;
        const visible = engine.columns.visible();
        if (visible.length === 0) return [];
        const pivot = engine.use('pivot')?.isActive() === true;
        const aggregated = new Set(pivot ? [] : (engine.use('group')?.aggregatedFields() ?? []));
        let end = 1;
        if (!pivot) while (end < visible.length && !aggregated.has(visible[end] as string)) end++;
        return visible.slice(0, end);
    });
    protected readonly firstField = computed(() => this.covered()[0] ?? '');
    protected readonly span = computed(() => this.covered().length);
    protected readonly info = computed(() => this.grid.gridLayout().columns.get(this.firstField()));
    protected readonly labelWidth = computed(() => {
        const columns = this.grid.gridLayout().columns;
        let width = 0;
        for (const field of this.covered()) width += columns.get(field)?.width ?? 0;
        return `var(--px-data-grid-group-label-width, ${width}px)`;
    });
    protected readonly tabStop = computed(() => {
        const stop = this.grid.tabStop();
        return stop !== null && stop.row === this.row.index() && (stop.field === '' || this.covered().includes(stop.field) || !this.fields().includes(stop.field));
    });
    /** Whether the template of the row gave content for the label: without it the row draws its default label. */
    protected readonly custom = signal(false);

    skips(field: string): boolean {
        return this.covered().includes(field);
    }
}

/** The shared code of `p-data-grid-group-row` and `[pDataGridGroupRow]`. */
@Directive({
    selector: '[pDataGridGroupRow]',
    standalone: true,
    exportAs: 'pDataGridGroupRow',
    host: {
        '[attr.aria-expanded]': 'group.structure()?.expanded === null || group.structure()?.expanded === undefined ? null : group.expanded()',
        '[attr.aria-label]': 'label()',
        '[attr.data-hover]': 'hovered() ? "" : null'
    }
})
export class DataGridGroupRowDirective extends DataGridGroupRowBase {
    readonly partName = 'group-row';
    /** The group row under the pointer: the stylesheet colours it with or without `rowHover`, as the original does. */
    protected readonly hovered = computed(() => !this.grid.scrolling() && this.grid.hoverIndex() === this.row.index());
    protected readonly label = computed(() => {
        const text = this.grid.engine.localeText();
        return countText(text.groupName, this.group.count(), this.grid.engine.getLocale(), { value: this.group.valueText() });
    });
}

/** The default content of a group row: a toggle, the value and the number of rows. */
const GROUP_ROW_TEMPLATE = `
    <div
        role="gridcell"
        data-scope="datagrid"
        data-part="group-cell"
        aria-colindex="1"
        [class]="grid.partClassOf('group-cell')"
        [attr.aria-colspan]="span() > 1 ? span() : null"
        [attr.data-field]="firstField()"
        [attr.data-frozen]="info()?.side || null"
        [attr.data-frozen-seam]="info()?.seam ? '' : null"
        [attr.tabindex]="tabStop() ? 0 : null"
        [style.width]="labelWidth()"
    >
        <span data-scope="datagrid" data-part="group-label" [class]="grid.partClassOf('group-label')" #label><ng-content />@if (!custom()) {{{ defaultText() }}}</span>
    </div>
    @for (field of fields(); track field) {
        <p-data-grid-cell [field]="field" />
    }
`;

/**
 * A group row. Put it in the `pDataGridGroupRowDef` template; its content replaces the default label, the aggregate cells stay.
 *
 * @group Components
 */
@Component({
    selector: 'p-data-grid-group-row',
    standalone: true,
    exportAs: 'pDataGridGroupRow',
    imports: [DataGridCell],
    template: GROUP_ROW_TEMPLATE,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [
        { provide: DataGridGroupRowDirective, useExisting: forwardRef(() => DataGridGroupRow) },
        { provide: DATA_GRID_DRIVEN_CELLS, useExisting: forwardRef(() => DataGridGroupRow) }
    ]
})
export class DataGridGroupRow extends DataGridGroupRowDirective {
    protected readonly defaultText = computed(() => `${this.group.valueText()} ${this.group.countText()}`);
    private readonly labelElement = viewChild<ElementRef<HTMLElement>>('label');

    constructor() {
        super();
        afterNextRender(() => this.custom.set(hasLabelContent(this.labelElement())));
    }
}

/** The shared code of `p-data-grid-group-footer` and `[pDataGridGroupFooter]`. */
@Directive({ selector: '[pDataGridGroupFooter]', standalone: true, exportAs: 'pDataGridGroupFooter' })
export class DataGridGroupFooterDirective extends DataGridGroupRowBase {
    readonly partName = 'group-footer';
}

/**
 * A group footer. Put it in the `pDataGridGroupFooterDef` template; its content replaces the label of the first cell.
 *
 * @group Components
 */
@Component({
    selector: 'p-data-grid-group-footer',
    standalone: true,
    exportAs: 'pDataGridGroupFooter',
    imports: [DataGridCell],
    template: GROUP_ROW_TEMPLATE,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [
        { provide: DataGridGroupFooterDirective, useExisting: forwardRef(() => DataGridGroupFooter) },
        { provide: DATA_GRID_DRIVEN_CELLS, useExisting: forwardRef(() => DataGridGroupFooter) }
    ]
})
export class DataGridGroupFooter extends DataGridGroupFooterDirective {
    protected readonly defaultText = computed(() => this.group.valueText());
    private readonly labelElement = viewChild<ElementRef<HTMLElement>>('label');

    constructor() {
        super();
        afterNextRender(() => this.custom.set(hasLabelContent(this.labelElement())));
    }
}

/** Whether the projected content of a label has an element or a text that is not blank. */
function hasLabelContent(label: ElementRef<HTMLElement> | undefined): boolean {
    if (!label) return false;
    const node = label.nativeElement;
    return Array.from(node.childNodes).some((child) => child.nodeType === 1 || (child.nodeType === 3 && (child.textContent ?? '').trim() !== ''));
}

// ---------------------------------------------------------------------------------------------------------------------------------------
// Detail rows
// ---------------------------------------------------------------------------------------------------------------------------------------

/** The shared code of `p-data-grid-detail-row` and `[pDataGridDetailRow]`. */
@Directive({
    selector: '[pDataGridDetailRow]',
    standalone: true,
    exportAs: 'pDataGridDetailRow',
    host: {
        role: 'row',
        '[attr.aria-rowindex]': 'ariaRowIndex()',
        '[attr.data-index]': 'row.index()',
        '[attr.data-key]': 'row.key()',
        '[attr.aria-level]': 'structure()?.level ?? null',
        '[attr.aria-setsize]': 'structure()?.setSize ?? null',
        '[attr.aria-posinset]': 'structure()?.posInSet ?? null',
        '[style.width.px]': 'grid.gridLayout().tableWidth',
        '[style.--px-data-grid-row-tracks]': 'tracks()',
        '[style.grid-template-columns]': 'tracks()'
    }
})
export class DataGridDetailRowDirective extends DataGridPartBase {
    readonly partName = 'detail-row';
    protected readonly row = inject(DATA_GRID_ROW_CONTEXT);
    protected readonly tracks = computed(() => this.grid.gridLayout().template);
    protected readonly ariaRowIndex = computed(() => {
        this.grid.viewportTick();
        return this.grid.engine.options.headerRows + this.row.position();
    });
    protected readonly structure = computed(() => {
        this.grid.orderTick();
        return this.grid.engine.getRowStructure(this.row.index());
    });
    protected readonly columns = computed(() => {
        this.grid.columnsTick();
        return this.grid.engine.columns.visible();
    });
    protected readonly span = computed(() => this.columns().length);
    protected readonly firstField = computed(() => this.columns()[0] ?? '');
    protected readonly tabStop = computed(() => {
        const stop = this.grid.tabStop();
        return stop !== null && stop.row === this.row.index();
    });
    /** The template of `pDataGridDetailRowDef` and what it reads. @internal */
    readonly template = signal<TemplateRef<any> | null>(null);
    readonly context = signal<unknown>(null);

    constructor() {
        super();
        afterNextRender(() => this.grid.observeRow(this.host.nativeElement, () => this.row.index()));
    }
}

/** The detail row of an open row: one cell over every column that holds the content of `pDataGridDetailRowDef`. @group Components */
@Component({
    selector: 'p-data-grid-detail-row',
    standalone: true,
    exportAs: 'pDataGridDetailRow',
    imports: [NgTemplateOutlet],
    template: `
        <div role="gridcell" data-scope="datagrid" data-part="detail-cell" [class]="grid.partClassOf('detail-cell')" [attr.aria-colspan]="span()" [attr.data-field]="firstField()" [attr.tabindex]="tabStop() ? 0 : null">
            @if (template(); as tpl) {
                <ng-container *ngTemplateOutlet="tpl; context: $any(context())" />
            } @else {
                <ng-content />
            }
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridDetailRowDirective, useExisting: forwardRef(() => DataGridDetailRow) }]
})
export class DataGridDetailRow extends DataGridDetailRowDirective {}

// ---------------------------------------------------------------------------------------------------------------------------------------
// Loading row (a tree node that loads its children)
// ---------------------------------------------------------------------------------------------------------------------------------------

/** The shared code of `p-data-grid-loading-row` and `[pDataGridLoadingRow]`. */
@Directive({
    selector: '[pDataGridLoadingRow]',
    standalone: true,
    exportAs: 'pDataGridLoadingRow',
    host: {
        role: 'row',
        'aria-busy': 'true',
        '[attr.aria-rowindex]': 'ariaRowIndex()',
        '[attr.data-index]': 'row.index()',
        '[attr.data-key]': 'row.key()',
        '[attr.aria-level]': 'structure()?.level ?? null',
        '[attr.data-loading]': '""',
        '[style.--px-data-grid-row-tracks]': 'tracks()',
        '[style.grid-template-columns]': 'tracks()'
    }
})
export class DataGridLoadingRowDirective extends DataGridPartBase {
    readonly partName = 'loading-row';
    protected readonly row = inject(DATA_GRID_ROW_CONTEXT);
    protected readonly tracks = computed(() => this.grid.gridLayout().template);
    protected readonly ariaRowIndex = computed(() => {
        this.grid.viewportTick();
        return this.grid.engine.options.headerRows + this.row.position();
    });
    protected readonly structure = computed(() => {
        this.grid.orderTick();
        return this.grid.engine.getRowStructure(this.row.index());
    });
    protected readonly span = computed(() => this.grid.engine.columns.visible().length);
    protected readonly firstField = computed(() => this.grid.engine.columns.visible()[0] ?? '');
    protected readonly text = computed(() => this.grid.engine.localeText().loadingRows);
}

/** The placeholder row of a tree node whose children are loading. @group Components */
@Component({
    selector: 'p-data-grid-loading-row',
    standalone: true,
    exportAs: 'pDataGridLoadingRow',
    template: `<div role="gridcell" data-scope="datagrid" data-part="empty-cell" aria-colindex="1" [class]="grid.partClassOf('empty-cell')" [attr.aria-colspan]="span()" [attr.data-field]="firstField()">{{ text() }}</div>`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridLoadingRowDirective, useExisting: forwardRef(() => DataGridLoadingRow) }]
})
export class DataGridLoadingRow extends DataGridLoadingRowDirective {}

// ---------------------------------------------------------------------------------------------------------------------------------------
// The renderers the row outlet uses for rows that are not data rows
// ---------------------------------------------------------------------------------------------------------------------------------------

const COMPONENTS = new WeakMap<ViewRef, ComponentRef<unknown>>();

function applyContext(view: ViewRef, entry: DataGridRowEntry): void {
    // The view of a component made by the renderer has the component as its context: writing the values there would replace its members (`group`).
    if (COMPONENTS.has(view)) {
        view.markForCheck();
        return;
    }
    const embedded = view as EmbeddedViewRef<Record<string, unknown>>;
    if (!embedded.context) return;
    const next = entry.viewContext as unknown as Record<string, unknown>;
    Object.assign(embedded.context, next);
    view.markForCheck();
}

function groupRenderer(kind: 'group' | 'footer') {
    return {
        create(entry: DataGridRowEntry, container: ViewContainerRef, at: number, grid: DataGridRootContext): ViewRef {
            const registry = dataGridStructureRegistry(grid);
            const field = entry.groupContext?.group()?.field;
            const def = kind === 'group' ? registry.groupRowFor(field) : registry.groupFooterFor(field);
            if (def) return container.createEmbeddedView(def.template, entry.viewContext as unknown as DataGridGroupViewContext, { index: at, injector: entry.injector });
            const ref: ComponentRef<unknown> = kind === 'group' ? container.createComponent(DataGridGroupRow, { index: at, injector: entry.injector }) : container.createComponent(DataGridGroupFooter, { index: at, injector: entry.injector });
            COMPONENTS.set(ref.hostView, ref);
            return ref.hostView;
        },
        update: applyContext
    };
}

DATA_GRID_KIND_RENDERERS.group = groupRenderer('group');
DATA_GRID_KIND_RENDERERS.footer = groupRenderer('footer');
DATA_GRID_KIND_RENDERERS.detail = {
    create(entry, container, at, grid) {
        const registry = dataGridStructureRegistry(grid);
        const def = registry.detailRows()[0];
        const ref = container.createComponent(DataGridDetailRow, { index: at, injector: entry.injector });
        ref.instance.template.set(def?.template ?? null);
        ref.instance.context.set(entry.viewContext);
        COMPONENTS.set(ref.hostView, ref);
        return ref.hostView;
    },
    update(view, entry) {
        const ref = COMPONENTS.get(view) as ComponentRef<DataGridDetailRow> | undefined;
        ref?.instance.context.set(entry.viewContext);
        view.markForCheck();
    }
};
DATA_GRID_KIND_RENDERERS.loading = {
    create(entry, container, at) {
        const ref = container.createComponent(DataGridLoadingRow, { index: at, injector: entry.injector });
        COMPONENTS.set(ref.hostView, ref);
        return ref.hostView;
    },
    update: () => undefined
};

/** The group, tree and detail parts as tags, for the `imports` of a standalone component. */
export const DataGridStructureParts = [
    DataGridRowToggle,
    DataGridRowToggleIndicator,
    DataGridRowNumber,
    DataGridGroupRow,
    DataGridGroupFooter,
    DataGridDetailRow,
    DataGridLoadingRow,
    DataGridGroupRowDef,
    DataGridGroupFooterDef,
    DataGridDetailRowDef,
    DataGridRowToggleDef
] as const;

/** The group, tree and detail parts as attribute directives. */
export const DataGridStructurePrimitive = [
    DataGridRowToggleDirective,
    DataGridRowToggleIndicatorDirective,
    DataGridRowNumberDirective,
    DataGridGroupRowDirective,
    DataGridGroupFooterDirective,
    DataGridDetailRowDirective,
    DataGridLoadingRowDirective,
    DataGridGroupRowDef,
    DataGridGroupFooterDef,
    DataGridDetailRowDef,
    DataGridRowToggleDef
] as const;

export type { DataGridRootContext };

/** One data row of the view. */
export interface DataGridViewRowInfo<T = unknown> {
    readonly index: number;
    readonly item: T | undefined;
    readonly key: import('@openng/optimus-ui/types/datagrid').DataGridKey;
    readonly slot: number;
}

/** The data rows the grid shows now, after the filters, the sort and the groups, and on a paged grid the current page. Group headers, footers and detail panels are left out. */
export function viewRows<T = unknown>(engine: { viewRows<U>(): Generator<DataGridViewRowInfo<U>, void, undefined> }): Generator<DataGridViewRowInfo<T>, undefined, undefined> {
    return engine.viewRows<T>() as Generator<DataGridViewRowInfo<T>, undefined, undefined>;
}
