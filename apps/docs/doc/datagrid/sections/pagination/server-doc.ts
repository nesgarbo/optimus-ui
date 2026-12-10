import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesPaginationServerPaginationDemo } from '../../demos-live/features-pagination-server-pagination-demo';

@Component({
    selector: 'dg-pagination-server-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesPaginationServerPaginationDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>With <i>dataMode="server"</i>, a <i>dataSource</i> and <i>paginator</i>, the grid asks the server for the rows of the page it shows. The row count the server returns sizes the paginator.</p>
            <h3 id="server-server-pages">Server pages</h3>
            <p>Page through the demo and sort by Price. The line above the grid shows the last request.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-server-pagination-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>getRows(request)</i> returns a promise of <i>&#123; rows, rowCount &#125;</i>. <i>request.start</i> and <i>request.end</i> bound the page, and the sort and filters travel with them.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="server-sort-filters-and-the-row-count">Sort, filters and the row count</h3>
            <p>
                The request carries <i>sort</i>, <i>filters</i>, <i>globalFilter</i> and <i>filterQuery</i>. The server sorts and filters, and returns the <i>rowCount</i> that matches the filters. See
                <a [routerLink]="'/datagrid/server-side'" fragment="overview" class="doc-link">Server-side Data</a>.
            </p>
            <h3 id="server-details">Details</h3>
            <ul>
                <li>With a paginator, one request asks for one page. A new page size, sort or filter starts again from the first page, and the grid sends one request for it, not one for the old page and one for the first.</li>
                <li>A rejected promise shows the error part.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgPaginationServerDoc {
    readonly code1: Code = { html: `<p-data-grid-root dataMode="server" [dataSource]="source" dataKey="id" [plugins]="plugins" [paginator]="true" ariaLabel="Products"> ... </p-data-grid-root>` };
    readonly code2: Code = {
        typescript: `import { type DataGridDataSource, paginationPlugin, serverPlugin } from '@primeui/angular-datagrid';

export class Products {
    readonly plugins = [serverPlugin(), paginationPlugin()];
    readonly source: DataGridDataSource = {
        getRows: async (request) => {
            const response = await fetch(\`/api/products?start=\${request.start}&end=\${request.end}\`, { signal: request.signal });

            return (await response.json()) as { rows: unknown[]; rowCount: number };
        }
    };
}`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type DataGridDataSource, DataGridParts, DataGridSortIconsUI, paginationPlugin, serverPlugin } from '@openng/optimus-ui/datagrid';
import { Paginator } from '@openng/optimus-ui/paginator';
import { createProducts, type Product } from '../data/products';
import { createMockServer } from '../data/server';

@Component({
    selector: 'data-grid-server-pagination-demo',
    imports: [DataGridSortIconsUI, DataGridParts, Paginator],
    standalone: true,
    template: \`
        <div class="bar flex items-center gap-3 mb-3">
            <p class="status flex-1 m-0">Each page is one request. Last request: {{ stats().last }}.</p>
            <span>{{ waiting() ? 'Loading' : 'Ready' }}</span>
        </div>
        <p-data-grid-root
            dataMode="server"
            [dataSource]="source"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="Products loaded one page at a time"
            [paginator]="true"
            [rows]="20"
            [rowsPerPageOptions]="pageSizes"
            [rowHeight]="44"
            [rowHover]="true"
            (loadStart)="waiting.set(true)"
            (loadEnd)="waiting.set(false)"
        >
            <p-data-grid-table-container [style.height.px]="440">
                <p-data-grid-loading />
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="id" dataType="number" [width]="80">
                                <p-data-grid-thead-title>Id</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="150">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="110">
                                <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="100">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of source">
                            <p-data-grid-cell field="id" />
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-pagination #pg="pDataGridPagination">
                <nav class="w-full" aria-label="Pages of products loaded from the server">
                    <p-paginator
                        appendTo="body"
                        [first]="pg.first()"
                        [rows]="pg.rows()"
                        [totalRecords]="pg.totalRecords()"
                        [rowsPerPageOptions]="pageSizes"
                        [showCurrentPageReport]="true"
                        currentPageReportTemplate="Page {currentPage} of {totalPages}"
                        (onPageChange)="pg.paginate($event)"
                    />
                </nav>
            </p-data-grid-pagination>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ServerPaginationDemo {
    readonly plugins = [serverPlugin(), paginationPlugin()];
    readonly server = createMockServer<Product>(createProducts(1000));
    readonly stats = this.server.stats;
    readonly source: DataGridDataSource<Product> = this.server.dataSource;
    readonly pageSizes = [20, 50];
    readonly waiting = signal(false);
}`
    };
}
