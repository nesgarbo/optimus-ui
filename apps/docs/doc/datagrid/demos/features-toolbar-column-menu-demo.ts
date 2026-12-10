import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-column-menu-demo',
    imports: [DataGridParts, FormsModule, ButtonDirective, Checkbox],
    standalone: true,
    template: `
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" ariaLabel="Products with a menu per column">
            <p-data-grid-table-container [style.height.px]="400">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [width]="column.width" [flex]="column.flex" [minWidth]="column.minWidth">
                                    <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                    <p-data-grid-column-menu>
                                        <ng-template pDataGridColumnMenuDef let-menu>
                                            <button
                                                pButton
                                                type="button"
                                                class="ms-1 align-middle"
                                                [text]="true"
                                                [rounded]="true"
                                                severity="secondary"
                                                [iconOnly]="true"
                                                tabindex="-1"
                                                [attr.aria-label]="'Menu for ' + menu.title"
                                                [attr.popovertarget]="'menu-' + menu.field"
                                                aria-haspopup="true"
                                                [attr.aria-expanded]="openMenu() === menu.field"
                                            >
                                                <i class="pi pi-ellipsis-v" aria-hidden="true"></i>
                                            </button>
                                            <div class="items" [id]="'menu-' + menu.field" popover="auto" role="group" [attr.aria-label]="menu.title" (toggle)="place($event)">
                                                <button pButton type="button" [text]="true" severity="secondary" [disabled]="menu.sortOrder === 1" (click)="menu.sortAsc($event); close($event)">Sort ascending</button>
                                                <button pButton type="button" [text]="true" severity="secondary" [disabled]="menu.sortOrder === -1" (click)="menu.sortDesc($event); close($event)">Sort descending</button>
                                                <button pButton type="button" [text]="true" severity="secondary" [disabled]="menu.sortOrder === 0" (click)="menu.clearSort($event); close($event)">Clear sort</button>
                                                @if (menu.frozen) {
                                                    <button pButton type="button" [text]="true" severity="secondary" (click)="menu.unfreeze(); close($event)">Unfreeze</button>
                                                } @else {
                                                    <button pButton type="button" [text]="true" severity="secondary" (click)="menu.freezeStart(); close($event)">Freeze at start</button>
                                                }
                                                <button pButton type="button" [text]="true" severity="secondary" (click)="menu.autosize($event); close($event)">Fit to content</button>
                                                <button pButton type="button" [text]="true" severity="secondary" (click)="menu.hide(); close($event)">Hide</button>
                                                <button pButton type="button" [text]="true" severity="secondary" [disabled]="!menu.canReset" (click)="menu.reset($event); close($event)">Reset</button>
                                            </div>
                                        </ng-template>
                                    </p-data-grid-column-menu>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            @for (field of grid.renderedColumns(); track $index) {
                                <p-data-grid-cell [field]="field" />
                            }
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-column-toggle [columns]="chooserColumns" (visibleFieldsChange)="shown.set($event.visibleFields.length)">
                <ng-template pDataGridColumnToggleDef let-columns="columns" let-isVisible="isVisible" let-toggle="toggle" let-showAll="showAll">
                    <div class="flex flex-wrap items-center gap-x-4 gap-y-2 mt-3" role="group" aria-label="Columns">
                        @for (column of columns; track column.field) {
                            <label class="flex items-center gap-2"><p-checkbox [binary]="true" [ngModel]="isVisible(column.field)" (onChange)="toggle($event.originalEvent, column.field)" /> {{ column.header }}</label>
                        }
                        <button pButton type="button" severity="secondary" [outlined]="true" (click)="showAll($event)">Show all</button>
                        <span role="status" class="ms-auto text-sm text-muted-color">{{ shown() }} {{ shown() === 1 ? 'column' : 'columns' }} shown</span>
                    </div>
                </ng-template>
            </p-data-grid-column-toggle>
            <p-data-grid-column-menu menuField="price">
                <ng-template pDataGridColumnMenuDef let-menu>
                    <div class="flex flex-wrap items-center gap-x-4 gap-y-2 mt-3" role="group" aria-label="Price shortcuts">
                        <button pButton type="button" severity="secondary" [outlined]="true" (click)="menu.sortDesc($event)">Most expensive first</button>
                        <button pButton type="button" severity="secondary" [outlined]="true" (click)="menu.sortAsc($event)">Cheapest first</button>
                        <button pButton type="button" [text]="true" severity="secondary" (click)="menu.clearSort($event)">No price sort</button>
                    </div>
                </ng-template>
            </p-data-grid-column-menu>
        </p-data-grid-root>
    `,
    styles: `
        .items {
            position: fixed;
            inset: auto;
            display: flex;
            flex-direction: column;
            margin: 0;
            padding: 0.25rem;
            background: var(--p-data-grid-surface);
            border: 1px solid var(--p-data-grid-border-color);
            border-radius: var(--p-content-border-radius);
            box-shadow: var(--p-overlay-popover-shadow);
        }

        .items:not(:popover-open) {
            display: none;
        }

        .items button {
            justify-content: flex-start;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesToolbarColumnMenuDemo {
    readonly rows: Product[] = createProducts(5000);
    readonly shown = signal(6);
    readonly openMenu = signal<string | null>(null);
    readonly columns = [
        { field: 'code', title: 'Code', width: 140, flex: undefined, minWidth: undefined, dataType: undefined },
        { field: 'name', title: 'Name', width: undefined, flex: 2, minWidth: 200, dataType: undefined },
        { field: 'category', title: 'Category', width: undefined, flex: 1, minWidth: 150, dataType: undefined },
        { field: 'brand', title: 'Brand', width: undefined, flex: 1, minWidth: 130, dataType: undefined },
        { field: 'price', title: 'Price', width: undefined, flex: 1, minWidth: 120, dataType: 'number' as const },
        { field: 'quantity', title: 'Quantity', width: undefined, flex: 1, minWidth: 130, dataType: 'number' as const }
    ];
    readonly chooserColumns = this.columns.map((column) => ({ field: column.field, header: column.title }));

    place(event: Event): void {
        const panel = event.target as HTMLElement;
        const field = panel.id.replace(/^menu-/, '');

        if ((event as ToggleEvent).newState !== 'open') {
            this.openMenu.update((open) => (open === field ? null : open));

            return;
        }

        this.openMenu.set(field);

        const button = (panel.getRootNode() as Document | ShadowRoot).querySelector<HTMLElement>(`[popovertarget="${panel.id}"]`);
        const box = button?.getBoundingClientRect();

        if (!box) return;

        const view = panel.ownerDocument.defaultView!;

        panel.style.left = `${Math.max(8, Math.min(box.left, view.innerWidth - panel.offsetWidth - 8))}px`;
        panel.style.top = `${Math.max(8, Math.min(box.bottom + 4, view.innerHeight - panel.offsetHeight - 8))}px`;
    }

    close(event: Event): void {
        (event.target as HTMLElement).closest<HTMLElement>('[popover]')?.hidePopover();
    }
}
