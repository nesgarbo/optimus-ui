import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { applyCellChanges, type DataGridCellEditEvent, DataGridParts, type DataGridRowsAddEvent, type DataGridRowsRemoveEvent, editingPlugin, frozenPlugin, historyPlugin, rowCommandsPlugin } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-row-context-menu-default-items-demo',
    imports: [DataGridParts],
    standalone: true,
    template: `
        <p-data-grid-root
            [data]="rows()"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="Products with the default context menu items"
            selectionMode="multiple"
            selectionUnit="range"
            editMode="cell"
            [newRow]="newRow"
            (cellEdit)="edited($event)"
            (rowsAdd)="changed($event)"
            (rowsRemove)="changed($event)"
        >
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
            <p-data-grid-context-menu ariaLabel="Product actions" [defaultItems]="true" />
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesRowsRowContextMenuDefaultItemsDemo {
    readonly plugins = [editingPlugin(), rowCommandsPlugin(), historyPlugin(), frozenPlugin()];
    readonly rows = signal<Product[]>(createProducts(50));
    readonly money = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } as const;
    private nextId = 10_000;

    readonly newRow = (source: Product | null): Product => ({ ...(source ?? this.rows()[0]), id: this.nextId++, name: 'New product' });

    edited(event: DataGridCellEditEvent): void {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
    }

    changed(event: DataGridRowsAddEvent<Product> | DataGridRowsRemoveEvent<Product>): void {
        this.rows.set(event.value);
    }
}
