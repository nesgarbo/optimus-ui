import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-header-footer-demo',
    imports: [DataGridParts, DecimalPipe, ButtonDirective],
    standalone: true,
    template: `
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
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesFooterHeaderFooterDemo {
    readonly rows = createProducts(2_000);
    readonly refreshes = signal(0);
}
