import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridGroupLabelUI, DataGridParts, type DataGridPivotColumnField, type DataGridPivotValue, DataGridSortIconsUI, pivotPlugin } from '@openng/optimus-ui/datagrid';
import { createSales, type Sale } from '../data/sales';

@Component({
    selector: 'data-grid-pivot-subtotals-demo',
    imports: [DataGridGroupLabelUI, DataGridParts, DataGridSortIconsUI],
    standalone: true,
    template: `
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Revenue by country, year and quarter" [pivotMode]="true" [pivotRows]="pivotRows" [pivotColumns]="pivotColumns" [pivotValues]="pivotValues">
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="region" [width]="150"><p-data-grid-thead-title>Region</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="country" [width]="150"><p-data-grid-thead-title>Country</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="year" dataType="number" [width]="90" [valueFormatter]="plain"><p-data-grid-thead-title>Year</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="quarter" [width]="90"><p-data-grid-thead-title>Quarter</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="revenue" dataType="number" [width]="130" [valueFormatter]="money"><p-data-grid-thead-title>Revenue</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                        <p-data-grid-pivot-header>
                            <ng-template pDataGridPivotHeaderCellDef let-title="title">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>{{ title }}</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                            </ng-template>
                        </p-data-grid-pivot-header>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            @for (field of grid.renderedColumns(); track $index) {
                                <p-data-grid-cell [field]="field" />
                            }
                        </p-data-grid-row>
                        <ng-template pDataGridGroupRowDef>
                            <p-data-grid-group-row><p-data-grid-group-label-ui /></p-data-grid-group-row>
                        </ng-template>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesPivotPivotSubtotalsDemo {
    readonly plugins = [pivotPlugin({ subtotalColumns: 'after', totalColumns: 'after', grandTotalRow: 'top', defaultExpandedDepth: 1, maxColumns: 200 })];
    readonly rows: Sale[] = createSales(20_000, 9);
    readonly pivotRows = ['region', 'country'];
    readonly pivotColumns: readonly DataGridPivotColumnField[] = [{ field: 'year', order: -1 }, { field: 'quarter' }];
    readonly pivotValues: readonly DataGridPivotValue[] = [{ field: 'revenue', aggregation: 'sum' }];
    private readonly dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 });
    readonly money = (value: unknown) => this.dollars.format(Number(value));
    readonly plain = (value: unknown) => String(value);
}
