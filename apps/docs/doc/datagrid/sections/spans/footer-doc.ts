import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesFooterFooterTotalsDemo } from '../../demos/features-footer-footer-totals-demo';

@Component({
    selector: 'dg-spans-footer-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesFooterFooterTotalsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>A footer cell covers columns with <i>colSpan</i> and footer rows with <i>rowSpan</i>, such as a total across Name, Category and Brand.</p>
            <h3 id="footer-usage">Usage</h3>
            <p>A footer cell is a <i>p-data-grid-tfoot-cell</i> in a <i>p-data-grid-tfoot-row</i>. It starts where the previous cell ended; <i>field</i> names the column to start at instead.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>In the demo, Summary spans two footer rows, the label spans Name, Category and Brand, and Margin the last three columns. The second footer row names its first column with <i>field</i>, so it starts after Summary.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-footer-totals-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="footer-details">Details</h3>
            <ul>
                <li>A span that crosses a frozen boundary shows its first run.</li>
            </ul>
            <h3 id="footer-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/footer'" fragment="footer-rows" class="doc-link">Footer rows</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgSpansFooterDoc {
    readonly code1: Code = {
        html: `<p-data-grid-tfoot-row>
    <p-data-grid-tfoot-cell field="code" [rowSpan]="2">Summary</p-data-grid-tfoot-cell>
    <p-data-grid-tfoot-cell field="name" [colSpan]="3">Total of {{ rows.length }} products</p-data-grid-tfoot-cell>
    <p-data-grid-tfoot-cell field="price">{{ total | currency }}</p-data-grid-tfoot-cell>
</p-data-grid-tfoot-row>`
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
