import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

interface ColumnSpec {
    field: keyof Product;
    title: string;
    width: number;
    dataType?: 'number' | 'date' | 'boolean';
}

@Component({
    selector: 'data-grid-large-data-demo',
    imports: [DataGridParts],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="100,000 products">
            <p-data-grid-table-container [style.height.px]="520">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="id" dataType="number" [width]="100" frozen="start"><p-data-grid-thead-title>Id</p-data-grid-thead-title></p-data-grid-thead-cell>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [width]="column.width">
                                    <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            <p-data-grid-cell field="id" />
                            @for (column of columns; track column.field) {
                                <p-data-grid-cell [field]="column.field" />
                            }
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgGettingStartedLargeLargeDataDemo {
    readonly rows: Product[] = createProducts(100_000);

    readonly columns: ColumnSpec[] = [
        { field: 'code', title: 'Code', width: 130 },
        { field: 'name', title: 'Name', width: 190 },
        { field: 'category', title: 'Category', width: 130 },
        { field: 'brand', title: 'Brand', width: 120 },
        { field: 'price', title: 'Price', width: 110, dataType: 'number' },
        { field: 'cost', title: 'Cost', width: 110, dataType: 'number' },
        { field: 'quantity', title: 'Quantity', width: 110, dataType: 'number' },
        { field: 'rating', title: 'Rating', width: 100, dataType: 'number' },
        { field: 'status', title: 'Status', width: 130 },
        { field: 'warehouse', title: 'Warehouse', width: 120 },
        { field: 'country', title: 'Country', width: 140 },
        { field: 'city', title: 'City', width: 130 },
        { field: 'weight', title: 'Weight', width: 100, dataType: 'number' },
        { field: 'created', title: 'Created', width: 130, dataType: 'date' },
        { field: 'updated', title: 'Updated', width: 130, dataType: 'date' },
        { field: 'discount', title: 'Discount', width: 110, dataType: 'number' },
        { field: 'supplier', title: 'Supplier', width: 150 },
        { field: 'sku', title: 'SKU', width: 150 },
        { field: 'active', title: 'Active', width: 100, dataType: 'boolean' }
    ];
}
