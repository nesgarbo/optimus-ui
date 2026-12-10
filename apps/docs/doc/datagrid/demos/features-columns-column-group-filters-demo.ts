import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { type DataGridFilterMeta, DataGridParts, DataGridSortIconsUI, FilterMatchMode } from '@openng/optimus-ui/datagrid';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';

const SALES = [
    { id: '1', product: 'Bamboo Watch', lastYearSale: 51, thisYearSale: 40, lastYearProfit: 54406, thisYearProfit: 43342 },
    { id: '2', product: 'Black Watch', lastYearSale: 83, thisYearSale: 9, lastYearProfit: 423132, thisYearProfit: 312122 },
    { id: '3', product: 'Blue Band', lastYearSale: 38, thisYearSale: 5, lastYearProfit: 12321, thisYearProfit: 8500 },
    { id: '4', product: 'Blue T-Shirt', lastYearSale: 49, thisYearSale: 22, lastYearProfit: 745232, thisYearProfit: 650323 },
    { id: '5', product: 'Bracelet', lastYearSale: 17, thisYearSale: 79, lastYearProfit: 643242, thisYearProfit: 500332 }
];

@Component({
    selector: 'data-grid-column-group-filters-demo',
    imports: [DataGridParts, CurrencyPipe, FormsModule, InputNumber, InputText, DataGridSortIconsUI],
    standalone: true,
    template: `
        <p-data-grid-root [data]="sales" dataKey="id" ariaLabel="Sales with grouped, sortable and filterable columns" showGridlines headerRowHeight="auto" [(filters)]="filters">
            <p-data-grid-table-container [style.height.px]="400">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="product" [width]="220" [rowSpan]="2">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Product</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-filter dataType="text" class="block mt-2">
                                    <ng-template pDataGridFilterDef let-value="value" let-set="set">
                                        <input #searchInput pInputText type="search" pSize="small" fluid aria-label="Search products" placeholder="Search" [value]="value ?? ''" (input)="set(searchInput.value)" />
                                    </ng-template>
                                </p-data-grid-filter>
                            </p-data-grid-thead-cell>
                            <p-data-grid-column-group-cell [colSpan]="2">Sale rate</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="2">Profits</p-data-grid-column-group-cell>
                        </p-data-grid-thead-row>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="lastYearSale" dataType="number" [width]="140">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Last year</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="thisYearSale" dataType="number" [width]="160">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>This year</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-filter dataType="numeric" class="block mt-2">
                                    <ng-template pDataGridFilterDef let-value="value" let-set="set">
                                        <p-inputnumber #box ariaLabel="This year at least" placeholder="At least" [ngModel]="value" (onBlur)="set(box.value(), gte)" (onKeyDown)="$event.key === 'Enter' && set(box.value(), gte)" size="small" fluid />
                                    </ng-template>
                                </p-data-grid-filter>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="lastYearProfit" dataType="number" [width]="160">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Last year</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="thisYearProfit" dataType="number" [width]="160">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>This year</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of sales">
                            <p-data-grid-cell field="product" />
                            <p-data-grid-cell field="lastYearSale">{{ item.lastYearSale }}%</p-data-grid-cell>
                            <p-data-grid-cell field="thisYearSale">{{ item.thisYearSale }}%</p-data-grid-cell>
                            <p-data-grid-cell field="lastYearProfit">{{ item.lastYearProfit | currency: 'USD' : 'symbol' : '1.0-0' }}</p-data-grid-cell>
                            <p-data-grid-cell field="thisYearProfit">{{ item.thisYearProfit | currency: 'USD' : 'symbol' : '1.0-0' }}</p-data-grid-cell>
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                    <p-data-grid-empty-tbody>No sales match.</p-data-grid-empty-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesColumnsColumnGroupFiltersDemo {
    readonly sales = SALES;
    readonly gte = FilterMatchMode.Gte;
    readonly filters = signal<DataGridFilterMeta>({
        product: { value: null, matchMode: FilterMatchMode.Contains },
        thisYearSale: { value: null, matchMode: FilterMatchMode.Gte }
    });
}
