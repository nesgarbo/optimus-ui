import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts, DataGridSortIconsUI } from '@openng/optimus-ui/datagrid';
import { Select } from '@openng/optimus-ui/select';
import { Tag } from '@openng/optimus-ui/tag';
import { createProducts, STOCK_SEVERITY, type Product } from '../data/products';

interface ColumnMeta {
    field: string;
    title: string;
    type?: 'number' | 'date';
    width?: number;
    frozen?: 'start' | 'end';
    format?: Intl.NumberFormatOptions;
}

const MONEY: Intl.NumberFormatOptions = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' };

const LAYOUTS: Record<string, ColumnMeta[]> = {
    catalog: [
        { field: 'name', title: 'Name', width: 220, frozen: 'start' },
        { field: 'category', title: 'Category' },
        { field: 'price', title: 'Price', type: 'number', format: MONEY },
        { field: 'rating', title: 'Rating', type: 'number' }
    ],
    warehouse: [
        { field: 'name', title: 'Name', width: 220, frozen: 'start' },
        { field: 'price', title: 'Price', type: 'number', format: MONEY },
        { field: 'warehouse', title: 'Warehouse' },
        { field: 'quantity', title: 'Quantity', type: 'number' },
        { field: 'status', title: 'Status', width: 140 }
    ]
};

@Component({
    selector: 'data-grid-metadata-columns-demo',
    imports: [DataGridParts, DataGridSortIconsUI, FormsModule, Select, Tag],
    standalone: true,
    template: `
        <label class="flex items-center gap-3 mb-3">
            Column layout
            <p-select ariaLabel="Column layout" [options]="options" optionLabel="label" optionValue="value" [ngModel]="layout()" (ngModelChange)="layout.set($event)" />
        </label>
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" ariaLabel="Products with columns built from metadata">
            <p-data-grid-table-container [style.height.px]="340">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns(); track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.type" [width]="column.width ?? 160" [frozen]="column.frozen ?? false" [format]="column.format">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                    </p-data-grid-sort>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            @for (field of grid.renderedColumns(); track $index) {
                                @if (field === 'status') {
                                    <p-data-grid-cell [field]="field"><p-tag [value]="row.status" [severity]="severity[row.status]" /></p-data-grid-cell>
                                } @else {
                                    <p-data-grid-cell [field]="field" />
                                }
                            }
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesColumnsMetadataColumnsDemo {
    readonly rows: Product[] = createProducts(5_000);
    readonly severity = STOCK_SEVERITY;
    readonly options = [
        { label: 'Catalog', value: 'catalog' },
        { label: 'Warehouse', value: 'warehouse' }
    ];
    readonly layout = signal('catalog');
    readonly columns = computed(() => LAYOUTS[this.layout()]);
}
