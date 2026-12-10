import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesEditingCustomEditorDemo } from '../../demos/features-editing-custom-editor-demo';

@Component({
    selector: 'dg-editing-editors-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesEditingCustomEditorDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The built-in editor is a text field. Put another control in the cell for a status, a date or a choice from a list. <a [routerLink]="'/datagrid/editing'" fragment="editor-components" class="doc-link">Editor components</a> continues
                with custom components and other kinds of value.
            </p>
            <h3 id="editors-custom-editors">Custom editors</h3>
            <p>
                Put a <i>p-data-grid-cell-editor</i> with a content template inside the field's cell; the editor takes the field from the cell. <i>pDataGridCellEditorContentDef</i> replaces the text field and
                <i>pDataGridCellEditorDisplayDef</i> replaces what the cell shows when it is not edited. Each template receives a context:
            </p>
            <ul>
                <li>The content template receives <i>value</i> (the draft), <i>set</i>, <i>commit</i>, <i>cancel</i>, <i>error</i> and <i>errorId</i>.</li>
                <li>The display template receives <i>value</i>, <i>formatted</i>, <i>field</i>, <i>key</i>, <i>index</i> and <i>item</i>.</li>
            </ul>
            <p>
                The grid focuses the first control of the content, and Enter, Tab and Escape keep working on it. Any control works: a PrimeNG component bound with <i>ngModel</i>, or a plain element that calls <i>set</i> from its own event, as the
                demo's Price editor does.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Open a Status cell for a PrimeNG Select, or Updated for a DatePicker.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-custom-editor-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="editors-controls-with-a-panel">Controls with a panel</h3>
            <p>A Select, DatePicker or AutoComplete opens a panel. Append it to the body with <i>appendTo="body"</i>, because a cell clips what does not fit in it. The panel is part of the edit:</p>
            <ul>
                <li>Focus or a press inside the panel, or on a part of the control that takes no focus (a Select's chevron), leaves the edit open. Focus on any other element ends a cell edit.</li>
                <li>A key the component uses is its own: the grid acts on Enter, Tab and Escape only when the component did not call <i>preventDefault</i> or <i>stopPropagation</i> on it.</li>
                <li>A control with <i>aria-expanded="false"</i> commits on Enter, and an open list keeps Enter to pick an option.</li>
                <li>With a Select, Enter in the open list picks and the next Enter commits. Escape closes the list and a second Escape cancels the edit. Tab commits.</li>
                <li>A character typed on the cell to open it starts the draft only for a control that takes text. A Select or a checkbox opens with the value the cell had.</li>
            </ul>
            <p>A custom control with a popup must name it with <i>aria-controls</i> or <i>aria-owns</i>; see <a [routerLink]="'/datagrid/editing'" fragment="editor-components" class="doc-link">Popups of an editor</a>.</p>
            <h3 id="editors-details">Details</h3>
            <ul>
                <li>In row editing focus does not end the edit; only Save and Cancel do.</li>
                <li>The cell sets its line height to the row height. Give a component in it <i>line-height: normal</i>.</li>
                <li>PrimeNG InputNumber can drop the decimal separator when typing fast. Set <i>[minFractionDigits]="2" [maxFractionDigits]="2"</i>, as the demos do.</li>
            </ul>
            <h3 id="editors-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/editing'" fragment="apply" class="doc-link">Applying changes</a></li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="validation" class="doc-link">Validation</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgEditingEditorsDoc {
    readonly code1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { applyCellChanges, type DataGridCellEditEvent, DataGridParts, editingPlugin } from '@primeui/angular-datagrid';
import { Select } from 'primeng/select';

@Component({
    selector: 'app-products',
    imports: [DataGridParts, FormsModule, Select],
    template: \`
        <p-data-grid-root #grid="pDataGrid" [data]="rows()" dataKey="id" [plugins]="plugins" editMode="cell" ariaLabel="Products" (cellEdit)="onCellEdit($event)">
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [width]="200"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="status" [width]="180" [editable]="true"><p-data-grid-thead-title>Status</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows()">
                            @for (field of grid.renderedColumns(); track $index) {
                                @switch (field) {
                                    @case ('status') {
                                        <p-data-grid-cell [field]="field"
                                            ><p-data-grid-cell-editor field="status">
                                                <ng-template pDataGridCellEditorContentDef let-value="value" let-set="set">
                                                    <p-select [options]="statuses" [ngModel]="value" (ngModelChange)="set($event)" appendTo="body" size="small" fluid ariaLabel="Status" /></ng-template></p-data-grid-cell-editor
                                        ></p-data-grid-cell>
                                    }
                                    @default {
                                        <p-data-grid-cell [field]="field" />
                                    }
                                }
                            }
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    styles: \`
        p-select {
            line-height: normal;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class Products {
    readonly plugins = [editingPlugin()];
    readonly statuses = ['In Stock', 'Low Stock', 'Out of Stock'];
    readonly rows = signal([{ id: 1, name: 'Keyboard', status: 'In Stock' }]);

    onCellEdit(event: DataGridCellEditEvent) {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
    }
}`
    };
    readonly demo0: Code = {
        typescript: `import { CurrencyPipe, DatePipe } from '@angular/common';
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
    template: \`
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
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class CustomEditorDemo {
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
}`
    };
}
