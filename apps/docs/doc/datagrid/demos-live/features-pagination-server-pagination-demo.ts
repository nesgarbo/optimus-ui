import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type DataGridDataSource, DataGridParts, DataGridSortIconsUI, paginationPlugin, serverPlugin } from '@openng/optimus-ui/datagrid';
import { Paginator } from '@openng/optimus-ui/paginator';
import { createProducts, type Product } from '../data/products';
import { createMockServer } from '../data/server';

@Component({
    selector: 'data-grid-server-pagination-demo',
    imports: [DataGridSortIconsUI, DataGridParts, Paginator],
    standalone: true,
    template: `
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
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesPaginationServerPaginationDemo {
    readonly plugins = [serverPlugin(), paginationPlugin()];
    readonly server = createMockServer<Product>(createProducts(1000));
    readonly stats = this.server.stats;
    readonly source: DataGridDataSource<Product> = this.server.dataSource;
    readonly pageSizes = [20, 50];
    readonly waiting = signal(false);
}
