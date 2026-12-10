import { NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import {
    ApplicationRef,
    ChangeDetectionStrategy,
    Component,
    ComponentRef,
    DestroyRef,
    Directive,
    ElementRef,
    EmbeddedViewRef,
    EnvironmentInjector,
    InjectionToken,
    Injector,
    PLATFORM_ID,
    Renderer2,
    TemplateRef,
    ViewContainerRef,
    type ViewRef,
    afterEveryRender,
    afterNextRender,
    booleanAttribute,
    computed,
    contentChild,
    contentChildren,
    createComponent,
    forwardRef,
    effect,
    inject,
    input,
    numberAttribute,
    signal,
    untracked,
    type Signal,
    type Type,
    viewChild
} from '@angular/core';
import type { DataGridColumnDef } from '@openng/optimus-ui/types/datagrid';
import {
    DATA_GRID_CELL_CONTEXT,
    DATA_GRID_CONTEXT,
    DATA_GRID_ROW_CONTEXT,
    DATA_GRID_THEAD_CELL_CONTEXT,
    type DataGridCellContext,
    type DataGridPartPassThrough,
    type DataGridPassThroughAttributes,
    type DataGridPassThroughType,
    type DataGridRowContext,
    type DataGridTheadCellContext
} from './datagrid-context';
import { DataGridColumnDrag } from './datagrid-column-drag';
import { handleGroupHeaderKey } from './datagrid-group-keys';
import { DataGridRowDrag } from './datagrid-row-drag';
import { DataGridStickyGroups } from './datagrid-sticky';
import { DataGridPassThroughWriter, dataGridMergePassThrough, dataGridResolveEntry, type DataGridPassThroughEntry } from './datagrid-pass-through';
import { DataGridCellTemplate, DataGridEmptyDef, DataGridErrorDef, DataGridRowDef, type DataGridRowViewContext } from './datagrid-defs';
import { DATA_GRID_DRIVEN_CELLS, DATA_GRID_GENERATED_HEADER, DATA_GRID_GROUP_ROW_CONTEXT, createGroupRowContext, type DataGridDrawnKind, type DataGridGroupRowContextValue } from './datagrid-structure-context';

/**
 * The cell editor a cell draws by itself in an editable column when it has no editor of its own. The editing parts set it when they load
 * (the parts file cannot import them: they extend its base class).
 * @internal
 */
export const DATA_GRID_AUTO_EDITOR: { component: Type<unknown> | null } = { component: null };

/** `thead-cell` to `theadCell`: the name of a part in the `pt` and the class maps. */
export function dataGridPartKey(part: string): string {
    return part.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
}

/** Reads a pass-through entry as attributes. */
export function dataGridPassThroughAttributes(entry: DataGridPassThroughType): DataGridPassThroughAttributes {
    return dataGridResolveEntry(entry, undefined);
}

/** The shared code of every part: the context of the root, the `className` and the `pt` inputs and the attributes `data-scope` and `data-part`. */
@Directive({
    standalone: true,
    host: {
        'data-scope': 'datagrid',
        '[attr.data-part]': 'partName',
        '[class]': 'partClass()'
    }
})
export abstract class DataGridPartBase {
    protected readonly grid = inject(DATA_GRID_CONTEXT);
    protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
    protected readonly renderer = inject(Renderer2);
    protected readonly injector = inject(Injector);

    /** The `data-part` of the element, such as `thead-cell`. */
    abstract readonly partName: string;

    /** Classes added to the part's element after the grid's own. @group Props */
    readonly className = input<string | undefined>(undefined);
    /** Attributes, classes and styles for the elements of the part, by section: `root` is the host. A function receives `{ instance }`. @group Props */
    readonly pt = input<DataGridPartPassThrough | undefined>(undefined);

    readonly #writers = new Map<string, DataGridPassThroughWriter>();

    /** What `provideDataGridDefaults({ parts })` gives an input of this part that is left unbound. */
    protected partDefault<T>(part: string, name: string, fallback: T): T {
        const defaults = this.grid.partDefaultsFor(part);
        return (defaults && name in defaults ? defaults[name] : fallback) as T;
    }

    protected readonly partClass = computed(() => [this.grid.partClassOf(this.partName), this.className() ?? '', this.extraClass()].filter(Boolean).join(' '));

    /** Classes a part adds on its own. */
    protected extraClass(): string {
        return '';
    }

    constructor() {
        effect(() => this.writePassThrough('root', this.host.nativeElement, dataGridPartKey(this.partName)));
        inject(DestroyRef).onDestroy(() => {
            for (const writer of this.#writers.values()) writer.clear();
            this.#writers.clear();
        });
    }

    /**
     * Writes the pass-through of one element of the part: the `section` of the part's own `pt` and the `rootKey` entry of the root's `pt`.
     * Call it in an effect; it reads the signals the entries read.
     */
    protected writePassThrough(section: string, element: HTMLElement, rootKey: string): void {
        let writer = this.#writers.get(section);
        if (!writer || (writer as unknown as { element: HTMLElement }).element !== element) {
            writer?.clear();
            writer = new DataGridPassThroughWriter(element);
            this.#writers.set(section, writer);
        }
        const own = this.pt() as Record<string, DataGridPassThroughEntry> | undefined;
        const inheritedEntry = this.grid.resolvedPt()[rootKey] as DataGridPassThroughEntry;
        if (!own && !inheritedEntry && !writer.active) return;
        const options = this.grid.resolvedPtOptions();
        const inherited = dataGridResolveEntry(inheritedEntry, this);
        const merged = own ? dataGridMergePassThrough(inherited, own[section] === undefined ? {} : dataGridResolveEntry(own[section], this), options) : inherited;
        writer.write(merged);
    }
}

// ---------------------------------------------------------------------------------------------------------------------------------------
// Rows
// ---------------------------------------------------------------------------------------------------------------------------------------

/** One drawn row: the source row it shows, where it sits and the context its parts read. */
export class DataGridRowEntry {
    index: number;
    item: unknown;
    viewContext: DataGridRowViewContext;
    readonly indexSignal: ReturnType<typeof signal<number>>;
    readonly context: DataGridRowContext;
    readonly injector: Injector;
    /** What the row is: data, a group header or footer, a detail panel or a loading row. */
    readonly kind: DataGridDrawnKind;
    /** The group of a group row or a group footer. */
    readonly groupContext: DataGridGroupRowContextValue | null = null;
    #grid: import('./datagrid-context').DataGridRootContext;

    constructor(
        readonly slot: number,
        index: number,
        item: unknown,
        frozen: false | 'top' | 'bottom',
        grid: import('./datagrid-context').DataGridRootContext,
        parent: Injector
    ) {
        this.index = index;
        this.item = item;
        this.#grid = grid;
        this.indexSignal = signal(index);
        const engine = () => grid.engine;
        const rowKind = frozen === false ? grid.engine.getRowKind(index) : 'data';
        this.kind = rowKind === 'group' ? (grid.engine.use('group')?.isFooter(index) ? 'footer' : 'group') : rowKind;
        if (this.kind === 'group' || this.kind === 'footer') this.groupContext = createGroupRowContext(grid, this.indexSignal.asReadonly(), this.kind === 'footer');
        const indexSignal = this.indexSignal;
        const key = computed(() => {
            grid.dataTick();
            grid.orderTick();
            return engine().getKey(indexSignal());
        });
        const editingApi = () => engine().use('editing');
        this.context = {
            editing: computed(() => {
                grid.editTick();
                const api = editingApi();
                return !!api && api.isEditing(key());
            }),
            initEdit: (field, originalEvent) => {
                const api = editingApi();
                if (!api) return false;
                const rowKey = untracked(key);
                const target =
                    field ??
                    engine()
                        .columns.visible()
                        .find((f) => api.isEditable(f, rowKey));
                if (target === undefined) return false;
                const started = api.startEdit(rowKey, target, { mode: 'row', ...(originalEvent ? { originalEvent } : {}) });
                // The original makes the cell the edit opened on the active one (a button outside the cells started it), so Escape and Enter give the focus back to it.
                if (started) engine().focusCell(rowKey, target);
                return started;
            },
            saveEdit: (originalEvent) => {
                const result = editingApi()?.commitEditWith({ key: untracked(key), ...(originalEvent ? { originalEvent } : {}), type: 'enter' });
                return result === true;
            },
            cancelEdit: (originalEvent) => editingApi()?.cancelEdit(untracked(key), originalEvent),
            frozen,
            index: indexSignal.asReadonly(),
            item: computed(() => {
                grid.dataTick();
                grid.orderTick();
                return engine().getItem(indexSignal());
            }),
            key,
            position: computed(() => {
                grid.paginationTick();
                return (engine().use('pagination')?.viewOffset() ?? 0) + indexSignal() + 1;
            }),
            version: computed(() => grid.dataTick() + grid.orderTick()),
            loading: computed(() => {
                grid.dataTick();
                grid.orderTick();
                return engine().isRowLoading(indexSignal());
            })
        };
        this.viewContext = this.makeViewContext(index, item, frozen);
        this.injector = Injector.create({
            parent,
            providers: [{ provide: DATA_GRID_ROW_CONTEXT, useValue: this.context }, ...(this.groupContext ? [{ provide: DATA_GRID_GROUP_ROW_CONTEXT, useValue: this.groupContext }] : [])]
        });
    }

    /** The context a group, footer or detail template reads: it holds plain values, so the pool builds it again each time the rows change. */
    makeStructureContext(): Record<string, unknown> {
        const grid = this.#grid;
        const index = this.index;
        const engine = grid.engine;
        if (this.kind === 'detail') {
            const key = engine.getKey(index);
            const owner = engine.getOwnerKey(index);
            return { $implicit: this.item, item: this.item, panel: { collapse: () => engine.use('detail')?.setOpen(engine.getViewIndexOfKey(owner), false), index, key } };
        }
        const context = this.groupContext;
        if (!context) return {};
        const values = {
            aggregates: untracked(context.aggregates),
            count: untracked(context.count),
            countText: untracked(context.countText),
            depth: untracked(context.depth),
            expanded: untracked(context.expanded),
            group: untracked(context.group),
            index,
            key: untracked(context.key),
            toggle: context.toggle,
            valueText: untracked(context.valueText)
        };
        return { $implicit: values, ...values };
    }

    makeViewContext(index: number, item: unknown, frozen: false | 'top' | 'bottom'): DataGridRowViewContext {
        const context = this.context;
        const grid = this.#grid;
        if (this.kind && this.kind !== 'data') return this.makeStructureContext() as unknown as DataGridRowViewContext;
        return {
            $implicit: item,
            frozen,
            index,
            item,
            get row() {
                return { groupMeta: grid.engine.getGroupMeta(index) ?? undefined, key: untracked(context.key), loading: untracked(context.loading ?? (() => false)), position: untracked(context.position) };
            }
        };
    }
}

/** Keeps the rows to draw for a range of the view, reusing the entry of a row that stays. */
export class DataGridRowPool {
    readonly #entries = new Map<number, DataGridRowEntry>();

    constructor(
        private readonly grid: import('./datagrid-context').DataGridRootContext,
        private readonly injector: Injector,
        private readonly frozen: false | 'top' | 'bottom'
    ) {}

    sync(from: number, to: number): DataGridRowEntry[] {
        const engine = this.grid.engine;
        const result: DataGridRowEntry[] = [];
        const seen = new Set<number>();
        for (let i = from; i < to; i++) {
            const slot = engine.getRowId(i);
            if (slot < 0 || seen.has(slot)) continue;
            seen.add(slot);
            const item = engine.getItem(i);
            let entry = this.#entries.get(slot);
            if (!entry) {
                entry = new DataGridRowEntry(slot, i, item, this.frozen, this.grid, this.injector);
                this.#entries.set(slot, entry);
            } else if (entry.index !== i || entry.item !== item || entry.kind !== 'data') {
                entry.index = i;
                entry.item = item;
                entry.indexSignal.set(i);
                entry.viewContext = entry.makeViewContext(i, item, this.frozen);
            }
            result.push(entry);
        }
        for (const slot of [...this.#entries.keys()]) if (!seen.has(slot)) this.#entries.delete(slot);
        return result;
    }
}

/** The shared code of `p-data-grid-row` and `[pDataGridRow]`. */
@Directive({
    selector: '[pDataGridRow]',
    standalone: true,
    exportAs: 'pDataGridRow',
    host: {
        role: 'row',
        '[attr.aria-rowindex]': 'ariaRowIndex()',
        '[attr.data-index]': 'row.index()',
        '[attr.data-key]': 'row.key()',
        '[attr.data-odd]': 'odd() ? "" : null',
        '[attr.data-selected]': 'selected() ? "" : null',
        '[attr.aria-selected]': 'ariaSelected()',
        '[attr.data-hover]': 'hovered() ? "" : null',
        '[attr.data-editing]': 'row.editing() ? "" : null',
        '[attr.data-modified]': 'modified() ? "" : null',
        '[attr.data-loading]': 'row.loading?.() ? "" : null',
        '[attr.aria-busy]': 'row.loading?.() ? "true" : null',
        '[attr.aria-level]': 'structure()?.level ?? null',
        '[attr.aria-setsize]': 'structure()?.setSize ?? null',
        '[attr.aria-posinset]': 'structure()?.posInSet ?? null',
        '[attr.aria-expanded]': 'ariaExpanded()',
        '[style.--px-data-grid-row-tracks]': 'tracks()',
        '[style.grid-template-columns]': 'tracks()',
        '[style.height]': 'height()'
    }
})
export class DataGridRowDirective extends DataGridPartBase {
    readonly partName = 'row';
    protected readonly row = inject(DATA_GRID_ROW_CONTEXT);

    protected readonly tracks = computed(() => this.grid.gridLayout().template);
    /** Whether a cell of the row changed since the data was saved: the changes plugin tracks it. */
    protected readonly modified = computed(() => {
        this.grid.editTick();
        return this.grid.engine.use('changes')?.isModified(this.row.key()) ?? false;
    });
    /** The level and the place among the siblings of a row of a grouped, tree or detail grid. A grid with detail panels only gives the level. */
    protected readonly structure = computed(() => {
        this.grid.dataTick();
        this.grid.orderTick();
        const engine = this.grid.engine;
        const structure = this.row.frozen === false ? engine.getRowStructure(this.row.index()) : null;
        // With a detail plugin every row is level 1 and says whether its panel is open, before any panel is.
        if (!structure) {
            const detail = this.row.frozen === false ? engine.use('detail') : undefined;
            return detail ? { expanded: detail.isOpen(this.row.key()), kind: 'data' as const, level: 1, posInSet: null, setSize: null } : null;
        }
        if (engine.getRowKind(this.row.index()) === 'data' && !engine.getRowIndex().structure) return { ...structure, posInSet: null, setSize: null };
        return structure;
    });
    protected readonly ariaExpanded = computed(() => {
        const expanded = this.structure()?.expanded;
        return expanded === undefined || expanded === null ? null : String(expanded);
    });
    protected readonly ariaRowIndex = computed(() => {
        this.grid.viewportTick();
        return this.grid.engine.options.headerRows + this.row.position();
    });
    protected readonly odd = computed(() => this.grid.stripedRows() && this.row.index() % 2 === 1);
    protected readonly selected = computed(() => {
        this.grid.selectionTick();
        return this.grid.selectionMode() !== null && this.grid.selectionUnit() === 'row' && this.grid.engine.isSelected(this.row.key());
    });
    protected readonly ariaSelected = computed(() => (this.grid.selectionMode() !== null && this.grid.selectionUnit() === 'row' ? String(this.selected()) : null));
    protected readonly hovered = computed(() => !this.grid.scrolling() && this.grid.hoverIndex() === this.row.index() && this.row.frozen === false);
    protected readonly height = computed(() => {
        this.grid.viewportTick();
        this.grid.orderTick();
        if (this.grid.rowHeightMode() !== 'function') return null;
        const engine = this.grid.engine;
        const index = engine.getRowIndex();
        const pinned = index.pinned ?? 0;
        const i = this.row.index();
        if (this.row.frozen !== false || i < pinned) return `${engine.getBaseRowHeight()}px`;
        return `${engine.getRowLayout().heightOf(i - pinned)}px`;
    });

    protected override extraClass(): string {
        const fn = this.grid.rowClassName();
        if (!fn) return '';
        return fn(this.row.item() as never, this.row.index()) ?? '';
    }

    constructor() {
        super();
        afterNextRender(() => {
            if (this.grid.rowHeightMode() !== 'auto' || this.row.frozen !== false) return;
            this.grid.observeRow(this.host.nativeElement, () => this.row.index());
        });
    }
}

/** One row of the body. It sits in the template of `*pDataGridRowDef` and holds the cells. @group Components */
@Component({
    selector: 'p-data-grid-row',
    standalone: true,
    exportAs: 'pDataGridRow',
    template: `<ng-content />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridRowDirective, useExisting: forwardRef(() => DataGridRow) }]
})
export class DataGridRow extends DataGridRowDirective {}

/** The shared code of `p-data-grid-cell` and `[pDataGridCell]`. */
@Directive({
    selector: '[pDataGridCell]',
    standalone: true,
    exportAs: 'pDataGridCell',
    providers: [{ provide: DATA_GRID_CELL_CONTEXT, useFactory: () => inject(DataGridCellDirective).context }],
    host: {
        role: 'gridcell',
        '[attr.data-field]': 'field()',
        '[attr.aria-colindex]': 'info()?.index',
        '[attr.data-align]': 'align()',
        '[attr.data-frozen]': 'info()?.side || null',
        '[attr.data-frozen-seam]': 'info()?.seam ? "" : null',
        '[attr.data-hidden]': 'hidden() ? "" : null',
        '[attr.aria-selected]': 'ariaSelected()',
        '[attr.data-hover]': 'columnHovered() ? "" : null',
        '[attr.data-fast]': 'fast() ? "" : null',
        '[attr.aria-readonly]': 'ariaReadonly()',
        '[attr.data-editing]': 'editing() ? "" : null',
        '[attr.data-editable]': 'auto() ? "" : null',
        '[attr.data-modified]': 'modified() ? "" : null',
        '[attr.data-search-match]': 'searchMatch() ? "" : null',
        '[attr.data-search-current]': 'searchCurrent() ? "" : null',
        '[attr.data-selection-cell]': 'selectionCell() ? "" : null',
        '[attr.data-skip]': 'skipped() ? "" : null',
        '[attr.aria-colspan]': 'colSpan() > 1 ? colSpan() : null',
        '[attr.tabindex]': 'tabStop() ? 0 : null',
        '[style]': 'style()'
    }
})
export class DataGridCellDirective extends DataGridPartBase {
    /** Whether the cell holds the selection control of the row: the checkbox column. @internal */
    protected readonly selectionCell = signal(false);
    readonly partName = 'cell';
    private readonly row = inject(DATA_GRID_ROW_CONTEXT);
    /** The group row or footer this cell sits in: it shows an aggregate and leaves the columns of the label empty. */
    private readonly driven = inject(DATA_GRID_DRIVEN_CELLS, { optional: true });
    protected readonly skipped = computed(() => this.driven?.skips(this.field()) === true);
    readonly template = contentChild(DataGridCellTemplate);

    /** The field of the column this cell belongs to. @group Props */
    readonly field = input.required<string>();
    /** Number of columns the cell covers. @group Props */
    readonly colSpan = input(1, { transform: numberAttribute });
    /** Number of rows the cell covers. @group Props */
    readonly rowSpan = input(1, { transform: numberAttribute });

    protected readonly custom = signal(false);
    /** A cell with no content of its own and no template prints the formatted value: the plain path. */
    protected readonly fast = computed(() => !this.custom() && !this.template());
    private readonly editingApi = computed(() => {
        this.grid.editTick();
        return this.grid.engine.use('editing') ?? null;
    });
    /** `true` or `false` while the grid edits: whether the cell can not be changed; the attribute is absent in a grid with no edit mode. */
    protected readonly ariaReadonly = computed(() => {
        this.grid.editTick();
        const api = this.editingApi();
        if (!api) return null;
        return String(!api.isEditable(this.field(), this.row.key()));
    });
    /** Whether this cell is open for editing. */
    protected readonly editing = computed(() => {
        this.grid.editTick();
        const api = this.editingApi();
        if (!api) return false;
        const key = this.row.key();
        const open = api.getEditing();
        if (open && open.mode === 'cell') return String(open.key) === String(key) && open.field === this.field();
        return api.getEditingKeys().some((k) => String(k) === String(key)) && api.isEditable(this.field(), key);
    });
    /** Whether the cell draws an editor of its own: an editable column and no editor written in the cell. */
    protected readonly auto = computed(() => {
        this.grid.editTick();
        this.grid.columnsTick();
        const api = this.editingApi();
        return !!api?.getOptions().mode && !this.custom() && !this.template() && this.grid.engine.getColumnDef(this.field())?.editable === true && this.row.frozen === false;
    });
    protected readonly modified = computed(() => {
        this.grid.editTick();
        return this.grid.engine.use('changes')?.isModified(this.row.key(), this.field()) ?? false;
    });
    /** Whether the last search found this cell, and whether its match is the current one. */
    protected readonly searchMatch = computed(() => {
        this.grid.searchTick();
        this.grid.orderTick();
        const search = this.grid.engine.use('search');
        return !!search && search.matchesAt(this.row.index(), this.field()).length > 0;
    });
    protected readonly searchCurrent = computed(() => {
        this.grid.searchTick();
        if (!this.searchMatch()) return false;
        const current = this.grid.engine.use('search')?.current();
        return !!current && current.field === this.field() && String(current.key) === String(this.row.key());
    });
    protected readonly info = computed(() => this.grid.gridLayout().columns.get(this.field()));
    protected readonly hidden = computed(() => {
        this.grid.columnsTick();
        return this.grid.engine.columns.get(this.field())?.hidden ?? false;
    });
    protected readonly align = computed(() => {
        this.grid.columnsTick();
        const def = this.grid.engine.columns.def(this.field());
        if (def?.align) return def.align;
        return def?.dataType === 'number' || def?.dataType === 'bigint' ? 'end' : null;
    });
    protected readonly ariaSelected = computed(() => {
        if (this.grid.selectionMode() === null || this.grid.selectionUnit() === 'row') return null;
        this.grid.selectionTick();
        return String(this.isCellSelected());
    });
    protected readonly columnHovered = computed(() => this.grid.columnHover() && this.grid.hoverField() === this.field());
    protected readonly tabStop = computed(() => {
        const stop = this.grid.tabStop();
        // The cells of a group row that the label covers are not stops: the label cell is.
        if (this.skipped()) return false;
        return stop !== null && stop.row === this.row.index() && stop.field === this.field() && this.row.frozen === false ? true : stop !== null && stop.row === this.row.index() && stop.field === this.field();
    });

    readonly text = computed(() => {
        this.grid.dataTick();
        this.grid.orderTick();
        this.grid.columnsTick();
        if (this.row.frozen === false && this.grid.footerMode()) return '';
        if (this.skipped()) return '';
        return this.grid.engine.getFormatted(this.row.index(), this.field());
    });

    readonly context: DataGridCellContext = {
        field: computed(() => this.field()),
        formatted: this.text,
        index: this.row.index,
        item: this.row.item,
        key: this.row.key,
        value: computed(() => {
            this.grid.dataTick();
            this.grid.orderTick();
            return this.grid.engine.getValue(this.row.index(), this.field());
        })
    };

    protected readonly templateContext = computed(() => {
        const base = { field: this.field(), formatted: this.text(), index: this.row.index(), item: this.row.item(), value: this.context.value() };
        return { $implicit: base, ...base };
    });

    protected readonly style = computed(() => {
        const name = dataGridVarNameOf(this.field());
        const style: Record<string, string> = this.driven
            ? { 'grid-column': this.grid.gridLayout().vars[`--px-data-grid-col-${name}`] ?? 'dg-spacer' }
            : {
                  'grid-column': `var(--px-data-grid-col-${name}, dg-spacer)`,
                  visibility: `var(--px-data-grid-show-${name}, hidden)`
              };
        const info = this.info();
        if (info?.side === 'start') {
            style['inset-inline-start'] = `${info.inset}px`;
        } else if (info?.side === 'end') {
            style['inset-inline-end'] = `${info.inset}px`;
        }
        return style;
    });

    private isCellSelected(): boolean {
        const selection = this.grid.engine.getSelection();
        const key = this.row.key();
        const field = this.field();
        const fields = this.grid.engine.columns.visible();
        if (this.grid.selectionUnit() === 'cell' || this.grid.selectionUnit() === 'range') {
            for (const range of selection.ranges) {
                const a = this.grid.engine.getViewIndexOfKey(range.start.rowKey);
                const b = this.grid.engine.getViewIndexOfKey(range.end.rowKey);
                const fa = fields.indexOf(range.start.field);
                const fb = fields.indexOf(range.end.field);
                const row = this.row.index();
                const col = fields.indexOf(field);
                if (a < 0 || b < 0) {
                    if (range.start.rowKey === key && range.start.field === field) return true;
                    continue;
                }
                if (row >= Math.min(a, b) && row <= Math.max(a, b) && col >= Math.min(fa, fb) && col <= Math.max(fa, fb)) return true;
            }
        }
        return false;
    }

    /** Whether the directive writes the value itself. @internal */
    protected drawsText = true;
    /** The text node the cell writes its value in, which is not content of the application. @internal */
    protected ownText: Text | null = null;

    #editor: ComponentRef<unknown> | null = null;
    readonly #environment = inject(EnvironmentInjector);
    readonly #appRef = inject(ApplicationRef);

    ngAfterContentInit(): void {
        // A cell with nothing inside prints the value of its field. Content that shows later (an `@if` that was false) takes the place of the text.
        const custom = hasContent(this.host.nativeElement);
        this.custom.set(custom);
        if (this.drawsText) {
            this.ownText = drawText(this.host.nativeElement, this.injector, () => (this.custom() || (this.auto() && this.editing()) ? '' : this.text()));
            // Only a cell whose content holds block anchors (`@if`, `@for`) can gain or lose content after the first draw; the tag has one anchor of its own.
            const anchors = Array.from(this.host.nativeElement.childNodes).filter((node) => node.nodeType === 8).length;
            if (anchors > (this.host.nativeElement.tagName.includes('-') ? 1 : 0)) {
                afterEveryRender(
                    () => {
                        const now = hasContent(this.host.nativeElement, this.ownText);
                        if (now !== this.custom()) this.custom.set(now);
                    },
                    { injector: this.injector }
                );
            }
        }
        if (custom) return;
        // An editable column draws its editor in the cell, as the original does.
        effect(
            () => {
                // The original builds the editor of a cell it draws itself when the edit starts; the rest of the time the cell holds its text.
                const want = this.auto() && this.editing();
                untracked(() => (want ? this.mountEditor() : this.unmountEditor()));
            },
            { injector: this.injector }
        );
        this.injector.get(DestroyRef).onDestroy(() => this.unmountEditor());
    }

    private mountEditor(): void {
        const type = DATA_GRID_AUTO_EDITOR.component;
        if (!type || this.#editor) return;
        const ref = createComponent(type, { elementInjector: this.injector, environmentInjector: this.#environment });
        this.host.nativeElement.appendChild(ref.location.nativeElement);
        this.#appRef.attachView(ref.hostView);
        this.#editor = ref;
    }

    private unmountEditor(): void {
        const ref = this.#editor;
        if (!ref) return;
        this.#editor = null;
        this.#appRef.detachView(ref.hostView);
        ref.destroy();
    }
}

/** What a body cell is made of: its field and the text the grid prints. @group Components */
@Component({
    selector: 'p-data-grid-cell',
    standalone: true,
    exportAs: 'pDataGridCell',
    imports: [NgTemplateOutlet],
    // No white space around the text: the cell holds the formatted value and nothing else.
    template: `<ng-content />
        @if (template(); as tpl) {
            <ng-container *ngTemplateOutlet="tpl.template; context: templateContext()" />
        }`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [
        { provide: DATA_GRID_CELL_CONTEXT, useFactory: () => inject(DataGridCellDirective).context },
        { provide: DataGridCellDirective, useExisting: forwardRef(() => DataGridCell) }
    ]
})
export class DataGridCell extends DataGridCellDirective {
    constructor() {
        super();
        afterNextRender(() => this.selectionCell.set(this.host.nativeElement.querySelector('[data-part="selection"], [data-part="selection-checkbox-ui"]') !== null));
    }
}

/** Writes a text that follows a signal into an element that has no content of its own: what an attribute directive draws, as it has no template. */
function drawText(element: HTMLElement, injector: Injector, read: () => string): Text {
    const node = element.ownerDocument.createTextNode('');
    element.appendChild(node);
    effect(() => (node.data = read()), { injector });
    return node;
}

/** Whether the element holds content of its own: an element or a text that is not blank. Comments (the anchors of blocks) are not content. */
function hasContent(element: HTMLElement, ignore?: Node | null): boolean {
    return Array.from(element.childNodes).some((node) => node !== ignore && (node.nodeType === 1 || (node.nodeType === 3 && (node.textContent ?? '').trim() !== '')));
}

function dataGridVarNameOf(field: string): string {
    return field.replace(/[^a-zA-Z0-9_-]/g, (c) => `_${c.charCodeAt(0).toString(16)}_`);
}

/** What a row outlet draws: the rows of a body and the template of one row. @internal */
export interface DataGridRowHost {
    readonly entries: Signal<DataGridRowEntry[]>;
    readonly template: Signal<TemplateRef<any> | null>;
}

/** The body, the frozen bodies and the detail bodies provide their rows to the `pDataGridRowOutlet` inside them. @internal */
export const DATA_GRID_ROW_HOST = new InjectionToken<DataGridRowHost>('DATA_GRID_ROW_HOST');

/**
 * Draws the rows of the body it sits in, one embedded view of the row template for each. It is an anchor (put it on an `ng-container`), so no
 * element is added.
 *
 * @group Directives
 */
@Directive({ selector: '[pDataGridRowOutlet]', standalone: true, exportAs: 'pDataGridRowOutlet' })
export class DataGridRowOutlet {
    private readonly container = inject(ViewContainerRef);
    private readonly rows = inject(DATA_GRID_ROW_HOST);
    private readonly grid = inject(DATA_GRID_CONTEXT);
    readonly #views = new Map<number, ViewRef>();
    #template: TemplateRef<any> | null = null;

    constructor() {
        effect(() => {
            const template = this.rows.template();
            const entries = this.rows.entries();
            untracked(() => this.draw(template, entries));
        });
        inject(DestroyRef).onDestroy(() => this.#views.clear());
    }

    private draw(template: TemplateRef<any> | null, entries: DataGridRowEntry[]): void {
        if (template !== this.#template) {
            this.container.clear();
            this.#views.clear();
            this.#template = template;
        }
        if (!template) return;
        const present = new Set<number>();
        for (const entry of entries) present.add(entry.slot);
        for (const [slot, view] of this.#views) {
            if (present.has(slot)) continue;
            const at = this.container.indexOf(view);
            if (at >= 0) this.container.remove(at);
            this.#views.delete(slot);
        }
        entries.forEach((entry, i) => {
            let view = this.#views.get(entry.slot);
            const renderer = entry.kind === 'data' ? undefined : DATA_GRID_KIND_RENDERERS[entry.kind];
            if (!view) {
                view = renderer ? renderer.create(entry, this.container, i, this.grid) : this.container.createEmbeddedView(template, entry.viewContext, { index: i, injector: entry.injector });
                this.#views.set(entry.slot, view);
                return;
            }
            if (renderer) renderer.update(view, entry);
            else {
                const embedded = view as EmbeddedViewRef<DataGridRowViewContext>;
                const context = embedded.context as unknown as Record<string, unknown>;
                const next = entry.viewContext as unknown as Record<string, unknown>;
                if (context['index'] !== next['index'] || context['item'] !== next['item']) {
                    context['$implicit'] = next['$implicit'];
                    context['index'] = next['index'];
                    context['item'] = next['item'];
                    view.markForCheck();
                }
            }
            if (this.container.indexOf(view) !== i) this.container.move(view, i);
        });
    }
}

/** How a row of a kind other than data is drawn: the structure parts register one for the group, footer, detail and loading kinds. @internal */
export interface DataGridKindRenderer {
    create(entry: DataGridRowEntry, container: ViewContainerRef, at: number, grid: import('./datagrid-context').DataGridRootContext): ViewRef;
    update(view: ViewRef, entry: DataGridRowEntry): void;
}

/** The renderers of the rows that are not data rows, set when `datagrid-structure-parts` loads. @internal */
export const DATA_GRID_KIND_RENDERERS: Partial<Record<DataGridDrawnKind, DataGridKindRenderer>> = {};

/** The gap that gives the body the height of all its rows, so the scroll bar is the size of the data. @group Directives */
@Directive({
    selector: '[pDataGridSpacer]',
    standalone: true,
    exportAs: 'pDataGridSpacer',
    host: {
        'data-scope': 'datagrid',
        'data-part': 'spacer',
        'aria-hidden': 'true',
        '[class]': 'grid.partClassOf("spacer")',
        '[style.height.px]': 'grid.window().scrollHeight'
    }
})
export class DataGridSpacerDirective {
    protected readonly grid = inject(DATA_GRID_CONTEXT);
}

/** The layer that holds the drawn rows and moves down with the scroll position. @group Directives */
@Directive({
    selector: '[pDataGridRenderZone]',
    standalone: true,
    exportAs: 'pDataGridRenderZone',
    host: {
        'data-scope': 'datagrid',
        'data-part': 'render-zone',
        '[class]': 'grid.partClassOf("render-zone")',
        '[style]': 'vars()',
        '[style.transform]': 'transform()'
    }
})
export class DataGridRenderZoneDirective {
    protected readonly grid = inject(DATA_GRID_CONTEXT);
    protected readonly vars = computed(() => this.grid.gridLayout().vars);
    protected readonly transform = computed(() => `translate3d(0px, ${this.grid.window().offsetY}px, 0px)`);
}

/** The shared code of `p-data-grid-tbody` and `[pDataGridTbody]`. */
@Directive({
    selector: '[pDataGridTbody]',
    standalone: true,
    exportAs: 'pDataGridTbody',
    providers: [{ provide: DATA_GRID_ROW_HOST, useExisting: forwardRef(() => DataGridTbodyDirective) }],
    host: { role: 'rowgroup' }
})
export class DataGridTbodyDirective extends DataGridPartBase implements DataGridRowHost {
    readonly partName = 'tbody';
    private readonly def = contentChild(DataGridRowDef);
    private readonly pool = new DataGridRowPool(this.grid, this.injector, false);
    readonly entries = signal<DataGridRowEntry[]>([]);
    /** The row drawn when no `*pDataGridRowDef` is given: set by the tag. @internal */
    protected readonly fallback = signal<TemplateRef<any> | null>(null);
    readonly fields = computed(() => this.grid.gridLayout().rendered);
    readonly template = computed<TemplateRef<any> | null>(() => (this.def()?.template ?? this.fallback()) as TemplateRef<any> | null);

    constructor() {
        super();
        this.grid.bodyRowTemplate.set(null);
        effect(() => {
            this.grid.dataTick();
            this.grid.orderTick();
            const window = this.grid.window();
            const index = this.grid.engine.getRowIndex();
            const from = Math.max(window.rowStart, index.pinned ?? 0);
            const to = Math.min(window.rowEnd, index.length - (index.pinnedBottom ?? 0));
            untracked(() => this.entries.set(this.pool.sync(from, to)));
        });
        effect(() => this.grid.bodyRowTemplate.set(this.template()));
        inject(DestroyRef).onDestroy(() => this.grid.bodyRowTemplate.set(null));
    }
}

/**
 * The body: the rows in the window. Declare the row with `*pDataGridRowDef`, or leave the body empty to draw one cell for each column.
 *
 * @group Components
 */
@Component({
    selector: 'p-data-grid-tbody',
    standalone: true,
    exportAs: 'pDataGridTbody',
    imports: [DataGridRow, DataGridCell, DataGridRowOutlet, DataGridSpacerDirective, DataGridRenderZoneDirective, DataGridStickyGroups],
    template: `
        <div [class]="grid.partClassOf('sticky-groups')" data-scope="datagrid" data-part="sticky-groups" aria-hidden="true" hidden><ng-container pDataGridStickyGroups /></div>
        <div pDataGridSpacer></div>
        <div pDataGridRenderZone><ng-container pDataGridRowOutlet /></div>
        <ng-template #defaultRow>
            <p-data-grid-row>
                @for (field of fields(); track field) {
                    <p-data-grid-cell [field]="field" />
                }
            </p-data-grid-row>
        </ng-template>
        <ng-content />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [
        { provide: DataGridTbodyDirective, useExisting: forwardRef(() => DataGridTbody) },
        { provide: DATA_GRID_ROW_HOST, useExisting: forwardRef(() => DataGridTbody) }
    ]
})
export class DataGridTbody extends DataGridTbodyDirective {
    private readonly defaultRow = viewChild<TemplateRef<unknown>>('defaultRow');

    constructor() {
        super();
        effect(() => this.fallback.set((this.defaultRow() ?? null) as TemplateRef<any> | null));
    }
}

/** The shared code of `p-data-grid-frozen-tbody` and `[pDataGridFrozenTbody]`. */
@Directive({
    selector: '[pDataGridFrozenTbody]',
    standalone: true,
    exportAs: 'pDataGridFrozenTbody',
    providers: [{ provide: DATA_GRID_ROW_HOST, useExisting: forwardRef(() => DataGridFrozenTbodyDirective) }],
    host: { '[style.top.px]': 'top()', '[style.height.px]': 'height()', '[style.margin-bottom.px]': '-height()', '[style]': 'vars()' }
})
export class DataGridFrozenTbodyDirective extends DataGridPartBase implements DataGridRowHost {
    readonly partName = 'frozen-tbody';
    private readonly pool = new DataGridRowPool(this.grid, this.injector, 'top');
    readonly entries = signal<DataGridRowEntry[]>([]);
    readonly template = computed(() => this.grid.bodyRowTemplate());
    readonly count = computed(() => {
        this.grid.orderTick();
        return this.grid.engine.getRowIndex().pinned ?? 0;
    });
    readonly top = computed(() => {
        this.grid.viewportTick();
        return this.grid.headerHeight();
    });
    readonly height = computed(() => this.count() * this.grid.engine.getBaseRowHeight());
    readonly vars = computed(() => this.grid.gridLayout().vars);

    constructor() {
        super();
        effect(() => {
            this.grid.dataTick();
            const count = this.count();
            untracked(() => this.entries.set(this.pool.sync(0, count)));
        });
    }
}

/** The rows frozen under the header; they draw with the row template of the body. @group Components */
@Component({
    selector: 'p-data-grid-frozen-tbody',
    standalone: true,
    exportAs: 'pDataGridFrozenTbody',
    imports: [DataGridRowOutlet],
    template: `<ng-container pDataGridRowOutlet />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [
        { provide: DataGridFrozenTbodyDirective, useExisting: forwardRef(() => DataGridFrozenTbody) },
        { provide: DATA_GRID_ROW_HOST, useExisting: forwardRef(() => DataGridFrozenTbody) }
    ]
})
export class DataGridFrozenTbody extends DataGridFrozenTbodyDirective {}

/** The shared code of `p-data-grid-frozen-bottom-tbody` and `[pDataGridFrozenBottomTbody]`. */
@Directive({
    selector: '[pDataGridFrozenBottomTbody]',
    standalone: true,
    exportAs: 'pDataGridFrozenBottomTbody',
    providers: [{ provide: DATA_GRID_ROW_HOST, useExisting: forwardRef(() => DataGridFrozenBottomTbodyDirective) }],
    host: { '[style.bottom.px]': '0', '[style.height.px]': 'height()', '[style.margin-top.px]': '-height()', '[style]': 'vars()' }
})
export class DataGridFrozenBottomTbodyDirective extends DataGridPartBase implements DataGridRowHost {
    readonly partName = 'frozen-bottom-tbody';
    private readonly pool = new DataGridRowPool(this.grid, this.injector, 'bottom');
    readonly entries = signal<DataGridRowEntry[]>([]);
    readonly template = computed(() => this.grid.bodyRowTemplate());
    readonly count = computed(() => {
        this.grid.orderTick();
        return this.grid.engine.getRowIndex().pinnedBottom ?? 0;
    });
    readonly height = computed(() => this.count() * this.grid.engine.getBaseRowHeight());
    readonly vars = computed(() => this.grid.gridLayout().vars);

    constructor() {
        super();
        effect(() => {
            this.grid.dataTick();
            const count = this.count();
            const length = untracked(() => this.grid.engine.getRowIndex().length);
            untracked(() => this.entries.set(this.pool.sync(length - count, length)));
        });
    }
}

/** The rows frozen above the footer. @group Components */
@Component({
    selector: 'p-data-grid-frozen-bottom-tbody',
    standalone: true,
    exportAs: 'pDataGridFrozenBottomTbody',
    imports: [DataGridRowOutlet],
    template: `<ng-container pDataGridRowOutlet />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [
        { provide: DataGridFrozenBottomTbodyDirective, useExisting: forwardRef(() => DataGridFrozenBottomTbody) },
        { provide: DATA_GRID_ROW_HOST, useExisting: forwardRef(() => DataGridFrozenBottomTbody) }
    ]
})
export class DataGridFrozenBottomTbody extends DataGridFrozenBottomTbodyDirective {}

// ---------------------------------------------------------------------------------------------------------------------------------------
// Scroll container, table and header
// ---------------------------------------------------------------------------------------------------------------------------------------

/** The shared code of `p-data-grid-table-container` and `[pDataGridTableContainer]`. */
@Directive({
    selector: '[pDataGridTableContainer]',
    standalone: true,
    exportAs: 'pDataGridTableContainer',
    host: {
        tabindex: '-1',
        '[attr.data-auto-height]': 'autoHeight() ? "" : null',
        '[attr.data-scrolling]': 'grid.scrolling() ? "" : null',
        '[attr.data-resizing]': 'grid.dragging() === "resize" ? "" : null',
        '[attr.data-reordering]': 'grid.dragging() === "reorder" ? "" : null',
        '[style.--px-data-grid-scroll-padding-block]': 'scrollPaddingBlock()',
        '[style.--px-data-grid-scroll-padding-inline]': 'scrollPaddingInline()',
        '(pointerdown)': 'onPress($event)',
        '(pointerup)': 'drag.onPointerUp($event)',
        '(pointercancel)': 'drag.onPointerUp($event)',
        '(touchmove)': 'drag.onTouchMove($event)'
    }
})
export class DataGridTableContainerDirective extends DataGridPartBase {
    readonly partName = 'table-container';

    /** A host listener that returns `false` prevents the default of the press: no focus for an input, no text selection. The drag returns whether it armed, so it is not returned here. */
    protected onPress(event: PointerEvent): void {
        this.drag.onPointerDown(event);
    }

    /** Grows with its rows instead of scrolling. @group Props */
    readonly autoHeight = input(false, { transform: booleanAttribute });
    /** Whether the columns fill the width. @group Props */
    readonly fillWidth = input<boolean | undefined, unknown>(undefined, { transform: (v: unknown) => (v === undefined || v === null ? undefined : booleanAttribute(v)) });
    /** Whether a copy of the horizontal scroll bar stays at the bottom of the screen while the grid ends below it. @group Props */
    readonly stickyScrollbar = input(true, { transform: booleanAttribute });

    #timer: ReturnType<typeof setTimeout> | undefined;
    /** The room the header and the frozen rows take at the top and the bottom, so a cell scrolled into view is not hidden behind them. */
    protected readonly scrollPaddingBlock = computed(() => {
        this.grid.orderTick();
        this.grid.viewportTick();
        const index = this.grid.engine.getRowIndex();
        const row = this.grid.engine.getBaseRowHeight();
        return `${this.grid.headerHeight() + (index.pinned ?? 0) * row}px ${(index.pinnedBottom ?? 0) * row}px`;
    });
    /** The room the frozen columns take at the start and the end. */
    protected readonly scrollPaddingInline = computed(() => {
        this.grid.columnsTick();
        this.grid.viewportTick();
        const engine = this.grid.engine;
        const sum = (fields: readonly string[]) => fields.reduce((total, field) => total + engine.getColumnWidth(field), 0);
        return `${sum(engine.columns.frozenStart())}px ${sum(engine.columns.frozenEnd())}px`;
    });
    /**
     * The sticky horizontal scroll bar: a fixed copy of the bar of the container, a sibling after it, shown while the container scrolls sideways and
     * its bottom edge is below the screen. The two bars keep the same scroll position.
     */
    #mountStickyScrollbar(element: HTMLElement): void {
        // The server has no layout and no scrolling: the bar is made in the browser.
        if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
        const doc = element.ownerDocument;
        const win = doc.defaultView;
        if (!win) return;
        let bar: HTMLElement | null = null;
        let track: HTMLElement | null = null;
        let content: HTMLElement | null = null;
        const create = (): void => {
            if (bar || !element.parentElement) return;
            const make = (part: string): HTMLElement => {
                const node = doc.createElement('div');
                node.setAttribute('data-scope', 'datagrid');
                node.setAttribute('data-part', part);
                return node;
            };
            bar = make('sticky-scrollbar');
            bar.className = 'p-data-grid-sticky-scrollbar';
            bar.setAttribute('aria-hidden', 'true');
            track = make('sticky-scrollbar-track');
            track.className = 'p-data-grid-sticky-scrollbar-track';
            track.tabIndex = -1;
            content = make('sticky-scrollbar-content');
            track.appendChild(content);
            bar.appendChild(track);
            element.after(bar);
            track.addEventListener('scroll', onTrackScroll, { passive: true });
        };
        const onTrackScroll = (): void => {
            if (track && track.scrollLeft !== element.scrollLeft) element.scrollLeft = track.scrollLeft;
        };
        const update = (): void => {
            if (!this.stickyScrollbar()) {
                if (bar) bar.removeAttribute('data-active');
                return;
            }
            create();
            if (!bar || !track || !content) return;
            const rect = element.getBoundingClientRect();
            const overflowing = element.scrollWidth > element.clientWidth + 1;
            const active = overflowing && rect.bottom > win.innerHeight && rect.top < win.innerHeight;
            if (active) {
                bar.style.left = `${rect.left}px`;
                bar.style.width = `${element.clientWidth}px`;
                content.style.width = `${element.scrollWidth}px`;
                bar.setAttribute('data-active', '');
                if (track.scrollLeft !== element.scrollLeft) track.scrollLeft = element.scrollLeft;
            } else {
                bar.removeAttribute('data-active');
            }
        };
        element.addEventListener('scroll', update, { passive: true });
        // Scroll events do not bubble, but a capture listener on the window sees every one: the track's own scroll is handled by its listener.
        const onWindowScroll = (event: Event): void => {
            if (event.target !== track) update();
        };
        win.addEventListener('scroll', onWindowScroll, { capture: true, passive: true });
        win.addEventListener('resize', update, { passive: true });
        afterNextRender(() => update());
        const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => update());
        afterNextRender(() => {
            watch?.observe(element);
            for (const child of Array.from(element.children)) watch?.observe(child);
        });
        effect(() => {
            this.stickyScrollbar();
            untracked(update);
        });
        inject(DestroyRef).onDestroy(() => {
            element.removeEventListener('scroll', update);
            win.removeEventListener('scroll', onWindowScroll, { capture: true });
            win.removeEventListener('resize', update);
            watch?.disconnect();
            track?.removeEventListener('scroll', onTrackScroll);
            bar?.remove();
            bar = track = content = null;
        });
    }

    /** The column drag: it reads the presses on header cells. @internal */
    protected readonly drag = new DataGridColumnDrag(this.host.nativeElement, this.grid);
    /** The drag of rows: the handle of a row, the source of a drag between grids and the drop a grid takes. @internal */
    protected readonly rowDrag = new DataGridRowDrag(this.host.nativeElement, this.grid);

    constructor() {
        super();
        const element = this.host.nativeElement;
        this.grid.container.set(element);
        inject(DestroyRef).onDestroy(() => {
            this.drag.destroy();
            this.rowDrag.destroy();
        });
        effect(() => this.grid.containerFillWidth.set(this.fillWidth()));
        const destroy = inject(DestroyRef);
        const measure = () => {
            this.grid.engine.setViewport({ height: element.clientHeight, scrollLeft: Math.abs(element.scrollLeft), scrollTop: element.scrollTop, width: element.clientWidth });
        };
        const onScroll = () => {
            measure();
            this.grid.scrolling.set(true);
            clearTimeout(this.#timer);
            this.#timer = setTimeout(() => this.grid.scrolling.set(false), 150);
        };
        element.addEventListener('scroll', onScroll, { passive: true });
        afterNextRender(() => measure());
        const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => measure());
        observer?.observe(element);
        this.#mountStickyScrollbar(element);
        destroy.onDestroy(() => {
            element.removeEventListener('scroll', onScroll);
            observer?.disconnect();
            clearTimeout(this.#timer);
            if (this.grid.container() === element) this.grid.container.set(null);
        });
        effect(() => {
            // The engine needs the height of the whole grid when the container does not scroll.
            if (!this.autoHeight()) return;
            this.grid.orderTick();
            const total = this.grid.window().scrollHeight + this.grid.headerHeight();
            untracked(() => this.grid.engine.setViewport({ height: total + 1 }));
        });
    }
}

/**
 * The element that scrolls. It reports its size and its scroll position to the grid, which draws only the rows and columns in view, so it
 * needs a height.
 *
 * @group Components
 */
@Component({
    selector: 'p-data-grid-table-container',
    standalone: true,
    exportAs: 'pDataGridTableContainer',
    template: `<ng-content />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridTableContainerDirective, useExisting: forwardRef(() => DataGridTableContainer) }]
})
export class DataGridTableContainer extends DataGridTableContainerDirective {}

/** The shared code of `p-data-grid-table` and `[pDataGridTable]`. */
@Directive({
    selector: '[pDataGridTable]',
    standalone: true,
    exportAs: 'pDataGridTable',
    host: {
        '[attr.role]': 'role()',
        '[attr.aria-rowcount]': 'rowCount()',
        '[attr.aria-colcount]': 'colCount()',
        '[attr.aria-label]': 'grid.ariaLabel() ?? null',
        '[attr.aria-labelledby]': 'grid.ariaLabelledby() ?? null',
        '[attr.aria-multiselectable]': 'grid.selectionMode() === "multiple" ? "true" : null',
        '[attr.aria-readonly]': 'readonlyTable()',
        '[attr.aria-busy]': 'grid.busy() ? "true" : null',
        '[attr.data-frozen-columns]': 'frozen() ? "" : null',
        '[style.width.px]': 'grid.gridLayout().tableWidth',
        '(keydown)': 'onKeydown($event)',
        '(click)': 'onClick($event)',
        '(dblclick)': 'onDoubleClick($event)',
        '(contextmenu)': 'onContextMenu($event)',
        '(pointermove)': 'onPointerMove($event)',
        '(pointerleave)': 'onPointerLeave()',
        '(focusin)': 'onFocusIn($event)'
    }
})
export class DataGridTableDirective extends DataGridPartBase {
    readonly partName = 'table';
    private readonly uid = `p-data-grid-table-${Math.random().toString(36).slice(2, 8)}`;

    /** `false` while the grid edits, as in the original. */
    protected readonly readonlyTable = computed(() => {
        this.grid.editTick();
        return this.grid.engine.use('editing')?.getOptions().mode ? 'false' : 'true';
    });
    protected readonly role = computed(() => {
        this.grid.orderTick();
        const engine = this.grid.engine;
        const grouped = engine.hasPlugin('group') && (engine.use('group')?.getGroupBy().length ?? 0) > 0;
        return grouped || engine.hasPlugin('tree') || engine.hasPlugin('detail') || engine.use('pivot')?.isActive() ? 'treegrid' : 'grid';
    });
    protected readonly rowCount = computed(() => {
        this.grid.orderTick();
        this.grid.viewportTick();
        this.grid.requestTick();
        // ARIA: -1 while the total is not known (infinite scroll with more rows to come).
        if (this.grid.engine.hasMoreRows()) return -1;
        // A paged grid counts every row of its pages, as the row indices of the rows do.
        const paged = this.grid.engine.use('pagination')?.getState();
        const rows = paged?.paginator ? paged.totalRecords : this.grid.engine.getRowCount();
        return rows + this.grid.engine.options.headerRows;
    });
    protected readonly colCount = computed(() => {
        this.grid.columnsTick();
        return this.grid.engine.columns.visible().length;
    });
    protected readonly frozen = computed(() => {
        this.grid.columnsTick();
        return this.grid.engine.columns.frozenStart().length + this.grid.engine.columns.frozenEnd().length > 0;
    });
    protected readonly vars = computed(() => this.grid.gridLayout().vars);
    protected readonly tracks = computed(() => this.grid.gridLayout().template);

    constructor() {
        super();
        this.host.nativeElement.id = this.uid;
    }

    private cellOf(event: Event): { cell: HTMLElement; row: HTMLElement | null; head: boolean } | null {
        const target = event.target as HTMLElement | null;
        if (!target?.closest) return null;
        const cell = target.closest<HTMLElement>('[data-part="cell"], [data-part="thead-cell"], [data-part="group-cell"], [data-part="detail-cell"]');
        if (!cell || cell.closest('[data-part="table"]') !== this.host.nativeElement) return null;
        const head = cell.getAttribute('data-part') === 'thead-cell';
        return { cell, head, row: head ? null : cell.closest<HTMLElement>('[data-part="row"], [data-part="group-row"], [data-part="group-footer"], [data-part="detail-row"]') };
    }

    private static interactive(event: Event, stop: HTMLElement): boolean {
        let node = event.target as HTMLElement | null;
        while (node && node !== stop) {
            if (node.matches?.('button, a[href], input, select, textarea, label, [role="checkbox"], [role="button"], [data-part="column-resizer"], [contenteditable="true"]')) return true;
            node = node.parentElement;
        }
        return false;
    }

    protected onFocusIn(event: FocusEvent): void {
        const found = this.cellOf(event);
        if (!found || event.target !== found.cell) return;
        const engine = this.grid.engine;
        const field = found.cell.getAttribute('data-field');
        if (!field) return;
        if (found.head) engine.focusHeaderCell(field);
        else if (found.row) {
            const key = engine.getKey(Number(found.row.getAttribute('data-index')));
            engine.focusCell(key, field);
        }
    }

    protected onKeydown(event: KeyboardEvent): void {
        if (handleGroupHeaderKey(event, this.host.nativeElement, this.grid)) return;
        const found = this.cellOf(event);
        const target = event.target as HTMLElement;
        if (!found) return;
        // A press on the sort button leaves the focus on the button, as in the original: its arrow keys move the grid focus, Enter and Space press the button.
        const fromSortButton = found.head && target !== found.cell && target.matches('[data-part="sort-button"]');
        if (event.target !== found.cell && !fromSortButton) return;
        const engine = this.grid.engine;
        const field = found.cell.getAttribute('data-field');
        if (found.head && field && !fromSortButton && (event.key === 'Enter' || event.key === ' ') && !event.ctrlKey && !event.metaKey && !event.altKey) {
            if (engine.columns.def(field)?.sortable !== false && target.querySelector('[data-part="sort"]')) {
                engine.toggleSort(field, { ctrlKey: event.ctrlKey, metaKey: event.metaKey, shiftKey: event.shiftKey }, event);
                event.preventDefault();
                return;
            }
        }
        if (found.head && field && (event.ctrlKey || event.metaKey) && event.shiftKey && (event.key === 'ArrowLeft' || event.key === 'ArrowRight') && this.grid.reorderableColumns()) {
            const reorder = engine.use('columnReorder');
            if (reorder) {
                const step = (event.key === 'ArrowRight' ? 1 : -1) * (engine.options.rtl ? -1 : 1);
                reorder.nudge(field, step as 1 | -1);
                event.preventDefault();
                this.grid.focusActive();
                return;
            }
        }
        if (fromSortButton && (event.key === 'Enter' || event.key === ' ')) return;
        const result = engine.handleKey({ altKey: event.altKey, code: event.code, ctrlKey: event.ctrlKey, key: event.key, metaKey: event.metaKey, shiftKey: event.shiftKey });
        if (result.selectionChanged) engine.notifySelectionByUser('row', event);
        if (result.handled) {
            event.preventDefault();
            this.grid.focusActive();
        }
    }

    protected onClick(event: MouseEvent): void {
        const found = this.cellOf(event);
        if (!found) return;
        const engine = this.grid.engine;
        const field = found.cell.getAttribute('data-field');
        if (!field) return;
        if (found.head) {
            if (!DataGridTable.interactive(event, found.cell)) {
                engine.focusHeaderCell(field);
            }
            return;
        }
        if (!found.row) return;
        const index = Number(found.row.getAttribute('data-index'));
        const key = engine.getKey(index);
        if (!DataGridTable.interactive(event, found.row)) {
            engine.focusCell(key, field);
            if (this.grid.selectionMode() && found.row.getAttribute('data-part') === 'row') {
                const unit = this.grid.selectionUnit();
                const changed = engine.selectFromClick(key, unit === 'row' ? null : field, { ctrlKey: event.ctrlKey, metaKey: event.metaKey, shiftKey: event.shiftKey }, 'row');
                if (changed) engine.notifySelectionByUser('row', event);
            }
            this.grid.focusActive();
        } else {
            // A press on a button, a checkbox or a link inside a cell keeps the focus there, but the cell becomes the tab stop of the grid.
            // The edit button of a row is the exception: it already made the cell the edit opened on the active one, and that stays.
            if (!(event.target as HTMLElement | null)?.closest('[data-part="row-editor-init"]')) engine.focusCell(key, field);
        }
        if (found.row.getAttribute('data-part') !== 'row') return;
        engine.events.emit('rowClick', { data: engine.getItem(index), field, index, key, originalEvent: event });
    }

    protected onDoubleClick(event: MouseEvent): void {
        const found = this.cellOf(event);
        if (!found?.row) return;
        const engine = this.grid.engine;
        const index = Number(found.row.getAttribute('data-index'));
        // A double click on the label of a group row opens or closes the group.
        if (found.cell.getAttribute('data-part') === 'group-cell' && found.row.getAttribute('data-part') === 'group-row') {
            engine.toggleRow(index, undefined, true);
            return;
        }
        if (found.row.getAttribute('data-part') !== 'row') return;
        engine.events.emit('rowDoubleClick', { data: engine.getItem(index), field: found.cell.getAttribute('data-field'), index, key: engine.getKey(index), originalEvent: event });
    }

    protected onContextMenu(event: MouseEvent): void {
        const found = this.cellOf(event);
        if (!found?.row) return;
        const engine = this.grid.engine;
        const index = Number(found.row.getAttribute('data-index'));
        engine.events.emit('rowContextMenu', { data: engine.getItem(index), field: found.cell.getAttribute('data-field'), index, key: engine.getKey(index), originalEvent: event });
    }

    protected onPointerMove(event: PointerEvent): void {
        const found = this.cellOf(event);
        if (!found) return;
        // The original writes `data-hover` on the row under the pointer whether or not `rowHover` is set (the attribute only styles with it, group rows always).
        this.grid.hoverIndex.set(found.row ? Number(found.row.getAttribute('data-index')) : -1);
        if (this.grid.columnHover()) this.grid.hoverField.set(found.cell.getAttribute('data-field'));
    }

    protected onPointerLeave(): void {
        this.grid.hoverIndex.set(-1);
        this.grid.hoverField.set(null);
    }
}

/**
 * The table: the ARIA grid. It takes the keyboard, the clicks and the pointer of every cell and row.
 *
 * @group Components
 */
@Component({
    selector: 'p-data-grid-table',
    standalone: true,
    exportAs: 'pDataGridTable',
    template: `<ng-content />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridTableDirective, useExisting: forwardRef(() => DataGridTable) }]
})
export class DataGridTable extends DataGridTableDirective {}

/** The shared code of `p-data-grid-thead` and `[pDataGridThead]`. */
@Directive({
    selector: '[pDataGridThead]',
    standalone: true,
    exportAs: 'pDataGridThead',
    host: { role: 'rowgroup', '[attr.data-visually-hidden]': 'visuallyHidden() ? "" : null' }
})
export class DataGridTheadDirective extends DataGridPartBase {
    readonly partName = 'thead';
    /** Hides the header from sight and keeps it for assistive technology. @group Props */
    readonly visuallyHidden = input(false, { transform: booleanAttribute });

    constructor() {
        super();
        // The header rows that show set the count the body rows number from: column groups and a pivot add rows.
        afterEveryRender(() => {
            const rows = this.host.nativeElement.querySelectorAll('[data-part="thead-row"]:not([data-pivot-hidden])').length;
            if (rows > 0 && rows !== this.grid.engine.options.headerRows) {
                this.grid.engine.setOptions({ headerRows: rows });
                this.grid.viewportTick.update((n) => n + 1);
            }
        });
    }
}

/** The header: the rows of header cells. It sticks to the top. @group Components */
@Component({
    selector: 'p-data-grid-thead',
    standalone: true,
    exportAs: 'pDataGridThead',
    template: `<ng-content />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridTheadDirective, useExisting: forwardRef(() => DataGridThead) }]
})
export class DataGridThead extends DataGridTheadDirective {}

/** The shared code of `p-data-grid-thead-row` and `[pDataGridTheadRow]`. */
@Directive({
    selector: '[pDataGridTheadRow]',
    standalone: true,
    exportAs: 'pDataGridTheadRow',
    host: {
        role: 'row',
        '[attr.aria-rowindex]': 'pivotHidden() ? null : rowIndex()',
        '[attr.data-pivot-hidden]': 'pivotHidden() ? "" : null',
        '[style.grid-template-columns]': 'tracks()'
    }
})
export class DataGridTheadRowDirective extends DataGridPartBase {
    readonly partName = 'thead-row';
    private readonly cells = contentChildren(
        forwardRef(() => DataGridTheadCellDirective),
        { descendants: true }
    );
    private readonly generated = inject(DATA_GRID_GENERATED_HEADER, { optional: true });
    protected readonly vars = computed(() => this.grid.gridLayout().vars);
    protected readonly tracks = computed(() => this.grid.gridLayout().template);
    /** The place of the row among the header rows, from 1. */
    protected readonly rowIndex = signal(1);
    /** The declared row hides while the pivot draws its own header rows. */
    protected readonly pivotHidden = computed(() => {
        if (this.generated) return false;
        this.grid.columnsTick();
        this.grid.orderTick();
        return this.grid.engine.use('pivot')?.isActive() === true;
    });

    /**
     * Keeps the declared header cells in the order of the columns, as the original does after a column move, so the reading order of the header
     * follows what is on screen. It runs after every render, so a block of the template that adds a cell is put in its place at once.
     */
    private sortCells(): void {
        const host = this.host.nativeElement;
        const cells: HTMLElement[] = [];
        for (let node = host.firstChild; node; node = node.nextSibling) {
            if (node.nodeType === 1) cells.push(node as HTMLElement);
        }
        if (cells.length < 2) return;
        const indexOf = (cell: HTMLElement): number => {
            const value = cell.getAttribute('aria-colindex');
            return value === null ? Number.NaN : Number(value);
        };
        // A hidden cell has no column index: it keeps its place right after the cell before it, so the others still sort.
        let before = 0;
        const keyed = cells.map((cell) => {
            const own = indexOf(cell);
            if (Number.isNaN(own)) return { cell, index: before + 0.5 };
            before = own;
            return { cell, index: own };
        });
        const sorted = [...keyed].sort((a, b) => a.index - b.index);
        if (sorted.every((item, i) => item.cell === cells[i])) return;
        const anchor = cells[cells.length - 1]?.nextSibling ?? null;
        for (const item of sorted) host.insertBefore(item.cell, anchor);
    }

    constructor() {
        super();
        afterEveryRender(() => {
            const thead = this.host.nativeElement.closest('[data-part="thead"]');
            if (!thead) return;
            const rows = Array.from(thead.querySelectorAll('[data-part="thead-row"]:not([data-pivot-hidden])'));
            const at = rows.indexOf(this.host.nativeElement) + 1;
            if (at > 0 && at !== this.rowIndex()) this.rowIndex.set(at);
            if (!this.generated) this.sortCells();
        });
        effect(() => {
            if (this.generated) return;
            const fields = this.cells()
                .map((cell) => {
                    try {
                        return cell.field();
                    } catch {
                        // The inputs of a cell reach it after the cell exists: the order is set again when they have.
                        return '';
                    }
                })
                .filter((field): field is string => !!field);
            untracked(() => this.grid.engine.columns.setOrder(fields));
        });
    }
}

/** A row of header cells. The order of its cells is the order of the columns. @group Components */
@Component({
    selector: 'p-data-grid-thead-row',
    standalone: true,
    exportAs: 'pDataGridTheadRow',
    template: `<ng-content />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridTheadRowDirective, useExisting: forwardRef(() => DataGridTheadRow) }]
})
export class DataGridTheadRow extends DataGridTheadRowDirective {}

