import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { applyCellChanges, type DataGridCellEditEvent, type DataGridContextMenuSlotProps, DataGridParts, editingPlugin, fillHandlePlugin } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-row-context-menu-own-items-demo',
    imports: [DataGridParts],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows()" dataKey="id" [plugins]="plugins" ariaLabel="Products with plugin items drawn by the template" selectionMode="multiple" selectionUnit="range" [fillHandle]="true" (cellEdit)="edited($event)">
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
            <p-data-grid-context-menu ariaLabel="Product actions" contributed="none">
                <ng-template pDataGridContextMenuDef [pDataGridContextMenuDefOf]="rows()" let-menu>
                    <button type="button" role="menuitem" (click)="copy(menu)">Copy "{{ menu.text }}"</button>
                    @for (item of menu.contributions; track item.id) {
                        <button type="button" [attr.role]="item.pressed === undefined ? 'menuitem' : 'menuitemcheckbox'" [attr.aria-checked]="item.pressed ?? null" [disabled]="item.disabled" (click)="menu.runContribution(item.id, $event)">
                            {{ item.label }}
                        </button>
                    }
                </ng-template>
            </p-data-grid-context-menu>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesRowsRowContextMenuOwnItemsDemo {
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
