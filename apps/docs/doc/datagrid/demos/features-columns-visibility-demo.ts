import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { type DataGridColumnId, type DataGridColumnState, DataGridParts } from '@openng/optimus-ui/datagrid';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-visibility-demo',
    imports: [DataGridParts, Checkbox, FormsModule],
    standalone: true,
    template: `
        <div class="flex flex-wrap items-center gap-x-5 gap-y-2 mb-3">
            @for (column of columns; track column.field) {
                <label [for]="'visibility-' + column.field" class="flex items-center gap-2">
                    <p-checkbox [inputId]="'visibility-' + column.field" [binary]="true" [ngModel]="visible(column.field)" (ngModelChange)="grid.setColumnsHidden([column.field], !$event)" />
                    {{ column.title }}
                </label>
            }
        </div>
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" ariaLabel="Products with a column list" [(columnState)]="state">
            <p-data-grid-table-container [style.height.px]="340">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [flex]="column.flex" [minWidth]="column.minWidth" [hidden]="column.hidden">
                                    <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            @for (field of grid.renderedColumns(); track $index) {
                                <p-data-grid-cell [field]="field" />
                            }
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesColumnsVisibilityDemo {
    readonly rows: Product[] = createProducts(10_000);
    readonly state = signal<readonly DataGridColumnState[] | undefined>(undefined);
    readonly columns: Array<{ field: DataGridColumnId<Product>; title: string; flex: number | undefined; minWidth: number; dataType: 'number' | undefined; hidden: boolean }> = [
        { field: 'code', title: 'Code', flex: undefined, minWidth: 120, dataType: undefined, hidden: false },
        { field: 'name', title: 'Name', flex: 2, minWidth: 200, dataType: undefined, hidden: false },
        { field: 'category', title: 'Category', flex: 1, minWidth: 130, dataType: undefined, hidden: false },
        { field: 'brand', title: 'Brand', flex: 1, minWidth: 120, dataType: undefined, hidden: true },
        { field: 'price', title: 'Price', flex: 1, minWidth: 110, dataType: 'number', hidden: false },
        { field: 'quantity', title: 'Quantity', flex: 1, minWidth: 110, dataType: 'number', hidden: false },
        { field: 'status', title: 'Status', flex: 1, minWidth: 140, dataType: undefined, hidden: false }
    ];

    visible(field: string): boolean {
        const column = this.columns.find((item) => item.field === field);

        return !(this.state()?.find((item) => item.field === field)?.hidden ?? column?.hidden ?? false);
    }
}
