import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { applyCellChanges, type DataGridCellEditEvent, DataGridParts, editingPlugin } from '@openng/optimus-ui/datagrid';
import { InputText } from '@openng/optimus-ui/inputtext';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-validation-demo',
    imports: [DataGridParts, FormsModule, InputText],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows()" dataKey="id" [plugins]="plugins" editMode="cell" ariaLabel="Products with validated cells" [validate]="validate" (cellEdit)="onCellEdit($event)">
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
                            <p-data-grid-cell field="name">
                                <p-data-grid-cell-editor>
                                    <p-data-grid-cell-editor-content #nameEdit="pDataGridCellEditorContent">
                                        <input
                                            pInputText
                                            type="text"
                                            aria-label="Name"
                                            pSize="small"
                                            fluid
                                            [invalid]="!!nameEdit.error()"
                                            [attr.aria-invalid]="nameEdit.error() ? 'true' : null"
                                            [attr.aria-describedby]="nameEdit.error() ? nameEdit.errorId : null"
                                            [ngModel]="nameEdit.value()"
                                            (ngModelChange)="nameEdit.set($event)"
                                        />
                                    </p-data-grid-cell-editor-content>
                                </p-data-grid-cell-editor>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="price">
                                <p-data-grid-cell-editor />
                            </p-data-grid-cell>
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesEditingValidationDemo {
    readonly plugins = [editingPlugin()];
    readonly rows = signal<Product[]>(createProducts(500));

    onCellEdit(event: DataGridCellEditEvent) {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
    }
    readonly columns = [
        { field: 'code', title: 'Code', width: 140, flex: undefined, dataType: undefined, editable: false },
        { field: 'name', title: 'Name', width: 240, flex: 2, dataType: undefined, editable: true },
        { field: 'price', title: 'Price', width: 140, flex: 1, dataType: 'number' as const, editable: true }
    ];

    readonly validate = (value: unknown, _row: unknown, field: string): string | null => {
        if (field === 'name') return typeof value === 'string' && value.trim() === '' ? 'Enter a name' : null;

        if (field === 'price') return typeof value === 'number' && (value < 0 || value > 10_000) ? 'The price must be between 0 and 10,000' : null;

        return null;
    };
}
