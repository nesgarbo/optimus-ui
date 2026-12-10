import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridGroupLabelUI, DataGridParts, type DataGridPivotColumnField, DataGridPivotPanelUI, type DataGridPivotValue, pivotPlugin } from '@openng/optimus-ui/datagrid';
import { createSales, type Sale } from '../data/sales';

@Component({
    selector: 'data-grid-pivot-panel-demo',
    imports: [DataGridGroupLabelUI, DataGridParts, DataGridPivotPanelUI],
    standalone: true,
    template: `
        <p-data-grid-root
            #grid="pDataGrid"
            [data]="rows"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="Revenue and units pivot built in a panel"
            [(pivotMode)]="pivot"
            [(pivotRows)]="pivotRows"
            [(pivotColumns)]="pivotColumns"
            [(pivotValues)]="pivotValues"
        >
            <p-data-grid-pivot-panel-ui />
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="region" [width]="150"><p-data-grid-thead-title>Region</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="channel" [width]="130"><p-data-grid-thead-title>Channel</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [width]="140"><p-data-grid-thead-title>Category</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="quarter" [width]="100"><p-data-grid-thead-title>Quarter</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="units" dataType="number" [width]="100"><p-data-grid-thead-title>Units</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="revenue" dataType="number" [width]="140" [valueFormatter]="money"><p-data-grid-thead-title>Revenue</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                        <p-data-grid-pivot-header />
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
export class DgFeaturesPivotPivotPanelDemo {
    readonly plugins = [pivotPlugin()];
    readonly rows: Sale[] = createSales(5_000, 17);
    readonly pivot = signal(true);
    readonly pivotRows = signal<readonly string[]>(['region']);
    readonly pivotColumns = signal<readonly (string | DataGridPivotColumnField)[]>(['quarter']);
    readonly pivotValues = signal<readonly DataGridPivotValue[]>([{ field: 'revenue', aggregation: 'sum' }]);
    private readonly dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 });
    readonly money = (value: unknown) => this.dollars.format(Number(value));
}
