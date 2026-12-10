import { Directive, TemplateRef, inject, input } from '@angular/core';
import type { DataGridKey } from '@openng/optimus-ui/types/datagrid';

/** What a row template reads: the row, its place in the view and which frozen body it sits in. */
export interface DataGridRowViewContext<T = any> {
    $implicit: T;
    frozen: false | 'top' | 'bottom';
    index: number;
    item: T;
    row: { groupMeta?: import('@openng/optimus-ui/types/datagrid').DataGridGroupMeta | undefined; key: DataGridKey; loading: boolean; position: number };
}

/**
 * Declares the row rendered for every row inside the window: `<p-data-grid-row *pDataGridRowDef="let row of rows">`.
 *
 * @group Directives
 */
@Directive({ selector: '[pDataGridRowDef]', standalone: true })
export class DataGridRowDef<T = any> {
    readonly template = inject<TemplateRef<DataGridRowViewContext<T>>>(TemplateRef);
    /** The rows, given only to type the row of the template context. @group Props */
    readonly pDataGridRowDefOf = input<readonly T[] | null | undefined>(undefined);
    /** The tree nodes of a `treeMode` grid, given only to type the row. @group Props */
    readonly pDataGridRowDefTree = input<readonly T[] | null | undefined>(undefined);

    static ngTemplateContextGuard<T>(_directive: DataGridRowDef<T>, _context: unknown): _context is DataGridRowViewContext<T> {
        return true;
    }
}

/** What an empty template reads. */
export interface DataGridEmptyViewContext {
    $implicit: { filtered: boolean };
    filtered: boolean;
}

/**
 * The content shown while the view has no rows: `<ng-template pDataGridEmptyDef let-filtered="filtered">`.
 *
 * @group Directives
 */
@Directive({ selector: '[pDataGridEmptyDef]', standalone: true })
export class DataGridEmptyDef {
    readonly template = inject<TemplateRef<DataGridEmptyViewContext>>(TemplateRef);

    static ngTemplateContextGuard(_directive: DataGridEmptyDef, _context: unknown): _context is DataGridEmptyViewContext {
        return true;
    }
}

/** What a status bar template reads. */
export interface DataGridStatusBarViewContext {
    $implicit: Record<string, unknown>;
    [name: string]: unknown;
}

/**
 * The content of the status bar: `<ng-template pDataGridStatusBarDef let-rowCount="rowCount">`.
 *
 * @group Directives
 */
@Directive({ selector: '[pDataGridStatusBarDef]', standalone: true })
export class DataGridStatusBarDef {
    readonly template = inject<TemplateRef<DataGridStatusBarViewContext>>(TemplateRef);
}

/** What a sort template reads. */
export interface DataGridSortViewContext {
    $implicit: { order: 1 | -1 | 0; priority: number | null };
    order: 1 | -1 | 0;
    priority: number | null;
}

/**
 * The content of a sort button: `<ng-template pDataGridSortDef let-order="order">`.
 *
 * @group Directives
 */
@Directive({ selector: '[pDataGridSortDef]', standalone: true })
export class DataGridSortDef {
    readonly template = inject<TemplateRef<DataGridSortViewContext>>(TemplateRef);
}

/** What a cell template reads. */
export interface DataGridCellTemplateContext<T = any> {
    $implicit: { field: string; formatted: string; index: number; item: T | undefined; value: unknown };
    field: string;
    formatted: string;
    index: number;
    item: T | undefined;
    value: unknown;
}

/**
 * The content of a cell, for one field or for every cell of the row: `<ng-template pDataGridCellDef="price" let-value>`.
 *
 * @group Directives
 */
@Directive({ selector: '[pDataGridCellDef]', standalone: true })
export class DataGridCellTemplate<T = any> {
    readonly template = inject<TemplateRef<DataGridCellTemplateContext<T>>>(TemplateRef);
    /** The field of the cells this template draws; every cell when empty. @group Props */
    readonly pDataGridCellDef = input<string | ''>('');
    /** The rows, given only to type the context. @group Props */
    readonly of = input<readonly T[] | null | undefined>(undefined);

    static ngTemplateContextGuard<T>(_directive: DataGridCellTemplate<T>, _context: unknown): _context is DataGridCellTemplateContext<T> {
        return true;
    }
}

/**
 * The filter control of one column: `<ng-template pDataGridFilterDef let-value="value" let-set="set" let-clear="clear">`. The template reads the value, the
 * match mode and the constraints of the filter and writes them back through `set`, `setMatchMode`, `clear` and the constraint functions.
 *
 * @group Directives
 */
@Directive({ selector: '[pDataGridFilterDef]', standalone: true })
export class DataGridFilterDef {
    readonly template = inject<TemplateRef<any>>(TemplateRef);

    static ngTemplateContextGuard(_directive: DataGridFilterDef, _context: unknown): _context is any {
        return true;
    }
}

/** What a `pDataGridErrorDef` template receives. */
export interface DataGridErrorViewContext {
    $implicit: { block: number; error: unknown; retry: () => void };
    /** Index of the block that failed, `blockSize` rows each. */
    block: number;
    /** What the data source rejected with. */
    error: unknown;
    /** Asks again for the blocks that failed. */
    retry: () => void;
}

/**
 * Replaces the content of the error state: `<ng-template pDataGridErrorDef let-error="error" let-retry="retry">`.
 *
 * @group Directives
 */
@Directive({ selector: '[pDataGridErrorDef]', standalone: true })
export class DataGridErrorDef {
    readonly template = inject<TemplateRef<DataGridErrorViewContext>>(TemplateRef);

    static ngTemplateContextGuard(_directive: DataGridErrorDef, _context: unknown): _context is DataGridErrorViewContext {
        return true;
    }
}
