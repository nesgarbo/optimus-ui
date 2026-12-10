import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridParts, type DataGridSelection, DataGridSortIconsUI, EMPTY_SELECTION } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-keyboard-demo',
    imports: [DataGridSortIconsUI, DataGridParts, DecimalPipe, ButtonDirective],
    standalone: true,
    template: `
        <p class="hint mb-3 text-sm text-muted-color">Tab once to enter the grid, then use the keys in the table below.</p>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="100,000 products, operated with the keyboard" selectionMode="multiple" [(selection)]="selection">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="code" [width]="110">
                                <p-data-grid-sort><p-data-grid-thead-title>Code</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="140">
                                <p-data-grid-sort><p-data-grid-thead-title>Name</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="100">
                                <p-data-grid-sort><p-data-grid-thead-title>Price</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="actions" [width]="110"><p-data-grid-thead-title>Actions</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            <p-data-grid-cell field="code" />
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="price" />
                            <p-data-grid-cell field="actions">
                                <button pButton type="button" severity="secondary" [outlined]="true" size="small" tabindex="-1" (click)="last.set('Pressed the button of ' + row.code)">Press</button>
                            </p-data-grid-cell>
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-status-bar>
                <ng-template pDataGridStatusBarDef let-selected="selectedRows">
                    <p class="status mt-3">{{ selected | number }} {{ selected === 1 ? 'row' : 'rows' }} selected. Last action: {{ last() }}</p>
                </ng-template>
            </p-data-grid-status-bar>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesKeyboardKeyboardDemo {
    readonly rows: Product[] = createProducts(100_000);
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly last = signal('none');
}
