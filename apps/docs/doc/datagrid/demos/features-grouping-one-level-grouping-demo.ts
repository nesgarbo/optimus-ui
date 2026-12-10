import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridParts, DataGridRowToggleIconsUI, groupKey, groupPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-one-level-grouping-demo',
    imports: [DataGridRowToggleIconsUI, DataGridParts, DecimalPipe, ButtonDirective],
    standalone: true,
    template: `
        <div class="controls mb-3 flex flex-wrap items-center gap-2">
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="grid.expandAllRows()"><i class="pi pi-chevron-down" aria-hidden="true"></i>Expand all</button>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="grid.collapseAllRows()"><i class="pi pi-chevron-right p-data-grid-icon-flip" aria-hidden="true"></i>Collapse all</button>
            <span class="ms-auto">{{ expanded().length }} of 4 groups open</span>
        </div>
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Products grouped by category" [groupRowsBy]="['category']" [(expandedGroups)]="expanded">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="140"><p-data-grid-thead-title>Category</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [width]="110" aggregate="sum" [format]="money"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <ng-template pDataGridGroupRowDef field="category" let-group="group" let-count="count">
                            <p-data-grid-group-row>
                                <p-data-grid-row-toggle><p-data-grid-row-toggle-icons-ui /></p-data-grid-row-toggle>
                                <span class="font-semibold">{{ group.value }}</span> ({{ count | number }})
                            </p-data-grid-group-row>
                        </ng-template>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesGroupingOneLevelGroupingDemo {
    readonly plugins = [groupPlugin()];
    readonly rows: Product[] = createProducts(10_000);
    readonly expanded = signal<readonly string[]>([groupKey(['Accessories'])]);
    readonly money = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } as const;
}
