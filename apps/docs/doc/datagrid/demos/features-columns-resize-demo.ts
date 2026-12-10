import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { columnResizePlugin, type DataGridColumnResizeEndEvent, DataGridParts } from '@openng/optimus-ui/datagrid';
import { Select } from '@openng/optimus-ui/select';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-resize-demo',
    imports: [DataGridParts, Select, FormsModule],
    standalone: true,
    template: `
        <div class="flex flex-wrap items-center gap-3 mb-3">
            <span id="resize-mode">Resize mode</span>
            <p-select class="max-w-full" [options]="modes" optionLabel="label" optionValue="value" [ngModel]="mode()" (ngModelChange)="mode.set($event)" ariaLabelledBy="resize-mode" />
        </div>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products with resizable columns" [plugins]="plugins" [resizableColumns]="true" [columnResizeMode]="mode()" (columnResizeEnd)="resized($event)">
            <p-data-grid-table-container [fillWidth]="false" [style.height.px]="340">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [width]="column.width" [minWidth]="column.minWidth" [maxWidth]="column.maxWidth" [resizable]="column.resizable">
                                    <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                    <p-data-grid-column-resizer [showWidth]="true" />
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
        <p role="status" class="mt-3 text-sm">{{ note() }}</p>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesColumnsResizeDemo {
    readonly plugins = [columnResizePlugin()];
    readonly rows: Product[] = createProducts(10_000);
    readonly mode = signal<'fit' | 'expand'>('fit');
    readonly note = signal('');
    readonly modes: { label: string; value: 'fit' | 'expand' }[] = [
        { label: 'fit: the next column gives or takes the difference', value: 'fit' },
        { label: 'expand: the table grows', value: 'expand' }
    ];
    readonly columns = [
        { field: 'code', title: 'Code', width: 120, minWidth: 80, maxWidth: undefined, resizable: undefined, dataType: undefined },
        { field: 'name', title: 'Name', width: 170, minWidth: undefined, maxWidth: undefined, resizable: undefined, dataType: undefined },
        { field: 'category', title: 'Category (80 to 240)', width: 190, minWidth: 80, maxWidth: 240, resizable: undefined, dataType: undefined },
        { field: 'price', title: 'Price', width: 110, minWidth: undefined, maxWidth: undefined, resizable: undefined, dataType: 'number' as const },
        { field: 'quantity', title: 'Quantity (fixed)', width: 150, minWidth: undefined, maxWidth: undefined, resizable: false, dataType: 'number' as const },
        { field: 'status', title: 'Status', width: 120, minWidth: undefined, maxWidth: undefined, resizable: undefined, dataType: undefined }
    ];

    resized(event: DataGridColumnResizeEndEvent): void {
        this.note.set(`${event.field} is ${Math.round(event.width)} px wide.`);
    }
}
