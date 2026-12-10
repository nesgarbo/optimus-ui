import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesFooterHeaderFooterDemo } from '../../demos/features-footer-header-footer-demo';

@Component({
    selector: 'dg-footer-overview-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesFooterHeaderFooterDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="overview-usage">Usage</h3>
            <p><i>p-data-grid-header</i> and <i>p-data-grid-footer</i> are regions of the root outside the table, for a title, a toolbar or a note on the data. Put the header before the table container and the footer after it.</p>
            <p>Press Refresh in the demo to see the footer follow a signal.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-header-footer-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Both parts take <i>className</i> and <i>pt</i>, and the root's <i>pt</i> has <i>header</i> and <i>footer</i> keys for them. See <a [routerLink]="'/datagrid/customization'" fragment="pass-through" class="doc-link">Pass Through</a>.</p>
            <h3 id="overview-footer-rows">Footer rows</h3>
            <p>
                Totals, averages and summaries go in rows inside the table, under the body, with a cell under each column. See <a [routerLink]="'/datagrid/footer'" fragment="footer-rows" class="doc-link">Footer Rows</a> and
                <a [routerLink]="'/datagrid/footer'" fragment="group-footer" class="doc-link">Group Footers</a>.
            </p>
            <h3 id="overview-details">Details</h3>
            <ul>
                <li>Neither region scrolls with the rows, because both are outside the table container.</li>
                <li>A region is a plain block, so lay it out like any element.</li>
                <li>The rest is in <a [routerLink]="'/datagrid/reference'" fragment="rows" class="doc-link">Region details</a>.</li>
            </ul>
            <h3 id="overview-api">API</h3>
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
                            <td><i>className</i>, <i>pt</i></td>
                            <td>Header and footer</td>
                            <td>Style the region</td>
                        </tr>
                        <tr>
                            <td><i>pt</i> keys</td>
                            <td>Root</td>
                            <td><i>header</i>, <i>footer</i>, <i>tfoot</i>, <i>tfootRow</i>, <i>tfootCell</i> and <i>groupFooter</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="overview-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/footer'" fragment="footer-rows" class="doc-link">Footer Rows</a></li>
                <li><a [routerLink]="'/datagrid/footer'" fragment="group-footer" class="doc-link">Group Footers</a></li>
                <li><a [routerLink]="'/datagrid/more'" fragment="status-bar" class="doc-link">Status Bar</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgFooterOverviewDoc {
    readonly code1: Code = {
        html: `<p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" ariaLabel="Products">
    <p-data-grid-header>Products</p-data-grid-header>
    <p-data-grid-table-container>...</p-data-grid-table-container>
    <p-data-grid-footer>{{ rows.length }} rows</p-data-grid-footer>
</p-data-grid-root>`
    };
    readonly demo0: Code = {
        typescript: `import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-header-footer-demo',
    imports: [DataGridParts, DecimalPipe, ButtonDirective],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products with a header and a footer">
            <p-data-grid-header class="flex items-center justify-between">
                <span class="text-lg font-semibold">Products</span>
                <button pButton type="button" severity="secondary" size="small" (click)="refreshes.set(refreshes() + 1)">Refresh</button>
            </p-data-grid-header>
            <p-data-grid-table-container [style.height.px]="300">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="180">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="130">
                                <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="120">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-footer class="text-sm text-muted-color">{{ rows.length | number }} products, refreshed {{ refreshes() }} {{ refreshes() === 1 ? 'time' : 'times' }} on this page</p-data-grid-footer>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class HeaderFooterDemo {
    readonly rows = createProducts(2_000);
    readonly refreshes = signal(0);
}`
    };
}