/** The shared code of `p-data-grid-thead-title` and `[pDataGridTheadTitle]`. */
@Directive({
    selector: '[pDataGridTheadTitle]',
    standalone: true,
    exportAs: 'pDataGridTheadTitle',
    host: { '[attr.id]': 'id' }
})
export class DataGridTheadTitleDirective extends DataGridPartBase {
    readonly partName = 'thead-title';
    private static counter = 0;
    readonly id = `p-data-grid-thead-title-${DataGridTheadTitle.counter++}`;
    private readonly cell = inject(DATA_GRID_THEAD_CELL_CONTEXT, { optional: true });

    constructor() {
        super();
        afterEveryRender(() => {
            const text = this.host.nativeElement.textContent?.trim() ?? '';
            if (this.cell) this.cell.setTitle(text, this.id);
        });
    }
}

/** The text of a header cell: it names the column. @group Components */
@Component({
    selector: 'p-data-grid-thead-title',
    standalone: true,
    exportAs: 'pDataGridTheadTitle',
    template: `<ng-content />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridTheadTitleDirective, useExisting: forwardRef(() => DataGridTheadTitle) }]
})
export class DataGridTheadTitle extends DataGridTheadTitleDirective {}

/** The shared code of `p-data-grid-thead-cell` and `[pDataGridTheadCell]`. */
@Directive({
    selector: '[pDataGridTheadCell]',
    standalone: true,
    exportAs: 'pDataGridTheadCell',
    providers: [{ provide: DATA_GRID_THEAD_CELL_CONTEXT, useFactory: () => inject(DataGridTheadCellDirective).context }],
    host: {
        role: 'columnheader',
        '[attr.data-field]': 'field()',
        '[attr.aria-colindex]': 'info()?.index',
        '[attr.aria-labelledby]': 'titleId()',
        '[attr.aria-sort]': 'ariaSort()',
        '[attr.data-placed]': 'placed() ? "" : null',
        '[attr.data-selection-cell]': 'selectionCell() ? "" : null',
        '[attr.data-align]': 'align()',
        '[attr.data-frozen]': 'info()?.side || null',
        '[attr.data-frozen-seam]': 'info()?.seam ? "" : null',
        '[attr.data-hidden]': 'hidden() ? "" : null',
        '[attr.data-hover]': 'columnHovered() ? "" : null',
        '[attr.aria-describedby]': 'null',
        '[attr.tabindex]': 'tabStop() ? 0 : null',
        '[style]': 'style()'
    }
})
export class DataGridTheadCellDirective extends DataGridPartBase {
    /** Whether the cell holds the selection control of the row: the checkbox column. @internal */
    protected readonly selectionCell = signal(false);
    readonly partName = 'thead-cell';

    /** The property of the row the column shows. @group Props */
    readonly field = input.required<string>();
    /** What a group row and the footer show in this column. @group Props */
    readonly aggregate = input<DataGridColumnDef['aggregate']>(undefined);
    /** Alignment of the cells. @group Props */
    readonly align2 = input<'start' | 'center' | 'end' | undefined>(undefined, { alias: 'align' });
    /** Alignment of the header only. @group Props */
    readonly alignHeader = input<'start' | 'center' | 'end' | undefined>(undefined);
    /** Number of columns the header cell covers. @group Props */
    readonly colSpan = input(1, { transform: numberAttribute });
    /** Orders two values of the column, written for ascending order. @group Props */
    readonly comparator = input<DataGridColumnDef['comparator']>(undefined);
    /** The data type of the column. @group Props */
    readonly dataType = input<string | undefined>(undefined);
    /** A sentence about the column. @group Props */
    readonly description = input<string | undefined>(undefined);
    /** Whether the cells can be edited. @group Props */
    readonly editable = input<boolean | undefined>(undefined, { transform: optionalBoolean });
    /** Whether the column is in an export. @group Props */
    readonly exportable = input<boolean | undefined>(undefined, { transform: optionalBoolean });
    /** The format of an Excel cell. @group Props */
    readonly exportFormat = input<string | undefined>(undefined);
    /** The header text of an export. @group Props */
    readonly exportHeader = input<string | undefined>(undefined);
    /** Whether the column can be filtered. @group Props */
    readonly filterable = input<boolean | undefined>(undefined, { transform: optionalBoolean });
    /** A share of the width the other columns leave. @group Props */
    readonly flex = input<number | undefined>(undefined, { transform: optionalNumber });
    /** How the values are written through `Intl`. @group Props */
    readonly format = input<DataGridColumnDef['format']>(undefined);
    /** The edge the column is frozen to. @group Props */
    readonly frozen = input<false | 'start' | 'end' | undefined, boolean | string | undefined>(undefined, { transform: frozenAttribute });
    /** Whether the column shows under a collapsible group. @group Props */
    readonly groupShow = input<'open' | 'closed' | undefined>(undefined);
    /** Whether the column starts hidden. @group Props */
    readonly hidden2 = input<boolean | undefined>(undefined, { alias: 'hidden', transform: optionalBoolean });
    /** Width in px below which the grid hides the column. @group Props */
    readonly hideBelow = input<number | undefined>(undefined, { transform: optionalNumber });
    /** Largest width in px. @group Props */
    readonly maxWidth = input<number | undefined>(undefined, { transform: optionalNumber });
    /** Smallest width in px. @group Props */
    readonly minWidth = input<number | undefined>(undefined, { transform: optionalNumber });
    /** Whether the column can be moved. @group Props */
    readonly reorderable = input<boolean | undefined>(undefined, { transform: optionalBoolean });
    /** Whether the column can be resized. @group Props */
    readonly resizable = input<boolean | undefined>(undefined, { transform: optionalBoolean });
    /** Whether the cells name their row for assistive technology. @group Props */
    readonly rowHeader = input<boolean | undefined>(undefined, { transform: optionalBoolean });
    /** Number of header rows the cell covers. @group Props */
    readonly rowSpan = input(1, { transform: numberAttribute });
    /** Whether the column can be sorted. @group Props */
    readonly sortable = input<boolean | undefined>(undefined, { transform: optionalBoolean });
    /** Returns the tooltip of a cell. @group Props */
    readonly tooltip = input<DataGridColumnDef['tooltip']>(undefined);
    /** Returns the text of a value. @group Props */
    readonly valueFormatter = input<DataGridColumnDef['valueFormatter']>(undefined);
    /** Returns the value of the column for a row. @group Props */
    readonly valueGetter = input<DataGridColumnDef['valueGetter']>(undefined);
    /** Reads the text a user typed. @group Props */
    readonly valueParser = input<DataGridColumnDef['valueParser']>(undefined);
    /** Writes an edited value. @group Props */
    readonly valueSetter = input<DataGridColumnDef['valueSetter']>(undefined);
    /** Width in px. @group Props */
    readonly width = input<number | undefined>(undefined, { transform: optionalNumber });

    private readonly titleText = signal<string | undefined>(undefined);
    protected readonly titleId = signal<string | null>(null);
    protected readonly custom = signal(false);

    private readonly sortParts = signal(0);

    readonly context: DataGridTheadCellContext & { setTitle(text: string, id: string): void } = {
        sortParts: this.sortParts,
        field: computed(() => this.field()),
        setTitle: (text, id) => {
            if (this.titleText() !== text) this.titleText.set(text);
            if (this.titleId() !== id) this.titleId.set(id);
        },
        title: computed(() => this.titleText() ?? this.field())
    };

    protected readonly title = computed(() => {
        this.grid.columnsTick();
        return this.grid.engine.titleOf(this.field());
    });
    protected readonly info = computed(() => this.grid.gridLayout().columns.get(this.field()));
    protected readonly placed = computed(() => this.grid.gridLayout().rendered.includes(this.field()));
    protected readonly hidden = computed(() => {
        this.grid.columnsTick();
        return this.grid.engine.columns.get(this.field())?.hidden ?? false;
    });
    protected readonly align = computed(() => {
        const own = this.align2() ?? this.alignHeader();
        if (own) return own;
        this.grid.columnsTick();
        const def = this.grid.engine.columns.def(this.field());
        if (def?.align) return def.align;
        return def?.dataType === 'number' || def?.dataType === 'bigint' ? 'end' : null;
    });
    protected readonly ariaSort = computed(() => {
        this.grid.sortTick();
        this.grid.columnsTick();
        if (this.sortParts() === 0) return null;
        return this.grid.engine.use('sort')?.getHeaderProps(this.field()).ariaSort ?? null;
    });
    protected readonly columnHovered = computed(() => this.grid.columnHover() && this.grid.hoverField() === this.field());
    protected readonly tabStop = computed(() => {
        const stop = this.grid.tabStop();
        return stop !== null && stop.row < 0 && stop.field === this.field();
    });

    protected readonly style = computed(() => {
        const info = this.info();
        const style: Record<string, string> = info?.side || !this.grid.resizableColumns() ? {} : { position: 'relative' };
        if (!this.placed()) return style;
        const index = this.grid.gridLayout().vars[`--px-data-grid-col-${dataGridVarNameOf(this.field())}`];
        if (index) style['grid-column'] = index;
        if (info?.side === 'start') {
            style['inset-inline-start'] = `${info.inset}px`;
        } else if (info?.side === 'end') {
            style['inset-inline-end'] = `${info.inset}px`;
        }
        return style;
    });

    /** The definition of the column this cell declares. */
    private readonly definition = computed<DataGridColumnDef>(() => {
        const def: Record<string, unknown> = { field: this.field() };
        const set = (name: string, value: unknown) => {
            if (value !== undefined) def[name] = value;
        };
        set('aggregate', this.aggregate());
        set('align', this.align2());
        set('comparator', this.comparator());
        set('dataType', this.dataType() === 'numeric' ? 'number' : this.dataType() === 'text' ? 'string' : this.dataType());
        set('description', this.description());
        set('editable', this.editable());
        set('exportable', this.exportable());
        set('exportFormat', this.exportFormat());
        set('exportHeader', this.exportHeader());
        set('filterable', this.filterable());
        set('flex', this.flex());
        set('format', this.format());
        set('frozen', this.frozen());
        set('groupShow', this.groupShow());
        set('header', this.titleText());
        set('hidden', this.hidden2());
        set('hideBelow', this.hideBelow());
        set('maxWidth', this.maxWidth());
        set('minWidth', this.minWidth());
        set('reorderable', this.reorderable());
        set('resizable', this.resizable());
        set('rowHeader', this.rowHeader());
        set('sortable', this.sortable());
        set('tooltip', this.tooltip());
        set('valueFormatter', this.valueFormatter());
        set('valueGetter', this.valueGetter());
        set('valueParser', this.valueParser());
        set('valueSetter', this.valueSetter());
        set('width', this.width());
        return def as unknown as DataGridColumnDef;
    });

    constructor() {
        super();
        afterNextRender(() => this.selectionCell.set(this.host.nativeElement.querySelector('[data-part="selection"], [data-part="selection-checkbox-ui"]') !== null));
        const generated = inject(DATA_GRID_GENERATED_HEADER, { optional: true });
        effect((onCleanup) => {
            // A header cell the pivot generates describes a column the pivot already registered.
            if (generated) return;
            const def = this.definition();
            const stop = untracked(() => this.grid.engine.registerColumn(def));
            onCleanup(stop);
        });
    }

    /** Whether the directive writes the title itself: the tag draws it in its template. @internal */
    protected drawsText = true;

    ngAfterContentInit(): void {
        const custom = hasContent(this.host.nativeElement);
        this.custom.set(custom);
        if (!custom && this.drawsText) drawText(this.host.nativeElement, this.injector, () => this.title());
    }
}

/**
 * A header cell declares a column: its `field` names the data the column shows, and its other inputs set how the data is sized, sorted,
 * aligned and formatted.
 *
 * @group Components
 */
@Component({
    selector: 'p-data-grid-thead-cell',
    standalone: true,
    exportAs: 'pDataGridTheadCell',
    template: `<ng-content />
        @if (!custom()) {
            <ng-container>{{ title() }}</ng-container>
        }`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [
        { provide: DATA_GRID_THEAD_CELL_CONTEXT, useFactory: () => inject(DataGridTheadCellDirective).context },
        { provide: DataGridTheadCellDirective, useExisting: forwardRef(() => DataGridTheadCell) }
    ]
})
export class DataGridTheadCell extends DataGridTheadCellDirective {
    constructor() {
        super();
        this.drawsText = false;
    }
}

function optionalBoolean(value: unknown): boolean | undefined {
    return value === undefined || value === null ? undefined : booleanAttribute(value);
}

function optionalNumber(value: unknown): number | undefined {
    return value === undefined || value === null || value === '' ? undefined : numberAttribute(value);
}

function frozenAttribute(value: boolean | string | undefined): false | 'start' | 'end' | undefined {
    if (value === undefined || value === null) return undefined;
    if (value === false || value === 'false' || value === 'none') return false;
    if (value === 'end') return 'end';
    return 'start';
}

// ---------------------------------------------------------------------------------------------------------------------------------------
// Footer, empty state, loading, error and the regions around the table
// ---------------------------------------------------------------------------------------------------------------------------------------

/** The shared code of `p-data-grid-header` and `[pDataGridHeader]`. */
@Directive({
    selector: '[pDataGridHeader]',
    standalone: true,
    exportAs: 'pDataGridHeader'
})
export class DataGridHeaderDirective extends DataGridPartBase {
    readonly partName = 'header';
}

/** A region above the table, such as a toolbar. @group Components */
@Component({
    selector: 'p-data-grid-header',
    standalone: true,
    exportAs: 'pDataGridHeader',
    template: `<ng-content />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridHeaderDirective, useExisting: forwardRef(() => DataGridHeader) }]
})
export class DataGridHeader extends DataGridHeaderDirective {}

