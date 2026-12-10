import { ChangeDetectionStrategy, Component, DestroyRef, Directive, afterNextRender, computed, forwardRef, inject, input, model, numberAttribute, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputText } from '@openng/optimus-ui/inputtext';
import type { DataGridLocaleText } from '@openng/optimus-ui/types/datagrid';
import { countText, fillText, isPivotField } from './core';
import { DATA_GRID_CONTEXT } from './datagrid-context';
import { DataGridFilterMenuUI } from './datagrid-filter-parts';
import { DataGridPartBase } from './datagrid-parts';
import { DataGridGroupPanelUI } from './datagrid-panel-parts';
import { DataGridPivotPanelUI } from './datagrid-pivot-parts';

/**
 * The tool panel: a rail of buttons beside the table that opens a list of the columns (show, hide, reorder) or of the filters (see and clear every
 * one), and in the preset the group and pivot panels.
 *
 * @module datagrid-tool-panel
 */

/** The lists of the tool panel. */
export type DataGridToolPanelName = 'columns' | 'filters' | 'groups' | 'pivot';

/** A column as the list of columns shows it. */
export interface DataGridToolPanelColumn {
    readonly field: string;
    readonly frozen: false | 'start' | 'end';
    readonly hidden: boolean;
    readonly movesEarlier: boolean;
    readonly movesLater: boolean;
    readonly position: number;
    readonly title: string;
}

/** A column as the list of filters shows it. */
export interface DataGridToolPanelFilter {
    readonly active: boolean;
    readonly dataType: string | undefined;
    readonly field: string;
    readonly title: string;
}

let panelId = 0;

/** The shared code of `p-data-grid-tool-panel` and `[pDataGridToolPanel]`: the lists and their moves, as the part a custom panel binds to. */
@Directive({
    selector: '[pDataGridToolPanel]',
    standalone: true,
    exportAs: 'pDataGridToolPanel',
    host: {
        role: 'region',
        '[attr.aria-label]': 'landmark()',
        '[attr.data-open]': 'open()',
        '(keydown.escape)': 'escape($event)'
    }
})
export class DataGridToolPanelDirective extends DataGridPartBase {
    readonly partName = 'tool-panel';
    readonly id = `p-data-grid-tool-panel-${++panelId}`;

    /** The list that is open, or null. @group Props */
    readonly open = model<DataGridToolPanelName | null>(null);
    /** The most entries a list draws; the rest are counted. @group Props */
    readonly limit = input(200, { transform: (value: unknown) => numberAttribute(value, 200) });

    constructor() {
        super();
        this.grid.toolPanels.update((count) => count + 1);
        inject(DestroyRef).onDestroy(() => this.grid.toolPanels.update((count) => count - 1));
    }

    readonly #columnQuery = signal('');
    readonly #filterQuery = signal('');
    readonly #dragged = signal<string | null>(null);
    readonly #dropTarget = signal<string | null>(null);
    readonly dragged = this.#dragged.asReadonly();
    readonly dropTarget = this.#dropTarget.asReadonly();
    readonly columnQuery = this.#columnQuery.asReadonly();
    readonly filterQuery = this.#filterQuery.asReadonly();

    readonly labels = computed(() => this.grid.engine.localeText() as DataGridLocaleText);
    readonly landmark = computed(() => {
        const label = this.labels().toolPanel ?? '';
        const grid = this.grid.ariaLabel();
        return grid ? fillText(this.labels().landmarkFor, { label, grid }) : label;
    });

    private all(query: string): ReadonlyArray<DataGridToolPanelColumn> {
        const engine = this.grid.engine;
        const columns = engine.columns;
        const place = new Map<string, [number, number]>();
        const visible = new Map<string, number>();
        for (const zone of [columns.frozenStart(), columns.center(), columns.frozenEnd()]) zone.forEach((field, index) => place.set(field, [index, zone.length]));
        columns.visible().forEach((field, index) => visible.set(field, index + 1));
        const rank = (frozen: false | 'start' | 'end') => (frozen === false ? 1 : frozen === 'start' ? 0 : 2);
        const state = columns
            .getState()
            .filter(({ field }) => !isPivotField(field) && !field.startsWith('__'))
            .sort((a, b) => rank(a.frozen as never) - rank(b.frozen as never) || a.position - b.position);
        const list = state.map(({ field, frozen, hidden }) => {
            const at = place.get(field);
            const reorderable = at !== undefined && columns.get(field)?.def.reorderable !== false;
            return {
                field,
                frozen: frozen as false | 'start' | 'end',
                hidden: !!hidden,
                movesEarlier: !!reorderable && (at?.[0] ?? 0) > 0,
                movesLater: !!reorderable && at !== undefined && at[0] < at[1] - 1,
                position: visible.get(field) ?? 0,
                title: this.grid.titleOf(field)
            };
        });
        return this.search(list, query);
    }

