import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridGroupLabelUI, DataGridParts, groupPlugin } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-group-footer-demo',
    imports: [DataGridGroupLabelUI, DataGridParts],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Products grouped by category with a footer per group" [groupRowsBy]="['category']">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="115">
                                <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="150">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="quantity" dataType="number" [flex]="1" [minWidth]="100" aggregate="sum">
                                <p-data-grid-thead-title>Quantity</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="100" aggregate="avg" [format]="money">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="quantity" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                        <ng-template pDataGridGroupFooterDef let-group="group" let-count="count">
                            <p-data-grid-group-footer>Total of {{ group.value }}, {{ count }} products</p-data-grid-group-footer>
                        </ng-template>
                        <ng-template pDataGridGroupRowDef>
                            <p-data-grid-group-row>
                                <p-data-grid-group-label-ui />
                            </p-data-grid-group-row>
                        </ng-template>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesFooterGroupFooterDemo {
    readonly plugins = [groupPlugin({ defaultExpandedDepth: -1 })];
    readonly rows: Product[] = createProducts(40);
    readonly money = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } as const;
}