/** The shared code of `p-data-grid-footer` and `[pDataGridFooter]`. */
@Directive({
    selector: '[pDataGridFooter]',
    standalone: true,
    exportAs: 'pDataGridFooter'
})
export class DataGridFooterDirective extends DataGridPartBase {
    readonly partName = 'footer';
}

/** A region under the table. @group Components */
@Component({
    selector: 'p-data-grid-footer',
    standalone: true,
    exportAs: 'pDataGridFooter',
    template: `<ng-content />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridFooterDirective, useExisting: forwardRef(() => DataGridFooter) }]
})
export class DataGridFooter extends DataGridFooterDirective {}

/** The shared code of `p-data-grid-tfoot` and `[pDataGridTfoot]`. */
@Directive({
    selector: '[pDataGridTfoot]',
    standalone: true,
    exportAs: 'pDataGridTfoot',
    host: { role: 'rowgroup' }
})
export class DataGridTfootDirective extends DataGridPartBase {
    readonly partName = 'tfoot';
}

/** The footer of the table: it sticks to the bottom. @group Components */
@Component({
    selector: 'p-data-grid-tfoot',
    standalone: true,
    exportAs: 'pDataGridTfoot',
    template: `<ng-content />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridTfootDirective, useExisting: forwardRef(() => DataGridTfoot) }]
})
export class DataGridTfoot extends DataGridTfootDirective {}

