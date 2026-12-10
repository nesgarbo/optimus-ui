import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-flex-height-demo',
    imports: [DataGridParts],
    standalone: true,
    template: `
        <div class="flex flex-col resize-y overflow-hidden border border-surface" style="height: 420px; min-height: 220px">
            <header class="p-3 font-semibold">Products</header>
            <p-data-grid-root class="flex-1 min-h-0" [data]="rows" dataKey="id" ariaLabel="Products in a panel that can be resized">
                <p-data-grid-table-container>
                    <p-data-grid-table>
                        <p-data-grid-thead>
                            <p-data-grid-thead-row>
                                <p-data-grid-thead-cell field="code" [width]="140">
                                    <p-data-grid-thead-title>Code</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200">
                                    <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="140">
                                    <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="quantity" dataType="number" [width]="120">
                                    <p-data-grid-thead-title>Quantity</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            </p-data-grid-thead-row>
                        </p-data-grid-thead>
                        <p-data-grid-tbody>
                            <p-data-grid-row *pDataGridRowDef>
                                <p-data-grid-cell field="code" />
                                <p-data-grid-cell field="name" />
                                <p-data-grid-cell field="category" />
                                <p-data-grid-cell field="quantity" />
                            </p-data-grid-row>
                        </p-data-grid-tbody>
                    </p-data-grid-table>
                </p-data-grid-table-container>
            </p-data-grid-root>
            <footer class="p-3 text-sm text-muted-color">{{ rows.length }} products</footer>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesColumnsFlexHeightDemo {
    readonly rows: Product[] = createProducts(500);
}
