import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts, type DataGridRoot } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-row-height-function-demo',
    imports: [DataGridParts, FormsModule, ButtonDirective, Checkbox, InputNumber],
    standalone: true,
    template: `
        <div class="flex flex-wrap items-center gap-3 mb-3">
            <label class="flex flex-wrap items-center gap-2"><p-checkbox [binary]="true" [ngModel]="notes()" (ngModelChange)="toggleNotes($event)" /> Show stock notes</label>
            <label for="row-height-function-target">Row</label>
            <p-inputnumber inputId="row-height-function-target" [min]="1" [max]="rows.length" [ngModel]="target()" (ngModelChange)="target.set($event ?? 1)" />
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="go()">Scroll to row</button>
        </div>
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" ariaLabel="Stock notes" [rowHeight]="heightOf">
            <p-data-grid-table-container [style.height.px]="360">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="280"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="status" [flex]="1" [minWidth]="140"><p-data-grid-thead-title>Status</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="quantity" dataType="number" [flex]="1" [minWidth]="120"><p-data-grid-thead-title>Quantity</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
                            <p-data-grid-cell field="name">
                                <span class="flex flex-col justify-center h-full">
                                    <span class="name">{{ item.name }}</span>
                                    @if (notes() && item.status !== 'In Stock') {
                                        <span class="note text-sm">Reorder from {{ item.supplier }}, {{ item.quantity }} left</span>
                                    }
                                </span>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="status" />
                            <p-data-grid-cell field="quantity" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesRowsRowHeightFunctionDemo {
    readonly rows: Product[] = createProducts(100_000);
    readonly notes = signal(true);
    readonly target = signal(50_000);
    private readonly grid = viewChild.required<DataGridRoot<Product>>('grid');

    readonly heightOf = (item: Product) => (this.notes() && item.status !== 'In Stock' ? 64 : 40);

    toggleNotes(on: boolean): void {
        this.notes.set(on);
        this.grid().resetRowHeights();
    }

    go(): void {
        void this.grid().scrollToRow(Math.max(0, Math.min(this.rows.length, this.target()) - 1));
    }
}
