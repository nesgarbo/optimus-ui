import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { DataGridParts, paginationPlugin } from '@openng/optimus-ui/datagrid';
import { Paginator } from '@openng/optimus-ui/paginator';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-pagination-demo',
    imports: [DataGridParts, Paginator],
    standalone: true,
    template: `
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
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesPaginationPaginationDemo {
    readonly plugins = [paginationPlugin()];
    readonly rows = createProducts(230);
    readonly pageSizes = [10, 25, 50];
    readonly page = signal(0);
    readonly perPage = signal(10);
    readonly status = computed(() => {
        const rows = this.perPage();
        const first = this.page() * rows;
        const pageCount = Math.ceil(this.rows.length / rows);

        return `Page ${this.page() + 1} of ${pageCount}, ${rows} rows per page, first row ${first + 1}`;
    });
}
