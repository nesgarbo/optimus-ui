import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-column-selection-demo',
    imports: [DataGridParts, ButtonDirective],
    standalone: true,
    template: `
        <div class="flex items-center gap-3 mb-3">
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="grid.selectColumns(['price'])">Select Price</button>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="grid.selectColumns(['price', 'cost'])">Select Price and Cost</button>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="grid.clearSelection()">Clear selection</button>
        </div>
        <p-data-grid-root #grid [data]="rows" dataKey="id" ariaLabel="Products, whole columns can be selected" selectionMode="multiple" selectionUnit="range">
            <p-data-grid-table-container [style.height.px]="340">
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
                            <p-data-grid-thead-cell field="cost" dataType="number" [flex]="1" [minWidth]="100">
                                <p-data-grid-thead-title>Cost</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-status-bar>
                <ng-template pDataGridStatusBarDef let-cells="selectedCells" let-numbers="count" let-total="sum">
                    <p class="m-0 mt-3" role="status">
                        @if (cells) {
                            {{ cells }} {{ cells === 1 ? 'cell' : 'cells' }} selected, {{ numbers }} numeric, sum {{ total ?? 0 }}
                        } @else {
                            No cells selected. Press Ctrl or Cmd with Space on a cell to select its column.
                        }
                    </p>
                </ng-template>
            </p-data-grid-status-bar>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesSelectionColumnSelectionDemo {
    readonly rows = createProducts(5000);
}