/** The shared code of `p-data-grid-tfoot-row` and `[pDataGridTfootRow]`. */
@Directive({
    selector: '[pDataGridTfootRow]',
    standalone: true,
    exportAs: 'pDataGridTfootRow',
    host: { role: 'row', '[style.display]': '"grid"', '[style.grid-template-columns]': 'tracks()', '[style]': 'vars()' }
})
export class DataGridTfootRowDirective extends DataGridPartBase {
    readonly partName = 'tfoot-row';
    protected readonly vars = computed(() => this.grid.gridLayout().vars);
    protected readonly tracks = computed(() => this.grid.gridLayout().template);
}

/** A row of the table footer. @group Components */
@Component({
    selector: 'p-data-grid-tfoot-row',
    standalone: true,
    exportAs: 'pDataGridTfootRow',
    template: `<ng-content />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridTfootRowDirective, useExisting: forwardRef(() => DataGridTfootRow) }]
})
export class DataGridTfootRow extends DataGridTfootRowDirective {}

/** The shared code of `p-data-grid-tfoot-cell` and `[pDataGridTfootCell]`. */
@Directive({
    selector: '[pDataGridTfootCell]',
    standalone: true,
    exportAs: 'pDataGridTfootCell',
    host: {
        role: 'gridcell',
        '[attr.data-field]': 'field()',
        '[attr.aria-colindex]': 'info()?.index',
        '[attr.aria-colspan]': 'colSpan() > 1 ? colSpan() : null',
        '[attr.data-placed]': 'info() ? "" : null',
        '[attr.data-frozen]': 'info()?.side || null',
        '[style]': 'style()'
    }
})
export class DataGridTfootCellDirective extends DataGridPartBase {
    readonly partName = 'tfoot-cell';
    /** The column of the cell. @group Props */
    readonly field = input.required<string>();
    /** Columns covered. @group Props */
    readonly colSpan = input(1, { transform: numberAttribute });
    /** Rows covered. @group Props */
    readonly rowSpan = input(1, { transform: numberAttribute });
    protected readonly info = computed(() => this.grid.gridLayout().columns.get(this.field()));
    protected readonly style = computed(() => {
        const column = this.grid.gridLayout().vars[`--px-data-grid-col-${dataGridVarNameOf(this.field())}`];
        const style: Record<string, string> = {};
        if (column) style['grid-column'] = this.colSpan() > 1 ? `${column.split(' / ')[0]} / span ${this.colSpan()}` : column;
        const info = this.info();
        if (info?.side === 'start') {
            style['inset-inline-start'] = `${info.inset}px`;
        }
        return style;
    });
}

/** A cell of the table footer. @group Components */
@Component({
    selector: 'p-data-grid-tfoot-cell',
    standalone: true,
    exportAs: 'pDataGridTfootCell',
    template: `<ng-content />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridTfootCellDirective, useExisting: forwardRef(() => DataGridTfootCell) }]
})
export class DataGridTfootCell extends DataGridTfootCellDirective {}

