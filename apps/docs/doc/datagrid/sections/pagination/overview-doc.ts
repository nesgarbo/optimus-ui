import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesPaginationPresetPaginatorDemo } from '../../demos/features-pagination-preset-paginator-demo';
import { DgFeaturesPaginationReadyMadePaginationDemo } from '../../demos/features-pagination-ready-made-pagination-demo';

@Component({
    selector: 'dg-pagination-overview-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesPaginationPresetPaginatorDemo, DgFeaturesPaginationReadyMadePaginationDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Pagination cuts the rows into pages and shows one at a time. Use it for lists users read in chunks, or when the server hands out rows a page at a time. To scroll through everything instead, see
                <a [routerLink]="'/datagrid/virtualization'" fragment="overview" class="doc-link">virtualization</a>.
            </p>
            <h3 id="overview-from-parts">From parts</h3>
            <p>Go to page 3, then pick 25 rows per page.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-preset-paginator-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Pagination is a plugin. Add <i>paginationPlugin()</i> to <i>plugins</i>, turn <i>paginator</i> on, and put the paginator after the table container.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>p-data-grid-pagination</i> draws nothing, the paginator goes inside it. See <a [routerLink]="'/datagrid/pagination'" fragment="paginator" class="doc-link">Paginator</a>.</p>
            <h3 id="overview-ready-made-grid">Ready-made grid</h3>
            <p>The <i>paginator</i> input cuts the rows into pages and draws the paginator under the table.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-ready-made-pagination-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>p-data-grid-ui</i> is one of the UI parts copied into the project; see <a [routerLink]="'/datagrid'" fragment="data-grid-ui" class="doc-link">Copy the parts</a>.</p>
            <h3 id="overview-inputs-and-outputs">Inputs and outputs</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Default</th>
                            <th>What it does</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>paginator</i></td>
                            <td><i>false</i></td>
                            <td>Cuts the view into pages. Needs <i>paginationPlugin()</i>.</td>
                        </tr>
                        <tr>
                            <td><i>[(page)]</i></td>
                            <td><i>0</i></td>
                            <td>The page shown, counted from 0.</td>
                        </tr>
                        <tr>
                            <td><i>[(rows)]</i></td>
                            <td><i>10</i></td>
                            <td>Rows per page. Changing it goes back to the first page.</td>
                        </tr>
                        <tr>
                            <td><i>rowsPerPageOptions</i></td>
                            <td>none</td>
                            <td>The sizes the paginator offers, read by the part as <i>rowsPerPageOptions()</i>.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="overview-details">Details</h3>
            <ul>
                <li><i>setPage</i> returns <i>false</i> for a page past the end.</li>
                <li>
                    <i>(pageChange)</i> and <i>(rowsChange)</i> emit the number alone. The first row of the page is <i>page * rows</i>, and the page count is <i>Math.ceil(totalRecords / rows)</i>; the pagination part gives both as
                    <i>pg.first()</i> and <i>pg.pageCount()</i>.
                </li>
                <li>Page changes are announced to screen readers, with text from the <a [routerLink]="'/datagrid/internationalization'" fragment="locale-text" class="doc-link">labels</a>.</li>
                <li><i>aria-rowindex</i> counts over the whole view. See <a [routerLink]="'/datagrid/pagination'" fragment="row-indices" class="doc-link">Row indices</a>.</li>
            </ul>
            <h3 id="overview-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/pagination'" fragment="paginator" class="doc-link">Paginator</a></li>
                <li><a [routerLink]="'/datagrid/pagination'" fragment="row-indices" class="doc-link">Row indices</a></li>
                <li><a [routerLink]="'/datagrid/pagination'" fragment="server" class="doc-link">Server pages</a></li>
                <li><a [routerLink]="'/datagrid/pagination'" fragment="with-features" class="doc-link">With other features</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgPaginationOverviewDoc {
    readonly code1: Code = {
        typescript: `import { Component, signal } from '@angular/core';
import { DataGridParts, paginationPlugin } from '@primeui/angular-datagrid';

@Component({
    imports: [DataGridParts],
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" [paginator]="true" [(page)]="page" [(rows)]="pageRows" [rowsPerPageOptions]="[10, 25, 50]">
            <p-data-grid-pagination>...</p-data-grid-pagination>
        </p-data-grid-root>
    \`
})
export class Products {
    readonly plugins = [paginationPlugin()];
    readonly rows: Product[] = [];
    readonly page = signal(0);
    readonly pageRows = signal(10);
}`
    };
    readonly code2: Code = { html: `<p-data-grid-ui [data]="rows" dataKey="id" [columns]="columns" ariaLabel="Products" paginator />` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridPaginatorUI, DataGridParts, paginationPlugin } from '@openng/optimus-ui/datagrid';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-preset-paginator-demo',
    imports: [DataGridParts, DataGridPaginatorUI],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Products, ten per page" [paginator]="true" [rows]="10" [rowsPerPageOptions]="[10, 25, 50]">
            <p-data-grid-table-container [autoHeight]="true">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="code" [width]="110">
                                <p-data-grid-thead-title>Code</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="160">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="120">
                                <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [format]="money" [width]="120">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-paginator-ui />
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PresetPaginatorDemo {
    readonly plugins = [paginationPlugin()];
    readonly rows = createProducts(230);
    readonly money = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } as const;
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridUI, type DataGridUIColumn } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-ready-made-pagination-demo',
    imports: [DataGridUI],
    standalone: true,
    template: \`<p-data-grid-ui [data]="rows" dataKey="id" [columns]="columns" ariaLabel="Products in pages of ten" paginator [rows]="10" [rowsPerPageOptions]="[10, 25, 50]" />\`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ReadyMadePaginationDemo {
    readonly rows: Product[] = createProducts(230);
    readonly columns: DataGridUIColumn<Product>[] = [
        'name',
        'category',
        { field: 'price', dataType: 'number', align: 'end', format: { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } },
        { field: 'quantity', dataType: 'number', align: 'end' }
    ];
}`
    };
}
