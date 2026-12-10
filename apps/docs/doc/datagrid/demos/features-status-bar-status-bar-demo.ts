import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts, type DataGridSelection, EMPTY_SELECTION } from '@openng/optimus-ui/datagrid';
import { InputText } from '@openng/optimus-ui/inputtext';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-status-bar-demo',
    imports: [DataGridParts, DecimalPipe, FormsModule, InputText],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products with a status bar" selectionMode="multiple" selectionUnit="range" [(selection)]="selection" [globalFilter]="query()" [globalFilterFields]="['name', 'category']">
            <p-data-grid-toolbar ariaLabel="Search">
                <input pInputText type="search" placeholder="Search" aria-label="Search" [ngModel]="query()" (ngModelChange)="query.set($event)" />
            </p-data-grid-toolbar>
            <p-data-grid-table-container [style.height.px]="400">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="130">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="115">
                                <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="100" [format]="money">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="quantity" dataType="number" [flex]="1" [minWidth]="100">
                                <p-data-grid-thead-title>Quantity</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price" />
                            <p-data-grid-cell field="quantity" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-status-bar>
                <ng-template
                    pDataGridStatusBarDef
                    let-rowCount="rowCount"
                    let-totalRecords="totalRecords"
                    let-filtered="filtered"
                    let-selectedRows="selectedRows"
                    let-selectedCells="selectedCells"
                    let-count="count"
                    let-sum="sum"
                    let-avg="avg"
                    let-min="min"
                    let-max="max"
                >
                    <span>{{ rowCount | number }} {{ filtered ? 'of ' + (totalRecords | number) + ' ' : '' }}rows</span>
                    @if (selectedCells > 0) {
                        <span>{{ selectedRows | number }} {{ selectedRows === 1 ? 'row' : 'rows' }}, {{ selectedCells | number }} {{ selectedCells === 1 ? 'cell' : 'cells' }} selected</span>
                    }
                    @if (count > 0) {
                        <span>Sum {{ sum | number: '1.0-2' }}, Average {{ avg | number: '1.0-2' }}, Min {{ min | number: '1.0-2' }}, Max {{ max | number: '1.0-2' }}</span>
                    }
                </ng-template>
            </p-data-grid-status-bar>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesStatusBarStatusBarDemo {
    readonly rows: Product[] = createProducts(100_000);
    readonly money = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } as const;
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly query = signal('');
}
