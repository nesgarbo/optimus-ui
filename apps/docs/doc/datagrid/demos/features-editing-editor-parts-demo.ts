import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DATA_GRID_CELL_EDITOR_CONTEXT, DATA_GRID_ROW_EDITOR_CONTEXT, DataGridParts, type DataGridRowEditEvent, editingPlugin } from '@openng/optimus-ui/datagrid';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { createProducts, type Product } from '../data/products';

const NAME_LIMIT = 40;

@Component({
    selector: 'data-grid-name-length',
    standalone: true,
    template: `{{ length() }} / {{ limit }}`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'length', '[class.over]': 'length() > limit' }
})
export class NameLength {
    private readonly editor = inject(DATA_GRID_CELL_EDITOR_CONTEXT);

    readonly limit = NAME_LIMIT;
    readonly length = computed(() => String(this.editor.value() ?? '').length);
}

@Component({
    selector: 'data-grid-row-state',
    standalone: true,
    template: `
        @if (editor.editing()) {
            <span>Editing</span>
        }
        @if (editor.errors()['price']; as message) {
            <span role="alert">{{ message }}</span>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class RowState {
    protected readonly editor = inject(DATA_GRID_ROW_EDITOR_CONTEXT);
}

@Component({
    selector: 'data-grid-editor-parts-demo',
    imports: [DataGridParts, FormsModule, InputNumber, InputText, NameLength, RowState],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows()" dataKey="id" [plugins]="plugins" ariaLabel="Products edited through composed parts" editMode="row" [validate]="validate" [validateRow]="validateRow" (rowEditSave)="onRowEditSave($event)">
            <p-data-grid-table-container [style.height.px]="340">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell
                                    [field]="column.field"
                                    [dataType]="column.dataType"
                                    [width]="column.flex ? undefined : column.width"
                                    [flex]="column.flex"
                                    [minWidth]="column.width"
                                    [editable]="column.editable"
                                    [align]="column.align"
                                >
                                    <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="name">
                                <p-data-grid-cell-editor>
                                    <p-data-grid-cell-editor-content #content="pDataGridCellEditorContent" class="flex items-center gap-2">
                                        <input pInputText type="text" aria-label="Name" pSize="small" fluid [ngModel]="content.value()" (ngModelChange)="content.set($event)" />
                                        <data-grid-name-length />
                                    </p-data-grid-cell-editor-content>
                                </p-data-grid-cell-editor>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price">
                                <p-data-grid-cell-editor>
                                    <p-data-grid-cell-editor-content #price="pDataGridCellEditorContent">
                                        <p-inputnumber [ngModel]="price.value()" (ngModelChange)="price.set($event)" [minFractionDigits]="2" [maxFractionDigits]="2" [min]="0" size="small" fluid ariaLabel="Price" />
                                    </p-data-grid-cell-editor-content>
                                </p-data-grid-cell-editor>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="actions">
                                <p-data-grid-row-editor class="flex items-center justify-center gap-1">
                                    <p-data-grid-row-editor-init><i class="pi pi-pencil" aria-hidden="true"></i></p-data-grid-row-editor-init>
                                    <p-data-grid-row-editor-save><i class="pi pi-check" aria-hidden="true"></i></p-data-grid-row-editor-save>
                                    <p-data-grid-row-editor-cancel><i class="pi pi-times" aria-hidden="true"></i></p-data-grid-row-editor-cancel>
                                    <data-grid-row-state />
                                </p-data-grid-row-editor>
                            </p-data-grid-cell>
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    styles: `
        .over {
            color: light-dark(var(--p-red-700), var(--p-red-400));
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesEditingEditorPartsDemo {
    readonly plugins = [editingPlugin()];
    readonly rows = signal<Product[]>(createProducts(500));
    readonly columns = [
        { field: 'name', title: 'Name', width: 200, flex: 2, dataType: undefined, editable: true, align: undefined },
        { field: 'category', title: 'Category', width: 120, flex: 1, dataType: undefined, editable: false, align: undefined },
        { field: 'price', title: 'Price', width: 120, flex: 1, dataType: 'number' as const, editable: true, align: undefined },
        { field: 'actions', title: 'Actions', width: 150, flex: undefined, dataType: undefined, editable: false, align: 'center' as const }
    ];

    readonly validateRow = (draft: Product) => (draft.price < draft.cost ? { price: 'Below the cost' } : null);

    readonly validate = (value: unknown, _row: unknown, field: string) => {
        if (field === 'name') return !String(value ?? '').trim() ? 'A name is required' : String(value).length > NAME_LIMIT ? `At most ${NAME_LIMIT} characters` : null;

        return field === 'price' && (typeof value !== 'number' || value < 0) ? 'Enter a price of 0 or more' : null;
    };

    onRowEditSave(event: DataGridRowEditEvent) {
        const saved = event.newData as Product;

        this.rows.update((rows) => rows.map((row) => (row.id === event.key ? saved : row)));
    }
}
