import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts, DataGridSortIconsUI } from '@openng/optimus-ui/datagrid';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-removable-sort-demo',
    imports: [DataGridParts, DataGridSortIconsUI],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products with a name column that stays sorted">
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [flex]="column.flex" [minWidth]="column.minWidth">
                                    <p-data-grid-sort [removable]="column.removable">
                                        <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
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
export class DgFeaturesSortingRemovableSortDemo {
    readonly rows = createProducts(5000);
    readonly columns = [
        { field: 'name', title: 'Name', flex: 2, minWidth: 220, dataType: undefined, removable: false },
        { field: 'category', title: 'Category', flex: 1, minWidth: 150, dataType: undefined, removable: true },
        { field: 'price', title: 'Price', flex: 1, minWidth: 120, dataType: 'number' as const, removable: true }
    ];
}
