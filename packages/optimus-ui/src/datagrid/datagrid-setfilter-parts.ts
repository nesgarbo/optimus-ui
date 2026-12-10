import { ChangeDetectionStrategy, Component, DestroyRef, Directive, computed, effect, forwardRef, inject, input, numberAttribute, signal, untracked, booleanAttribute } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import type { DataGridColumnFilterMeta, DataGridDistinctValues, DataGridFilterConstraint, DataGridFilterMeta } from '@openng/optimus-ui/types/datagrid';
import { countText, distinctValues } from './core';
import { DATA_GRID_FILTER_CONTEXT, DATA_GRID_THEAD_CELL_CONTEXT } from './datagrid-context';
import { DataGridPartBase } from './datagrid-parts';

/**
 * The set filter: the distinct values of one column as a checklist, as a spreadsheet's filter does, and its preset UI.
 *
 * @module datagrid-setfilter-parts
 */

/** What a `values` callback is asked with. */
export interface DataGridSetFilterValuesParams {
    field: string;
    filters: DataGridFilterMeta;
    globalFilter: string | null;
    signal: AbortSignal;
}

/** The values a set filter lists instead of the rows' own: a list, or a callback that answers one. */
export type DataGridSetFilterValues = readonly unknown[] | ((params: DataGridSetFilterValuesParams) => readonly unknown[] | Promise<readonly unknown[]>);

/** One option of the list in view. */
export interface DataGridSetFilterItem {
    active: boolean;
    blank: boolean;
    count: number;
    countText: string;
    entry: number;
    id: string;
    position: number;
    selected: boolean;
    text: string;
    value: unknown;
}

interface Entry {
    blank: boolean;
    count: number;
    text: string;
    value: unknown;
}

let counter = 0;

/** The shared code of `p-data-grid-set-filter` and `[pDataGridSetFilter]`. */
@Directive({
    selector: '[pDataGridSetFilter]',
    standalone: true,
    exportAs: 'pDataGridSetFilter',
    host: {
        '[attr.data-field]': 'column() || null',
        '[attr.data-display]': 'mode()',
        '[attr.hidden]': 'enabled() ? null : ""',
        '[style.--px-data-grid-set-filter-item-height.px]': 'itemHeight()',
        '[style.--px-data-grid-set-filter-scroll-height.px]': 'scrollHeight()',
        '[style.--px-data-grid-set-filter-list-height.px]': 'listHeight()'
    }
})
export class DataGridSetFilterDirective extends DataGridPartBase {
    readonly partName = 'set-filter';
    private readonly headerCell = inject(DATA_GRID_THEAD_CELL_CONTEXT, { optional: true });
    private readonly filter = inject(DATA_GRID_FILTER_CONTEXT, { optional: true });
    private readonly uid = counter++;

    /** The column, or the enclosing filter part's or header cell's when unset. @group Props */
    readonly field = input<string | undefined>(undefined);
    /** Whether changes apply at once (`row`) or are staged until Apply (`menu`). @group Props */
    readonly display = input<'menu' | 'row' | undefined>(undefined);
    /** Whether to list only the values of the rows other filters keep. @group Props */
    readonly otherFilters = input(true, { transform: booleanAttribute });
    /** Height of an option in px. @group Props */
    readonly itemHeight = input(32, { transform: numberAttribute });
    /** The most the list grows to, in px, before it scrolls. @group Props */
    readonly scrollHeight = input(240, { transform: numberAttribute });
    /** The values to list instead of the rows' own. @group Props */
    readonly values = input<DataGridSetFilterValues | undefined>(undefined);

    /** The id for the listbox, which a search field names with `aria-controls`. */
    readonly listId = `p-data-grid-set-filter-${this.uid}`;
    /** Id of the text that says why Apply is disabled. */
    readonly reasonId = `${this.listId}-reason`;

    readonly column = computed(() => this.field() ?? this.filter?.field() ?? this.headerCell?.field() ?? '');
    readonly mode = computed<'menu' | 'row'>(() => this.display() ?? 'menu');
    readonly enabled = computed(() => {
        this.grid.columnsTick();
        const field = this.column();
        return field !== '' && this.grid.engine.getColumnDef(field)?.filterable !== false;
    });

    private readonly asked = signal<readonly unknown[] | null>(null);
    readonly loading = signal(false);
    readonly failed = signal(false);
    readonly query = signal('');
    readonly active = signal(-1);
    private readonly scrollTop = signal(0);
    private readonly checked = signal<ReadonlySet<number>>(new Set());
    #seeded = '';
    #started: 'all' | 'some' = 'all';
    #controller: AbortController | null = null;

