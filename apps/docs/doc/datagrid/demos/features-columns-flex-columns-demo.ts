import { ChangeDetectionStrategy, Component } from '@angular/core';
import { columnResizePlugin, DataGridParts } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-flex-columns-demo',
    imports: [DataGridParts],
    standalone: true,
    template: `
        <section>
            <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Order lines" [plugins]="plugins" [resizableColumns]="true">
                <p-data-grid-table-container [autoHeight]="true" [stickyScrollbar]="true">
                    <p-data-grid-table>
                        <p-data-grid-thead>
                            <p-data-grid-thead-row>
                                <p-data-grid-thead-cell field="code" [width]="110">
                                    <p-data-grid-thead-title>Code</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="160">
                                    <p-data-grid-thead-title>Product</p-data-grid-thead-title>
                                    <p-data-grid-column-resizer />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="120">
                                    <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                                    <p-data-grid-column-resizer />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="quantity" dataType="number" [width]="100">
                                    <p-data-grid-thead-title>Quantity</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="price" dataType="number" [width]="110" [valueFormatter]="money">
                                    <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            </p-data-grid-thead-row>
                        </p-data-grid-thead>
                        <p-data-grid-tbody>
                            <p-data-grid-row *pDataGridRowDef>
                                <p-data-grid-cell field="code" />
                                <p-data-grid-cell field="name" />
                                <p-data-grid-cell field="category" />
                                <p-data-grid-cell field="quantity" />
                                <p-data-grid-cell field="price" />
                            </p-data-grid-row>
                        </p-data-grid-tbody>
                    </p-data-grid-table>
                </p-data-grid-table-container>
            </p-data-grid-root>
        </section>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesColumnsFlexColumnsDemo {
    readonly plugins = [columnResizePlugin()];
    readonly rows: Product[] = createProducts(12).map((product, i) => ({ ...product, quantity: 1 + ((i * 5) % 9) }));
    readonly money = (value: number) => '$' + value.toFixed(2);
}
