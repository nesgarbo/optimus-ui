import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts, type DataGridRoot } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { Select } from '@openng/optimus-ui/select';
import { createProducts, describeProduct, type Product } from '../data/products';

type Described = Product & { description: string };

@Component({
    selector: 'data-grid-auto-row-height-demo',
    imports: [DataGridParts, FormsModule, ButtonDirective, InputNumber, Select],
    standalone: true,
    template: `
        <div class="flex flex-wrap items-center gap-3 mb-3">
            <label class="flex flex-wrap items-center gap-2">
                Description column
                <p-select ariaLabel="Description column" [options]="widthOptions" optionLabel="label" optionValue="value" [ngModel]="width()" (ngModelChange)="width.set($event)" />
            </label>
            <label for="auto-row-height-target">Row</label>
            <p-inputnumber inputId="auto-row-height-target" [min]="1" [max]="rows.length" [ngModel]="target()" (ngModelChange)="target.set($event ?? 1)" />
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="go()">Scroll to row</button>
        </div>
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" ariaLabel="Product descriptions" rowHeight="auto" [estimatedRowHeight]="72">
            <p-data-grid-table-container [style.height.px]="360">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="1" [minWidth]="200"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="description" [width]="width()"><p-data-grid-thead-title>Description</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="110" [valueFormatter]="money"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="description">
                                <span class="block py-2 whitespace-normal">{{ item.description }}</span>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesRowsAutoRowHeightDemo {
    readonly rows: Described[] = createProducts(100_000).map((product) => ({ ...product, description: describeProduct(product) }));
    readonly width = signal(360);
    readonly widthOptions = [240, 360, 520].map((value) => ({ label: `${value} px`, value }));
    readonly target = signal(50_000);
    readonly money = (value: unknown) => Number(value).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
    private readonly grid = viewChild.required<DataGridRoot<Described>>('grid');

    go(): void {
        void this.grid().scrollToRow(Math.max(0, Math.min(this.rows.length, this.target()) - 1));
    }
}
