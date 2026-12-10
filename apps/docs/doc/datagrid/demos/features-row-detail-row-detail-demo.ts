import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type DataGridKey, DataGridParts, DataGridRowToggleIconsUI, detailPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts, describeProduct, type Product } from '../data/products';

@Component({
    selector: 'data-grid-row-detail-demo',
    imports: [DataGridRowToggleIconsUI, DataGridParts, ButtonDirective],
    standalone: true,
    template: `
        <div class="flex items-center gap-3 mb-3">
            <p class="flex-1 m-0" role="status">{{ open().length }} {{ open().length === 1 ? 'panel' : 'panels' }} open.</p>
            <button pButton type="button" severity="secondary" [text]="true" [disabled]="!open().length" (click)="open.set([])">Close all</button>
        </div>
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Products with details" [detailHeight]="96" [(expandedRows)]="open">
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="260"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [width]="140"><p-data-grid-thead-title>Category</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="120" [valueFormatter]="money"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
                            <p-data-grid-cell field="name">
                                <div class="flex items-center gap-2">
                                    <p-data-grid-row-toggle target="detail"><p-data-grid-row-toggle-icons-ui /></p-data-grid-row-toggle>
                                    {{ item.name }}
                                </div>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                        <ng-template pDataGridDetailRowDef let-item let-panel="panel">
                            <div class="flex items-start gap-4 p-3 max-w-3xl">
                                <p class="flex-1 m-0">{{ describe(item) }}</p>
                                <button pButton type="button" severity="secondary" [outlined]="true" size="small" tabindex="-1" (click)="panel.collapse()">Close</button>
                            </div>
                        </ng-template>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesRowDetailRowDetailDemo {
    readonly plugins = [detailPlugin()];
    readonly rows: Product[] = createProducts(2_000);
    readonly open = signal<readonly DataGridKey[]>([]);
    readonly describe = describeProduct;
    readonly money = (value: unknown) => Number(value).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
}
