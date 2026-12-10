import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesPivotPivotLargeDemo } from '../../demos/features-pivot-pivot-large-demo';

@Component({
    selector: 'dg-pivot-export-limits-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesPivotPivotLargeDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="export-limits-export">Export</h3>
            <p>
                <i>exportCSV()</i> and <i>exportXLSX()</i> write the totals as shown: the open row groups with their labels, and the generated columns. Header texts are joined, as in "2024 / Q1 / Revenue (Sum)", and a workbook keeps numbers as
                numbers. Add <i>exportPlugin()</i> to <i>plugins</i>; see <a [routerLink]="'/datagrid/export'" fragment="overview" class="doc-link">Export</a>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="export-limits-selecting-cells">Selecting cells</h3>
            <p>With <i>selectionUnit="range"</i> users can select pivot cells by dragging or with Shift and the arrow keys, and the status bar adds up the numbers. Pivot cells are read only.</p>
            <h3 id="export-limits-column-limit">Column limit</h3>
            <p>
                A pivot with more generated columns than <i>maxColumns</i> (1,000) is refused: the rows stay and the value columns are left out. Totals and subtotal columns count too. <i>pivotPlugin(&#123; maxColumns: 2000 &#125;)</i> raises it. A
                pivot of more than 16,777,216 cells is refused the same way.
            </p>
            <p>The usual cause is a pivot field with many distinct values, such as an order id. Pivot on a field with fewer values, such as the month.</p>
            <h3 id="export-limits-large-data">Large data</h3>
            <p>With <i>dataGridWorker()</i> installed, a large grid computes the pivot in the worker, and the previous pivot stays on screen until the new one is ready. Press the button in the demo to add the average cost.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-pivot-large-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>See Worker.</p>
            <h3 id="export-limits-details">Details</h3>
            <ul>
                <li>A selection of rows cannot be exported from a pivot, since no source rows map onto totals.</li>
                <li>A function aggregation still runs on the main thread.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgPivotExportLimitsDoc {
    readonly code1: Code = {
        html: `<p-data-grid-toolbar ariaLabel="Export the pivot">
    <p-data-grid-export format="csv" fileName="sales-by-quarter"><button type="button">Export CSV</button></p-data-grid-export>
    <p-data-grid-export format="xlsx" fileName="sales-by-quarter" sheetName="Sales"><button type="button">Export Excel</button></p-data-grid-export>
</p-data-grid-toolbar>`
    };
    readonly code2: Code = { typescript: `readonly plugins = [dataGridWorker(), pivotPlugin({ grandTotalRow: 'bottom' })];` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, signal, viewChild } from '@angular/core';
import { DataGridGroupLabelUI, DataGridParts, type DataGridPivotValue, DataGridRoot, dataGridWorker, pivotPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createSales, type Sale } from '../data/sales';

const COUNT = 500_000;

@Component({
    selector: 'data-grid-pivot-large-demo',
    imports: [DataGridGroupLabelUI, DataGridParts, ButtonDirective],
    standalone: true,
    template: \`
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
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PivotLargeDemo {
    readonly plugins = [dataGridWorker(), pivotPlugin({ grandTotalRow: 'bottom' })];
    readonly rows: Sale[] = createSales(COUNT, 21);
    readonly pivotRows = ['country', 'product'];
    readonly withCost = signal(false);
    readonly pivotValues = computed<readonly DataGridPivotValue[]>(() => [{ field: 'revenue', aggregation: 'sum' }, ...(this.withCost() ? [{ field: 'cost', aggregation: 'avg' as const }] : [])]);
    readonly grid = viewChild(DataGridRoot);
    readonly status = computed(() => (this.grid()?.computing() ? 'Computing, the last pivot stays on show' : \`\${COUNT.toLocaleString('en-US')} rows pivoted\`));
    private readonly dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 });
    readonly money = (value: unknown) => this.dollars.format(Number(value));

    toggleValue(): void {
        this.withCost.update((on) => !on);
    }
}`
    };
}
