import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridParts, DataGridRowMoveUI, type DataGridRowReorderEvent, DataGridSortIconsUI } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-row-reorder-demo',
    imports: [DataGridSortIconsUI, DataGridRowMoveUI, DataGridParts],
    standalone: true,
    template: `
        <p class="status mb-3 text-sm text-muted-color" role="status">{{ last() }}</p>
        <p-data-grid-root [data]="rows()" dataKey="id" ariaLabel="Products with reorderable rows" [reorderableRows]="true" (rowReorder)="onReorder($event)">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="grip" [width]="56">
                                <p-data-grid-thead-title><span class="sr-only">Reorder</span></p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="move" [width]="100">
                                <p-data-grid-thead-title><span class="sr-only">Move one place</span></p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="code" [width]="110"><p-data-grid-thead-title>Code</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="130">
                                <p-data-grid-sort><p-data-grid-thead-title>Name</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [format]="money" [flex]="1" [minWidth]="90"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows()">
                            <p-data-grid-cell field="grip"><p-data-grid-row-reorder /></p-data-grid-cell>
                            <p-data-grid-cell field="move"><p-data-grid-row-move-ui /></p-data-grid-cell>
                            <p-data-grid-cell field="code" />
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesRowReorderRowReorderDemo {
    readonly money = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } as const;
    readonly rows = signal<Product[]>(createProducts(2_000));
    readonly last = signal("Drag a grip or press a row's Up or Down button.");

    onReorder(event: DataGridRowReorderEvent): void {
        this.rows.set(event.value as Product[]);
        this.last.set(`Row ${event.dragIndex + 1} moved to ${event.dropIndex + 1}.`);
    }
}
