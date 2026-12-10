import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesGroupingAggregatesDemo } from '../../demos/features-grouping-aggregates-demo';

@Component({
    selector: 'dg-grouping-aggregates-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesGroupingAggregatesDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-aggregates-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="aggregates-aggregate-a-column">Aggregate a column</h3>
            <p>Give a header cell <i>aggregate</i>. Open a category in the demo to see its group row.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Value</th>
                            <th>Shows</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>sum</i></td>
                            <td>The total of the numbers</td>
                        </tr>
                        <tr>
                            <td><i>avg</i>, <i>min</i>, <i>max</i></td>
                            <td>The average, smallest or largest number; empty values are skipped</td>
                        </tr>
                        <tr>
                            <td><i>count</i></td>
                            <td>The number of rows that hold a value</td>
                        </tr>
                        <tr>
                            <td><i>first</i>, <i>last</i></td>
                            <td>The value of the first or last row of the group, in view order</td>
                        </tr>
                        <tr>
                            <td>A function</td>
                            <td>Whatever it returns for the values of the group, in view order</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>Empty values (<i>null</i>, <i>undefined</i>, <i>NaN</i>) are skipped. A group with only empty values shows a blank cell, and <i>count</i> shows 0.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>A function also gets <i>context.valuesOf(field)</i>, another column for the same rows, and <i>context.field</i>. A price averaged by quantity reads the weights there:</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The group row formats <i>first</i>, <i>last</i> and a number on a number column with the column's <i>valueFormatter</i>. To set aggregates away from the header, use
                <i>groupPlugin(&#123; aggregations: &#123; price: 'sum' &#125; &#125;)</i>.
            </p>
            <h3 id="aggregates-grand-total">Grand total</h3>
            <p>Put a <i>p-data-grid-footer-row</i> after the body for the aggregates of every row in the view. It sticks to the bottom, follows the filters and works without grouping.</p>
        </app-docsectiontext>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>total(field)</i> on the root returns the same number, and <i>groupAggregates(index)</i> the aggregates of one group row.</p>
            <h3 id="aggregates-a-totals-row-for-each-group">A totals row for each group</h3>
            <p>Declare a <i>pDataGridGroupFooterDef</i> template in the body to end each open group with its own totals. See <a [routerLink]="'/datagrid/footer'" fragment="group-footer" class="doc-link">Group footers</a>.</p>
            <h3 id="aggregates-in-a-tree">In a tree</h3>
            <p>
                In a tree, each parent row shows the aggregate of the leaf rows below it that the filters keep. A footer row adds the leaves only. See
                <a [routerLink]="'/datagrid/tree'" fragment="with-features" class="doc-link">a tree with other features</a>.
            </p>
            <h3 id="aggregates-details">Details</h3>
            <ul>
                <li>Sums use floating point, so ten times 0.1 shows 0.9999999999999999 until the column has a <i>format</i>.</li>
                <li>A <i>bigint</i> column sums as a number; use a function for values past 2^53.</li>
                <li>A parent cell that shows an aggregate is not editable.</li>
            </ul>
            <h3 id="aggregates-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/footer'" fragment="group-footer" class="doc-link">Group footers</a></li>
                <li>Grouping on the server</li>
                <li><a [routerLink]="'/datagrid/pivot'" fragment="fields" class="doc-link">Pivot rows, columns and values</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgGroupingAggregatesDoc {
    readonly code1: Code = { typescript: `readonly best = (values: readonly unknown[]) => values.reduce<number>((top, value) => Math.max(top, Number(value)), -Infinity);` };
    readonly code2: Code = { html: `<p-data-grid-thead-cell field="price" dataType="number" aggregate="sum" [valueFormatter]="money" /> <p-data-grid-thead-cell field="rating" dataType="number" [aggregate]="best" />` };
    readonly code3: Code = {
        typescript: `readonly weighted = (prices: readonly unknown[], context: DataGridAggregateContext) => {
    const quantities = context.valuesOf('quantity') as number[];
    const total = quantities.reduce((sum, quantity) => sum + quantity, 0);

    return total === 0 ? undefined : (prices as number[]).reduce((sum, price, at) => sum + price * quantities[at], 0) / total;
};`
    };
    readonly code4: Code = {
        html: `<p-data-grid-table>
    <p-data-grid-thead>...</p-data-grid-thead>
    <p-data-grid-tbody>...</p-data-grid-tbody>
    <p-data-grid-footer-row>Grand total</p-data-grid-footer-row>
</p-data-grid-table>`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridGroupLabelUI, DataGridParts, groupPlugin } from '@openng/optimus-ui/datagrid';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-aggregates-demo',
    imports: [DataGridGroupLabelUI, DataGridParts],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Products with group totals" [groupRowsBy]="['category']">
            <p-data-grid-table-container [style.height.px]="400">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="category" [width]="110">
                                <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="120">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [width]="120" aggregate="sum" [valueFormatter]="money">
                                <p-data-grid-thead-title>Price (sum)</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="rating" dataType="number" [width]="120" [aggregate]="best">
                                <p-data-grid-thead-title>Best rating</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="price" />
                            <p-data-grid-cell field="rating" />
                        </p-data-grid-row>
                        <ng-template pDataGridGroupRowDef>
                            <p-data-grid-group-row>
                                <p-data-grid-group-label-ui />
                            </p-data-grid-group-row>
                        </ng-template>
                    </p-data-grid-tbody>
                    <p-data-grid-footer-row>Grand total</p-data-grid-footer-row>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class AggregatesDemo {
    readonly plugins = [groupPlugin({ defaultExpandedDepth: 1 })];
    readonly rows = createProducts(10_000);
    private readonly dollars = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
    readonly money = (value: unknown) => \`$\${this.dollars.format(Number(value))}\`;
    readonly best = (values: readonly unknown[]) => values.reduce<number>((top, value) => Math.max(top, Number(value)), -Infinity);
}`
    };
}
