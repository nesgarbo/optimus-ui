import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type DataGridActiveCell, DataGridParts, DataGridRoot } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-focus-cell-demo',
    imports: [DataGridParts, ButtonDirective],
    standalone: true,
    template: `
        <div class="flex items-center gap-3 mb-3">
            <button pButton type="button" severity="contrast" (click)="go()">Focus the price of row 7500</button>
            <span role="status">{{ active() ? 'Active: row ' + active()!.key + ', ' + active()!.field : 'No cell active' }}</span>
        </div>
        <p-data-grid-root #grid [data]="rows" dataKey="id" ariaLabel="Products, focused from code" (activeCellChange)="active.set($event)">
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="id" dataType="number" [width]="90">
                                <p-data-grid-thead-title>Id</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="220">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="120">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            <p-data-grid-cell field="id" />
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesKeyboardFocusCellDemo {
    readonly rows: Product[] = createProducts(10_000);
    readonly grid = viewChild.required<DataGridRoot>('grid');
    readonly active = signal<DataGridActiveCell | null>(null);

    go(): void {
        void this.grid().focusCell(7500, 'price');
    }
}
