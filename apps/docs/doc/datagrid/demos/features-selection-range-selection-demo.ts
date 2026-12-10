import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-range-selection-demo',
    imports: [DataGridParts],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products, a range of cells is selected by dragging" selectionMode="multiple" selectionUnit="range">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="150">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="quantity" dataType="number" [flex]="1" [minWidth]="100">
                                <p-data-grid-thead-title>Quantity</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="100">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-status-bar>
                <ng-template pDataGridStatusBarDef let-cells="selectedCells" let-count="count" let-sum="sum" let-avg="avg">
                    <p class="m-0 mt-3">{{ summary(cells, count, sum, avg) }}</p>
                </ng-template>
            </p-data-grid-status-bar>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesSelectionRangeSelectionDemo {
    readonly rows = createProducts(5000);

    summary(cells: number, count: number, sum: number | null, avg: number | null): string {
        if (!cells) return 'Drag across cells, or hold Shift and use the arrow keys, to select a range.';

        return `${cells} ${cells === 1 ? 'cell' : 'cells'}, ${count} ${count === 1 ? 'number' : 'numbers'}, sum ${(sum ?? 0).toFixed(2)}, average ${avg === null ? '-' : avg.toFixed(2)}`;
    }
}
