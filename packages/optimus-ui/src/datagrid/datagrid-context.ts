import { DestroyRef, InjectionToken, Injector, Signal, inject, signal, type Provider, type WritableSignal } from '@angular/core';
import type { DataGridKey, DataGridLocaleText, DataGridPluginEntry, DataGridSlice } from '@openng/optimus-ui/types/datagrid';
import type { DataGridEngine } from './core';
import type { DataGridRootBase } from './datagrid-root';

/**
 * The context tokens of the grid. A part reads the state of the part it sits in by injecting the token of that part, so a custom part needs no
 * input to know its row, its column or its sort.
 *
 * @module datagrid-context
 */

/** What the root holds for the parts below it: the engine and the signals of its inputs. */
export type DataGridRootContext = DataGridRootBase;

/** The root: the engine, the inputs as signals and the methods of the grid. */
export const DATA_GRID_CONTEXT = new InjectionToken<DataGridRootContext>('DATA_GRID_CONTEXT');

/** The plugins every grid below a provider starts with, on top of sort, filter and selection. */
export const DATA_GRID_PLUGINS = new InjectionToken<() => readonly DataGridPluginEntry[]>('DATA_GRID_PLUGINS');

/** Gives every grid below a component its plugins. The factory runs once for each grid, in the injection context of the root. */
export function provideDataGridPlugins(factory: () => readonly DataGridPluginEntry[]): Provider {
    return { provide: DATA_GRID_PLUGINS, useValue: factory };
}

/** Pass-through attributes, classes and styles of one element. */
export interface DataGridPassThroughAttributes {
    class?: string | readonly string[] | Record<string, boolean> | undefined;
    style?: string | Record<string, string | number | null | undefined> | undefined;
    [attribute: string]: unknown;
}

/** An entry of a `pt`: attributes, or a function that returns them. */
export type DataGridPassThroughType = DataGridPassThroughAttributes | string | null | undefined | ((options: { instance: unknown }) => DataGridPassThroughAttributes | string | null | undefined);

/** How the `pt` of the root combines with the `pt` of a part. */
export interface DataGridPassThroughMergeOptions {
    mergeProps?: boolean | ((inherited: DataGridPassThroughAttributes, own: DataGridPassThroughAttributes) => DataGridPassThroughAttributes | string | null | undefined);
    mergeSections?: boolean;
}

/** The `pt` of the root: one entry per part, by the camel case name of the part. */
export type DataGridRootPassThrough = Partial<Record<string, DataGridPassThroughType>>;

/** Application classes by part name. */
export type DataGridClassMap = Partial<Record<string, string>>;

/** The `pt` of one part. */
export interface DataGridPartPassThrough {
    root?: DataGridPassThroughType;
    [section: string]: DataGridPassThroughType;
}

/** Defaults every grid below `provideDataGridDefaults` starts from; a grid's own input wins. */
export interface DataGridDefaults {
    classes?: DataGridClassMap;
    classPrefix?: string;
    fillWidth?: boolean;
    locale?: string;
    localeText?: Partial<DataGridLocaleText>;
    nonce?: string;
    timeZone?: string;
    parts?: Partial<Record<string, Record<string, unknown>>>;
    pt?: DataGridRootPassThrough;
    ptOptions?: DataGridPassThroughMergeOptions;
    unstyled?: boolean;
}

export const DATA_GRID_DEFAULTS = new InjectionToken<DataGridDefaults>('DATA_GRID_DEFAULTS');

/** Sets the defaults of every grid below a provider. */
export function provideDataGridDefaults(defaults: DataGridDefaults): Provider {
    return {
        provide: DATA_GRID_DEFAULTS,
        useFactory: () => mergeDataGridDefaults(inject(DATA_GRID_DEFAULTS, { optional: true, skipSelf: true }), defaults)
    };
}

/** A nested provider merges over its parent: `pt`, `classes`, `localeText` and `ptOptions` key by key, `parts` prop by prop, the rest by value. */
export function mergeDataGridDefaults(parent: DataGridDefaults | null, own: DataGridDefaults): DataGridDefaults {
    if (!parent) return own;
    const merged: Record<string, unknown> = { ...parent, ...own };
    for (const key of ['pt', 'classes', 'localeText', 'ptOptions'] as const) {
        if (parent[key] || own[key]) merged[key] = { ...(parent[key] ?? {}), ...(own[key] ?? {}) };
    }
    if (parent.parts || own.parts) {
        const parts: Record<string, Record<string, unknown>> = {};
        for (const name of new Set([...Object.keys(parent.parts ?? {}), ...Object.keys(own.parts ?? {})])) parts[name] = { ...(parent.parts?.[name] ?? {}), ...(own.parts?.[name] ?? {}) };
        merged['parts'] = parts;
    }
    return merged as DataGridDefaults;
}

