import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesPivotPivotSubtotalsDemo } from '../../demos/features-pivot-pivot-subtotals-demo';

@Component({
    selector: 'dg-pivot-totals-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesPivotPivotSubtotalsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The grand total row, the total columns and the subtotal columns are all off by default.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-pivot-subtotals-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="totals-usage">Usage</h3>
            <p>Set the options on <i>pivotPlugin()</i>. In the demo the grand total sits at the top, each year has a subtotal column after its quarters, and the last column totals all years.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Option</th>
                            <th>Values</th>
                            <th>Effect</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>grandTotalRow</i></td>
                            <td><i>'top'</i>, <i>'bottom'</i>, <i>false</i></td>
                            <td>A row that aggregates every row, at the top or the bottom of the view</td>
                        </tr>
                        <tr>
                            <td><i>totalColumns</i></td>
                            <td><i>'before'</i>, <i>'after'</i>, <i>false</i></td>
                            <td>A column per value that aggregates every pivot key of its row</td>
                        </tr>
                        <tr>
                            <td><i>subtotalColumns</i></td>
                            <td><i>'before'</i>, <i>'after'</i>, <i>false</i></td>
                            <td>With two or more pivot fields, a column per value for the keys that share the values of the outer fields</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p><i>before</i> and <i>after</i> place the generated columns relative to the ones they cover. Subtotal columns need two pivot fields, such as <i>year</i> and <i>quarter</i>.</p>
            <p>The groups of an outer row field are subtotals already, and an average stays the average of the rows, not of the averages.</p>
            <h3 id="totals-styling-total-columns">Styling total columns</h3>
            <p>Each generated column has a <i>kind</i>, such as <i>subtotal</i> or <i>total</i>. Read it in a <a [routerLink]="'/datagrid/pivot'" fragment="panel" class="doc-link">header cell template</a> to style those headers.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Totals count towards the column limit; see <a [routerLink]="'/datagrid/pivot'" fragment="export-limits" class="doc-link">Export and limits</a>.</p>
        </app-docsectiontext>
    `
})
export class DgPivotTotalsDoc {
    readonly code1: Code = { typescript: `readonly plugins = [pivotPlugin({ grandTotalRow: 'top', totalColumns: 'after', subtotalColumns: 'after', defaultExpandedDepth: 1 })];` };
    readonly code2: Code = {
        html: `<p-data-grid-pivot-header>
    <ng-template pDataGridPivotHeaderCellDef let-column="column" let-title="title">
        <p-data-grid-sort><p-data-grid-thead-title [class.subtotal]="column.kind === 'subtotal' || column.kind === 'total'">{{ title }}</p-data-grid-thead-title></p-data-grid-sort>
    </ng-template>
</p-data-grid-pivot-header>`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridGroupLabelUI, DataGridParts, type DataGridPivotColumnField, type DataGridPivotValue, DataGridSortIconsUI, pivotPlugin } from '@openng/optimus-ui/datagrid';
import { createSales, type Sale } from '../data/sales';

@Component({
    selector: 'data-grid-pivot-subtotals-demo',
    imports: [DataGridGroupLabelUI, DataGridParts, DataGridSortIconsUI],
    standalone: true,
    template: \`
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
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PivotSubtotalsDemo {
    readonly plugins = [pivotPlugin({ subtotalColumns: 'after', totalColumns: 'after', grandTotalRow: 'top', defaultExpandedDepth: 1, maxColumns: 200 })];
    readonly rows: Sale[] = createSales(20_000, 9);
    readonly pivotRows = ['region', 'country'];
    readonly pivotColumns: readonly DataGridPivotColumnField[] = [{ field: 'year', order: -1 }, { field: 'quarter' }];
    readonly pivotValues: readonly DataGridPivotValue[] = [{ field: 'revenue', aggregation: 'sum' }];
    private readonly dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 });
    readonly money = (value: unknown) => this.dollars.format(Number(value));
    readonly plain = (value: unknown) => String(value);
}`
    };
}