    private search<T extends { field: string; title: string }>(list: ReadonlyArray<T>, query: string): ReadonlyArray<T> {
        const locale = this.grid.engine.getLocale();
        const needle = query.trim().toLocaleLowerCase(locale);
        return needle ? list.filter((item) => item.title.toLocaleLowerCase(locale).includes(needle) || item.field.toLocaleLowerCase(locale).includes(needle)) : list;
    }

    private allFilters(query: string): ReadonlyArray<DataGridToolPanelFilter> {
        const engine = this.grid.engine;
        const filter = engine.use('filter');
        if (!filter) return [];
        const list = engine.columns
            .getState()
            .filter(({ field }) => !isPivotField(field) && !field.startsWith('__'))
            .map(({ field }) => ({ field, def: engine.columns.get(field)?.def }))
            .filter(({ def }) => def?.filterable !== false)
            .map(({ field, def }) => ({ field, title: this.grid.titleOf(field), active: filter.hasFilterValue(field), dataType: def?.dataType as string | undefined }));
        return this.search(list, query);
    }

    /** What the lists read: the engine's columns and filters, reread when they change. */
    private readonly tick = computed(() => {
        this.grid.columnsTick();
        this.grid.filtersTick();
        this.grid.orderTick();
        return this.grid.engine.getVersion('columns') + this.grid.engine.getVersion('filters');
    });
    private readonly everyColumn = computed(() => {
        this.tick();
        return this.all(this.#columnQuery());
    });
    private readonly everyFilter = computed(() => {
        this.tick();
        return this.allFilters(this.#filterQuery());
    });
    readonly columns = computed(() => this.everyColumn().slice(0, Math.max(0, this.limit())));
    readonly filters = computed(() => this.everyFilter().slice(0, Math.max(0, this.limit())));
    readonly columnsMore = computed(() => this.more(this.columns().length, this.everyColumn().length));
    readonly filtersMore = computed(() => this.more(this.filters().length, this.everyFilter().length));
    readonly activeFilters = computed(() => {
        this.tick();
        return this.allFilters('').filter((item) => item.active).length;
    });
    readonly activeFiltersText = computed(() => {
        const count = this.activeFilters();
        if (count === 0) return '';
        const locale = this.grid.engine.getLocale();
        return countText(this.labels().toolPanelActiveFilters, count, locale);
    });

    #pending: Array<() => void> = [];

    isOpen(name: DataGridToolPanelName): boolean {
        return this.open() === name;
    }

    bodyId(name: DataGridToolPanelName): string {
        return `${this.id}-${name}`;
    }

    toggle(name: DataGridToolPanelName): void {
        this.open.set(this.open() === name ? null : name);
    }

    close(): void {
        const current = this.open();
        if (current === null) return;
        const had = this.focused() !== null;
        this.open.set(null);
        if (had) this.railButton(current)?.focus();
    }

    name(label: 'toolPanelMoveEarlier' | 'toolPanelMoveLater' | 'toolPanelClearFilter', title: string): string {
        return fillText(this.labels()[label] as string, { column: title });
    }

    setColumnQuery(value: string | Event): void {
        this.#columnQuery.set(typeof value === 'string' ? value : (value.target as HTMLInputElement).value);
    }

    setFilterQuery(value: string | Event): void {
        this.#filterQuery.set(typeof value === 'string' ? value : (value.target as HTMLInputElement).value);
    }

    setVisible(field: string, visible: boolean | Event): void {
        this.grid.setColumnsHidden([field], !(typeof visible === 'boolean' ? visible : (visible.target as HTMLInputElement).checked));
    }

    showAll(): void {
        this.grid.setColumnsHidden(
            this.all(this.#columnQuery()).map((column) => column.field),
            false
        );
    }

    hideAll(): void {
        this.grid.setColumnsHidden(
            this.all(this.#columnQuery()).map((column) => column.field),
            true
        );
    }

    /** Moves a column one place earlier (-1) or later (1) inside its zone. */
    move(field: string, delta: -1 | 1, _event?: Event): void {
        const index = this.target(field, delta);
        if (index === null) return;
        if (this.focused() !== null) this.after(() => this.keepFocus(field, delta));
        this.grid.moveColumns([field], index);
    }

    start(event: DragEvent, field: string): void {
        if (this.target(field, -1) === null && this.target(field, 1) === null) {
            event.preventDefault();
            return;
        }
        this.#dragged.set(field);
        if (event.dataTransfer) {
            event.dataTransfer.setData('text/plain', field);
            event.dataTransfer.effectAllowed = 'move';
        }
    }

    end(): void {
        if (this.#dragged() === null && this.#dropTarget() === null) return;
        this.#dragged.set(null);
        this.#dropTarget.set(null);
    }

    over(event: DragEvent, field: string): void {
        if (this.dropIndex(field) === null) {
            if (this.#dropTarget() === field) this.#dropTarget.set(null);
            return;
        }
        event.preventDefault();
        if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
        if (this.#dropTarget() !== field) this.#dropTarget.set(field);
    }

    drop(event: DragEvent, field: string): void {
        const dragged = this.#dragged();
        const index = this.dropIndex(field);
        this.end();
        if (dragged === null || index === null) return;
        event.preventDefault();
        this.grid.moveColumns([dragged], index);
    }

    clearFilter(field: string): void {
        const filter = this.grid.engine.use('filter');
        if (!filter?.hasFilterValue(field)) return;
        filter.clearFieldFilter(field);
        this.announceCleared(this.grid.titleOf(field));
    }

    clearFilters(): void {
        const engine = this.grid.engine;
        const filter = engine.use('filter');
        const active = this.allFilters('').filter((item) => item.active);
        if (!filter || active.length === 0) return;
        engine.batch(() => active.forEach((item) => filter.clearFieldFilter(item.field)));
        this.announceCleared(null);
    }

    escape(event: Event): void {
        if (event.defaultPrevented || this.open() === null) return;
        event.preventDefault();
        event.stopPropagation();
        this.close();
    }

    private more(shown: number, total: number): string {
        if (shown >= total) return '';
        const format = new Intl.NumberFormat(this.grid.engine.getLocale());
        return this.labels().columnsShown.replace('{count}', format.format(shown)).replace('{total}', format.format(total));
    }

    private announceCleared(title: string | null): void {
        const engine = this.grid.engine;
        const key = title === null ? 'toolPanelFiltersCleared' : 'toolPanelFilterCleared';
        this.after(() => {
            const rows = countText(this.labels().rowCount, engine.getDataRowCount(), engine.getLocale());
            queueMicrotask(() => engine.announce(fillText(this.labels()[key] as string, { column: title ?? '', rows }).trim()));
        });
    }

    /** The place a column takes when it moves by `delta` inside its zone, or null when it cannot. */
    private target(field: string, delta: number): number | null {
        const columns = this.grid.engine.columns;
        const position = columns.position(field);
        const index = position ? position.index + delta : -1;
        return !position || index < 0 || index >= position.size || columns.get(field)?.def.reorderable === false ? null : index;
    }

    private dropIndex(over: string): number | null {
        const dragged = this.#dragged();
        const columns = this.grid.engine.columns;
        const from = dragged === null ? null : columns.position(dragged);
        const to = columns.position(over);
        return from && to && dragged !== over && from.group === to.group ? to.index : null;
    }

    private focused(): HTMLElement | null {
        const element = this.host.nativeElement;
        const active = element.ownerDocument.activeElement as HTMLElement | null;
        return active && active !== element && element.contains(active) ? active : null;
    }

    private railButton(name: DataGridToolPanelName): HTMLElement | null {
        return Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('[data-action="toggle"]')).find((button) => button.getAttribute('data-panel') === name) ?? null;
    }

    private keepFocus(field: string, delta: number): void {
        const active = this.focused();
        if (active && !(active as HTMLButtonElement).disabled) return;
        const item = Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('[data-field]')).find((entry) => entry.getAttribute('data-field') === field);
        const order = delta < 0 ? ['earlier', 'later'] : ['later', 'earlier'];
        order
            .map((action) => item?.querySelector<HTMLButtonElement>(`[data-action="${action}"]`))
            .find((button) => button && !button.disabled)
            ?.focus();
    }

    private after(run: () => void): void {
        this.#pending.push(run);
        afterNextRender(
            () => {
                const list = this.#pending;
                this.#pending = [];
                for (const item of list) item();
            },
            { injector: this.injector }
        );
    }
}

/** The tool panel: bind controls through `exportAs="pDataGridToolPanel"`. @group Components */
@Component({
    selector: 'p-data-grid-tool-panel',
    standalone: true,
    exportAs: 'pDataGridToolPanel',
    template: `<ng-content />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridToolPanelDirective, useExisting: forwardRef(() => DataGridToolPanel) }]
})
export class DataGridToolPanel extends DataGridToolPanelDirective {}

/** The tool panel of the preset: a rail with the columns and the filters (and the groups and the pivot), and the open list beside it. Put it in the root after the table. @group Components */
@Component({
    selector: 'p-data-grid-tool-panel-ui',
    standalone: true,
    exportAs: 'pDataGridToolPanelUI',
    imports: [DataGridToolPanel, ButtonDirective, Checkbox, InputText, FormsModule, DataGridFilterMenuUI, DataGridGroupPanelUI, DataGridPivotPanelUI],
    template: `
        <p-data-grid-tool-panel #tp="pDataGridToolPanel" [(open)]="open">
            <div data-scope="datagrid" data-part="tool-panel-rail" [class]="grid.partClassOf('tool-panel-rail')">
                <button
                    pButton
                    type="button"
                    severity="secondary"
                    size="small"
                    data-scope="datagrid"
                    data-part="tool-panel-button"
                    data-action="toggle"
                    data-panel="columns"
                    [class]="grid.partClassOf('tool-panel-button')"
                    [text]="true"
                    [attr.aria-expanded]="tp.isOpen('columns')"
                    [attr.aria-controls]="tp.isOpen('columns') ? tp.bodyId('columns') : null"
                    (click)="tp.toggle('columns')"
                >
                    <svg data-p-icon="table" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="p-icon p-icon-table">
                        <path
                            d="M16 2.25C17.5188 2.25 18.75 3.48122 18.75 5V15C18.75 16.5188 17.5188 17.75 16 17.75H4C2.48122 17.75 1.25 16.5188 1.25 15V5C1.25 3.48122 2.48122 2.25 4 2.25H16ZM10.75 16.25H16C16.6904 16.25 17.25 15.6904 17.25 15V10.75H10.75V16.25ZM2.75 15C2.75 15.6904 3.30964 16.25 4 16.25H9.25V10.75H2.75V15ZM10.75 9.25H17.25V5C17.25 4.30964 16.6904 3.75 16 3.75H10.75V9.25ZM4 3.75C3.30964 3.75 2.75 4.30964 2.75 5V9.25H9.25V3.75H4Z"
                            fill="currentColor"
                        ></path>
                    </svg>
                    <span>{{ tp.labels().columns }}</span>
                </button>
                <button
                    pButton
                    type="button"
                    severity="secondary"
                    size="small"
                    data-scope="datagrid"
                    data-part="tool-panel-button"
                    data-action="toggle"
                    data-panel="filters"
                    [class]="grid.partClassOf('tool-panel-button')"
                    [text]="true"
                    [attr.data-active]="tp.activeFilters() > 0 ? '' : null"
                    [attr.aria-expanded]="tp.isOpen('filters')"
                    [attr.aria-controls]="tp.isOpen('filters') ? tp.bodyId('filters') : null"
                    (click)="tp.toggle('filters')"
                >
                    <svg data-p-icon="filter" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="p-icon p-icon-filter">
                        <path
                            d="M17.5 1.75C17.7826 1.75 18.0412 1.90903 18.1689 2.16113C18.2966 2.41322 18.2716 2.71547 18.1045 2.94336L12.75 10.2441V18C12.75 18.4142 12.4142 18.75 12 18.75H8C7.58579 18.75 7.25 18.4142 7.25 18V10.2441L1.89551 2.94336C1.72839 2.71547 1.70335 2.41322 1.83105 2.16113C1.95881 1.90903 2.21737 1.75 2.5 1.75H17.5ZM8.60449 9.55664C8.69883 9.68528 8.75 9.84048 8.75 10V17.25H11.25V10C11.25 9.84048 11.3012 9.68528 11.3955 9.55664L16.0205 3.25H3.97949L8.60449 9.55664Z"
                            fill="currentColor"
                        ></path>
                    </svg>
                    <span>{{ tp.labels().toolPanelFilters }}</span>
                    @if (tp.activeFilters() > 0) {
                        <span data-scope="datagrid" data-part="tool-panel-badge" role="img" [class]="grid.partClassOf('tool-panel-badge')" [attr.aria-label]="tp.activeFiltersText()">{{ tp.activeFilters() }}</span>
                    }
                </button>
                @if (groups()) {
                    <button
                        pButton
                        type="button"
                        severity="secondary"
                        size="small"
                        data-scope="datagrid"
                        data-part="tool-panel-button"
                        data-action="toggle"
                        data-panel="groups"
                        [class]="grid.partClassOf('tool-panel-button')"
                        [text]="true"
                        [attr.aria-expanded]="tp.isOpen('groups')"
                        [attr.aria-controls]="tp.isOpen('groups') ? tp.bodyId('groups') : null"
                        (click)="tp.toggle('groups')"
                    >
                        <svg data-p-icon="list" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="p-icon p-icon-list">
                            <path
                                d="M3.125 13.5C3.67728 13.5 4.125 13.9477 4.125 14.5C4.125 15.0523 3.67728 15.5 3.125 15.5C2.57272 15.5 2.125 15.0523 2.125 14.5C2.125 13.9477 2.57272 13.5 3.125 13.5ZM17.125 13.75C17.5392 13.75 17.875 14.0858 17.875 14.5C17.875 14.9142 17.5392 15.25 17.125 15.25H6.125C5.71079 15.25 5.375 14.9142 5.375 14.5C5.375 14.0858 5.71079 13.75 6.125 13.75H17.125ZM3.125 9C3.67728 9 4.125 9.44772 4.125 10C4.125 10.5523 3.67728 11 3.125 11C2.57272 11 2.125 10.5523 2.125 10C2.125 9.44772 2.57272 9 3.125 9ZM17.125 9.25C17.5392 9.25 17.875 9.58579 17.875 10C17.875 10.4142 17.5392 10.75 17.125 10.75H6.125C5.71079 10.75 5.375 10.4142 5.375 10C5.375 9.58579 5.71079 9.25 6.125 9.25H17.125ZM3.125 4.5C3.67728 4.5 4.125 4.94772 4.125 5.5C4.125 6.05228 3.67728 6.5 3.125 6.5C2.57272 6.5 2.125 6.05228 2.125 5.5C2.125 4.94772 2.57272 4.5 3.125 4.5ZM17.125 4.75C17.5392 4.75 17.875 5.08579 17.875 5.5C17.875 5.91421 17.5392 6.25 17.125 6.25H6.125C5.71079 6.25 5.375 5.91421 5.375 5.5C5.375 5.08579 5.71079 4.75 6.125 4.75H17.125Z"
                                fill="currentColor"
                            ></path>
                        </svg>
                        <span>{{ tp.labels().groupPanel }}</span>
                    </button>
                }
                @if (pivot()) {
                    <button
                        pButton
                        type="button"
                        severity="secondary"
                        size="small"
                        data-scope="datagrid"
                        data-part="tool-panel-button"
                        data-action="toggle"
                        data-panel="pivot"
                        [class]="grid.partClassOf('tool-panel-button')"
                        [text]="true"
                        [attr.aria-expanded]="tp.isOpen('pivot')"
                        [attr.aria-controls]="tp.isOpen('pivot') ? tp.bodyId('pivot') : null"
                        (click)="tp.toggle('pivot')"
                    >
                        <svg data-p-icon="th-large" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="p-icon p-icon-th-large">
                            <path
                                d="M7 10.75C8.24264 10.75 9.25 11.7574 9.25 13V16C9.25 17.2426 8.24264 18.25 7 18.25H4C2.75736 18.25 1.75 17.2426 1.75 16V13C1.75 11.7574 2.75736 10.75 4 10.75H7ZM16 10.75C17.2426 10.75 18.25 11.7574 18.25 13V16C18.25 17.2426 17.2426 18.25 16 18.25H13C11.7574 18.25 10.75 17.2426 10.75 16V13C10.75 11.7574 11.7574 10.75 13 10.75H16ZM4 12.25C3.58579 12.25 3.25 12.5858 3.25 13V16C3.25 16.4142 3.58579 16.75 4 16.75H7C7.41421 16.75 7.75 16.4142 7.75 16V13C7.75 12.5858 7.41421 12.25 7 12.25H4ZM13 12.25C12.5858 12.25 12.25 12.5858 12.25 13V16C12.25 16.4142 12.5858 16.75 13 16.75H16C16.4142 16.75 16.75 16.4142 16.75 16V13C16.75 12.5858 16.4142 12.25 16 12.25H13ZM7 1.75C8.24264 1.75 9.25 2.75736 9.25 4V7C9.25 8.24264 8.24264 9.25 7 9.25H4C2.75736 9.25 1.75 8.24264 1.75 7V4C1.75 2.75736 2.75736 1.75 4 1.75H7ZM16 1.75C17.2426 1.75 18.25 2.75736 18.25 4V7C18.25 8.24264 17.2426 9.25 16 9.25H13C11.7574 9.25 10.75 8.24264 10.75 7V4C10.75 2.75736 11.7574 1.75 13 1.75H16ZM4 3.25C3.58579 3.25 3.25 3.58579 3.25 4V7C3.25 7.41421 3.58579 7.75 4 7.75H7C7.41421 7.75 7.75 7.41421 7.75 7V4C7.75 3.58579 7.41421 3.25 7 3.25H4ZM13 3.25C12.5858 3.25 12.25 3.58579 12.25 4V7C12.25 7.41421 12.5858 7.75 13 7.75H16C16.4142 7.75 16.75 7.41421 16.75 7V4C16.75 3.58579 16.4142 3.25 16 3.25H13Z"
                                fill="currentColor"
                            ></path>
                        </svg>
                        <span>{{ tp.labels().pivotPanel }}</span>
                    </button>
                }
            </div>
            @if (tp.isOpen('columns')) {
                <div data-scope="datagrid" data-part="tool-panel-body" role="group" [class]="grid.partClassOf('tool-panel-body')" [id]="tp.bodyId('columns')" [attr.aria-label]="tp.labels().columns">
                    <input
                        pInputText
                        type="search"
                        data-scope="datagrid"
                        data-part="tool-panel-search"
                        pSize="small"
                        [class]="grid.partClassOf('tool-panel-search')"
                        [placeholder]="tp.labels().toolPanelSearchColumns"
                        [value]="tp.columnQuery()"
                        [attr.aria-label]="tp.labels().toolPanelSearchColumns"
                        (input)="tp.setColumnQuery($event)"
                    />
                    <ul data-scope="datagrid" data-part="tool-panel-list" [class]="grid.partClassOf('tool-panel-list')">
                        @for (column of tp.columns(); track column.field) {
                            <li
                                data-scope="datagrid"
                                data-part="tool-panel-item"
                                [class]="grid.partClassOf('tool-panel-item')"
                                [attr.data-field]="column.field"
                                [attr.data-frozen]="column.frozen || null"
                                [attr.data-dragging]="tp.dragged() === column.field ? '' : null"
                                [attr.data-drop-target]="tp.dropTarget() === column.field ? '' : null"
                                [attr.draggable]="column.movesEarlier || column.movesLater ? 'true' : null"
                                (dragstart)="tp.start($event, column.field)"
                                (dragend)="tp.end()"
                                (dragover)="tp.over($event, column.field)"
                                (drop)="tp.drop($event, column.field)"
                            >
                                <label data-scope="datagrid" data-part="tool-panel-item-title" [class]="grid.partClassOf('tool-panel-item-title')">
                                    <p-checkbox [binary]="true" [ngModel]="!column.hidden" [inputId]="tp.id + '-show-' + column.field" (ngModelChange)="tp.setVisible(column.field, $event)" />
                                    <span>{{ column.title }}</span>
                                </label>
                                <button
                                    pButton
                                    type="button"
                                    severity="secondary"
                                    size="small"
                                    data-action="earlier"
                                    [text]="true"
                                    [rounded]="true"
                                    [disabled]="!column.movesEarlier"
                                    [attr.aria-label]="tp.name('toolPanelMoveEarlier', column.title)"
                                    (click)="tp.move(column.field, -1, $event)"
                                >
                                    <svg data-p-icon="arrow-up" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="p-icon p-icon-arrow-up">
                                        <path
                                            d="M9.52638 2.41791C9.82095 2.17769 10.2557 2.19512 10.5303 2.46967L16.5303 8.46969C16.8232 8.76256 16.8231 9.23734 16.5303 9.53024C16.2374 9.82314 15.7627 9.82314 15.4698 9.53024L10.75 4.8105V17C10.75 17.4142 10.4142 17.75 10 17.75C9.5858 17.75 9.25002 17.4142 9.25002 17V4.8105L4.53027 9.53024C4.23737 9.82314 3.76261 9.82314 3.46972 9.53024C3.17685 9.23735 3.17683 8.76258 3.46972 8.46969L9.46974 2.46967L9.52638 2.41791Z"
                                            fill="currentColor"
                                        ></path>
                                    </svg>
                                </button>
                                <button
                                    pButton
                                    type="button"
                                    severity="secondary"
                                    size="small"
                                    data-action="later"
                                    [text]="true"
                                    [rounded]="true"
                                    [disabled]="!column.movesLater"
                                    [attr.aria-label]="tp.name('toolPanelMoveLater', column.title)"
                                    (click)="tp.move(column.field, 1, $event)"
                                >
                                    <svg data-p-icon="arrow-down" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="p-icon p-icon-arrow-down">
                                        <path
                                            d="M10 2.25C10.4142 2.25003 10.75 2.58581 10.75 3V15.1895L15.4698 10.4697C15.7627 10.1769 16.2374 10.1769 16.5303 10.4697C16.8232 10.7626 16.8232 11.2374 16.5303 11.5303L10.5303 17.5303C10.2374 17.8232 9.76264 17.8232 9.46974 17.5303L3.46973 11.5303C3.17684 11.2374 3.17684 10.7626 3.46973 10.4697C3.76263 10.1769 4.2374 10.1769 4.53028 10.4697L9.25002 15.1895V3C9.25002 2.58579 9.5858 2.25 10 2.25Z"
                                            fill="currentColor"
                                        ></path>
                                    </svg>
                                </button>
                            </li>
                        }
                    </ul>
                    <div data-scope="datagrid" aria-live="polite" [class]="grid.partClassOf('tool-panel-more')" [attr.data-part]="tp.columns().length === 0 ? 'tool-panel-empty' : 'tool-panel-more'">
                        {{ tp.columns().length === 0 ? tp.labels().setFilterNoMatches : tp.columnsMore() }}
                    </div>
                    <div data-scope="datagrid" data-part="tool-panel-actions" [class]="grid.partClassOf('tool-panel-actions')">
                        <button pButton type="button" severity="secondary" size="small" data-action="show-all" [text]="true" (click)="tp.showAll()">{{ tp.labels().showAllColumns }}</button>
                        <button pButton type="button" severity="secondary" size="small" data-action="hide-all" [text]="true" (click)="tp.hideAll()">{{ tp.labels().hideAllColumns }}</button>
                    </div>
                </div>
            }
            @if (tp.isOpen('filters')) {
                <div data-scope="datagrid" data-part="tool-panel-body" role="group" [class]="grid.partClassOf('tool-panel-body')" [id]="tp.bodyId('filters')" [attr.aria-label]="tp.labels().toolPanelFilters">
                    <input
                        pInputText
                        type="search"
                        data-scope="datagrid"
                        data-part="tool-panel-search"
                        pSize="small"
                        [class]="grid.partClassOf('tool-panel-search')"
                        [placeholder]="tp.labels().toolPanelSearchFilters"
                        [value]="tp.filterQuery()"
                        [attr.aria-label]="tp.labels().toolPanelSearchFilters"
                        (input)="tp.setFilterQuery($event)"
                    />
                    <ul data-scope="datagrid" data-part="tool-panel-list" [class]="grid.partClassOf('tool-panel-list')">
                        @for (filter of tp.filters(); track filter.field) {
                            <li data-scope="datagrid" data-part="tool-panel-item" [class]="grid.partClassOf('tool-panel-item')" [attr.data-field]="filter.field" [attr.data-active]="filter.active ? '' : null">
                                <span data-scope="datagrid" data-part="tool-panel-item-title" [class]="grid.partClassOf('tool-panel-item-title')">{{ filter.title }}</span>
                                <p-data-grid-filter-menu-ui [field]="filter.field" />
                                <button
                                    pButton
                                    type="button"
                                    severity="secondary"
                                    size="small"
                                    data-action="clear"
                                    [text]="true"
                                    [rounded]="true"
                                    [disabled]="!filter.active"
                                    [attr.aria-label]="tp.name('toolPanelClearFilter', filter.title)"
                                    (click)="tp.clearFilter(filter.field)"
                                >
                                    <svg data-p-icon="times" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="p-icon p-icon-times">
                                        <path
                                            d="M14.4199 4.51962C14.7128 4.22696 15.1876 4.22685 15.4805 4.51962C15.7731 4.81246 15.7731 5.28732 15.4805 5.58016L11.0606 10L15.4805 14.4199C15.773 14.7129 15.7732 15.1877 15.4805 15.4805C15.1877 15.7732 14.7128 15.773 14.4199 15.4805L10 11.0606L5.58014 15.4805C5.2873 15.7731 4.81245 15.7731 4.5196 15.4805C4.22682 15.1876 4.22692 14.7128 4.5196 14.4199L8.93949 10L4.5196 5.58016C4.22676 5.28727 4.22673 4.8125 4.5196 4.51962C4.81248 4.22677 5.28726 4.22678 5.58014 4.51962L10 8.93951L14.4199 4.51962Z"
                                            fill="currentColor"
                                        ></path>
                                    </svg>
                                </button>
                            </li>
                        }
                    </ul>
                    <div data-scope="datagrid" aria-live="polite" [class]="grid.partClassOf('tool-panel-more')" [attr.data-part]="tp.filters().length === 0 ? 'tool-panel-empty' : 'tool-panel-more'">
                        {{ tp.filters().length === 0 ? tp.labels().setFilterNoMatches : tp.filtersMore() }}
                    </div>
                    <div data-scope="datagrid" data-part="tool-panel-actions" [class]="grid.partClassOf('tool-panel-actions')">
                        <span data-scope="datagrid" data-part="tool-panel-count" [class]="grid.partClassOf('tool-panel-count')">{{ tp.activeFiltersText() }}</span>
                        <button pButton type="button" severity="secondary" size="small" data-action="clear-all" [text]="true" [disabled]="tp.activeFilters() === 0" (click)="tp.clearFilters()">{{ tp.labels().toolPanelClearFilters }}</button>
                    </div>
                </div>
            }
            @if (groups() && tp.isOpen('groups')) {
                <div data-scope="datagrid" data-part="tool-panel-body" role="group" [class]="grid.partClassOf('tool-panel-body')" [id]="tp.bodyId('groups')" [attr.aria-label]="tp.labels().groupPanel">
                    <p-data-grid-group-panel-ui />
                </div>
            }
            @if (pivot() && tp.isOpen('pivot')) {
                <div data-scope="datagrid" data-part="tool-panel-body" role="group" [class]="grid.partClassOf('tool-panel-body')" [id]="tp.bodyId('pivot')" [attr.aria-label]="tp.labels().pivotPanel">
                    <p-data-grid-pivot-panel-ui />
                </div>
            }
        </p-data-grid-tool-panel>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { 'data-scope': 'datagrid', 'data-part': 'tool-panel-ui', 'data-preset': 'primeone', class: 'p-data-grid-part-ui p-data-grid-tool-panel-ui' }
})
export class DataGridToolPanelUI {
    /** The list that is open, or null. @group Props */
    readonly open = model<DataGridToolPanelName | null>(null);
    /** Adds the list of row groups. Needs `groupPlugin()`. @group Props */
    readonly groups = input(false, { transform: (value: unknown) => value === '' || value === true || value === 'true' });
    /** Adds the pivot panel. Needs `pivotPlugin()` and a `p-data-grid-pivot-header`. @group Props */
    readonly pivot = input(false, { transform: (value: unknown) => value === '' || value === true || value === 'true' });
    protected readonly grid = inject(DATA_GRID_CONTEXT);
}

/** The tool panel as a tag. */
export const DataGridToolPanelParts = [DataGridToolPanel] as const;

/** The tool panel as an attribute directive. */
export const DataGridToolPanelPrimitive = [DataGridToolPanelDirective] as const;

/** The UI part of the tool panel. */
export const DataGridToolPanelUIParts = [DataGridToolPanelUI] as const;
