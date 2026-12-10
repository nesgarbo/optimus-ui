import { ChangeDetectionStrategy, Component, Directive, InjectionToken, afterNextRender, computed, forwardRef, inject, signal, type Signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import type { DataGridLocaleText, DataGridPivotAggregation, DataGridPivotColumnField, DataGridPivotModel, DataGridPivotValue, DataGridPivotZone } from '@openng/optimus-ui/types/datagrid';
import { fillText, isPivotField } from './core';
import { DATA_GRID_CONTEXT } from './datagrid-context';
import { DataGridPartBase } from './datagrid-parts';

/**
 * The pivot panel: a switch for pivot mode and the lists of fields, rows, columns and values, to move fields between by select, by drag or by buttons.
 * The panel writes only the pivot of the engine, which the root's pivot models follow.
 *
 * @module datagrid-pivot-parts
 */

/** A list of the pivot panel: the fields of the data, or one of the three lists of a pivot. */
export type DataGridPivotPanelZone = 'fields' | DataGridPivotZone;

/** A field as the pivot panel shows it. */
export interface DataGridPivotPanelField {
    /** The aggregation of a field in the values, else null. */
    readonly aggregation: string | null;
    readonly field: string;
    /** Position of the field in its list, or -1. */
    readonly index: number;
    readonly title: string;
    /** The list the field is in, or null while the pivot does not use it. */
    readonly zone: DataGridPivotZone | null;
}

/** An entry of a select of the pivot panel. */
export interface DataGridPivotPanelOption<T> {
    readonly label: string;
    readonly value: T;
}

/** What the pivot panel shows. */
export interface DataGridPivotPanelState {
    readonly active: boolean;
    readonly aggregationOptions: readonly DataGridPivotPanelOption<string>[];
    readonly aggregations: readonly string[];
    readonly columns: readonly DataGridPivotPanelField[];
    readonly dragged: string | null;
    readonly dropZone: DataGridPivotPanelZone | null;
    readonly fields: readonly DataGridPivotPanelField[];
    readonly landmark: string;
    readonly placements: readonly DataGridPivotPanelOption<DataGridPivotZone | null>[];
    readonly rows: readonly DataGridPivotPanelField[];
    readonly values: readonly DataGridPivotPanelField[];
}

/** Context provided by `<p-data-grid-pivot-panel>`: the fields of the data, the three lists of the pivot and the moves between them. */
export interface DataGridPivotPanelContextValue {
    readonly active: Signal<boolean>;
    readonly aggregationOptions: Signal<readonly DataGridPivotPanelOption<string>[]>;
    readonly aggregations: Signal<readonly string[]>;
    readonly columns: Signal<readonly DataGridPivotPanelField[]>;
    readonly dragged: Signal<string | null>;
    readonly dropZone: Signal<DataGridPivotPanelZone | null>;
    readonly fields: Signal<readonly DataGridPivotPanelField[]>;
    /** An id of the panel to build the ids of its controls from. */
    readonly id: string;
    readonly labels: Signal<DataGridLocaleText>;
    readonly landmark: Signal<string>;
    readonly placements: Signal<readonly DataGridPivotPanelOption<DataGridPivotZone | null>[]>;
    readonly rows: Signal<readonly DataGridPivotPanelField[]>;
    readonly values: Signal<readonly DataGridPivotPanelField[]>;
    readonly zones: readonly DataGridPivotPanelZone[];
    aggregate(field: string, event: Event): void;
    aggregationName(name: string): string;
    drop(event: DragEvent, zone: DataGridPivotPanelZone): void;
    end(): void;
    leave(event: DragEvent, zone: DataGridPivotPanelZone): void;
    list(zone: DataGridPivotPanelZone): readonly DataGridPivotPanelField[];
    move(field: string, delta: -1 | 1): void;
    moveTo(field: string, zone: DataGridPivotZone | null, index?: number): void;
    name(label: 'pivotPlacement' | 'pivotMoveUp' | 'pivotMoveDown' | 'pivotRemove' | 'pivotAggregationOf', title: string): string;
    over(event: DragEvent, zone: DataGridPivotPanelZone): void;
    place(field: string, zone: DataGridPivotZone | null | '' | Event): void;
    remove(field: string): void;
    setActive(active: boolean): void;
    setAggregation(field: string, aggregation: string): void;
    start(event: DragEvent, field: string): void;
    toggle(event: Event): void;
    zoneTitle(zone: DataGridPivotPanelZone): string;
}

export const DATA_GRID_PIVOT_PANEL_CONTEXT = new InjectionToken<DataGridPivotPanelContextValue>('DATA_GRID_PIVOT_PANEL_CONTEXT');

const ZONE_KEY = { columns: 'pivotColumns', rows: 'pivotRows', values: 'pivotValues' } as const;
const ZONES: readonly DataGridPivotPanelZone[] = ['fields', 'rows', 'columns', 'values'];
const EMPTY_MODEL: DataGridPivotModel = { columns: [], rows: [], values: [] };

let panelId = 0;

const fieldOf = (entry: string | DataGridPivotColumnField): string => (typeof entry === 'string' ? entry : entry.field);
const aggregationName = (value: DataGridPivotValue | undefined): string | null => (value ? (typeof value.aggregation === 'function' ? value.aggregation.name || 'custom' : value.aggregation) : null);
const sameList = (a: readonly unknown[], b: readonly unknown[]): boolean => a.length === b.length && a.every((item, index) => item === b[index] || JSON.stringify(item) === JSON.stringify(b[index]));
const insert = <T>(list: readonly T[], item: T, index: number | undefined): T[] => {
    const next = [...list];
    next.splice(index === undefined || index < 0 || index > next.length ? next.length : index, 0, item);
    return next;
};

/** The shared code of `p-data-grid-pivot-panel` and `[pDataGridPivotPanel]`: the model of the panel, as the part a custom panel binds to. */
@Directive({
    selector: '[pDataGridPivotPanel]',
    standalone: true,
    exportAs: 'pDataGridPivotPanel',
    providers: [{ provide: DATA_GRID_PIVOT_PANEL_CONTEXT, useFactory: () => inject(DataGridPivotPanelDirective) }],
    host: {
        role: 'region',
        '[attr.aria-label]': 'landmark()',
        '[attr.data-active]': 'active() ? "" : null'
    }
})
export class DataGridPivotPanelDirective extends DataGridPartBase implements DataGridPivotPanelContextValue {
    readonly partName = 'pivot-panel';
    readonly id = `p-data-grid-pivot-panel-${++panelId}`;
    readonly zones = ZONES;

    readonly #dragged = signal<string | null>(null);
    readonly #dropZone = signal<DataGridPivotPanelZone | null>(null);
    readonly dragged = this.#dragged.asReadonly();
    readonly dropZone = this.#dropZone.asReadonly();

    /** Pivot state the panel reads: the engine's pivot, reread when the grid's models or columns change. */
    readonly #model = computed<{ active: boolean; model: DataGridPivotModel; names: readonly string[] }>(() => {
        this.grid.orderTick();
        this.grid.columnsTick();
        this.grid.pivotMode();
        this.grid.pivotRows();
        this.grid.pivotColumns();
        this.grid.pivotValues();
        const pivot = this.grid.engine.use('pivot');
        return pivot ? { active: pivot.isActive(), model: pivot.getModel(), names: pivot.aggregationNames() } : { active: false, model: EMPTY_MODEL, names: [] };
    });

    readonly labels = computed(() => this.grid.engine.localeText() as DataGridLocaleText);
    readonly active = computed(() => this.#model().active);
    readonly aggregations = computed(() => this.#model().names);
    readonly aggregationOptions = computed(() => this.aggregations().map((value) => ({ label: this.aggregationName(value), value })));
    readonly placements = computed<readonly DataGridPivotPanelOption<DataGridPivotZone | null>[]>(() => {
        const labels = this.labels();
        return [
            { label: labels.pivotUnused ?? '', value: null },
            { label: labels.pivotRows ?? '', value: 'rows' },
            { label: labels.pivotColumns ?? '', value: 'columns' },
            { label: labels.pivotValues ?? '', value: 'values' }
        ];
    });
    readonly landmark = computed(() => {
        const label = this.labels().pivotPanel ?? '';
        const grid = this.grid.ariaLabel();
        return grid ? fillText(this.labels().landmarkFor, { label, grid }) : label;
    });

    /** Every field of the data the grid has a column for, in header order. */
    readonly fields = computed<readonly DataGridPivotPanelField[]>(() => {
        const { model } = this.#model();
        const columns = model.columns.map(fieldOf);
        return this.grid
            .columnList()
            .filter((column) => !isPivotField(column.field))
            .map(({ field, header }) => {
                const zone: DataGridPivotZone | null = model.rows.includes(field) ? 'rows' : columns.includes(field) ? 'columns' : model.values.some((value) => value.field === field) ? 'values' : null;
                const index = zone === 'rows' ? model.rows.indexOf(field) : zone === 'columns' ? columns.indexOf(field) : zone === 'values' ? model.values.findIndex((value) => value.field === field) : -1;
                return { aggregation: zone === 'values' ? aggregationName(model.values[index]) : null, field, index, title: header, zone };
            });
    });
    readonly rows = computed<readonly DataGridPivotPanelField[]>(() => this.#model().model.rows.map((field, index) => ({ aggregation: null, field, index, title: this.grid.titleOf(field), zone: 'rows' as const })));
    readonly columns = computed<readonly DataGridPivotPanelField[]>(() =>
        this.#model()
            .model.columns.map(fieldOf)
            .map((field, index) => ({ aggregation: null, field, index, title: this.grid.titleOf(field), zone: 'columns' as const }))
    );
    readonly values = computed<readonly DataGridPivotPanelField[]>(() =>
        this.#model().model.values.map((value, index) => ({ aggregation: aggregationName(value), field: value.field, index, title: this.grid.titleOf(value.field), zone: 'values' as const }))
    );

    /** A pending focus move, run once the lists are drawn. */
    #focus: (() => void) | null = null;

    list(zone: DataGridPivotPanelZone): readonly DataGridPivotPanelField[] {
        return zone === 'fields' ? this.fields() : this[zone]();
    }

    zoneTitle(zone: DataGridPivotPanelZone): string {
        const labels = this.labels();
        return zone === 'fields' ? (labels.pivotFields ?? '') : ((labels[ZONE_KEY[zone]] as string | undefined) ?? '');
    }

    name(label: 'pivotPlacement' | 'pivotMoveUp' | 'pivotMoveDown' | 'pivotRemove' | 'pivotAggregationOf', title: string): string {
        return fillText(this.labels()[label] as string, { field: title });
    }

    aggregationName(name: string): string {
        return (this.labels().pivotAggregations as Record<string, string> | undefined)?.[name] ?? name;
    }

    setActive(active: boolean): void {
        this.grid.engine.use('pivot')?.setActive(active);
    }

    toggle(event: Event): void {
        this.setActive((event.target as HTMLInputElement).checked);
    }

    /** Puts a field in a list at an index, or out of the pivot with null; announces it. */
    moveTo(field: string, zone: DataGridPivotZone | null, index?: number): void {
        const pivot = this.grid.engine.use('pivot');
        if (!pivot) return;
        const model = pivot.getModel();
        const current = this.#zoneOf(model, field);
        const list = current ? this.list(current) : [];
        const at = current ? list.findIndex((item) => item.field === field) : -1;
        const target = index !== undefined && current === zone && at >= 0 && at < index ? index - 1 : index;
        if (current === zone && (target === undefined || target === at)) return;
        const column = model.columns.find((entry) => fieldOf(entry) === field) ?? field;
        const value = model.values.find((entry) => entry.field === field) ?? { field, aggregation: this.#defaultAggregation(field) };
        let rows = model.rows.filter((entry) => entry !== field);
        let columns = model.columns.filter((entry) => fieldOf(entry) !== field);
        let values = model.values.filter((entry) => entry.field !== field);
        if (zone === 'rows') rows = insert(rows, field, target);
        else if (zone === 'columns') columns = insert(columns, column, target);
        else if (zone === 'values') values = insert(values, value, target);
        const next = {
            ...(sameList(rows, model.rows) ? {} : { rows }),
            ...(sameList(columns, model.columns) ? {} : { columns }),
            ...(sameList(values, model.values) ? {} : { values })
        };
        if ('rows' in next || 'columns' in next || 'values' in next) pivot.setModel(next);
        const labels = this.labels();
        const title = this.grid.titleOf(field);
        if (zone) this.grid.engine.announce(fillText(labels.pivotFieldMoved as string, { field: title, zone: this.zoneTitle(zone) }));
        else if (current) this.grid.engine.announce(fillText(labels.pivotFieldRemoved as string, { field: title, zone: this.zoneTitle(current) }));
    }

    place(field: string, zone: DataGridPivotZone | null | '' | Event): void {
        const value = zone && typeof zone === 'object' ? (zone.target as HTMLSelectElement | null)?.value : zone;
        this.moveTo(field, value === 'rows' || value === 'columns' || value === 'values' ? value : null);
    }

    move(field: string, delta: -1 | 1): void {
        const pivot = this.grid.engine.use('pivot');
        const zone = pivot ? this.#zoneOf(pivot.getModel(), field) : null;
        if (!zone) return;
        const list = this.list(zone);
        const at = list.findIndex((item) => item.field === field);
        const to = at + delta;
        if (at < 0 || to < 0 || to >= list.length) return;
        this.#keepFocus(zone, field, delta === -1 ? ['up', 'down', 'remove'] : ['down', 'up', 'remove']);
        this.moveTo(field, zone, delta === 1 ? to + 1 : to);
    }

    remove(field: string): void {
        const pivot = this.grid.engine.use('pivot');
        const zone = pivot ? this.#zoneOf(pivot.getModel(), field) : null;
        const list = zone ? this.list(zone) : [];
        const at = list.findIndex((item) => item.field === field);
        const neighbour = list[at + 1] ?? list[at - 1];
        if (zone && neighbour) this.#keepFocus(zone, neighbour.field, ['remove']);
        this.moveTo(field, null);
    }

    setAggregation(field: string, aggregation: string): void {
        const pivot = this.grid.engine.use('pivot');
        if (!pivot) return;
        const values = pivot.getModel().values;
        const at = values.findIndex((value) => value.field === field);
        if (at < 0 || values[at]?.aggregation === aggregation) return;
        pivot.setModel({ values: values.map((value, index) => (index === at ? { ...value, aggregation: aggregation as DataGridPivotAggregation } : value)) });
    }

    aggregate(field: string, event: Event): void {
        this.setAggregation(field, (event.target as HTMLSelectElement).value);
    }

    // The drags: a field moves among the lists; a drop in the fields list takes it out of the pivot.
    start(event: DragEvent, field: string): void {
        this.#drag(field, this.#dropZone());
        if (event.dataTransfer) {
            event.dataTransfer.setData('text/plain', field);
            event.dataTransfer.effectAllowed = 'move';
        }
    }

    end(): void {
        this.#drag(null, null);
    }

    over(event: DragEvent, zone: DataGridPivotPanelZone): void {
        if (this.#dragged() === null) return;
        event.preventDefault();
        if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
        this.#drag(this.#dragged(), zone);
    }

    leave(event: DragEvent, zone: DataGridPivotPanelZone): void {
        const related = event.relatedTarget as Node | null;
        if (this.#dropZone() === zone && !(related && (event.currentTarget as HTMLElement).contains(related))) this.#drag(this.#dragged(), null);
    }

    drop(event: DragEvent, zone: DataGridPivotPanelZone): void {
        const field = this.#dragged() ?? event.dataTransfer?.getData('text/plain') ?? '';
        event.preventDefault();
        this.end();
        if (!field || isPivotField(field)) return;
        const current = event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
        const item = (event.target as HTMLElement | null)?.closest('[data-field]') ?? null;
        const over = item && (!current || current.contains(item)) ? item.getAttribute('data-field') : null;
        const index = zone === 'fields' || over === null ? -1 : this.list(zone).findIndex((entry) => entry.field === over);
        this.moveTo(field, zone === 'fields' ? null : zone, index >= 0 ? index : undefined);
    }

    #drag(field: string | null, zone: DataGridPivotPanelZone | null): void {
        if (field === this.#dragged() && zone === this.#dropZone()) return;
        this.#dragged.set(field);
        this.#dropZone.set(zone);
    }

    #zoneOf(model: DataGridPivotModel, field: string): DataGridPivotZone | null {
        return model.rows.includes(field) ? 'rows' : model.columns.some((entry) => fieldOf(entry) === field) ? 'columns' : model.values.some((value) => value.field === field) ? 'values' : null;
    }

    /** A number or bigint field sums; any other counts. */
    #defaultAggregation(field: string): DataGridPivotAggregation {
        const type = this.grid.engine.columns.get(field)?.def.dataType;
        return type === 'number' || type === 'bigint' ? 'sum' : 'count';
    }

    /** After the next draw, focuses the first enabled button of the field's item (the lists are redrawn when a field moves), if focus was in the panel. */
    #keepFocus(zone: DataGridPivotPanelZone, field: string, order: readonly string[]): void {
        const panel = this.host.nativeElement;
        const active = panel.ownerDocument.activeElement;
        if (!active || !panel.contains(active)) return;
        this.#focus = () => {
            const items = Array.from(panel.querySelectorAll<HTMLElement>(`[data-zone="${zone}"] [data-field]`));
            const item = items.find((entry) => entry.getAttribute('data-field') === field);
            const target = order.map((action) => item?.querySelector<HTMLButtonElement>(`[data-action="${action}"]`) ?? null).find((button) => button && !button.disabled);
            target?.focus();
        };
        afterNextRender({ read: () => this.#runFocus() }, { injector: this.injector });
    }

    #runFocus(): void {
        const run = this.#focus;
        this.#focus = null;
        run?.();
    }
}

/** The pivot panel: bind controls through `exportAs="pDataGridPivotPanel"`. @group Components */
@Component({
    selector: 'p-data-grid-pivot-panel',
    standalone: true,
    exportAs: 'pDataGridPivotPanel',
    template: `<ng-content />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [
        { provide: DataGridPivotPanelDirective, useExisting: forwardRef(() => DataGridPivotPanel) },
        { provide: DATA_GRID_PIVOT_PANEL_CONTEXT, useExisting: forwardRef(() => DataGridPivotPanel) }
    ]
})
export class DataGridPivotPanel extends DataGridPivotPanelDirective {}

/** The pivot panel of the preset: a switch and the lists of fields, rows, columns and values, as cards with selects and buttons. Put it in the root above the table. @group Components */
@Component({
    selector: 'p-data-grid-pivot-panel-ui',
    standalone: true,
    exportAs: 'pDataGridPivotPanelUI',
    imports: [DataGridPivotPanel, ButtonDirective, FormsModule, Select, ToggleSwitch],
    template: `
        <p-data-grid-pivot-panel #pp="pDataGridPivotPanel">
            <div data-scope="datagrid" data-part="pivot-mode" [class]="grid.partClassOf('pivot-mode')">
                <p-toggleswitch [inputId]="pp.id + '-mode'" [ngModel]="pp.active()" (ngModelChange)="pp.setActive($event)" />
                <label data-scope="datagrid" data-part="pivot-mode-label" [for]="pp.id + '-mode'">{{ pp.labels().pivotMode }}</label>
            </div>
            @for (zone of pp.zones; track zone) {
                <div
                    data-scope="datagrid"
                    data-part="pivot-zone"
                    role="group"
                    [class]="grid.partClassOf('pivot-zone')"
                    [attr.data-zone]="zone"
                    [attr.aria-label]="pp.zoneTitle(zone)"
                    [attr.data-drop-target]="pp.dropZone() === zone ? '' : null"
                    (dragover)="pp.over($event, zone)"
                    (dragleave)="pp.leave($event, zone)"
                    (drop)="pp.drop($event, zone)"
                >
                    <div data-scope="datagrid" data-part="pivot-zone-header" aria-hidden="true" [class]="grid.partClassOf('pivot-zone-header')">
                        <span data-scope="datagrid" data-part="pivot-zone-title" [class]="grid.partClassOf('pivot-zone-title')">{{ pp.zoneTitle(zone) }}</span>
                        <span data-scope="datagrid" data-part="pivot-zone-count" [class]="grid.partClassOf('pivot-zone-count')">{{ pp.list(zone).length }}</span>
                    </div>
                    @if (pp.list(zone).length === 0) {
                        <span data-scope="datagrid" data-part="pivot-empty" [class]="grid.partClassOf('pivot-empty')">{{ pp.labels().pivotNoFields }}</span>
                    } @else {
                        <ul data-scope="datagrid" data-part="pivot-list" [class]="grid.partClassOf('pivot-list')">
                            @for (item of pp.list(zone); track item.field; let at = $index; let count = $count) {
                                <li
                                    data-scope="datagrid"
                                    data-part="pivot-field"
                                    draggable="true"
                                    [class]="grid.partClassOf('pivot-field')"
                                    [attr.data-field]="item.field"
                                    [attr.data-placed]="zone === 'fields' && item.zone ? '' : null"
                                    [attr.data-dragging]="pp.dragged() === item.field ? '' : null"
                                    (dragstart)="pp.start($event, item.field)"
                                    (dragend)="pp.end()"
                                >
                                    <span data-scope="datagrid" data-part="pivot-field-title" [class]="grid.partClassOf('pivot-field-title')">{{ item.title }}</span>
                                    @if (zone === 'fields') {
                                        <p-select
                                            data-scope="datagrid"
                                            data-part="pivot-placement"
                                            size="small"
                                            appendTo="body"
                                            optionLabel="label"
                                            optionValue="value"
                                            [class]="grid.partClassOf('pivot-placement')"
                                            [options]="pp.placements()"
                                            [placeholder]="pp.labels().pivotUnused"
                                            [ariaLabel]="pp.name('pivotPlacement', item.title)"
                                            [ngModel]="item.zone"
                                            (onChange)="pp.place(item.field, $event.value)"
                                        />
                                    } @else {
                                        @if (zone === 'values') {
                                            <p-select
                                                data-scope="datagrid"
                                                data-part="pivot-aggregation"
                                                size="small"
                                                appendTo="body"
                                                optionLabel="label"
                                                optionValue="value"
                                                [class]="grid.partClassOf('pivot-aggregation')"
                                                [options]="pp.aggregationOptions()"
                                                [ariaLabel]="pp.name('pivotAggregationOf', item.title)"
                                                [ngModel]="item.aggregation"
                                                (onChange)="pp.setAggregation(item.field, $event.value)"
                                            />
                                        }
                                        <span data-scope="datagrid" data-part="pivot-field-actions" [class]="grid.partClassOf('pivot-field-actions')">
                                            <button
                                                pButton
                                                type="button"
                                                severity="secondary"
                                                size="small"
                                                [text]="true"
                                                [rounded]="true"
                                                data-action="up"
                                                [disabled]="at === 0"
                                                [attr.aria-label]="pp.name('pivotMoveUp', item.title)"
                                                (click)="pp.move(item.field, -1)"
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
                                                [text]="true"
                                                [rounded]="true"
                                                data-action="down"
                                                [disabled]="at === count - 1"
                                                [attr.aria-label]="pp.name('pivotMoveDown', item.title)"
                                                (click)="pp.move(item.field, 1)"
                                            >
                                                <svg data-p-icon="arrow-down" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="p-icon p-icon-arrow-down">
                                                    <path
                                                        d="M10 2.25C10.4142 2.25003 10.75 2.58581 10.75 3V15.1895L15.4698 10.4697C15.7627 10.1769 16.2374 10.1769 16.5303 10.4697C16.8232 10.7626 16.8232 11.2374 16.5303 11.5303L10.5303 17.5303C10.2374 17.8232 9.76264 17.8232 9.46974 17.5303L3.46973 11.5303C3.17684 11.2374 3.17684 10.7626 3.46973 10.4697C3.76263 10.1769 4.2374 10.1769 4.53028 10.4697L9.25002 15.1895V3C9.25002 2.58579 9.5858 2.25 10 2.25Z"
                                                        fill="currentColor"
                                                    ></path>
                                                </svg>
                                            </button>
                                            <button pButton type="button" severity="secondary" size="small" [text]="true" [rounded]="true" data-action="remove" [attr.aria-label]="pp.name('pivotRemove', item.title)" (click)="pp.remove(item.field)">
                                                <svg data-p-icon="times" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="p-icon p-icon-times">
                                                    <path
                                                        d="M14.4199 4.51962C14.7128 4.22696 15.1876 4.22685 15.4805 4.51962C15.7731 4.81246 15.7731 5.28732 15.4805 5.58016L11.0606 10L15.4805 14.4199C15.773 14.7129 15.7732 15.1877 15.4805 15.4805C15.1877 15.7732 14.7128 15.773 14.4199 15.4805L10 11.0606L5.58014 15.4805C5.2873 15.7731 4.81245 15.7731 4.5196 15.4805C4.22682 15.1876 4.22692 14.7128 4.5196 14.4199L8.93949 10L4.5196 5.58016C4.22676 5.28727 4.22673 4.8125 4.5196 4.51962C4.81248 4.22677 5.28726 4.22678 5.58014 4.51962L10 8.93951L14.4199 4.51962Z"
                                                        fill="currentColor"
                                                    ></path>
                                                </svg>
                                            </button>
                                        </span>
                                    }
                                </li>
                            }
                        </ul>
                    }
                </div>
            }
        </p-data-grid-pivot-panel>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { 'data-scope': 'datagrid', 'data-part': 'pivot-panel-ui', 'data-preset': 'primeone', class: 'p-data-grid-part-ui p-data-grid-pivot-panel-ui' }
})
export class DataGridPivotPanelUI {
    protected readonly grid = inject(DATA_GRID_CONTEXT);
}

/** The pivot panel as a tag. */
export const DataGridPivotPanelParts = [DataGridPivotPanel] as const;

/** The pivot panel as an attribute directive. */
export const DataGridPivotPanelPrimitive = [DataGridPivotPanelDirective] as const;

/** The UI part of the pivot panel. */
export const DataGridPivotPanelUIParts = [DataGridPivotPanelUI] as const;
