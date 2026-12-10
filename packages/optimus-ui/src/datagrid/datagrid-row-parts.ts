import { ChangeDetectionStrategy, Component, Directive, afterNextRender, computed, forwardRef, inject } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { fillText } from './core';
import { DATA_GRID_CONTEXT, DATA_GRID_ROW_CONTEXT } from './datagrid-context';
import { DataGridRowDrag } from './datagrid-row-drag';
import { DataGridPartBase } from './datagrid-parts';

/**
 * The parts that move rows: the handle that reorders a row inside its grid, the source of a drag between grids and the buttons that move a row
 * one place.
 *
 * @module datagrid-row-parts
 */

/** The shared code of `p-data-grid-row-reorder` and `[pDataGridRowReorder]`: the handle of a row. */
@Directive({
    selector: '[pDataGridRowReorder]',
    standalone: true,
    exportAs: 'pDataGridRowReorder',
    host: {
        role: 'button',
        tabindex: '-1',
        'aria-keyshortcuts': 'Control+Shift+ArrowUp Meta+Shift+ArrowUp Control+Shift+ArrowDown Meta+Shift+ArrowDown',
        '[attr.aria-label]': 'label()',
        '[attr.aria-disabled]': 'disabled() ? "true" : null',
        '[attr.data-disabled]': 'disabled() ? "" : null',
        '[attr.data-reason]': 'reason()',
        '(pointerdown)': 'onPress($event)',
        '(keydown)': 'onKey($event)'
    }
})
export class DataGridRowReorderDirective extends DataGridPartBase {
    readonly partName = 'row-reorder';
    protected readonly row = inject(DATA_GRID_ROW_CONTEXT);

    /** Why the rows cannot be reordered now: the view is not the data in its order, or `reorderableRows` is off. */
    protected readonly reason = computed<string | null>(() => {
        this.grid.orderTick();
        this.grid.dataTick();
        this.grid.sortTick();
        this.grid.filtersTick();
        this.grid.paginationTick();
        const engine = this.grid.engine;
        if (!engine.options.reorderableRows) return null;
        if (engine.hasPlugin('tree')) return null;
        return engine.getRowReorderBlock();
    });
    protected readonly disabled = computed(() => {
        this.grid.orderTick();
        return !this.grid.engine.options.reorderableRows || this.reason() !== null;
    });
    protected readonly label = computed(() => {
        const text = this.grid.engine.localeText();
        const reason = this.reason();
        const base = fillText(text.reorderRow, { position: this.row.index() + 1 });
        return reason ? `${base}. ${fillText(text.reorderUnavailable, { reason: text.reorderBlocked[reason] ?? reason })}` : base;
    });

    protected onPress(event: PointerEvent): void {
        if (this.disabled()) return;
        const row = this.host.nativeElement.closest<HTMLElement>('[data-part="row"]');
        if (!row) return;
        DataGridRowDrag.of(this.grid)?.press(event, this.host.nativeElement, row, this.row.key());
    }

    protected onKey(event: KeyboardEvent): void {
        if (!(event.ctrlKey || event.metaKey) || !event.shiftKey || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return;
        event.preventDefault();
        event.stopPropagation();
        if (this.disabled()) return;
        const direction = event.key === 'ArrowUp' ? -1 : 1;
        const index = this.row.index();
        const key = this.row.key();
        if (!this.grid.moveRow(index, direction, event)) return;
        // The handle of the row stays in focus wherever the row went.
        afterNextRender(() => this.grid.getRowElement(this.grid.engine.getViewIndexOfKey(key))?.querySelector<HTMLElement>('[data-part="row-reorder"]')?.focus({ preventScroll: true }), { injector: this.injector });
    }
}

/** The handle of a row: drag it to move the row, or press Ctrl or Cmd with Shift and an arrow key. @group Components */
@Component({
    selector: 'p-data-grid-row-reorder',
    standalone: true,
    exportAs: 'pDataGridRowReorder',
    template: ``,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridRowReorderDirective, useExisting: forwardRef(() => DataGridRowReorder) }]
})
export class DataGridRowReorder extends DataGridRowReorderDirective {}