/** The shared code of `p-data-grid-footer-row` and `[pDataGridFooterRow]`. */
@Directive({
    selector: '[pDataGridFooterRow]',
    standalone: true,
    exportAs: 'pDataGridFooterRow',
    host: { role: 'row', '[attr.aria-rowindex]': 'ariaRowIndex()', '[style.grid-template-columns]': 'tracks()' }
})
export class DataGridFooterRowDirective extends DataGridPartBase {
    readonly partName = 'footer-row';
    protected readonly tracks = computed(() => this.grid.gridLayout().template);
    protected readonly fields = computed(() => this.grid.gridLayout().rendered);
    protected readonly ariaRowIndex = computed(() => {
        this.grid.orderTick();
        return this.grid.engine.getRowCount() + this.grid.engine.options.headerRows + 1;
    });
    /** The visible columns the label covers: the first one and those after it up to the first column with an aggregate (as a group row does). */
    protected readonly covered = computed<ReadonlyArray<string>>(() => {
        this.grid.columnsTick();
        const columns = this.grid.engine.columns;
        const visible = columns.visible();
        if (visible.length === 0) return [];
        let end = 1;
        while (end < visible.length && !columns.def(visible[end] as string)?.aggregate) end++;
        return visible.slice(0, end);
    });
    protected readonly firstField = computed(() => this.covered()[0] ?? '');
    protected readonly span = computed(() => this.covered().length);
    protected readonly labelWidth = computed(() => {
        const columns = this.grid.gridLayout().columns;
        let width = 0;
        for (const field of this.covered()) width += columns.get(field)?.width ?? 0;
        return `var(--px-data-grid-group-label-width, ${width}px)`;
    });
    /** Whether the row was given content for its label: without it the label reads the text for `total`. */
    protected readonly custom = signal(false);
    protected readonly defaultText = computed(() => this.grid.engine.localeText().total ?? 'Total');

