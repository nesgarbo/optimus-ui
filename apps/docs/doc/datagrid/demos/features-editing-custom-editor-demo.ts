import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { applyCellChanges, type DataGridCellEditEvent, DataGridParts, editingPlugin } from '@openng/optimus-ui/datagrid';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-custom-editor-demo',
    imports: [DataGridParts, CurrencyPipe, DatePipe, FormsModule, DatePicker, Select, InputText],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows()" dataKey="id" [plugins]="plugins" editMode="cell" ariaLabel="Products with custom editors" (cellEdit)="onCellEdit($event)">
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [width]="column.flex ? undefined : column.width" [flex]="column.flex" [minWidth]="column.width" [editable]="column.editable">
                                    <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="code" />
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="status">
                                <p-data-grid-cell-editor>
                                    <p-data-grid-cell-editor-display #statusView="pDataGridCellEditorDisplay" field="status">
                                        <span class="badge">{{ statusView.value() }}</span>
                                    </p-data-grid-cell-editor-display>
                                    <p-data-grid-cell-editor-content #statusEdit="pDataGridCellEditorContent">
                                        <p-select [options]="statuses" [ngModel]="statusEdit.value()" (ngModelChange)="statusEdit.set($event)" appendTo="body" size="small" fluid ariaLabel="Status" />
                                    </p-data-grid-cell-editor-content>
                                </p-data-grid-cell-editor>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="updated">
                                <p-data-grid-cell-editor>
                                    <p-data-grid-cell-editor-display #updatedView="pDataGridCellEditorDisplay" field="updated">{{ updatedView.value() | date: 'mediumDate' }}</p-data-grid-cell-editor-display>
                                    <p-data-grid-cell-editor-content #updatedEdit="pDataGridCellEditorContent">
                                        <p-datepicker [ngModel]="updatedEdit.value()" (ngModelChange)="updatedEdit.set($event)" appendTo="body" dateFormat="M d, yy" size="small" fluid ariaLabel="Updated" />
                                    </p-data-grid-cell-editor-content>
                                </p-data-grid-cell-editor>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="price">
                                <p-data-grid-cell-editor>
                                    <p-data-grid-cell-editor-display #priceView="pDataGridCellEditorDisplay" field="price">{{ priceView.value() | currency: 'USD' }}</p-data-grid-cell-editor-display>
                                    <p-data-grid-cell-editor-content #priceEdit="pDataGridCellEditorContent">
                                        <input
                                            pInputText
                                            pSize="small"
                                            fluid
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            aria-label="Price"
                                            tabindex="-1"
                                            [ngModel]="priceEdit.value()"
                                            [invalid]="!!priceEdit.error()"
                                            [attr.aria-invalid]="priceEdit.error() ? 'true' : null"
                                            [attr.aria-describedby]="priceEdit.error() ? priceEdit.errorId : null"
                                            (ngModelChange)="priceEdit.set($event)"
                                        />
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
export class DgFeaturesEditingCustomEditorDemo {
    readonly plugins = [editingPlugin()];
    readonly rows = signal<Product[]>(createProducts(500));

    onCellEdit(event: DataGridCellEditEvent) {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
    }
    readonly statuses = ['In Stock', 'Low Stock', 'Out of Stock'];
    readonly columns = [
        { field: 'code', title: 'Code', width: 90, flex: undefined, dataType: undefined, editable: false },
        { field: 'name', title: 'Name', width: 130, flex: 1, dataType: undefined, editable: false },
        { field: 'status', title: 'Status', width: 130, flex: undefined, dataType: undefined, editable: true },
        { field: 'updated', title: 'Updated', width: 140, flex: undefined, dataType: 'date' as const, editable: true },
        { field: 'price', title: 'Price', width: 100, flex: undefined, dataType: 'number' as const, editable: true }
    ];
}
