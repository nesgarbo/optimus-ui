import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesEditingRowEditingDemo } from '../../demos/features-editing-row-editing-demo';
import { DgFeaturesEditingEditorPartsDemo } from '../../demos/features-editing-editor-parts-demo';

@Component({
    selector: 'dg-editing-row-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesEditingRowEditingDemo, DgFeaturesEditingEditorPartsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Row editing suits forms in a table: several fields belong together, and the row is validated and saved as one. Set <i>editMode="row"</i> and the grid opens every editable cell of a row together. Several rows can be open at once.</p>
            <h3 id="row-edit-a-row-and-save-it-as-one-change">Edit a row and save it as one change</h3>
            <p>Press Edit row, change some values, then Save row to write them as one change, or Cancel editing to drop them. Tab moves between the editors, Enter saves and Escape cancels.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-row-editing-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>p-data-grid-row-editor</i> in an actions cell renders Edit, and Save and Cancel while the row is open.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Apply a save in <i>(rowEditSave)</i> with <i>newData</i>, as the demo does, or in <i>(cellEdit)</i> like any other change. A save reports both, and the changes in <i>(cellEdit)</i> carry the origin <i>edit</i>.</p>
            <h3 id="row-open-rows">Open rows</h3>
            <p><i>[(editingKeys)]</i> holds the open rows as <i>&#123; [key]: true &#125;</i>. Bind it to a signal that starts as <i>&#123;&#125;</i>, because a model that starts as <i>undefined</i> is left unbound and the grid does not write it.</p>
            <h3 id="row-row-events">Row events</h3>
            <p>
                <i>(rowEditInit)</i>, <i>(rowEditSave)</i> and <i>(rowEditCancel)</i> report each row with <i>&#123; originalEvent, key, data, index &#125;</i>, where <i>data</i> is the row as the data holds it. The save adds <i>newData</i>, a new
                object with the changes applied, and <i>changes</i>.
            </p>
            <p>
                <i>event.preventDefault()</i> in <i>(rowEditSave)</i> keeps the row open. Save validates every changed field (see <a [routerLink]="'/datagrid/editing'" fragment="validation" class="doc-link">Validation</a>) and reports one change
                list, so <a [routerLink]="'/datagrid/editing'" fragment="undo-redo" class="doc-link">undo</a> takes the whole row back.
            </p>
            <h3 id="row-custom-edit-save-and-cancel-buttons">Custom Edit, Save and Cancel buttons</h3>
            <p>
                Replace the buttons with a <i>pDataGridRowEditorDef</i> template that receives <i>editing</i>, <i>init</i>, <i>save</i> and <i>cancel</i>. A row context (<i>DATA_GRID_ROW_CONTEXT</i>) has the same <i>editing</i>, <i>initEdit()</i>,
                <i>saveEdit()</i> and <i>cancelEdit()</i>.
            </p>
            <p>
                To change one button and keep the rest, use the parts <i>p-data-grid-row-editor-init</i>, <i>p-data-grid-row-editor-save</i> and <i>p-data-grid-row-editor-cancel</i> inside the row editor. Each renders a button around its content, so
                an icon is enough, and the <i>editRow</i>, <i>saveRow</i> or <i>cancelRowEdit</i> label names it. Init shows while the row is not edited, Save and Cancel while it is.
            </p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Press the pencil in the demo. The check saves the row and the cross drops the changes.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-editor-parts-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="row-details">Details</h3>
            <ul>
                <li>Writing <i>editingKeys</i> from code opens and closes rows without the row events.</li>
                <li>Custom buttons also receive <i>isEditing</i>, <i>onInitClick</i>, <i>onSaveClick</i> and <i>onCancelClick</i>.</li>
                <li>With any part inside, the row editor draws none of its own buttons.</li>
            </ul>
            <h3 id="row-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/editing'" fragment="editors" class="doc-link">Custom editors</a></li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="from-code" class="doc-link">Editing from code</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgEditingRowDoc {
    readonly code1: Code = { html: `<p-data-grid-root [data]="rows()" dataKey="id" [plugins]="plugins" editMode="row" (rowEditSave)="onRowEditSave($event)">...</p-data-grid-root>` };
    readonly code2: Code = {
        html: `<p-data-grid-cell field="actions">
    <p-data-grid-row-editor />
</p-data-grid-cell>`
    };
    readonly code3: Code = {
        html: `<p-data-grid-cell field="actions">
    <p-data-grid-row-editor>
        <p-data-grid-row-editor-init><i class="pi pi-pencil"></i></p-data-grid-row-editor-init>
        <p-data-grid-row-editor-save><i class="pi pi-check"></i></p-data-grid-row-editor-save>
        <p-data-grid-row-editor-cancel><i class="pi pi-times"></i></p-data-grid-row-editor-cancel>
    </p-data-grid-row-editor>
</p-data-grid-cell>`
    };
    readonly demo0: Code = {
        typescript: `import { DatePipe } from '@angular/common';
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
    template: \`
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
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class RowEditingDemo {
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
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DATA_GRID_CELL_EDITOR_CONTEXT, DATA_GRID_ROW_EDITOR_CONTEXT, DataGridParts, type DataGridRowEditEvent, editingPlugin } from '@openng/optimus-ui/datagrid';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { createProducts, type Product } from '../data/products';

const NAME_LIMIT = 40;

@Component({
    selector: 'data-grid-name-length',
    standalone: true,
    template: \`{{ length() }} / {{ limit }}\`,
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
    template: \`
        @if (editor.editing()) {
            <span>Editing</span>
        }
        @if (editor.errors()['price']; as message) {
            <span role="alert">{{ message }}</span>
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class RowState {
    protected readonly editor = inject(DATA_GRID_ROW_EDITOR_CONTEXT);
}

@Component({
    selector: 'data-grid-editor-parts-demo',
    imports: [DataGridParts, FormsModule, InputNumber, InputText, NameLength, RowState],
    standalone: true,
    template: \`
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
    \`,
    styles: \`
        .over {
            color: light-dark(var(--p-red-700), var(--p-red-400));
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class EditorPartsDemo {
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
        if (field === 'name') return !String(value ?? '').trim() ? 'A name is required' : String(value).length > NAME_LIMIT ? \`At most \${NAME_LIMIT} characters\` : null;

        return field === 'price' && (typeof value !== 'number' || value < 0) ? 'Enter a price of 0 or more' : null;
    };

    onRowEditSave(event: DataGridRowEditEvent) {
        const saved = event.newData as Product;

        this.rows.update((rows) => rows.map((row) => (row.id === event.key ? saved : row)));
    }
}`
    };
}
