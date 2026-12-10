import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts, DataGridSortIconsUI } from '@openng/optimus-ui/datagrid';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-multi-sort-demo',
    imports: [DataGridParts, DataGridSortIconsUI],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products, sorted by several columns">
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [flex]="column.flex" [minWidth]="column.minWidth">
                                    <p-data-grid-sort>
                                        <ng-template pDataGridSortDef let-priority="priority">
                                            <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                            <p-data-grid-sort-icons-ui />
                                            @if (priority) {
                                                <sup>{{ priority }}</sup>
                                            }
                                        </ng-template>
                                    </p-data-grid-sort>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesSortingMultiSortDemo {
    readonly rows = createProducts(5000);
    readonly columns = [
        { field: 'category', title: 'Category', flex: 2, minWidth: 150, dataType: undefined },
        { field: 'brand', title: 'Brand', flex: 1, minWidth: 110, dataType: undefined },
        { field: 'price', title: 'Price', flex: 1, minWidth: 100, dataType: 'number' as const }
    ];
}
