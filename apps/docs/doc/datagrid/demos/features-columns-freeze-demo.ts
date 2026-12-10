import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type DataGridColumnId, type DataGridColumnState, DataGridParts } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-freeze-demo',
    imports: [DataGridParts, ButtonDirective],
    standalone: true,
    template: `
        <div class="flex flex-wrap gap-x-6 gap-y-2 mb-3">
            @for (column of columns; track column.field) {
                <span class="column flex items-center gap-1">
                    <span class="w-20">{{ column.title }}</span>
                    <button
                        pButton
                        type="button"
                        severity="secondary"
                        [outlined]="frozenOf(column.field) !== 'start'"
                        [attr.aria-pressed]="frozenOf(column.field) === 'start'"
                        (click)="grid.setColumnFrozen(column.field, frozenOf(column.field) === 'start' ? false : 'start')"
                    >
                        Start
                    </button>
                    <button
                        pButton
                        type="button"
                        severity="secondary"
                        [outlined]="frozenOf(column.field) !== 'end'"
                        [attr.aria-pressed]="frozenOf(column.field) === 'end'"
                        (click)="grid.setColumnFrozen(column.field, frozenOf(column.field) === 'end' ? false : 'end')"
                    >
                        End
                    </button>
                </span>
            }
        </div>
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" ariaLabel="Products with frozen columns" selectionMode="multiple" selectionUnit="range" [(columnState)]="state">
            <p-data-grid-table-container [style.height.px]="340">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [width]="column.width" [frozen]="column.frozen">
                                    <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            @for (column of columns; track column.field) {
                                <p-data-grid-cell [field]="column.field" />
                            }
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesColumnsFreezeDemo {
    readonly rows: Product[] = createProducts(10_000);
    readonly state = signal<readonly DataGridColumnState[] | undefined>(undefined);
    readonly columns: readonly { field: DataGridColumnId<Product>; title: string; width: number; frozen: 'start' | 'end' | undefined; dataType: 'number' | undefined }[] = [
        { field: 'code', title: 'Code', width: 130, frozen: 'start' as const, dataType: undefined },
        { field: 'name', title: 'Name', width: 220, frozen: undefined, dataType: undefined },
        { field: 'category', title: 'Category', width: 180, frozen: undefined, dataType: undefined },
        { field: 'brand', title: 'Brand', width: 180, frozen: undefined, dataType: undefined },
        { field: 'price', title: 'Price', width: 160, frozen: undefined, dataType: 'number' as const },
        { field: 'quantity', title: 'Quantity', width: 160, frozen: undefined, dataType: 'number' as const },
        { field: 'warehouse', title: 'Warehouse', width: 180, frozen: undefined, dataType: undefined },
        { field: 'status', title: 'Status', width: 140, frozen: 'end' as const, dataType: undefined }
    ];

    frozenOf(field: string): false | 'start' | 'end' | undefined {
        return this.state()?.find((item) => item.field === field)?.frozen ?? this.columns.find((column) => column.field === field)?.frozen ?? false;
    }
}