/** The state of one row. `index` is the place in the view and follows the key when the rows move. */
export interface DataGridRowContext {
    readonly editing: Signal<boolean>;
    readonly index: Signal<number>;
    /** Opens every editable cell of the row. */
    initEdit(field?: string, originalEvent?: Event): boolean;
    /** Emits the open row edit as one change list and closes it. */
    saveEdit(originalEvent?: Event): boolean;
    cancelEdit(originalEvent?: Event): void;
    readonly item: Signal<unknown>;
    readonly key: Signal<DataGridKey>;
    readonly position: Signal<number>;
    readonly version: Signal<number>;
    /** Whether the row is server data whose block has not arrived. */
    readonly loading?: Signal<boolean>;
    /** Whether the row sits in a frozen body. */
    readonly frozen: false | 'top' | 'bottom';
}

export const DATA_GRID_ROW_CONTEXT = new InjectionToken<DataGridRowContext>('DATA_GRID_ROW_CONTEXT');

/** The state of one cell, body or header. */
export interface DataGridCellContext {
    readonly field: Signal<string>;
    readonly formatted: Signal<string>;
    readonly index: Signal<number>;
    readonly item: Signal<unknown>;
    /** The key of the row the cell shows now. */
    readonly key: Signal<DataGridKey>;
    readonly value: Signal<unknown>;
}

export const DATA_GRID_CELL_CONTEXT = new InjectionToken<DataGridCellContext>('DATA_GRID_CELL_CONTEXT');

/** The state of one header cell. */
export interface DataGridTheadCellContext {
    readonly field: Signal<string>;
    /** Tells the cell the text and the id of its title part. */
    setTitle(text: string, id: string): void;
    readonly title: Signal<string>;
    /** How many sort parts sit in the cell: the cell writes `aria-sort` only while one does. */
    readonly sortParts?: WritableSignal<number>;
}

export const DATA_GRID_THEAD_CELL_CONTEXT = new InjectionToken<DataGridTheadCellContext>('DATA_GRID_THEAD_CELL_CONTEXT');

/** The sort of the column of the header cell the part sits in. */
export interface DataGridSortContext {
    readonly active: Signal<boolean>;
    readonly ariaSort: Signal<'ascending' | 'descending' | 'none' | undefined>;
    readonly field: Signal<string>;
    readonly order: Signal<1 | -1 | 0>;
    /** Position in a multi sort, from 1, or null. */
    readonly priority: Signal<number | null>;
    readonly sortable: Signal<boolean>;
    toggle(event?: Event): void;
}

export const DATA_GRID_SORT_CONTEXT = new InjectionToken<DataGridSortContext>('DATA_GRID_SORT_CONTEXT');

/** The selection state of the row a part sits in, or of every row in a header cell. */
export interface DataGridSelectionContext {
    readonly checked: Signal<boolean>;
    readonly disabled: Signal<boolean>;
    readonly indeterminate: Signal<boolean>;
    readonly mode: Signal<'single' | 'multiple' | null>;
    toggle(event?: Event): void;
}

export const DATA_GRID_SELECTION_CONTEXT = new InjectionToken<DataGridSelectionContext>('DATA_GRID_SELECTION_CONTEXT');

/** The state a paginator draws. */
export interface DataGridPaginationContext {
    readonly first: Signal<number>;
    readonly page: Signal<number>;
    readonly pageCount: Signal<number>;
    readonly rows: Signal<number>;
    readonly rowsPerPageOptions: Signal<readonly number[] | undefined>;
    readonly totalRecords: Signal<number>;
    setPage(page: number): boolean;
    setRows(rows: number): boolean;
}

export const DATA_GRID_PAGINATION_CONTEXT = new InjectionToken<DataGridPaginationContext>('DATA_GRID_PAGINATION_CONTEXT');

/** The state of one column filter. */
export interface DataGridFilterContext {
    readonly active: Signal<boolean>;
    readonly dataType: Signal<string>;
    readonly field: Signal<string>;
    readonly matchMode: Signal<string>;
    readonly value: Signal<unknown>;
    clear(): void;
    setMatchMode(matchMode: string): void;
    setValue(value: unknown): void;
}

