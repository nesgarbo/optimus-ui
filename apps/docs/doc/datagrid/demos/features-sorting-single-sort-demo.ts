import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts, DataGridSortIconsUI } from '@openng/optimus-ui/datagrid';
import { Badge } from '@openng/optimus-ui/badge';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-single-sort-demo',
    imports: [DataGridParts, Badge, DataGridSortIconsUI],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products, sorted by one column" sortMode="single" [rowHeight]="44" [rowHover]="true">
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [flex]="column.flex" [minWidth]="column.minWidth">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                    </p-data-grid-sort>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category">{{ row.category }}</p-data-grid-cell>
                            <p-data-grid-cell field="price" />
                            <p-data-grid-cell field="quantity"><p-badge [value]="row.quantity" [severity]="row.quantity < 25 ? 'contrast' : 'secondary'" /></p-data-grid-cell>
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    styles: `
        p-avatar {
            line-height: normal;
            vertical-align: middle;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesSortingSingleSortDemo {
    readonly rows: Product[] = createProducts(5000);
    readonly columns = [
        { field: 'name', title: 'Name', flex: 2, minWidth: 160, dataType: undefined },
        { field: 'category', title: 'Category', flex: 1, minWidth: 120, dataType: undefined },
        { field: 'price', title: 'Price', flex: 1, minWidth: 100, dataType: 'number' as const },
        { field: 'quantity', title: 'Quantity', flex: 1, minWidth: 120, dataType: 'number' as const }
    ];
}