    protected index(field: string): number | undefined {
        return this.grid.gridLayout().columns.get(field)?.index;
    }

    protected skipped(field: string): boolean {
        return this.covered().includes(field);
    }

    protected align(field: string): string | null {
        this.grid.columnsTick();
        const def = this.grid.engine.columns.def(field);
        if (def?.align) return def.align;
        return def?.dataType === 'number' || def?.dataType === 'bigint' ? 'end' : null;
    }

    protected total(field: string): string {
        this.grid.orderTick();
        this.grid.dataTick();
        const engine = this.grid.engine;
        const aggregate = engine.columns.def(field)?.aggregate;
        if (!aggregate) return '';
        return engine.formatValue(field, engine.total(field), 'aggregate');
    }

    protected style(field: string): Record<string, string> {
        return { 'grid-column': this.grid.gridLayout().vars[`--px-data-grid-col-${dataGridVarNameOf(field)}`] ?? 'dg-spacer' };
    }
}

/** A footer row that totals the columns: a label over the first columns (the text for `total`, or its content) and the aggregate of each column. @group Components */
@Component({
    selector: 'p-data-grid-footer-row',
    standalone: true,
    exportAs: 'pDataGridFooterRow',
    template: `
        <div role="gridcell" data-scope="datagrid" data-part="footer-cell" aria-colindex="1" [class]="grid.partClassOf('footer-cell')" [attr.aria-colspan]="span() > 1 ? span() : null" [attr.data-field]="firstField()" [style.width]="labelWidth()">
            <span data-scope="datagrid" data-part="group-label" [class]="grid.partClassOf('group-label')" #label
                ><ng-content />
                @if (checked() && !custom()) {
                    {{ defaultText() }}
                }
            </span>
        </div>
        @for (field of fields(); track field) {
            <div
                [class]="grid.partClassOf('cell')"
                data-scope="datagrid"
                data-part="cell"
                role="gridcell"
                [attr.data-field]="field"
                [attr.aria-colindex]="index(field)"
                [attr.data-align]="align(field)"
                [attr.data-skip]="skipped(field) ? '' : null"
                data-fast=""
                [style]="style(field)"
            >
                {{ skipped(field) ? '' : total(field) }}
            </div>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridFooterRowDirective, useExisting: forwardRef(() => DataGridFooterRow) }]
})
export class DataGridFooterRow extends DataGridFooterRowDirective {
    private readonly labelElement = viewChild<ElementRef<HTMLElement>>('label');
    /** The label is read once before it gets the default text, so that text is never mistaken for content. */
    protected readonly checked = signal(false);

    constructor() {
        super();
        afterNextRender(() => {
            const label = this.labelElement()?.nativeElement;
            this.custom.set(!!label && Array.from(label.childNodes).some((child) => child.nodeType === 1 || (child.nodeType === 3 && (child.textContent ?? '').trim() !== '')));
            this.checked.set(true);
        });
    }
}

/** The shared code of `p-data-grid-empty-tbody` and `[pDataGridEmptyTbody]`. */
@Directive({
    selector: '[pDataGridEmptyTbody]',
    standalone: true,
    exportAs: 'pDataGridEmptyTbody',
    host: {
        role: 'row',
        '[attr.hidden]': 'empty() ? null : ""',
        '[attr.aria-rowindex]': 'empty() ? grid.engine.options.headerRows + 1 : null',
        '[style.width.px]': 'grid.gridLayout().tableWidth'
    }
})
export class DataGridEmptyTbodyDirective extends DataGridPartBase {
    readonly partName = 'empty-tbody';
    protected readonly def = contentChild(DataGridEmptyDef);
    protected readonly empty = computed(() => {
        this.grid.orderTick();
        this.grid.dataTick();
        return this.grid.engine.getRowCount() === 0 && !this.grid.loading();
    });
    protected readonly colCount = computed(() => {
        this.grid.columnsTick();
        return Math.max(1, this.grid.engine.columns.visible().length);
    });
    protected readonly context = computed(() => {
        this.grid.filtersTick();
        const filtered = this.grid.engine.use('filter')?.isFiltered() ?? false;
        return { $implicit: { filtered }, filtered };
    });
    /** Whether a filter holds a value, to tell "no match" from "no data". */
    readonly filtered = computed(() => this.context().filtered);
    /** The cell the application writes by hand, if any. */
    protected readonly cell = contentChild<DataGridEmptyCellDirective>(forwardRef(() => DataGridEmptyCell));
}

/** The shared code of `p-data-grid-empty-cell` and `[pDataGridEmptyCell]`: the cell of the empty row, written by hand. It spans every visible column. */
@Directive({
    selector: '[pDataGridEmptyCell]',
    standalone: true,
    exportAs: 'pDataGridEmptyCell',
    host: { role: 'gridcell', 'aria-colindex': '1', '[attr.aria-colspan]': 'colCount()' }
})
export class DataGridEmptyCellDirective extends DataGridPartBase {
    readonly partName = 'empty-cell';
    protected readonly colCount = computed(() => {
        this.grid.columnsTick();
        return Math.max(1, this.grid.engine.columns.visible().length);
    });
}

/** The cell of the empty row, written by hand inside `p-data-grid-empty-tbody`. @group Components */
@Component({
    selector: 'p-data-grid-empty-cell',
    standalone: true,
    exportAs: 'pDataGridEmptyCell',
    template: `<ng-content />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridEmptyCellDirective, useExisting: forwardRef(() => DataGridEmptyCell) }]
})
export class DataGridEmptyCell extends DataGridEmptyCellDirective {}

