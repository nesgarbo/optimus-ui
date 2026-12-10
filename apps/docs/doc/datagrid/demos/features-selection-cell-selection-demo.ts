import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridParts, type DataGridSelection, EMPTY_SELECTION } from '@openng/optimus-ui/datagrid';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-cell-selection-demo',
    imports: [DataGridParts],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products, cells are selected one at a time" selectionMode="multiple" selectionUnit="cell" [(selection)]="selection" [rowHover]="true">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="150">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="120">
                                <p-data-grid-thead-title>Category</p-data-grid-thead-title>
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
                <ng-template pDataGridStatusBarDef let-cells="selectedCells">
                    <p class="m-0 mt-3">{{ cells }} {{ cells === 1 ? 'cell' : 'cells' }} selected. Ctrl or Cmd adds a cell.</p>
                </ng-template>
            </p-data-grid-status-bar>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesSelectionCellSelectionDemo {
    readonly rows = createProducts(5000);
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
}
