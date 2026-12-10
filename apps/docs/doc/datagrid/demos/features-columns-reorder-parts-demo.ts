import { ChangeDetectionStrategy, Component } from '@angular/core';
import { columnReorderPlugin, columnResizePlugin, DataGridParts } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-reorder-parts-demo',
    imports: [DataGridParts],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Products with composed column drag feedback" [reorderableColumns]="true" [resizableColumns]="true">
            <p-data-grid-table-container [style.height.px]="340">
                <p-data-grid-column-resize-indicator />
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="code" [width]="110" frozen="start">
                                <p-data-grid-thead-title>Code</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [flex]="column.flex" [minWidth]="column.minWidth">
                                    <p-data-grid-column-reorder-target class="target flex items-center gap-2">
                                        <p-data-grid-column-reorder>
                                            <i class="pi pi-grip-vertical" aria-hidden="true"></i>
                                        </p-data-grid-column-reorder>
                                        <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                    </p-data-grid-column-reorder-target>
                                    <p-data-grid-column-resizer />
                                </p-data-grid-thead-cell>
                            }
                            <p-data-grid-thead-cell field="status" [minWidth]="140" [flex]="1">
                                <div class="flex items-center gap-2">
                                    <p-data-grid-thead-title>Status</p-data-grid-thead-title>
                                    <p-data-grid-column-reorder-target field="status" class="target self-stretch flex-1" />
                                </div>
                                <p-data-grid-column-resizer />
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="code" />
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price" />
                            <p-data-grid-cell field="quantity" />
                            <p-data-grid-cell field="status" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-column-reorder-indicator-up>
                <i class="pi pi-arrow-down" aria-hidden="true"></i>
            </p-data-grid-column-reorder-indicator-up>
            <p-data-grid-column-reorder-indicator-down>
                <i class="pi pi-arrow-up" aria-hidden="true"></i>
            </p-data-grid-column-reorder-indicator-down>
        </p-data-grid-root>
    `,
    styles: `
        .target {
            position: relative;
        }
        .target[data-drop-active]::after {
            content: '';
            position: absolute;
            inset-block: -0.25rem;
            width: 3px;
            border-radius: 2px;
            background: var(--p-primary-color);
        }
        .target[data-drop-side='start']::after {
            inset-inline-start: -0.5rem;
        }
        .target[data-drop-side='end']::after {
            inset-inline-end: -0.5rem;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesColumnsReorderPartsDemo {
    readonly plugins = [columnResizePlugin(), columnReorderPlugin()];
    readonly rows: Product[] = createProducts(10_000);
    readonly columns = [
        { field: 'name', title: 'Name', flex: 2, minWidth: 190, dataType: undefined },
        { field: 'category', title: 'Category', flex: 1, minWidth: 130, dataType: undefined },
        { field: 'price', title: 'Price', flex: 1, minWidth: 110, dataType: 'number' as const },
        { field: 'quantity', title: 'Quantity', flex: 1, minWidth: 110, dataType: 'number' as const }
    ];
}
