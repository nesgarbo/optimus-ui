import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts, type DataGridRowEditEvent, editingPlugin } from '@openng/optimus-ui/datagrid';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-row-editing-demo',
    imports: [DataGridParts, DatePipe, FormsModule, DatePicker, InputNumber, InputText, Select],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows()" dataKey="id" [plugins]="plugins" ariaLabel="Products with row editing" editMode="row" (rowEditSave)="onRowEditSave($event)">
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
                            <p-data-grid-cell field="name">
                                <p-data-grid-cell-editor>
                                    <p-data-grid-cell-editor-content #nameEdit="pDataGridCellEditorContent">
                                        <input pInputText type="text" aria-label="Name" pSize="small" fluid [ngModel]="nameEdit.value()" (ngModelChange)="nameEdit.set($event)" />
                                    </p-data-grid-cell-editor-content>
                                </p-data-grid-cell-editor>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="category">
                                <p-data-grid-cell-editor>
                                    <p-data-grid-cell-editor-content #categoryEdit="pDataGridCellEditorContent">
                                        <p-select [options]="categories" [ngModel]="categoryEdit.value()" (ngModelChange)="categoryEdit.set($event)" appendTo="body" size="small" fluid ariaLabel="Category" />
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
                            <p-data-grid-cell field="updated">
                                <p-data-grid-cell-editor>
                                    <p-data-grid-cell-editor-display #updatedView="pDataGridCellEditorDisplay" field="updated">{{ updatedView.value() | date: 'mediumDate' }}</p-data-grid-cell-editor-display>
                                    <p-data-grid-cell-editor-content #updatedEdit="pDataGridCellEditorContent">
                                        <p-datepicker [ngModel]="updatedEdit.value()" (ngModelChange)="updatedEdit.set($event)" appendTo="body" dateFormat="M d, yy" size="small" fluid ariaLabel="Updated" />
                                    </p-data-grid-cell-editor-content>
                                </p-data-grid-cell-editor>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="actions"><p-data-grid-row-editor /></p-data-grid-cell>
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesEditingRowEditingDemo {
    readonly plugins = [editingPlugin()];
    readonly rows = signal<Product[]>(createProducts(500));

    onRowEditSave(event: DataGridRowEditEvent) {
        const saved = event.newData as Product;

        this.rows.update((rows) => rows.map((row) => (row.id === event.key ? saved : row)));
    }
    readonly categories = ['Accessories', 'Clothing', 'Electronics', 'Fitness'];
    readonly columns = [
        { field: 'name', title: 'Name', width: 130, flex: 2, dataType: undefined, editable: true },
        { field: 'category', title: 'Category', width: 130, flex: undefined, dataType: undefined, editable: true },
        { field: 'price', title: 'Price', width: 120, flex: 1, dataType: 'number' as const, editable: true },
        { field: 'updated', title: 'Updated', width: 140, flex: undefined, dataType: 'date' as const, editable: true },
        { field: 'actions', title: 'Actions', width: 190, flex: undefined, dataType: undefined, editable: false }
    ];
}
