import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { applyCellChanges, type DataGridCellEditEvent, type DataGridContextMenuSlotProps, DataGridParts, editingPlugin, fillHandlePlugin } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-row-context-menu-plugins-demo',
    imports: [DataGridParts],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows()" dataKey="id" [plugins]="plugins" ariaLabel="Products with plugin items in the context menu" selectionMode="multiple" selectionUnit="range" [fillHandle]="true" (cellEdit)="edited($event)">
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200" [editable]="true"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="140" [editable]="true"><p-data-grid-thead-title>Category</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [width]="140" align="end" [format]="money" [editable]="true"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows()">
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-context-menu ariaLabel="Product actions">
                <ng-template pDataGridContextMenuDef [pDataGridContextMenuDefOf]="rows()" let-menu>
                    <button type="button" role="menuitem" (click)="copy(menu)">Copy "{{ menu.text }}"</button>
                </ng-template>
                <ng-template pDataGridContextMenuContributionDef let-item>
                    <button type="button" [attr.role]="item.pressed === undefined ? 'menuitem' : 'menuitemcheckbox'" [attr.aria-checked]="item.pressed ?? null" [disabled]="item.disabled" (click)="item.run($event)">
                        <svg viewBox="0 0 24 24" class="w-3.5 h-3.5 shrink-0" aria-hidden="true">
                            @if (item.icon) {
                                <path [attr.d]="item.icon" fill="currentColor" />
                            }
                        </svg>
                        {{ item.label }}
                    </button>
                </ng-template>
            </p-data-grid-context-menu>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesRowsRowContextMenuPluginsDemo {
    readonly plugins = [editingPlugin(), fillHandlePlugin()];
    readonly rows = signal<Product[]>(createProducts(200));
    readonly money = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } as const;

    copy(menu: DataGridContextMenuSlotProps): void {
        void navigator.clipboard?.writeText(menu.text).catch(() => undefined);
    }

    edited(event: DataGridCellEditEvent): void {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
    }
}
