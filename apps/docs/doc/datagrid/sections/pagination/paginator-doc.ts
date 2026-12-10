import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesPaginationPaginatorPartDemo } from '../../demos/features-pagination-paginator-part-demo';
import { DgFeaturesPaginationPaginationDemo } from '../../demos/features-pagination-pagination-demo';

@Component({
    selector: 'dg-pagination-paginator-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, DgFeaturesPaginationPaginatorPartDemo, DgFeaturesPaginationPaginationDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p><i>p-data-grid-pagination</i> holds the page state and draws nothing. The paginator is a PrimeNG <i>p-paginator</i>, the preset <i>p-data-grid-paginator-ui</i>, or custom buttons.</p>
            <h3 id="paginator-a-paginator-from-the-part">A paginator from the part</h3>
            <p>Go to the last page, then change the rows per page.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-paginator-part-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The part is exported as <i>pDataGridPagination</i>, so a template reference gives access to its state and moves.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Use <i>aria-disabled</i> rather than <i>disabled</i>, so keyboard focus stays on the button on the last page.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>State</th>
                            <th>Value</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>page()</i>, <i>pageCount()</i></td>
                            <td>The current page from 0, and how many pages there are</td>
                        </tr>
                        <tr>
                            <td><i>rows()</i>, <i>first()</i></td>
                            <td>Rows per page, and the view position of the first row on it</td>
                        </tr>
                        <tr>
                            <td><i>totalRecords()</i></td>
                            <td>The rows the pages are cut from (root nodes for a tree)</td>
                        </tr>
                        <tr>
                            <td><i>canPrev()</i>, <i>canNext()</i></td>
                            <td>Whether a previous or next page exists</td>
                        </tr>
                        <tr>
                            <td><i>rowsPerPageOptions()</i></td>
                            <td>The root's <i>rowsPerPageOptions</i></td>
                        </tr>
                        <tr>
                            <td><i>report()</i></td>
                            <td>The page report in the grid's locale, such as "1 to 10 of 230"</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>The moves are <i>setPage(page)</i>, <i>setRows(rows)</i>, <i>next()</i>, <i>prev()</i>, <i>goFirst()</i>, <i>goLast()</i> and <i>paginate(change)</i>. <i>setRows</i> goes back to page 0.</p>
            <h3 id="paginator-primengs-paginator">PrimeNG's paginator</h3>
            <p><i>paginate(change)</i> takes <i>&#123; first?, rows?, page? &#125;</i>, so the event of PrimeNG's <i>p-paginator</i> goes in as it is.</p>
            <p>
                The grid root clips what reaches past its rounded edge, and PrimeNG opens panels in place by default. Give <i>p-paginator</i> <i>appendTo="body"</i>, and any other control inside the grid that opens a panel, so the rows per page list
                is not cut at the bottom of the grid.
            </p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-pagination-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="paginator-the-preset">The preset</h3>
            <p><i>p-data-grid-paginator-ui</i> has the first, previous, next and last buttons, the report and the rows per page, in a named navigation landmark. It takes <i>ariaLabel</i> and <i>alwaysShow</i>.</p>
            <h3 id="paginator-hiding-the-paginator-for-one-page">Hiding the paginator for one page</h3>
            <p>With <i>[alwaysShow]="false"</i> the part is hidden while every row fits on one page. Keep it on when there is a rows per page list, so a user who picked a large size can pick a smaller one.</p>
            <h3 id="paginator-details">Details</h3>
            <ul>
                <li>A move takes no DOM event. The new page and rows per page reach the root's <i>(pageChange)</i> and <i>(rowsChange)</i>.</li>
                <li>The part is hidden while <i>paginator</i> is off or <i>paginationPlugin()</i> is missing.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgPaginationPaginatorDoc {
    readonly code1: Code = {
        html: `<p-data-grid-pagination #pg="pDataGridPagination">
    <button type="button" [attr.aria-disabled]="pg.canPrev() ? null : 'true'" (click)="pg.canPrev() && pg.prev()">Previous</button>
    <span>{{ pg.report() }}</span>
    <button type="button" [attr.aria-disabled]="pg.canNext() ? null : 'true'" (click)="pg.canNext() && pg.next()">Next</button>
</p-data-grid-pagination>`
    };
    readonly code2: Code = {
        typescript: `import { Component } from '@angular/core';
import { DataGridParts } from '@primeui/angular-datagrid';
import { Paginator } from 'primeng/paginator';

@Component({
    selector: 'app-pages',
    imports: [DataGridParts, Paginator],
    template: \`
        <p-data-grid-pagination #pg="pDataGridPagination">
            <p-paginator appendTo="body" [first]="pg.first()" [rows]="pg.rows()" [totalRecords]="pg.totalRecords()" (onPageChange)="pg.paginate($event)" />
        </p-data-grid-pagination>
    \`
})
export class Pages {}`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts, paginationPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-paginator-part-demo',
    imports: [DataGridParts, ButtonDirective, Select, FormsModule],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Products paged by a paginator built from the part" [paginator]="true" [rows]="8" [rowsPerPageOptions]="pageSizes" [rowHover]="true">
            <p-data-grid-table-container [style.height.px]="360">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="code" [width]="150">
                                <p-data-grid-thead-title>Code</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="180">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="110">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-pagination #pg="pDataGridPagination">
                <nav class="flex flex-wrap items-center gap-3 mt-3" aria-label="Pages of products, custom paginator">
                    <button pButton type="button" severity="secondary" size="small" [attr.aria-disabled]="pg.canPrev() ? null : 'true'" (click)="pg.canPrev() && pg.goFirst()">First</button>
                    <button pButton type="button" severity="secondary" size="small" [attr.aria-disabled]="pg.canPrev() ? null : 'true'" (click)="pg.canPrev() && pg.prev()">Previous</button>
                    <span class="flex-1 text-center" aria-live="polite">{{ pg.report() }} (page {{ pg.page() + 1 }} of {{ pg.pageCount() }})</span>
                    <button pButton type="button" severity="secondary" size="small" [attr.aria-disabled]="pg.canNext() ? null : 'true'" (click)="pg.canNext() && pg.next()">Next</button>
                    <button pButton type="button" severity="secondary" size="small" [attr.aria-disabled]="pg.canNext() ? null : 'true'" (click)="pg.canNext() && pg.goLast()">Last</button>
                    <p-select appendTo="body" [options]="pageSizes" [ngModel]="pg.rows()" (ngModelChange)="pg.setRows($event)" ariaLabel="Rows per page" />
                </nav>
            </p-data-grid-pagination>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PaginatorPartDemo {
    readonly plugins = [paginationPlugin()];
    readonly rows = createProducts(60);
    readonly pageSizes = [8, 16, 32];
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { DataGridParts, paginationPlugin } from '@openng/optimus-ui/datagrid';
import { Paginator } from '@openng/optimus-ui/paginator';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-pagination-demo',
    imports: [DataGridParts, Paginator],
    standalone: true,
    template: \`
        <p class="status m-0 mb-3">{{ status() }}</p>
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Products" [paginator]="true" [(page)]="page" [(rows)]="perPage" [rowsPerPageOptions]="pageSizes" [rowHover]="true">
            <p-data-grid-table-container [autoHeight]="true">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="code" [width]="130">
                                <p-data-grid-thead-title>Code</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="150">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="100">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows; let index = index">
                            <p-data-grid-cell field="code">{{ index + 1 }}. {{ item.code }}</p-data-grid-cell>
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-pagination #pg="pDataGridPagination">
                <nav class="w-full" aria-label="Pages of products">
                    <p-paginator
                        appendTo="body"
                        [first]="pg.first()"
                        [rows]="pg.rows()"
                        [totalRecords]="pg.totalRecords()"
                        [rowsPerPageOptions]="pageSizes"
                        [pageLinkSize]="3"
                        [showCurrentPageReport]="true"
                        currentPageReportTemplate="{first} to {last} of {totalRecords}, page {currentPage} of {totalPages}"
                        (onPageChange)="pg.paginate($event)"
                    />
                </nav>
            </p-data-grid-pagination>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PaginationDemo {
    readonly plugins = [paginationPlugin()];
    readonly rows = createProducts(230);
    readonly pageSizes = [10, 25, 50];
    readonly page = signal(0);
    readonly perPage = signal(10);
    readonly status = computed(() => {
        const rows = this.perPage();
        const first = this.page() * rows;
        const pageCount = Math.ceil(this.rows.length / rows);

        return \`Page \${this.page() + 1} of \${pageCount}, \${rows} rows per page, first row \${first + 1}\`;
    });
}`
    };
}
