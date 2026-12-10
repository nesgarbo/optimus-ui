import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts, paginationPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-paginator-part-demo',
    imports: [DataGridParts, ButtonDirective, Select, FormsModule],
    standalone: true,
    template: `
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
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesPaginationPaginatorPartDemo {
    readonly plugins = [paginationPlugin()];
    readonly rows = createProducts(60);
    readonly pageSizes = [8, 16, 32];
}
