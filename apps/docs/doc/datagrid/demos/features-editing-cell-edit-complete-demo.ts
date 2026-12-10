import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { type DataGridCellEditCompleteEvent, DataGridParts, editingPlugin } from '@openng/optimus-ui/datagrid';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { createProducts, type Product } from '../data/products';

const STATUSES = ['In Stock', 'Low Stock', 'Out of Stock'];

@Component({
    selector: 'data-grid-cell-edit-complete-demo',
    imports: [DataGridParts, FormsModule, InputNumber, InputText, Select],
    standalone: true,
    template: `
        <p class="mb-3" role="status">{{ last() }}</p>
        <p-data-grid-root [data]="rows()" dataKey="id" [plugins]="plugins" ariaLabel="Products edited through cellEditComplete" editMode="cell" (cellEditComplete)="onComplete($event)">
            <p-data-grid-table-container [style.height.px]="300">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="code" [width]="90">
                                <p-data-grid-thead-title>Code</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="1" [minWidth]="140" [editable]="true">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="quantity" dataType="number" [width]="100" [editable]="true">
                                <p-data-grid-thead-title>Quantity</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [width]="110" [editable]="true">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="status" [width]="130" [editable]="true">
                                <p-data-grid-thead-title>Status</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="code" />
                            <p-data-grid-cell field="name">
                                <p-data-grid-cell-editor>
                                    <p-data-grid-cell-editor-content #nameEdit="pDataGridCellEditorContent">
                                        <input pInputText type="text" aria-label="Name" pSize="small" fluid [ngModel]="nameEdit.value()" (ngModelChange)="nameEdit.set($event)" />
                                    </p-data-grid-cell-editor-content>
                                </p-data-grid-cell-editor>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="quantity">
                                <p-data-grid-cell-editor>
                                    <p-data-grid-cell-editor-content #quantityEdit="pDataGridCellEditorContent">
                                        <p-inputnumber [ngModel]="quantityEdit.value()" (ngModelChange)="quantityEdit.set($event)" [useGrouping]="false" [min]="0" size="small" fluid ariaLabel="Quantity" />
                                    </p-data-grid-cell-editor-content>
                                </p-data-grid-cell-editor>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="price">
                                <p-data-grid-cell-editor>
                                    <p-data-grid-cell-editor-content #priceEdit="pDataGridCellEditorContent">
                                        <p-inputnumber [ngModel]="priceEdit.value()" (ngModelChange)="priceEdit.set($event)" [minFractionDigits]="2" [maxFractionDigits]="2" [min]="0" size="small" fluid ariaLabel="Price" />
                                    </p-data-grid-cell-editor-content>
                                </p-data-grid-cell-editor>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="status">
                                <p-data-grid-cell-editor>
                                    <p-data-grid-cell-editor-content #statusEdit="pDataGridCellEditorContent">
                                        <p-select [options]="statuses" [ngModel]="statusEdit.value()" (ngModelChange)="statusEdit.set($event)" appendTo="body" size="small" fluid ariaLabel="Status" />
                                    </p-data-grid-cell-editor-content>
                                </p-data-grid-cell-editor>
                            </p-data-grid-cell>
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesEditingCellEditCompleteDemo {
    readonly plugins = [editingPlugin()];
    readonly rows = signal<Product[]>(createProducts(6));
    readonly statuses = STATUSES;
    readonly last = signal('Click a Name, Quantity, Price or Status cell to edit it. A price must be above zero.');

    onComplete(event: DataGridCellEditCompleteEvent): void {
        const product = event.rowData as Product;
        const saved = event.newRowData as Product;

        if (event.field === 'price' && !(Number(event.newValue) > 0)) {
            event.preventDefault();
            this.last.set('A price must be above zero.');

            return;
        }

        if (event.changes.length === 0) {
            this.last.set(`${event.field} of ${product.name} unchanged.`);

            return;
        }

        this.rows.update((rows) => rows.map((row) => (row.id === event.key ? saved : row)));
        this.last.set(`${event.field} of ${product.name}: ${String(event.value)} to ${String(event.newValue)}.`);
    }
}
