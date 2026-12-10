import { ChangeDetectionStrategy, Component, Directive, computed, forwardRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { createGroupPanelModel, fillText } from './core';
import { DATA_GRID_CONTEXT } from './datagrid-context';
import { DATA_GRID_GROUP_PANEL_CONTEXT } from './datagrid-structure-context';
import { DataGridPartBase } from './datagrid-parts';

/**
 * The panels of the grid: the group panel, where the levels of the grouping are chips that move, drop and remove.
 *
 * @module datagrid-panel-parts
 */

/** The default texts of the group panel: the ones of the original. Texts in `localeText` win. */
const GROUP_TEXT = {
    groupMoveIn: 'Move {field} one level in',
    groupMoveOut: 'Move {field} one level out',
    groupPanel: 'Row groups, {name}',
    groupPanelAddColumn: 'Add a column',
    groupRemove: 'Stop grouping by {field}'
} as const;

/** The shared code of `p-data-grid-group-panel` and `[pDataGridGroupPanel]`: the levels of the grouping, as the part a custom panel binds to. */
@Directive({
    selector: '[pDataGridGroupPanel]',
    standalone: true,
    exportAs: 'pDataGridGroupPanel',
    providers: [{ provide: DATA_GRID_GROUP_PANEL_CONTEXT, useFactory: () => inject(DataGridGroupPanelDirective) }],
    host: {
        role: 'region',
        '[attr.aria-label]': 'regionLabel()',
        '[attr.data-drop-target]': 'dropTarget() ? "" : null',
        '(dragover)': 'over($event)',
        '(dragleave)': 'leave($event)',
        '(drop)': 'drop($event)'
    }
})
export class DataGridGroupPanelDirective extends DataGridPartBase {
    readonly partName = 'group-panel';
    #model: ReturnType<typeof createGroupPanelModel> | undefined;
    /** The model reads the engine when first used, once the inputs of the root are bound. */
    private get model(): ReturnType<typeof createGroupPanelModel> {
        return (this.#model ??= createGroupPanelModel(this.grid.engine));
    }

    /** The field being dragged, or null. */
    readonly dragged = signal<string | null>(null);
    /** Whether a drag is over the panel. */
    readonly dropTarget = signal(false);

    /** The levels of the grouping, outermost first. */
    readonly levels = computed(() => {
        this.grid.orderTick();
        this.grid.columnsTick();
        return this.model.levels();
    });
    /** The columns that can become a level. */
    readonly choices = computed(() => {
        this.grid.orderTick();
        this.grid.columnsTick();
        return this.model.choices();
    });
    /** Whether the panel shows the levels and changes nothing: no group plugin, or a pivot is on. */
    readonly disabled = computed(() => {
        this.grid.orderTick();
        return this.model.disabled();
    });
    /** The texts of the panel. */
    readonly labels = computed(() => ({ ...GROUP_TEXT, ...this.grid.engine.localeText() }) as unknown as Record<string, string>);

    protected readonly regionLabel = computed(() => fillText(this.labels()['groupPanel'] as string, { name: this.grid.ariaLabel() ?? '' }));

    /** A text of the panel with the title of a column in it. */
    name(key: 'groupMoveIn' | 'groupMoveOut' | 'groupRemove', title: string): string {
        return fillText(this.labels()[key] as string, { field: title });
    }

    add(field: string): boolean {
        return this.model.add(field);
    }
    /** Adds the column a control chose (`data-part="group-panel-add"`), then resets the control. */
    choose(event: Event | string): void {
        const target = typeof event === 'string' ? null : (event.target as HTMLSelectElement | null);
        const field = typeof event === 'string' ? event : (target?.value ?? '');
        if (field) this.model.add(field);
        if (target) target.value = '';
    }
    move(field: string, delta: number): boolean {
        return this.model.move(field, delta);
    }
    moveTo(field: string, index?: number): boolean {
        return this.model.moveTo(field, index);
    }
    remove(field: string): boolean {
        return this.model.remove(field);
    }

    // The drags: a chip moves among the levels, and a header cell or a column of the toggle drops into the panel.
    start(event: DragEvent, field: string): void {
        this.dragged.set(field);
        event.dataTransfer?.setData('text/plain', field);
        if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
    }
    end(): void {
        this.dragged.set(null);
        this.dropTarget.set(false);
    }
    over(event: DragEvent): void {
        if (this.disabled()) return;
        event.preventDefault();
        this.dropTarget.set(true);
    }
    leave(event: DragEvent): void {
        if (event.relatedTarget && this.host.nativeElement.contains(event.relatedTarget as Node)) return;
        this.dropTarget.set(false);
    }
    drop(event: DragEvent): void {
        event.preventDefault();
        const field = event.dataTransfer?.getData('text/plain') || this.dragged();
        this.end();
        if (!field || this.disabled()) return;
        // A drop on a chip puts the field before it; a drop elsewhere puts it last.
        const chip = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-field]');
        const before = chip?.getAttribute('data-field');
        const index = before ? this.levels().findIndex((level) => level.field === before) : undefined;
        this.model.moveTo(field, index !== undefined && index >= 0 ? index : undefined);
    }
}

/** The levels of the grouping with the controls that change them. Bind the controls through `exportAs="pDataGridGroupPanel"`. @group Components */
@Component({
    selector: 'p-data-grid-group-panel',
    standalone: true,
    exportAs: 'pDataGridGroupPanel',
    template: `<ng-content />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [
        { provide: DataGridGroupPanelDirective, useExisting: forwardRef(() => DataGridGroupPanel) },
        { provide: DATA_GRID_GROUP_PANEL_CONTEXT, useExisting: forwardRef(() => DataGridGroupPanel) }
    ]
})
export class DataGridGroupPanel extends DataGridGroupPanelDirective {}

/** The group panel of the preset: the levels as chips with move out, move in and remove buttons, and a control that adds a column. Put it in the root above the table. @group Components */
@Component({
    selector: 'p-data-grid-group-panel-ui',
    standalone: true,
    imports: [DataGridGroupPanel, ButtonDirective, Menu],
    template: `
        <p-data-grid-group-panel #panel="pDataGridGroupPanel">
            <ol data-scope="datagrid" data-part="group-panel-list" [class]="grid.partClassOf('group-panel-list')">
                @for (level of panel.levels(); track level.field; let first = $first; let last = $last) {
                    <li data-scope="datagrid" data-part="group-panel-item" [class]="grid.partClassOf('group-panel-item')" [attr.data-field]="level.field" draggable="true" (dragstart)="panel.start($event, level.field)" (dragend)="panel.end()">
                        <span data-scope="datagrid" data-part="group-panel-chip" [class]="grid.partClassOf('group-panel-chip')">
                            <span data-scope="datagrid" data-part="group-panel-item-title" [class]="grid.partClassOf('group-panel-item-title')">{{ level.title }}</span>
                            <button
                                pButton
                                type="button"
                                severity="secondary"
                                size="small"
                                [rounded]="true"
                                [text]="true"
                                data-action="out"
                                [disabled]="panel.disabled() || first"
                                [attr.aria-label]="panel.name('groupMoveOut', level.title)"
                                (click)="panel.move(level.field, -1)"
                            >
                                <svg data-p-icon="arrow-left" aria-hidden="true" class="p-data-grid-icon-flip p-icon p-icon-arrow-left" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <path
                                        d="M8.46973 3.46973C8.76262 3.17683 9.23738 3.17683 9.53028 3.46973C9.82311 3.76263 9.82315 4.2374 9.53028 4.53028L4.81055 9.25001H17C17.4142 9.25004 17.75 9.58582 17.75 10C17.75 10.4142 17.4142 10.75 17 10.75H4.81055L9.53028 15.4698C9.82311 15.7626 9.82315 16.2374 9.53028 16.5303C9.2374 16.8232 8.76263 16.8231 8.46973 16.5303L2.46973 10.5303C2.17684 10.2374 2.17684 9.76263 2.46973 9.46974L8.46973 3.46973Z"
                                        fill="currentColor"
                                    ></path>
                                </svg>
                            </button>
                            <button
                                pButton
                                type="button"
                                severity="secondary"
                                size="small"
                                [rounded]="true"
                                [text]="true"
                                data-action="in"
                                [disabled]="panel.disabled() || last"
                                [attr.aria-label]="panel.name('groupMoveIn', level.title)"
                                (click)="panel.move(level.field, 1)"
                            >
                                <svg data-p-icon="arrow-right" aria-hidden="true" class="p-data-grid-icon-flip p-icon p-icon-arrow-right" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <path
                                        d="M10.4697 3.46973C10.7626 3.17683 11.2374 3.17683 11.5303 3.46973L17.5303 9.46974C17.8232 9.76264 17.8232 10.2374 17.5303 10.5303L11.5303 16.5303C11.2374 16.8232 10.7626 16.8232 10.4697 16.5303C10.1769 16.2374 10.1769 15.7626 10.4697 15.4698L15.1895 10.75H3C2.58581 10.75 2.25003 10.4142 2.25 10C2.25 9.5858 2.58579 9.25001 3 9.25001H15.1895L10.4697 4.53028C10.1769 4.23739 10.1769 3.76262 10.4697 3.46973Z"
                                        fill="currentColor"
                                    ></path>
                                </svg>
                            </button>
                            <button
                                pButton
                                type="button"
                                severity="secondary"
                                size="small"
                                [rounded]="true"
                                [text]="true"
                                data-action="remove"
                                [disabled]="panel.disabled()"
                                [attr.aria-label]="panel.name('groupRemove', level.title)"
                                (click)="panel.remove(level.field)"
                            >
                                <svg data-p-icon="times" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="p-icon p-icon-times">
                                    <path
                                        d="M14.4199 4.51962C14.7128 4.22696 15.1876 4.22685 15.4805 4.51962C15.7731 4.81246 15.7731 5.28732 15.4805 5.58016L11.0606 10L15.4805 14.4199C15.773 14.7129 15.7732 15.1877 15.4805 15.4805C15.1877 15.7732 14.7128 15.773 14.4199 15.4805L10 11.0606L5.58014 15.4805C5.2873 15.7731 4.81245 15.7731 4.5196 15.4805C4.22682 15.1876 4.22692 14.7128 4.5196 14.4199L8.93949 10L4.5196 5.58016C4.22676 5.28727 4.22673 4.8125 4.5196 4.51962C4.81248 4.22677 5.28726 4.22678 5.58014 4.51962L10 8.93951L14.4199 4.51962Z"
                                        fill="currentColor"
                                    ></path>
                                </svg>
                            </button>
                        </span>
                    </li>
                }
            </ol>
            <button
                pButton
                type="button"
                severity="secondary"
                size="small"
                [outlined]="true"
                data-scope="datagrid"
                data-part="group-panel-add"
                aria-haspopup="menu"
                [class]="grid.partClassOf('group-panel-add')"
                [disabled]="panel.disabled() || panel.choices().length === 0"
                (click)="addMenu.toggle($event)"
            >
                <svg data-p-icon="plus" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="p-icon p-icon-plus">
                    <path
                        d="M10 2.25C10.4142 2.25 10.75 2.58579 10.75 3V9.25H17C17.4142 9.25 17.75 9.58579 17.75 10C17.75 10.4142 17.4142 10.75 17 10.75H10.75V17C10.75 17.4142 10.4142 17.75 10 17.75C9.58579 17.75 9.25 17.4142 9.25 17V10.75H3C2.58579 10.75 2.25 10.4142 2.25 10C2.25 9.58579 2.58579 9.25 3 9.25H9.25V3C9.25 2.58579 9.58579 2.25 10 2.25Z"
                        fill="currentColor"
                    ></path>
                </svg>
                {{ panel.labels()['groupPanelAddColumn'] }}
            </button>
            <p-menu #addMenu appendTo="body" [popup]="true" [model]="items(panel)" />
        </p-data-grid-group-panel>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { 'data-scope': 'datagrid', 'data-part': 'group-panel-ui', 'data-preset': 'primeone', class: 'p-data-grid-part-ui p-data-grid-group-panel-ui' }
})
export class DataGridGroupPanelUI {
    protected readonly grid = inject(DATA_GRID_CONTEXT);

    protected items(panel: DataGridGroupPanelDirective) {
        return panel.choices().map((choice) => ({ label: choice.title, command: () => panel.add(choice.field) }));
    }
}

/** The panels as tags. */
export const DataGridPanelParts = [DataGridGroupPanel] as const;

/** The panels as attribute directives. */
export const DataGridPanelPrimitive = [DataGridGroupPanelDirective] as const;

/** The UI parts of the panels. */
export const DataGridPanelUIParts = [DataGridGroupPanelUI] as const;
