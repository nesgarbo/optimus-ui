import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesSpansCellSpansDemo } from '../../demos/features-spans-cell-spans-demo';

@Component({
    selector: 'dg-spans-overview-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesSpansCellSpansDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p><i>colSpan</i> covers columns and <i>rowSpan</i> covers rows, in header, body and footer cells. The cells a span covers are not written.</p>
            <h3 id="overview-usage">Usage</h3>
            <p>
                Product has a <i>rowSpan</i> of 2 and is frozen, and Sales and Result are group cells over two columns each. A product that lost money shows one message across Revenue, Cost and Profit, written as a single cell with a
                <i>colSpan</i> of 3.
            </p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-cell-spans-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="overview-what-is-supported">What is supported</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Where</th>
                            <th><i>colSpan</i></th>
                            <th><i>rowSpan</i></th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>p-data-grid-thead-cell</i></td>
                            <td>yes</td>
                            <td>yes, in a header with more than one row</td>
                        </tr>
                        <tr>
                            <td><i>p-data-grid-column-group-cell</i></td>
                            <td>yes</td>
                            <td>no</td>
                        </tr>
                        <tr>
                            <td><i>p-data-grid-cell</i></td>
                            <td>yes, the cells after it in the row are not written</td>
                            <td>yes, for a run of equal values of <i>rowSpanField</i> in a flat grid</td>
                        </tr>
                        <tr>
                            <td>any data cell, through <i>cellSpan</i> on the root</td>
                            <td>yes, from a function of the row and the column</td>
                            <td>yes, from the same function</td>
                        </tr>
                        <tr>
                            <td><i>p-data-grid-tfoot-cell</i></td>
                            <td>yes</td>
                            <td>yes, over the footer rows below it</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="overview-details">Details</h3>
            <ul>
                <li>A body <i>rowSpan</i> needs <i>rowSpanField</i> on the root; in a grid with groups, a tree or detail panels nothing merges.</li>
                <li>A span never reaches from a frozen column into a scrolling one.</li>
            </ul>
            <h3 id="overview-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/spans'" fragment="header" class="doc-link">Header cells</a></li>
                <li><a [routerLink]="'/datagrid/spans'" fragment="body" class="doc-link">Body cells</a></li>
                <li><a [routerLink]="'/datagrid/spans'" fragment="rowspan" class="doc-link">Merging rows by value</a></li>
                <li><a [routerLink]="'/datagrid/spans'" fragment="footer" class="doc-link">Footer cells</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="frozen" class="doc-link">Frozen columns</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="groups" class="doc-link">Column groups</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgSpansOverviewDoc {
    readonly code1: Code = {
        html: `<p-data-grid-row *pDataGridRowDef="let item of rows">
    <p-data-grid-cell field="name" />
    <p-data-grid-cell field="units" />
    @if (item.profit < 0) {
    <p-data-grid-cell field="revenue" [colSpan]="3">Loss of {{ -item.profit | currency }} on {{ item.units }} units</p-data-grid-cell>
    } @else {
    <p-data-grid-cell field="revenue" />
    <p-data-grid-cell field="cost" />
    <p-data-grid-cell field="profit" />
    }
</p-data-grid-row>`
    };
    readonly demo0: Code = {
        typescript: `import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { seededRandom } from '../data/random';

interface Sale {
    id: number;
    name: string;
    units: number;
    revenue: number;
    cost: number;
    profit: number;
}

const NAMES = ['Bamboo Watch', 'Blue Band', 'Blue T-Shirt', 'Brown Purse', 'Game Controller', 'Gold Phone Case', 'Headphones'];

function createSales(count: number): Sale[] {
    const random = seededRandom(5);

    return Array.from({ length: count }, (_, id) => {
        const units = Math.floor(random() * 400);
        const revenue = Math.round(units * (20 + random() * 80));
        const cost = Math.round(revenue * (id % 5 === 4 ? 1.05 + random() * 0.2 : 0.6 + random() * 0.35));

        return { id: id + 1, name: NAMES[id % NAMES.length], units, revenue, cost, profit: revenue - cost };
    });
}

@Component({
    selector: 'data-grid-cell-spans-demo',
    imports: [DataGridParts, CurrencyPipe],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Sales with spanning header cells">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [width]="140" [rowSpan]="2" [colSpan]="1" frozen="start"><p-data-grid-thead-title>Product</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-column-group-cell [colSpan]="2">Sales</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="2">Result</p-data-grid-column-group-cell>
                        </p-data-grid-thead-row>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="units" dataType="number" [flex]="1" [minWidth]="90"><p-data-grid-thead-title>Units</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="revenue" dataType="number" [format]="money" [flex]="1" [minWidth]="100"><p-data-grid-thead-title>Revenue</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="cost" dataType="number" [format]="money" [flex]="1" [minWidth]="100"><p-data-grid-thead-title>Cost</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="profit" dataType="number" [format]="money" [flex]="1" [minWidth]="100"><p-data-grid-thead-title>Profit</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="units" />
                            @if (item.profit < 0) {
                                <p-data-grid-cell field="revenue" [colSpan]="3">Loss of {{ -item.profit | currency: 'USD' : 'symbol' : '1.0-0' }} on {{ item.units }} units</p-data-grid-cell>
                            } @else {
                                <p-data-grid-cell field="revenue" />
                                <p-data-grid-cell field="cost" />
                                <p-data-grid-cell field="profit" />
                            }
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class CellSpansDemo {
    readonly money = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 } as const;
    readonly rows = createSales(500);
}`
    };
}