export const DATA_GRID_FILTER_CONTEXT = new InjectionToken<DataGridFilterContext>('DATA_GRID_FILTER_CONTEXT');

/** What the toolbar template reads: the search text, the density, the columns, the counts. */
export interface DataGridToolbarContext {
    readonly columns: Signal<ReadonlyArray<{ field: string; header: string; hidden: boolean }>>;
    readonly density: Signal<string>;
    readonly rowCount: Signal<number>;
    readonly search: Signal<string>;
    clearFilters(): void;
    setDensity(density: 'compact' | 'standard' | 'comfortable'): void;
    setHidden(field: string, hidden: boolean): void;
    setSearch(text: string): void;
}

export const DATA_GRID_TOOLBAR_CONTEXT = new InjectionToken<DataGridToolbarContext>('DATA_GRID_TOOLBAR_CONTEXT');

/** What the status bar template reads. */
export interface DataGridStatusBarContext {
    readonly filtered: Signal<boolean>;
    readonly first: Signal<number>;
    readonly page: Signal<number>;
    readonly pageCount: Signal<number>;
    readonly rowCount: Signal<number>;
    readonly rows: Signal<number>;
    readonly selectedRows: Signal<number>;
    readonly totalRecords: Signal<number>;
}

export const DATA_GRID_STATUS_BAR_CONTEXT = new InjectionToken<DataGridStatusBarContext>('DATA_GRID_STATUS_BAR_CONTEXT');

/** What the column toggle template reads. */
export interface DataGridColumnToggleContext {
    readonly columns: Signal<ReadonlyArray<{ field: string; header: string; hidden: boolean }>>;
    setHidden(field: string, hidden: boolean): void;
}

export const DATA_GRID_COLUMN_TOGGLE_CONTEXT = new InjectionToken<DataGridColumnToggleContext>('DATA_GRID_COLUMN_TOGGLE_CONTEXT');

/** What the parts inside a column group cell read: the columns the group spans now. */
export interface DataGridColumnGroupCellContext {
    /** The visible columns the group spans, in order; the first piece of a group a frozen boundary cut. */
    readonly fields: Signal<readonly string[]>;
}

export const DATA_GRID_COLUMN_GROUP_CELL_CONTEXT = new InjectionToken<DataGridColumnGroupCellContext>('DATA_GRID_COLUMN_GROUP_CELL_CONTEXT');

/** The actions of the column menu of one column. */
export interface DataGridColumnMenuContext {
    readonly field: Signal<string>;
    readonly frozen: Signal<false | 'start' | 'end'>;
    readonly hidden: Signal<boolean>;
    readonly sortable: Signal<boolean>;
    readonly sortOrder: Signal<1 | -1 | 0>;
    readonly title: Signal<string>;
    clearSort(event?: Event): void;
    freezeEnd(): void;
    freezeStart(): void;
    hide(): void;
    sortAsc(event?: Event): void;
    sortDesc(event?: Event): void;
    unfreeze(): void;
}

export const DATA_GRID_COLUMN_MENU_CONTEXT = new InjectionToken<DataGridColumnMenuContext>('DATA_GRID_COLUMN_MENU_CONTEXT');

/**
 * A signal that follows a slice of the grid: it reads again each time the slice changes.
 *
 * Call it in an injection context (a constructor or a field initializer); it stops with the injector.
 */
export function dataGridSliceSignal<T>(grid: { subscribe(slice: DataGridSlice, listener: () => void): () => void }, slice: DataGridSlice, read: () => T, options?: Injector | { injector?: Injector }): Signal<T> {
    const injector = options instanceof Injector ? options : options?.injector;
    const result = signal<T>(read());
    const stop = grid.subscribe(slice, () => result.set(read()));
    // A plugin factory runs outside the injection context of Angular: the subscription then ends with the engine, which clears its listeners.
    let owner = injector;
    if (!owner) {
        try {
            owner = inject(Injector);
        } catch {
            owner = undefined;
        }
    }
    owner?.get(DestroyRef).onDestroy(stop);
    return result.asReadonly();
}

/** The engine of a root, for code that holds the context. */
export function dataGridEngineOf(context: DataGridRootContext): DataGridEngine {
    return context.engine;
}

/** The name of a CSS custom property for a field: characters other than letters, digits, dash and underscore become `_<hex>_`. */
export function dataGridVarName(field: string): string {
    return field.replace(/[^a-zA-Z0-9_-]/g, (c) => `_${c.charCodeAt(0).toString(16)}_`);
}