/** The part shown while the view has no rows. Put it in the table, after the body. @group Components */
@Component({
    selector: 'p-data-grid-empty-tbody',
    standalone: true,
    exportAs: 'pDataGridEmptyTbody',
    imports: [NgTemplateOutlet],
    template: `
        <ng-template #content><ng-content /></ng-template>
        @if (cell()) {
            <ng-container *ngTemplateOutlet="content" />
        } @else {
            <div [class]="grid.partClassOf('empty-cell')" data-scope="datagrid" data-part="empty-cell" role="gridcell" aria-colindex="1" [attr.aria-colspan]="colCount()">
                @if (def(); as def) {
                    <ng-container *ngTemplateOutlet="def.template; context: context()" />
                }
                <ng-container *ngTemplateOutlet="content" />
            </div>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridEmptyTbodyDirective, useExisting: forwardRef(() => DataGridEmptyTbody) }]
})
export class DataGridEmptyTbody extends DataGridEmptyTbodyDirective {}

/** The viewport of the table container for the overlays: they cover the rows under the header. @internal */
function overlayStyle(grid: import('./datagrid-context').DataGridRootContext, host: HTMLElement): Record<string, string> {
    grid.viewportTick();
    const container = grid.container();
    const width = container?.clientWidth ?? 0;
    const height = container?.clientHeight ?? 0;
    // An overlay put after the table keeps the header in view; one put before it covers the whole container.
    let afterTable = false;
    for (let node = host.previousElementSibling; node; node = node.previousElementSibling) {
        if (node.getAttribute('data-part') === 'table') {
            afterTable = true;
            break;
        }
    }
    const top = afterTable ? grid.headerHeight() : 0;
    return { '--px-data-grid-overlay-height': `${Math.max(0, height - top)}px`, '--px-data-grid-overlay-top': `${top}px`, '--px-data-grid-overlay-width': `${width}px` };
}

/** The shared code of `p-data-grid-loading` and `[pDataGridLoading]`. */
@Directive({
    selector: '[pDataGridLoading]',
    standalone: true,
    exportAs: 'pDataGridLoading',
    host: { '[attr.hidden]': 'grid.loadingNow() ? null : ""', '[style]': 'overlay()' }
})
export class DataGridLoadingDirective extends DataGridPartBase {
    readonly partName = 'loading';
    protected readonly overlay = computed(() => overlayStyle(this.grid, this.host.nativeElement));
}

/** Covers the table while `loading` is on. @group Components */
@Component({
    selector: 'p-data-grid-loading',
    standalone: true,
    exportAs: 'pDataGridLoading',
    template: `<ng-content />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridLoadingDirective, useExisting: forwardRef(() => DataGridLoading) }]
})
export class DataGridLoading extends DataGridLoadingDirective {}

