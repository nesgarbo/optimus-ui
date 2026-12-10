import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { applyCellChanges, type DataGridCellEditEvent, DataGridParts, editingPlugin, fillHandlePlugin, historyPlugin } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-fill-handle-demo',
    imports: [DataGridParts],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows()" dataKey="id" [plugins]="plugins" ariaLabel="Products with a fill handle" selectionMode="multiple" selectionUnit="range" [fillHandle]="true" (cellEdit)="onCellEdit($event)">
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200" [editable]="true">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="120" [editable]="true">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="rating" dataType="number" [width]="110" [editable]="true" frozen="end" [format]="oneDecimal">
                                <p-data-grid-thead-title>Rating</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows()">
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="price" />
                            <p-data-grid-cell field="rating" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
        @if (last(); as edit) {
            <p class="mt-3 mb-0" data-testid="fill-status">{{ edit.origin === 'fill' ? 'Filled' : edit.origin === 'undo' ? 'Undid' : 'Changed' }} {{ edit.changes.length }} {{ edit.changes.length === 1 ? 'cell' : 'cells' }}.</p>
        } @else {
            <p class="mt-3 mb-0">Select cells, then drag the square at the corner of the selection.</p>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesClipboardFillHandleDemo {
    readonly plugins = [editingPlugin(), fillHandlePlugin(), historyPlugin()];
    readonly oneDecimal = { minimumFractionDigits: 1, maximumFractionDigits: 1 };
    readonly rows = signal<Product[]>(createProducts(1000));
    readonly last = signal<DataGridCellEditEvent | null>(null);

    onCellEdit(event: DataGridCellEditEvent): void {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
        this.last.set(event);
    }
}
