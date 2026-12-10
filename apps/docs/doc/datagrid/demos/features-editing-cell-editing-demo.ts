import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { applyCellChanges, type DataGridCellEditEvent, DataGridParts, editingPlugin } from '@openng/optimus-ui/datagrid';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { Select } from '@openng/optimus-ui/select';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-cell-editing-demo',
    imports: [DataGridParts, FormsModule, InputNumber, Select],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows()" dataKey="id" [plugins]="plugins" editMode="cell" ariaLabel="Products with editable cells" (cellEdit)="onCellEdit($event)">
            <p-data-grid-table-container [style.height.px]="360">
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
                            <p-data-grid-cell field="name"><p-data-grid-cell-editor /></p-data-grid-cell>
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
                            <p-data-grid-cell field="quantity">
                                <p-data-grid-cell-editor>
                                    <p-data-grid-cell-editor-content #quantityEdit="pDataGridCellEditorContent">
                                        <p-inputnumber [ngModel]="quantityEdit.value()" (ngModelChange)="quantityEdit.set($event)" [useGrouping]="false" [min]="0" size="small" fluid ariaLabel="Quantity" />
                                    </p-data-grid-cell-editor-content>
                                </p-data-grid-cell-editor>
                            </p-data-grid-cell>
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
        @if (last(); as edit) {
            <p class="mt-3">Last change: {{ edit.changes.length }} cell, {{ edit.changes[0].field }} of row {{ edit.changes[0].key }} from {{ edit.changes[0].oldValue }} to {{ edit.changes[0].value }}.</p>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesEditingCellEditingDemo {
    readonly plugins = [editingPlugin()];
    readonly rows = signal<Product[]>(createProducts(2000));
    readonly last = signal<DataGridCellEditEvent | null>(null);

    onCellEdit(event: DataGridCellEditEvent) {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
        this.last.set(event);
    }
    readonly categories = ['Accessories', 'Clothing', 'Electronics', 'Fitness'];
    readonly columns = [
        { field: 'code', title: 'Code', width: 90, flex: undefined, dataType: undefined, editable: false },
        { field: 'name', title: 'Name', width: 140, flex: 2, dataType: undefined, editable: true },
        { field: 'category', title: 'Category', width: 140, flex: undefined, dataType: undefined, editable: true },
        { field: 'price', title: 'Price', width: 100, flex: 1, dataType: 'number' as const, editable: true },
        { field: 'quantity', title: 'Quantity', width: 100, flex: undefined, dataType: 'number' as const, editable: true }
    ];
}
