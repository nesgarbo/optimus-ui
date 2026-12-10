import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesFooterFooterTotalsDemo } from '../../demos/features-footer-footer-totals-demo';

@Component({
    selector: 'dg-footer-footer-rows-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesFooterFooterTotalsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="footer-rows-usage">Usage</h3>
            <p>Write a footer row with <i>p-data-grid-tfoot</i>, <i>p-data-grid-tfoot-row</i> and <i>p-data-grid-tfoot-cell</i>, and put the <i>p-data-grid-tfoot</i> in the table after the body.</p>
            <p>Scroll the demo sideways: the totals stay under Price, Cost and Quantity. There are two footer rows, the total and the average per product.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-footer-totals-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>A cell starts where the previous cell of its row ended and covers <i>colSpan</i> columns. Name the column with <i>field</i> to start somewhere else.</p>
            <h3 id="footer-rows-totals-the-grid-computes">Totals the grid computes</h3>
            <p><i>p-data-grid-footer-row</i> computes the totals. Set <i>aggregate</i> on the header cells that should be summed, averaged or counted, and the row shows the aggregate of each column over every row the view holds.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The computed row follows the filter and the grouping and needs no cells, but it only shows a column aggregate. The hand-written row shows any value, such as a margin or a text. The functions an <i>aggregate</i> takes are on
                <a [routerLink]="'/datagrid/grouping'" fragment="aggregates" class="doc-link">Aggregates</a>.
            </p>
            <h3 id="footer-rows-details">Details</h3>
            <ul>
                <li>The footer sticks to the bottom edge of the scroll container.</li>
                <li>With <i>rowSpan</i> a cell covers that many footer rows, and the cells under it name their first column with <i>field</i>.</li>
                <li>A span that crosses a frozen boundary shows its first run; see <a [routerLink]="'/datagrid/spans'" fragment="footer" class="doc-link">Spanning footer cells</a>.</li>
                <li>The rest is in <a [routerLink]="'/datagrid/reference'" fragment="rows" class="doc-link">Footer row details</a>.</li>
            </ul>
            <h3 id="footer-rows-api">API</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Where</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>colSpan</i></td>
                            <td><i>p-data-grid-tfoot-cell</i></td>
                            <td>The columns the cell covers; it starts where the previous one ended</td>
                        </tr>
                        <tr>
                            <td><i>field</i></td>
                            <td><i>p-data-grid-tfoot-cell</i></td>
                            <td>Starts the cell at that column instead</td>
                        </tr>
                        <tr>
                            <td><i>rowSpan</i></td>
                            <td><i>p-data-grid-tfoot-cell</i></td>
                            <td>The footer rows the cell covers</td>
                        </tr>
                        <tr>
                            <td><i>aggregate</i></td>
                            <td>Header cell</td>
                            <td>What <i>p-data-grid-footer-row</i> shows in the column</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="footer-rows-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/footer'" fragment="group-footer" class="doc-link">Group Footers</a></li>
                <li><a [routerLink]="'/datagrid/grouping'" fragment="aggregates" class="doc-link">Aggregates</a></li>
                <li><a [routerLink]="'/datagrid/spans'" fragment="footer" class="doc-link">Footer Cells</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgFooterFooterRowsDoc {
    readonly code1: Code = {
        html: `<p-data-grid-tfoot>
    <p-data-grid-tfoot-row>
        <p-data-grid-tfoot-cell [colSpan]="4">Totals</p-data-grid-tfoot-cell>
        <p-data-grid-tfoot-cell>{{ total | currency }}</p-data-grid-tfoot-cell>
    </p-data-grid-tfoot-row>
</p-data-grid-tfoot>`
    };
    readonly code2: Code = {
        html: `<p-data-grid-thead-cell field="price" dataType="number" aggregate="sum" />
...
<p-data-grid-table>
    <p-data-grid-footer-row>Grand total</p-data-grid-footer-row>
</p-data-grid-table>`
    };
    readonly demo0: Code = {
        typescript: `import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

const rows: Product[] = createProducts(5_000);
const totals = rows.reduce((sum, row) => ({ price: sum.price + row.price, cost: sum.cost + row.cost, quantity: sum.quantity + row.quantity }), { price: 0, cost: 0, quantity: 0 });

@Component({
    selector: 'data-grid-footer-totals-demo',
    imports: [DataGridParts, CurrencyPipe, DecimalPipe],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products with totals">
            <p-data-grid-table-container [style.height.px]="340">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="code" [width]="130" frozen="start">
                                <p-data-grid-thead-title>Code</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [width]="190">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [width]="150">
                                <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="brand" [width]="150">
                                <p-data-grid-thead-title>Brand</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [width]="130" [format]="money">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="cost" dataType="number" [width]="130" [format]="money">
                                <p-data-grid-thead-title>Cost</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="quantity" dataType="number" [width]="130">
                                <p-data-grid-thead-title>Quantity</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="warehouse" [width]="150">
                                <p-data-grid-thead-title>Warehouse</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="country" [width]="150">
                                <p-data-grid-thead-title>Country</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="supplier" [width]="170">
                                <p-data-grid-thead-title>Supplier</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            <p-data-grid-cell field="code" />
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="brand" />
                            <p-data-grid-cell field="price" />
                            <p-data-grid-cell field="cost" />
                            <p-data-grid-cell field="quantity" />
                            <p-data-grid-cell field="warehouse" />
                            <p-data-grid-cell field="country" />
                            <p-data-grid-cell field="supplier" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                    <p-data-grid-tfoot>
                        <p-data-grid-tfoot-row>
                            <p-data-grid-tfoot-cell field="code" [rowSpan]="2">Summary</p-data-grid-tfoot-cell>
                            <p-data-grid-tfoot-cell field="name" [colSpan]="3">Total of {{ rows.length | number }} products</p-data-grid-tfoot-cell>
                            <p-data-grid-tfoot-cell field="price">{{ totals.price | currency: 'USD' : 'symbol-narrow' : '1.0-0' }}</p-data-grid-tfoot-cell>
                            <p-data-grid-tfoot-cell field="cost">{{ totals.cost | currency: 'USD' : 'symbol-narrow' : '1.0-0' }}</p-data-grid-tfoot-cell>
                            <p-data-grid-tfoot-cell field="quantity">{{ totals.quantity | number }}</p-data-grid-tfoot-cell>
                            <p-data-grid-tfoot-cell field="warehouse" [colSpan]="3">Margin {{ margin | number: '1.1-1' }}%</p-data-grid-tfoot-cell>
                        </p-data-grid-tfoot-row>
                        <p-data-grid-tfoot-row>
                            <p-data-grid-tfoot-cell field="name" [colSpan]="3">Average per product</p-data-grid-tfoot-cell>
                            <p-data-grid-tfoot-cell field="price">{{ totals.price / rows.length | currency: 'USD' : 'symbol-narrow' }}</p-data-grid-tfoot-cell>
                            <p-data-grid-tfoot-cell field="cost">{{ totals.cost / rows.length | currency: 'USD' : 'symbol-narrow' }}</p-data-grid-tfoot-cell>
                            <p-data-grid-tfoot-cell field="quantity">{{ totals.quantity / rows.length | number: '1.0-0' }}</p-data-grid-tfoot-cell>
                            <p-data-grid-tfoot-cell field="warehouse" [colSpan]="3" />
                        </p-data-grid-tfoot-row>
                    </p-data-grid-tfoot>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FooterTotalsDemo {
    readonly rows = rows;
    readonly totals = totals;
    readonly margin = ((totals.price - totals.cost) / totals.price) * 100;
    readonly money = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } as const;
}`
    };
}
