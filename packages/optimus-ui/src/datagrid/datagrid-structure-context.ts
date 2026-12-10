import { InjectionToken, computed, type Signal } from '@angular/core';
import type { DataGridGroupInfo, DataGridKey, DataGridRowStructure } from '@openng/optimus-ui/types/datagrid';
import { fillText, formatCount, pluralText } from './core';
import type { DataGridRootContext } from './datagrid-context';

/**
 * What the group, tree and detail parts read: the context of a group row, a group footer and a row toggle. The Angular layer builds them from the
 * engine; the parts below the row inject them.
 *
 * @module datagrid-structure-context
 */

/** The kind of row the grid draws: a data row, a group header, a group footer, a detail panel or a loading row. */
export type DataGridDrawnKind = 'data' | 'group' | 'footer' | 'detail' | 'loading';

/** The group of a group row or a group footer, as a template reads it. */
export interface DataGridGroupValue {
    readonly count: number;
    readonly expanded: boolean;
    readonly field: string;
    readonly key: string;
    readonly level: number;
    readonly value: unknown;
}

/** The state of a group row (or a group footer): the group, its count and its aggregates, with the toggle. */
export interface DataGridGroupRowContextValue {
    readonly aggregates: Signal<Readonly<Record<string, unknown>>>;
    readonly count: Signal<number>;
    readonly countText: Signal<string>;
    readonly depth: Signal<number>;
    readonly expanded: Signal<boolean>;
    readonly footer: boolean;
    readonly group: Signal<DataGridGroupValue | null>;
    readonly index: Signal<number>;
    readonly key: Signal<DataGridKey>;
    readonly structure: Signal<DataGridRowStructure | null>;
    readonly valueText: Signal<string>;
    toggle(): void;
}

export const DATA_GRID_GROUP_ROW_CONTEXT = new InjectionToken<DataGridGroupRowContextValue>('DATA_GRID_GROUP_ROW_CONTEXT');

/** What the template of a group row or a group footer reads. */
export interface DataGridGroupViewContext {
    $implicit: DataGridGroupRowTemplateValues;
    aggregates: Readonly<Record<string, unknown>>;
    count: number;
    countText: string;
    depth: number;
    expanded: boolean;
    group: DataGridGroupValue | null;
    index: number;
    key: DataGridKey;
    toggle: () => void;
    valueText: string;
}

/** The values of {@link DataGridGroupViewContext}, as the implicit value. */
export type DataGridGroupRowTemplateValues = Omit<DataGridGroupViewContext, '$implicit'>;

/** What the template of a detail row reads: the row it belongs to and the panel. */
export interface DataGridDetailViewContext<T = any> {
    $implicit: T;
    item: T;
    panel: { collapse: () => void; index: number; key: DataGridKey };
}

/** The state of a row toggle. */
export interface DataGridRowToggleContextValue {
    /** Whether the row is open; null while it cannot open. */
    readonly expanded: Signal<boolean | null>;
    /** The depth of the row, 0 for the first level. */
    readonly level: Signal<number>;
    toggle(event?: Event): void;
}

export const DATA_GRID_ROW_TOGGLE_CONTEXT = new InjectionToken<DataGridRowToggleContextValue>('DATA_GRID_ROW_TOGGLE_CONTEXT');

/** What a `pDataGridRowToggleDef` template reads. */
export interface DataGridRowToggleViewContext {
    $implicit: DataGridRowToggleContextValue;
    expanded: boolean | null;
    level: number;
    toggle: (event?: Event) => void;
}

/** The text of a group value for labels: the formatted value of the column the rows are grouped by. */
export function dataGridGroupLabel(grid: DataGridRootContext, info: DataGridGroupInfo | null): string {
    if (!info) return '';
    return grid.engine.formatValue(info.field, info.value, 'label') || String(info.value ?? '');
}

/** Builds the context of the group row or footer at a view index (the index is a signal because the row follows its key). */
export function createGroupRowContext(grid: DataGridRootContext, index: Signal<number>, footer: boolean): DataGridGroupRowContextValue {
    const engine = () => grid.engine;
    const tick = () => {
        grid.dataTick();
        grid.orderTick();
        grid.columnsTick();
    };
    const info = computed<DataGridGroupInfo | null>(() => {
        tick();
        const i = index();
        const group = engine().use('group');
        if (footer) return group?.describeFooter(i) ?? null;
        return engine().groupInfo(i);
    });
    const group = computed<DataGridGroupValue | null>(() => {
        const value = info();
        return value ? { count: value.count, expanded: value.expanded, field: value.field, key: value.key, level: value.level, value: value.value } : null;
    });
    const structure = computed(() => {
        tick();
        return engine().getRowStructure(index());
    });
    const text = () => engine().localeText();
    return {
        aggregates: computed(() => {
            tick();
            return footer ? (engine().use('group')?.footerAggregates(index()) ?? {}) : engine().groupAggregates(index());
        }),
        count: computed(() => info()?.count ?? 0),
        countText: computed(() => fillText(pluralText(text().groupCount, info()?.count ?? 0), { count: formatCount(info()?.count ?? 0, engine().getLocale()) })),
        depth: computed(() => Math.max(0, (info()?.level ?? 1) - 1)),
        expanded: computed(() => structure()?.expanded === true),
        footer,
        group,
        index,
        key: computed(() => {
            tick();
            return engine().getKey(index());
        }),
        structure,
        toggle: () => {
            engine().toggleRow(index(), undefined, true);
        },
        valueText: computed(() => dataGridGroupLabel(grid, info()))
    };
}

/** What a driven cell asks the group row it sits in: the columns the label covers. @internal */
export interface DataGridDrivenCells {
    skips(field: string): boolean;
}

/** Provided by a group row or a group footer: its cells show the aggregates and leave the covered columns empty. @internal */
export const DATA_GRID_DRIVEN_CELLS = new InjectionToken<DataGridDrivenCells>('DATA_GRID_DRIVEN_CELLS');

/** Provided by the pivot header: the header rows and cells below it are generated by the grid, so they declare no column and do not set the column order. @internal */
export const DATA_GRID_GENERATED_HEADER = new InjectionToken<true>('DATA_GRID_GENERATED_HEADER');

/** The state and the moves of a group panel: the levels and the columns that can join them. */
export interface DataGridGroupPanelContextValue {
    readonly choices: Signal<ReadonlyArray<{ field: string; title: string }>>;
    readonly disabled: Signal<boolean>;
    readonly dragged: Signal<string | null>;
    readonly dropTarget: Signal<boolean>;
    readonly labels: Signal<Record<string, string>>;
    readonly levels: Signal<ReadonlyArray<{ field: string; title: string }>>;
    add(field: string): boolean;
    choose(event: Event | string): void;
    drop(event: DragEvent): void;
    end(): void;
    leave(event: DragEvent): void;
    move(field: string, delta: number): boolean;
    moveTo(field: string, index?: number): boolean;
    name(key: 'groupMoveIn' | 'groupMoveOut' | 'groupRemove', title: string): string;
    over(event: DragEvent): void;
    remove(field: string): boolean;
    start(event: DragEvent, field: string): void;
}

export const DATA_GRID_GROUP_PANEL_CONTEXT = new InjectionToken<DataGridGroupPanelContextValue>('DATA_GRID_GROUP_PANEL_CONTEXT');
