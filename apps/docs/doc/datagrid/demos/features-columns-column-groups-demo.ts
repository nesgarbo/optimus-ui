import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type DataGridColumnState, DataGridParts } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-column-groups-demo',
    imports: [DataGridParts, ButtonDirective],
    standalone: true,
    template: `
        <div class="flex items-center gap-3 mb-3">
            <button pButton type="button" severity="secondary" [outlined]="!nameFrozen()" [attr.aria-pressed]="nameFrozen()" (click)="grid.setColumnFrozen('name', nameFrozen() ? false : 'start')">Freeze Name at the start</button>
        </div>
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" ariaLabel="Products with grouped columns" [(columnState)]="state">
            <p-data-grid-table-container [style.height.px]="340">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-column-group-cell [colSpan]="2">Product</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="3">Stock and price</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell>Status</p-data-grid-column-group-cell>
                        </p-data-grid-thead-row>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="code" [width]="120">
                                <p-data-grid-thead-title>Code</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="110">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="cost" dataType="number" [flex]="1" [minWidth]="110">
                                <p-data-grid-thead-title>Cost</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="quantity" dataType="number" [flex]="1" [minWidth]="110">
                                <p-data-grid-thead-title>Quantity</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="status" [flex]="1" [minWidth]="140">
                                <p-data-grid-thead-title>Status</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="code" />
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="price" />
                            <p-data-grid-cell field="cost" />
                            <p-data-grid-cell field="quantity" />
                            <p-data-grid-cell field="status" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesColumnsColumnGroupsDemo {
    readonly rows: Product[] = createProducts(10_000);
    readonly state = signal<readonly DataGridColumnState[] | undefined>(undefined);

    nameFrozen(): boolean {
        return this.state()?.find((item) => item.field === 'name')?.frozen === 'start';
    }
}