/** The shared code of `p-data-grid-row-drag-source` and `[pDataGridRowDragSource]`. */
@Directive({
    selector: '[pDataGridRowDragSource]',
    standalone: true,
    exportAs: 'pDataGridRowDragSource',
    host: {
        'aria-hidden': 'true',
        draggable: 'true',
        '(dragstart)': 'onStart($event)',
        '(dragend)': 'onEnd($event)'
    }
})
export class DataGridRowDragSourceDirective extends DataGridPartBase {
    readonly partName = 'row-drag-source';
    protected readonly row = inject(DATA_GRID_ROW_CONTEXT);

    protected onStart(event: DragEvent): void {
        DataGridRowDrag.of(this.grid)?.dragStart(event, this.row.key());
    }

    protected onEnd(event: DragEvent): void {
        DataGridRowDrag.of(this.grid)?.dragEnd(event, this.row.key());
    }
}

/** The grip that drags a row, with its selection, to another grid or out of the page. Put it in a cell. @group Components */
@Component({
    selector: 'p-data-grid-row-drag-source',
    standalone: true,
    exportAs: 'pDataGridRowDragSource',
    template: `<ng-content />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridRowDragSourceDirective, useExisting: forwardRef(() => DataGridRowDragSource) }]
})
export class DataGridRowDragSource extends DataGridRowDragSourceDirective {}

/** The two buttons that move a row one place up or down. Put it in the cell of the handle or in one of its own. @group Components */
@Component({
    selector: 'p-data-grid-row-move-ui',
    standalone: true,
    imports: [ButtonDirective],
    template: `
        <button
            pButton
            type="button"
            size="small"
            severity="secondary"
            [rounded]="true"
            [text]="true"
            tabindex="-1"
            data-scope="datagrid"
            data-part="row-move-up"
            [attr.aria-label]="label(-1)"
            [attr.aria-disabled]="first() ? 'true' : null"
            (click)="move(-1, $event)"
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
            size="small"
            severity="secondary"
            [rounded]="true"
            [text]="true"
            tabindex="-1"
            data-scope="datagrid"
            data-part="row-move-down"
            [attr.aria-label]="label(1)"
            [attr.aria-disabled]="last() ? 'true' : null"
            (click)="move(1, $event)"
        >
            <svg data-p-icon="arrow-down" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="p-icon p-icon-arrow-down">
                <path
                    d="M10 2.25C10.4142 2.25003 10.75 2.58581 10.75 3V15.1895L15.4698 10.4697C15.7627 10.1769 16.2374 10.1769 16.5303 10.4697C16.8232 10.7626 16.8232 11.2374 16.5303 11.5303L10.5303 17.5303C10.2374 17.8232 9.76264 17.8232 9.46974 17.5303L3.46973 11.5303C3.17684 11.2374 3.17684 10.7626 3.46973 10.4697C3.76263 10.1769 4.2374 10.1769 4.53028 10.4697L9.25002 15.1895V3C9.25002 2.58579 9.5858 2.25 10 2.25Z"
                    fill="currentColor"
                ></path>
            </svg>
        </button>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { 'data-scope': 'datagrid', 'data-part': 'row-move-ui', 'data-preset': 'primeone', class: 'p-data-grid-part-ui p-data-grid-row-move-ui' }
})
export class DataGridRowMoveUI {
    private readonly grid = inject(DATA_GRID_ROW_CONTEXT, { optional: true });
    private readonly root = inject(DATA_GRID_CONTEXT);

    protected readonly first = computed(() => (this.grid?.index() ?? 0) <= 0);
    protected readonly last = computed(() => {
        this.root.orderTick();
        return (this.grid?.index() ?? 0) >= this.root.engine.getRowCount() - 1;
    });

    protected label(direction: -1 | 1): string {
        const text = this.root.engine.localeText();
        return fillText(direction === -1 ? text.rowMoveUp : text.rowMoveDown, { position: (this.grid?.index() ?? 0) + 1 });
    }

    protected move(direction: -1 | 1, event: Event): void {
        if (!this.grid) return;
        this.root.moveRow(this.grid.index(), direction, event);
    }
}

/** The parts that move rows as tags. */
export const DataGridRowMoveParts = [DataGridRowReorder, DataGridRowDragSource] as const;

/** The parts that move rows as attribute directives. */
export const DataGridRowMovePrimitive = [DataGridRowReorderDirective, DataGridRowDragSourceDirective] as const;
