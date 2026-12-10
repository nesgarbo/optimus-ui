import { ChangeDetectionStrategy, Component, computed, signal, viewChild } from '@angular/core';
import { DataGridGroupLabelUI, DataGridParts, type DataGridPivotValue, DataGridRoot, dataGridWorker, pivotPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createSales, type Sale } from '../data/sales';

const COUNT = 500_000;

@Component({
    selector: 'data-grid-pivot-large-demo',
    imports: [DataGridGroupLabelUI, DataGridParts, ButtonDirective],
    standalone: true,
    template: `
        <div class="flex items-center gap-3 mb-3">
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="toggleValue()">{{ withCost() ? 'Show revenue only' : 'Add the average cost' }}</button>
            <span class="status text-sm text-muted-color" role="status">{{ status() }}</span>
        </div>
        <p-data-grid-root
            #dg="pDataGrid"
            [data]="rows"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="Half a million sales lines by country and product"
            [pivotMode]="true"
            [pivotRows]="pivotRows"
            [pivotColumns]="['quarter']"
            [pivotValues]="pivotValues()"
        >
            <p-data-grid-table-container [style.height.px]="400">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="country" [width]="150"><p-data-grid-thead-title>Country</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="product" [width]="170"><p-data-grid-thead-title>Product</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="quarter" [width]="90"><p-data-grid-thead-title>Quarter</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="revenue" dataType="number" [width]="140" [valueFormatter]="money"><p-data-grid-thead-title>Revenue</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="cost" dataType="number" [width]="140" [valueFormatter]="money"><p-data-grid-thead-title>Cost</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                        <p-data-grid-pivot-header />
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            @for (field of dg.renderedColumns(); track $index) {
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
export class DgFeaturesPivotPivotLargeDemo {
    readonly plugins = [dataGridWorker(), pivotPlugin({ grandTotalRow: 'bottom' })];
    readonly rows: Sale[] = createSales(COUNT, 21);
    readonly pivotRows = ['country', 'product'];
    readonly withCost = signal(false);
    readonly pivotValues = computed<readonly DataGridPivotValue[]>(() => [{ field: 'revenue', aggregation: 'sum' }, ...(this.withCost() ? [{ field: 'cost', aggregation: 'avg' as const }] : [])]);
    readonly grid = viewChild(DataGridRoot);
    readonly status = computed(() => (this.grid()?.computing() ? 'Computing, the last pivot stays on show' : `${COUNT.toLocaleString('en-US')} rows pivoted`));
    private readonly dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 });
    readonly money = (value: unknown) => this.dollars.format(Number(value));

    toggleValue(): void {
        this.withCost.update((on) => !on);
    }
}
