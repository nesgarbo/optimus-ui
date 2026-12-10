import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesPaginationPaginationDemo } from '../../demos/features-pagination-pagination-demo';

@Component({
    selector: 'dg-pagination-row-indices-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesPaginationPaginationDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Once rows are paged, "row 3" can mean the third row of the page, of the view, or of the data. This page says which one each part of the grid uses.</p>
            <h3 id="row-indices-the-index-in-the-row-template">The index in the row template</h3>
            <p>The <i>index</i> in <i>*pDataGridRowDef</i> is the position on the page, from 0. The demo prints <i>index + 1</i> before each code, so every page starts at 1.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-pagination-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>For the position in the view, use <i>first + index</i>. The pagination part gives <i>first</i> as <i>pg.first()</i>, and from the <i>page</i> and <i>rows</i> models it is <i>page * rows</i>.</p>
            <h3 id="row-indices-what-assistive-technology-hears">What assistive technology hears</h3>
            <p><i>aria-rowindex</i> counts over the whole view. A screen reader announces row 21 for the first row of page 3 of ten, and <i>aria-rowcount</i> is the size of the view.</p>
            <h3 id="row-indices-keys-clicks-and-selection">Keys, clicks and selection</h3>
            <p>Arrow keys, clicks and editing stay inside the page. Select all covers every page; see <a [routerLink]="'/datagrid/selection'" fragment="checkbox" class="doc-link">Checkbox selection</a>.</p>
            <h3 id="row-indices-trees">Trees</h3>
            <p>With a tree, <i>rows</i> counts root nodes. A page holds them with their open descendants, so it can show more rows than <i>rows</i>.</p>
            <h3 id="row-indices-details">Details</h3>
            <ul>
                <li>The view is the rows after the sort, filters and grouping, so <i>first + index</i> changes when the user sorts. It is not the index in <i>data</i>.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgPaginationRowIndicesDoc {
    readonly code1: Code = {
        html: `<p-data-grid-row *pDataGridRowDef="let item of rows; let index = index">
    <p-data-grid-cell field="code">{{ index + 1 }}. {{ item.code }}</p-data-grid-cell>
</p-data-grid-row>`
    };
    readonly demo0: Code = {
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
