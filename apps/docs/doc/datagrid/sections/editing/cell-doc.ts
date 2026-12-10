import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesEditingCellEditingDemo } from '../../demos/features-editing-cell-editing-demo';
import { DgFeaturesEditingCellEditCompleteDemo } from '../../demos/features-editing-cell-edit-complete-demo';

@Component({
    selector: 'dg-editing-cell-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesEditingCellEditingDemo, DgFeaturesEditingCellEditCompleteDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>In cell mode one cell is open at a time. The user opens it, changes the value, and the edit closes on <i>Enter</i>, <i>Tab</i>, <i>Escape</i> or by moving elsewhere.</p>
            <h3 id="cell-edit-a-cell-from-the-keyboard">Edit a cell from the keyboard</h3>
            <p>Click a cell, press <i>Enter</i> or <i>F2</i> on it, or start typing. The line under the grid shows the last change. Name uses the built-in text field, Category a PrimeNG Select, and Price and Quantity a PrimeNG InputNumber.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-cell-editing-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="cell-plugin-mode-and-editable-columns">Plugin, mode and editable columns</h3>
            <p>Add <i>editingPlugin()</i> to the root's <i>plugins</i>, set <i>editMode="cell"</i>, and mark each editable column with <i>editable</i> on its header cell.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The cell of an editable column shows the formatted value, and opens a text field, or a checkbox for a boolean column, when it is edited.
                <a [routerLink]="'/datagrid/editing'" fragment="editors" class="doc-link">Custom editors</a> shows how to write the Select and InputNumber editors of the demo.
            </p>
            <h3 id="cell-keys-and-gestures">Keys and gestures</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Key or gesture</th>
                            <th>Effect</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>Enter</i>, <i>F2</i></td>
                            <td>Open the active cell, with its text selected</td>
                        </tr>
                        <tr>
                            <td>A printable key</td>
                            <td>Open the active cell with that character, replacing the value</td>
                        </tr>
                        <tr>
                            <td>Click</td>
                            <td>Open the cell. <i>editTrigger="dblclick"</i> waits for a double click, and <i>key</i> opens only through the keys</td>
                        </tr>
                        <tr>
                            <td><i>Enter</i> (editing)</td>
                            <td>Commit and move down; with <i>Shift</i>, move up</td>
                        </tr>
                        <tr>
                            <td><i>Ctrl</i> or <i>Cmd</i> with <i>Enter</i> (editing)</td>
                            <td>Commit and write the value into every editable cell of the selected range as one change</td>
                        </tr>
                        <tr>
                            <td><i>Delete</i>, <i>Backspace</i> (cell selected, not editing)</td>
                            <td>Clear the editable cells of the selected range as one change</td>
                        </tr>
                        <tr>
                            <td><i>Tab</i> (editing)</td>
                            <td>Commit and move right; with <i>Shift</i>, move left</td>
                        </tr>
                        <tr>
                            <td><i>↑</i>, <i>↓</i> (editing a one-line field)</td>
                            <td>Commit and move up or down; a list, a select or a text area keeps the arrows</td>
                        </tr>
                        <tr>
                            <td><i>Escape</i> (editing)</td>
                            <td>Cancel; the cell gets focus back</td>
                        </tr>
                        <tr>
                            <td>Focus moves to another cell, or a press outside the editor</td>
                            <td>Commit</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="cell-cell-events">Cell events</h3>
            <p><i>(cellEdit)</i> stores the data; see <a [routerLink]="'/datagrid/editing'" fragment="apply" class="doc-link">Applying changes</a>. Cell mode has three more:</p>
            <ul>
                <li><i>(cellEditInit)</i> reports the start of an edit with <i>&#123; originalEvent, key, field, rowIndex &#125;</i>.</li>
                <li>
                    <i>(cellEditComplete)</i> reports a committed edit and <i>(cellEditCancel)</i> one that ended with nothing written. Both carry
                    <i>&#123; originalEvent, key, rowData, newRowData, field, value, newValue, rowIndex, type, changes, preventDefault &#125;</i>.
                </li>
            </ul>
            <p><i>type</i> says what ended the edit: <i>enter</i>, <i>tab</i>, <i>outside</i> (a click or focus change elsewhere, or a commit made in code) or, for a cancel, <i>escape</i>.</p>
            <p>
                <i>event.preventDefault()</i> in <i>(cellEditComplete)</i> keeps the cell open with what was typed. A <i>validate</i> function refuses a value before that point; see
                <a [routerLink]="'/datagrid/editing'" fragment="validation" class="doc-link">Validation</a>. Apply changes in <i>(cellEdit)</i>, which has every origin.
            </p>
            <p>In the demo, a price of zero is refused with <i>preventDefault()</i>. Type 0 and press Enter.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-cell-edit-complete-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="cell-details">Details</h3>
            <ul>
                <li>Typed text is read the way pasted text is; see <a [routerLink]="'/datagrid/editing'" fragment="paste" class="doc-link">Paste</a>.</li>
                <li><i>Space</i> toggles the active row while <i>selectionMode</i> is set.</li>
                <li>A press outside the editor commits before the click lands, so a Save button reads the value.</li>
                <li>In a sorted or filtered grid an edited row is placed again, unless <i>resortOnEdit</i> is off.</li>
            </ul>
            <h3 id="cell-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/editing'" fragment="apply" class="doc-link">Applying changes</a></li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="locked-cells" class="doc-link">Read-only cells</a></li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="row" class="doc-link">Row edit</a></li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="from-code" class="doc-link">Editing from code</a></li>
                <li><a [routerLink]="'/datagrid/selection'" fragment="cells" class="doc-link">Cell selection</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgEditingCellDoc {
    readonly code1: Code = {
        html: `<p-data-grid-thead-cell field="price" dataType="number" [editable]="true">
    <p-data-grid-thead-title>Price</p-data-grid-thead-title>
</p-data-grid-thead-cell>

@for (field of grid.renderedColumns(); track $index) {
<p-data-grid-cell [field]="field" />
}`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { applyCellChanges, type DataGridCellEditEvent, DataGridParts, editingPlugin } from '@openng/optimus-ui/datagrid';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { Select } from '@openng/optimus-ui/select';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-cell-editing-demo',
    imports: [DataGridParts, FormsModule, InputNumber, Select],
    standalone: true,
    template: \`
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
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class CellEditingDemo {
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
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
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
    template: \`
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
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class CellEditCompleteDemo {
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
            this.last.set(\`\${event.field} of \${product.name} unchanged.\`);

            return;
        }

        this.rows.update((rows) => rows.map((row) => (row.id === event.key ? saved : row)));
        this.last.set(\`\${event.field} of \${product.name}: \${String(event.value)} to \${String(event.newValue)}.\`);
    }
}`
    };
}