/** The shared code of `p-data-grid-error` and `[pDataGridError]`: shown while a block the view needs has failed. */
@Directive({
    selector: '[pDataGridError]',
    standalone: true,
    exportAs: 'pDataGridError',
    host: { '[attr.hidden]': 'failure() ? null : ""', '[style]': 'overlay()' }
})
export class DataGridErrorDirective extends DataGridPartBase {
    readonly partName = 'error';
    protected readonly overlay = computed(() => overlayStyle(this.grid, this.host.nativeElement));
    readonly def = contentChild(DataGridErrorDef);
    /** The request that failed as `{ error, block }`, or null. @group Props */
    readonly failure = computed(() => this.grid.serverState()?.failure ?? null);

    /** Asks again for the blocks that failed. */
    retry(): void {
        const active = document.activeElement;
        const inside = active === document.body || this.host.nativeElement.contains(active);
        this.grid.retryRequests();
        // The button goes away with the error: focus returns to the grid, as the original does.
        if (inside) this.grid.focusGrid();
    }

    protected readonly context = computed(() => {
        const failure = this.failure();
        const base = { block: failure?.block ?? 0, error: failure?.error, retry: () => this.retry() };
        return { $implicit: base, ...base };
    });
}

/** Shown when a request fails. @group Components */
@Component({
    selector: 'p-data-grid-error',
    standalone: true,
    exportAs: 'pDataGridError',
    imports: [NgTemplateOutlet],
    template: `
        <ng-content />
        @if (failure()) {
            @if (def(); as def) {
                <ng-container *ngTemplateOutlet="def.template; context: context()" />
            } @else if (!hasContent()) {
                {{ grid.engine.localeText().loadFailed }}
                <button #retryButton type="button" data-scope="datagrid" data-part="error-retry" [class]="grid.partClassOf('error-retry')" (click)="retry()">{{ grid.engine.localeText().retry }}</button>
            }
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridErrorDirective, useExisting: forwardRef(() => DataGridError) }]
})
export class DataGridError extends DataGridErrorDirective {
    private readonly retryButton = viewChild<ElementRef<HTMLElement>>('retryButton');
    protected readonly hasContent = signal(false);

    constructor() {
        super();
        afterNextRender(() => {
            const element = this.host.nativeElement;
            this.hasContent.set(Array.from(element.childNodes).some((node) => node.nodeType === 1 && (node as HTMLElement).getAttribute('data-part') !== 'error-retry'));
        });
        effect(() => {
            const button = this.retryButton()?.nativeElement;
            if (button) this.writePassThrough('retry', button, 'errorRetry');
        });
    }
}