    /** The distinct values of the column, null until the first build ends. */
    readonly list = computed<DataGridDistinctValues | null>(() => {
        if (!this.enabled()) return null;
        this.grid.dataTick();
        this.grid.filtersTick();
        const asked = this.values();
        const field = this.column();
        if (asked !== undefined) {
            const given = typeof asked === 'function' ? this.asked() : asked;
            if (!given) return null;
            const texts = given.map((v) => this.grid.engine.formatValue(field, v, 'label'));
            return {
                blanks: 0,
                count: () => 0,
                indexOf: (v) => given.indexOf(v),
                length: given.length,
                rows: 0,
                search: (t) => texts.flatMap((x, i) => (x.toLowerCase().includes(t.toLowerCase()) ? [i] : [])),
                text: (i) => texts[i] ?? '',
                value: (i) => given[i]
            };
        }
        return distinctValues(this.grid.engine, field, { otherFilters: this.otherFilters() });
    });

    /** Every entry of the list, with the blanks last. */
    private readonly entries = computed<readonly Entry[]>(() => {
        const list = this.list();
        if (!list) return [];
        const text = this.grid.engine.localeText();
        const out: Entry[] = [];
        for (let i = 0; i < list.length; i++) out.push({ blank: false, count: list.count(i), text: list.text(i), value: list.value(i) });
        if (list.blanks > 0) out.push({ blank: true, count: list.blanks, text: text.setFilterBlanks ?? '(Blanks)', value: null });
        return out;
    });

    /** The entries the search leaves, as positions in `entries`. */
    private readonly shown = computed<readonly number[]>(() => {
        const entries = this.entries();
        const query = this.query().trim().toLowerCase();
        const all = entries.map((_, i) => i);
        return query === '' ? all : all.filter((i) => (entries[i] as Entry).text.toLowerCase().includes(query));
    });

    readonly visibleCount = computed(() => this.shown().length);
    readonly totalHeight = computed(() => this.visibleCount() * this.itemHeight());
    readonly listHeight = computed(() => Math.min(this.scrollHeight(), this.totalHeight()));
    private readonly first = computed(() => Math.max(0, Math.floor(this.scrollTop() / this.itemHeight()) - 2));
    /** How far the first option rendered sits from the top of the list, in px. */
    readonly offset = computed(() => this.first() * this.itemHeight());
    readonly offsetTransform = computed(() => `translateY(${this.offset()}px)`);

    /** The options in view. */
    readonly items = computed<readonly DataGridSetFilterItem[]>(() => {
        const entries = this.entries();
        const shown = this.shown();
        const checked = this.checked();
        const text = this.grid.engine.localeText();
        const locale = this.grid.engine.getLocale();
        const from = this.first();
        const to = Math.min(shown.length, from + Math.ceil(this.scrollHeight() / this.itemHeight()) + 5);
        const out: DataGridSetFilterItem[] = [];
        for (let position = from; position < to; position++) {
            const index = shown[position] as number;
            const entry = entries[index] as Entry;
            out.push({
                active: this.active() === position,
                blank: entry.blank,
                count: entry.count,
                countText: entry.count > 0 ? countText(text.rowCount, entry.count, locale) : '',
                entry: index,
                id: `${this.listId}-${position}`,
                position,
                selected: checked.has(index),
                text: entry.text,
                value: entry.value
            });
        }
        return out;
    });

    /** The id of the active option, for the listbox's `aria-activedescendant`. */
    readonly activeId = computed(() => (this.active() >= 0 && this.active() < this.visibleCount() ? `${this.listId}-${this.active()}` : null));
    readonly listLabel = computed(() => {
        this.grid.columnsTick();
        return (this.grid.engine.localeText().setFilterValues ?? 'Values of {field}').replace('{field}', this.grid.engine.titleOf(this.column()));
    });
    readonly labels = computed(() => this.grid.engine.localeText());

