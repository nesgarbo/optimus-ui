import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts, DataGridSortIconsUI } from '@openng/optimus-ui/datagrid';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-custom-indicator-demo',
    imports: [DataGridSortIconsUI, DataGridParts],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products with text sort indicators">
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="150">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                                    <p-data-grid-sort-indicator match="asc">
                                        <span class="sort-chip text-xs font-semibold">A-Z</span>
                                    </p-data-grid-sort-indicator>
                                    <p-data-grid-sort-indicator match="desc">
                                        <span class="sort-chip text-xs font-semibold">Z-A</span>
                                    </p-data-grid-sort-indicator>
                                    <p-data-grid-sort-indicator match="unsorted">
                                        <i class="pi pi-sort-alt" aria-hidden="true"></i>
                                    </p-data-grid-sort-indicator>
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="100">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                                    <p-data-grid-sort-indicator match="asc">
                                        <span class="sort-chip text-xs font-semibold">1-9</span>
                                    </p-data-grid-sort-indicator>
                                    <p-data-grid-sort-indicator match="desc">
                                        <span class="sort-chip text-xs font-semibold">9-1</span>
                                    </p-data-grid-sort-indicator>
                                    <p-data-grid-sort-indicator match="unsorted">
                                        <i class="pi pi-sort-alt" aria-hidden="true"></i>
                                    </p-data-grid-sort-indicator>
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="quantity" dataType="number" [flex]="1" [minWidth]="165">
                                <p-data-grid-sort #sort="pDataGridSort">
                                    <p-data-grid-thead-title>Stock{{ sort.order() === 1 ? ', low first' : sort.order() === -1 ? ', high first' : '' }}</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesSortingCustomIndicatorDemo {
    readonly rows = createProducts(5000);
}