    /** How the visible entries are checked. */
    readonly allState = computed<'all' | 'none' | 'some'>(() => {
        const shown = this.shown();
        const checked = this.checked();
        const on = shown.filter((i) => checked.has(i)).length;
        return on === 0 ? 'none' : on === shown.length ? 'all' : 'some';
    });
    /** Something is checked, so Apply names at least one value. */
    readonly canApply = computed(() => this.checked().size > 0);
    /** Whether to show an Apply button: always in menu display, in row display only while nothing is checked. */
    readonly showApply = computed(() => (this.mode() === 'menu' ? true : !this.canApply()));
    /** The count line or why the values are not there. */
    readonly status = computed(() => {
        const text = this.grid.engine.localeText();
        if (this.loading()) return text.setFilterLoading ?? 'Loading values';
        if (this.failed()) return 'The values could not be loaded';
        if (this.visibleCount() === 0) return text.setFilterNoMatches ?? 'No matches';
        return `${this.visibleCount()} ${this.visibleCount() === 1 ? 'value' : 'values'}`;
    });

    constructor() {
        super();
        // The checks follow the filter of the column: an `in` list checks its values, anything else reads as everything checked.
        effect(() => {
            const entries = this.entries();
            this.grid.filtersTick();
            const key = `${this.column()}|${entries.length}|${JSON.stringify(this.grid.engine.getFilters()[this.column()] ?? null)}`;
            untracked(() => {
                if (key === this.#seeded) return;
                this.#seeded = key;
                this.seed(entries);
            });
        });
        // A `values` callback is asked again when the other filters change.
        effect(() => {
            const asked = this.values();
            this.grid.filtersTick();
            const field = this.column();
            if (typeof asked !== 'function' || !field) return;
            untracked(() => {
                this.#controller?.abort();
                const controller = (this.#controller = new AbortController());
                this.loading.set(true);
                this.failed.set(false);
                const engine = this.grid.engine;
                void Promise.resolve(asked({ field, filters: engine.getFilters(), globalFilter: this.grid.globalFilter() ?? null, signal: controller.signal })).then(
                    (given) => {
                        if (controller.signal.aborted) return;
                        this.asked.set(given);
                        this.loading.set(false);
                    },
                    () => {
                        if (controller.signal.aborted) return;
                        this.failed.set(true);
                        this.loading.set(false);
                    }
                );
            });
        });
        inject(DestroyRef).onDestroy(() => this.#controller?.abort());
    }

    private seed(entries: readonly Entry[]): void {
        const meta = this.grid.engine.getFilters()[this.column()] as (DataGridColumnFilterMeta & { value?: unknown; rules?: readonly DataGridFilterConstraint[] }) | undefined;
        const rule: DataGridFilterConstraint | undefined = meta?.rules?.[0] ?? meta?.constraints?.[0] ?? (meta?.matchMode ? { matchMode: meta.matchMode, value: meta.value } : undefined);
        const set = new Set<number>();
        const listed = Array.isArray(rule?.value) ? (rule?.value as unknown[]) : null;
        const same = (a: unknown, b: unknown): boolean => (a instanceof Date && b instanceof Date ? a.getTime() === b.getTime() : a === b);
        entries.forEach((entry, i) => {
            const inList = listed ? listed.some((v) => same(v, entry.value) || (entry.blank && (v === null || v === '' || v === undefined))) : true;
            const checked = rule?.matchMode === 'notIn' ? !inList : rule?.matchMode === 'in' ? inList : true;
            if (checked) set.add(i);
        });
        this.#started = set.size === entries.length ? 'all' : 'some';
        this.checked.set(set);
    }

    /** Checks or unchecks one entry. */
    toggle(position: number): void {
        const index = this.shown()[position];
        if (index === undefined) return;
        const next = new Set(this.checked());
        if (next.has(index)) next.delete(index);
        else next.add(index);
        this.checked.set(next);
        if (this.mode() === 'row' && next.size > 0) this.apply();
    }

    /** Checks every entry the list shows, or unchecks them when all are checked. */
    toggleAll(): void {
        const next = new Set(this.checked());
        const shown = this.shown();
        if (this.allState() === 'all') for (const i of shown) next.delete(i);
        else for (const i of shown) next.add(i);
        this.checked.set(next);
        if (this.mode() === 'row' && next.size > 0) this.apply();
    }

    /** Writes the checked values as the column's filter. */
    apply(): void {
        const entries = this.entries();
        const checked = this.checked();
        if (checked.size === 0) return;
        const engine = this.grid.engine;
        const field = this.column();
        const meta: Record<string, unknown> = { ...engine.getFilters() };
        if (checked.size === entries.length) delete meta[field];
        else {
            const pick = (wanted: boolean): unknown[] => entries.flatMap((entry, i) => (checked.has(i) === wanted ? (entry.blank ? [null, ''] : [entry.value]) : []));
            meta[field] = this.#started === 'all' ? ({ matchMode: 'notIn', value: pick(false) } as never) : ({ matchMode: 'in', value: pick(true) } as never);
        }
        engine.setFilters(meta);
    }

    /** Removes the column's filter and checks every value again. */
    clear(): void {
        const engine = this.grid.engine;
        const meta: Record<string, unknown> = { ...engine.getFilters() };
        delete meta[this.column()];
        engine.setFilters(meta);
        this.seed(this.entries());
    }

    /** Narrows the list to the entries whose text holds `text`. */
    setQuery(text: string): void {
        this.query.set(text);
        this.active.set(-1);
    }

    onSearch(event: Event): void {
        this.setQuery((event.target as HTMLInputElement).value);
    }

    onSearchKey(event: KeyboardEvent): void {
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            this.active.set(this.visibleCount() > 0 ? Math.max(0, this.active()) : -1);
            const list = (event.currentTarget as HTMLElement).closest('[data-part="set-filter"]')?.querySelector<HTMLElement>('[role="listbox"]');
            list?.focus();
        } else if (event.key === 'Enter') {
            // Keeps exactly what the search found and applies it.
            event.preventDefault();
            const next = new Set<number>(this.shown());
            if (next.size === 0) return;
            this.checked.set(next);
            this.apply();
        }
    }

    onScroll(event: Event): void {
        this.scrollTop.set((event.target as HTMLElement).scrollTop);
    }

    onOptionClick(item: DataGridSetFilterItem): void {
        this.active.set(item.position);
        this.toggle(item.position);
    }

    onListKey(event: KeyboardEvent): void {
        const count = this.visibleCount();
        if (count === 0) return;
        const page = Math.max(1, Math.floor(this.scrollHeight() / this.itemHeight()) - 1);
        let next = this.active();
        switch (event.key) {
            case 'ArrowDown':
                next = Math.min(count - 1, next + 1);
                break;
            case 'ArrowUp':
                next = Math.max(0, next - 1);
                break;
            case 'Home':
                next = 0;
                break;
            case 'End':
                next = count - 1;
                break;
            case 'PageDown':
                next = Math.min(count - 1, next + page);
                break;
            case 'PageUp':
                next = Math.max(0, next - page);
                break;
            case ' ':
                event.preventDefault();
                if (next >= 0) this.toggle(next);
                return;
            case 'Enter':
                if (this.mode() === 'menu') {
                    event.preventDefault();
                    this.apply();
                }
                return;
            default:
                return;
        }
        event.preventDefault();
        this.active.set(next);
        const list = event.currentTarget as HTMLElement;
        const top = next * this.itemHeight();
        if (top < list.scrollTop) list.scrollTop = top;
        else if (top + this.itemHeight() > list.scrollTop + list.clientHeight) list.scrollTop = top + this.itemHeight() - list.clientHeight;
        this.scrollTop.set(list.scrollTop);
    }
}

/** The values of one column as a checklist: its template reads the part, exported as `pDataGridSetFilter`. @group Components */
@Component({
    selector: 'p-data-grid-set-filter',
    standalone: true,
    exportAs: 'pDataGridSetFilter',
    template: `<ng-content />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridSetFilterDirective, useExisting: forwardRef(() => DataGridSetFilter) }]
})
export class DataGridSetFilter extends DataGridSetFilterDirective {}

/** The set filter drawn with the controls of this library: search, select all, the values with their counts, Apply and Clear. @group Components */
@Component({
    selector: 'p-data-grid-set-filter-ui',
    standalone: true,
    imports: [DataGridSetFilter, ButtonDirective, Checkbox, FormsModule],
    template: `
        <p-data-grid-set-filter #sf [field]="field()" [display]="display()" [otherFilters]="otherFilters()" [itemHeight]="itemHeight()" [scrollHeight]="scrollHeight()" [values]="values()">
            <div data-scope="datagrid" data-part="set-filter-search" class="p-data-grid-set-filter-search">
                <input
                    type="search"
                    data-scope="datagrid"
                    data-part="set-filter-search-input"
                    autocomplete="off"
                    [placeholder]="sf.labels().setFilterSearch"
                    [attr.aria-label]="sf.labels().setFilterSearch"
                    [attr.aria-controls]="sf.listId"
                    (input)="sf.onSearch($event)"
                    (keydown)="sf.onSearchKey($event)"
                />
            </div>
            <div data-scope="datagrid" data-part="set-filter-select-all" class="p-data-grid-set-filter-select-all">
                <p-checkbox [binary]="true" [inputId]="sf.listId + '-all'" [ngModel]="sf.allState() === 'all'" [indeterminate]="sf.allState() === 'some'" (onChange)="sf.toggleAll()" />
                <label data-scope="datagrid" data-part="set-filter-select-all-label" [attr.for]="sf.listId + '-all'">{{ sf.labels().setFilterSelectAll }}</label>
            </div>
            <div
                data-scope="datagrid"
                data-part="set-filter-list"
                class="p-data-grid-set-filter-list"
                role="listbox"
                aria-multiselectable="true"
                tabindex="0"
                [id]="sf.listId"
                [attr.aria-label]="sf.listLabel()"
                [attr.aria-activedescendant]="sf.activeId()"
                [style.max-height.px]="sf.scrollHeight()"
                (scroll)="sf.onScroll($event)"
                (keydown)="sf.onListKey($event)"
            >
                <div data-scope="datagrid" data-part="set-filter-spacer" [style.height.px]="sf.totalHeight()">
                    <div data-scope="datagrid" data-part="set-filter-zone" [style.transform]="sf.offsetTransform()">
                        @for (item of sf.items(); track item.id) {
                            <div
                                role="option"
                                data-scope="datagrid"
                                data-part="set-filter-option"
                                class="p-data-grid-set-filter-option"
                                [id]="item.id"
                                [attr.aria-selected]="item.selected"
                                [attr.aria-setsize]="sf.visibleCount()"
                                [attr.aria-posinset]="item.position + 1"
                                [attr.data-active]="item.active ? '' : null"
                                [style.height.px]="sf.itemHeight()"
                                (click)="sf.onOptionClick(item)"
                            >
                                <span data-scope="datagrid" data-part="set-filter-check" aria-hidden="true" class="p-data-grid-set-filter-check" [attr.data-checked]="item.selected ? '' : null"></span>
                                <span data-scope="datagrid" data-part="set-filter-option-text">{{ item.text }}</span>
                                @if (item.countText) {
                                    <span data-scope="datagrid" data-part="set-filter-option-count">{{ item.count }}</span>
                                }
                            </div>
                        }
                    </div>
                </div>
            </div>
            <div data-scope="datagrid" data-part="set-filter-status" role="status" aria-live="polite" class="p-data-grid-set-filter-status" [id]="sf.reasonId">{{ sf.canApply() ? sf.status() : sf.labels().setFilterNoneChecked }}</div>
            <div data-scope="datagrid" data-part="set-filter-actions" class="p-data-grid-set-filter-actions">
                <button pButton type="button" severity="secondary" size="small" [outlined]="true" data-part="set-filter-clear" data-action="clear" (click)="sf.clear()">{{ sf.labels().setFilterClear }}</button>
                @if (sf.showApply()) {
                    <button pButton type="button" size="small" data-part="set-filter-apply" data-action="apply" [disabled]="!sf.canApply()" [attr.aria-describedby]="sf.canApply() ? null : sf.reasonId" (click)="sf.apply()">
                        {{ sf.labels().setFilterApply }}
                    </button>
                }
            </div>
        </p-data-grid-set-filter>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { 'data-scope': 'datagrid', 'data-part': 'set-filter-ui', 'data-preset': 'primeone', class: 'p-data-grid-part-ui p-data-grid-set-filter-ui', '[attr.field]': 'field() ?? null', '[attr.display]': 'display() ?? null' }
})
export class DataGridSetFilterUI {
    /** The column; the enclosing filter part's or header cell's without it. @group Props */
    readonly field = input<string | undefined>(undefined);
    /** `menu` stages the changes until Apply; `row` applies each one. @group Props */
    readonly display = input<'menu' | 'row' | undefined>(undefined);
    /** Whether to list only the values of the rows other filters keep. @group Props */
    readonly otherFilters = input(true, { transform: booleanAttribute });
    /** The height of an option in px. @group Props */
    readonly itemHeight = input(32, { transform: numberAttribute });
    /** The most the list grows to in px before it scrolls. @group Props */
    readonly scrollHeight = input(240, { transform: numberAttribute });
    /** The values to list instead of the rows' own. @group Props */
    readonly values = input<DataGridSetFilterValues | undefined>(undefined);
}
