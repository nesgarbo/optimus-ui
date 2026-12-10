import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgExamplesInventoryInventoryDemo } from '../../demos/examples-inventory-inventory-demo';

@Component({
    selector: 'dg-examples-inventory-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgExamplesInventoryInventoryDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-inventory-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="inventory-try-it">Try it</h3>
            <ol>
                <li>Double click a price, set it below the cost, and read the refusal.</li>
                <li>Press Undo, or Ctrl or Cmd with Z, to take the change back.</li>
                <li>Copy the sample block under the toolbar, focus a Quantity cell and press Ctrl or Cmd with V.</li>
                <li>Export the inventory as CSV or as a workbook.</li>
            </ol>
            <h3 id="inventory-how-it-is-built">How it is built</h3>
            <ul>
                <li>
                    <a [routerLink]="'/datagrid/editing'" fragment="cell" class="doc-link">Editing</a> with <a [routerLink]="'/datagrid/editing'" fragment="validation" class="doc-link">validation</a> and
                    <a [routerLink]="'/datagrid/editing'" fragment="editors" class="doc-link">custom editors</a>.
                </li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="undo-redo" class="doc-link">Undo and redo</a> for the history.</li>
                <li><a [routerLink]="'/datagrid/clipboard'" fragment="paste" class="doc-link">Paste</a> for the spreadsheet block.</li>
                <li><a [routerLink]="'/datagrid/pagination'" fragment="overview" class="doc-link">Pagination</a> and <a [routerLink]="'/datagrid/export'" fragment="overview" class="doc-link">export</a>.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExamplesInventoryDoc {
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { applyCellChanges, type DataGridCellEditCompleteEvent, type DataGridCellEditEvent, DataGridParts, DataGridSortIconsUI, DataGridUIModule, editingPlugin, exportPlugin, historyPlugin, paginationPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { Textarea } from '@openng/optimus-ui/textarea';
import { createProducts, type Product } from '../data/products';

const LOW_STOCK = 25;

@Component({
    selector: 'data-grid-inventory-demo',
    imports: [DataGridParts, DataGridUIModule, FormsModule, Checkbox, InputNumber, InputText, Select, Textarea, ButtonDirective, DataGridSortIconsUI],
    standalone: true,
    template: \`
        <p-data-grid-root
            #grid="pDataGrid"
            [data]="rows()"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="Inventory"
            editMode="cell"
            editTrigger="dblclick"
            [validate]="validate"
            [paginator]="true"
            [rows]="100"
            [rowsPerPageOptions]="[100, 250, 500]"
            [showGridlines]="true"
            selectionMode="multiple"
            selectionUnit="range"
            (cellEditComplete)="edited($event)"
            (cellEdit)="written($event)"
        >
            <p-data-grid-toolbar ariaLabel="Inventory tools">
                <p-data-grid-filter-input-ui [debounce]="200" [minLength]="2" />
                <button pButton type="button" severity="secondary" [outlined]="true" [attr.aria-disabled]="!grid.canUndo()" (click)="grid.canUndo() && grid.undo()"><i class="pi pi-undo" aria-hidden="true"></i> Undo</button>
                <button pButton type="button" severity="secondary" [outlined]="true" [attr.aria-disabled]="!grid.canRedo()" (click)="grid.canRedo() && grid.redo()"><i class="pi pi-refresh" aria-hidden="true"></i> Redo</button>
                <span class="log" role="status">{{ log() }}</span>
                <span class="p-data-grid-toolbar-spacer" data-demo-control></span>
                <p-data-grid-export-ui scope="view" fileName="inventory" [totals]="false" />
            </p-data-grid-toolbar>
            <div class="paste">
                <label for="inventory-sample">Sample block from a spreadsheet: quantity and cost</label>
                <textarea #sampleText pTextarea id="inventory-sample" readonly rows="3" cols="14" [value]="sample" (focus)="sampleText.select()"></textarea>
                <span class="log">Copy it, click a Quantity cell, then press Ctrl or Cmd and V.</span>
            </div>
            <p-data-grid-table-container [style.height]="'var(--demo-grid-height, 480px)'">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="sku" [width]="150" frozen="start">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>SKU</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [width]="200" [editable]="true">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="warehouse" [width]="180" [editable]="true">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Warehouse</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="quantity" dataType="number" [width]="160" align="end" [editable]="true">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Quantity</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="cost" dataType="number" [width]="130" align="end" [editable]="true" [valueFormatter]="money">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Cost</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [width]="130" align="end" [editable]="true" [valueFormatter]="money">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="status" [width]="138" [valueGetter]="stock">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Status</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="active" dataType="boolean" [width]="100" [editable]="true"><p-data-grid-thead-title>Active</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows()">
                            @for (field of grid.renderedColumns(); track $index) {
                                @switch (field) {
                                    @case ('name') {
                                        <p-data-grid-cell [field]="field">
                                            <p-data-grid-cell-editor field="name">
                                                <p-data-grid-cell-editor-content #nameEdit="pDataGridCellEditorContent">
                                                    <input pInputText class="editor" type="text" aria-label="Name" pSize="small" fluid [ngModel]="nameEdit.value()" (ngModelChange)="nameEdit.set($event)" />
                                                </p-data-grid-cell-editor-content>
                                            </p-data-grid-cell-editor>
                                        </p-data-grid-cell>
                                    }
                                    @case ('warehouse') {
                                        <p-data-grid-cell [field]="field">
                                            <p-data-grid-cell-editor field="warehouse">
                                                <p-data-grid-cell-editor-content #warehouseEdit="pDataGridCellEditorContent">
                                                    <p-select class="editor" [options]="warehouses" [ngModel]="warehouseEdit.value()" (ngModelChange)="warehouseEdit.set($event)" appendTo="body" size="small" fluid ariaLabel="Warehouse" />
                                                </p-data-grid-cell-editor-content>
                                            </p-data-grid-cell-editor>
                                        </p-data-grid-cell>
                                    }
                                    @case ('quantity') {
                                        <p-data-grid-cell [field]="field">
                                            <p-data-grid-cell-editor field="quantity">
                                                <p-data-grid-cell-editor-content #quantityEdit="pDataGridCellEditorContent">
                                                    <p-inputnumber class="editor" [ngModel]="quantityEdit.value()" (ngModelChange)="quantityEdit.set($event)" [useGrouping]="false" size="small" fluid ariaLabel="Quantity" />
                                                </p-data-grid-cell-editor-content>
                                            </p-data-grid-cell-editor>
                                        </p-data-grid-cell>
                                    }
                                    @case ('cost') {
                                        <p-data-grid-cell [field]="field">
                                            <p-data-grid-cell-editor field="cost">
                                                <p-data-grid-cell-editor-content #costEdit="pDataGridCellEditorContent">
                                                    <p-inputnumber class="editor" [ngModel]="costEdit.value()" (ngModelChange)="costEdit.set($event)" [minFractionDigits]="2" [maxFractionDigits]="2" size="small" fluid ariaLabel="Cost" />
                                                </p-data-grid-cell-editor-content>
                                            </p-data-grid-cell-editor>
                                        </p-data-grid-cell>
                                    }
                                    @case ('price') {
                                        <p-data-grid-cell [field]="field">
                                            <p-data-grid-cell-editor field="price">
                                                <p-data-grid-cell-editor-content #priceEdit="pDataGridCellEditorContent">
                                                    <p-inputnumber class="editor" [ngModel]="priceEdit.value()" (ngModelChange)="priceEdit.set($event)" [minFractionDigits]="2" [maxFractionDigits]="2" size="small" fluid ariaLabel="Price" />
                                                </p-data-grid-cell-editor-content>
                                            </p-data-grid-cell-editor>
                                        </p-data-grid-cell>
                                    }
                                    @case ('active') {
                                        <p-data-grid-cell [field]="field">
                                            <p-data-grid-cell-editor field="active">
                                                <p-data-grid-cell-editor-content #activeEdit="pDataGridCellEditorContent">
                                                    <p-checkbox [binary]="true" [ngModel]="activeEdit.value()" (ngModelChange)="activeEdit.set($event)" ariaLabel="Active" />
                                                </p-data-grid-cell-editor-content>
                                            </p-data-grid-cell-editor>
                                        </p-data-grid-cell>
                                    }
                                    @default {
                                        <p-data-grid-cell [field]="field" />
                                    }
                                }
                            }
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                    <p-data-grid-empty-tbody>
                        <ng-template pDataGridEmptyDef let-filtered="filtered">{{ filtered ? 'No products match the search and filters' : 'No products yet' }}</ng-template>
                    </p-data-grid-empty-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-status-bar-ui />
            <p-data-grid-paginator-ui />
        </p-data-grid-root>
    \`,
    styles: \`
        button[aria-disabled='true'] {
            opacity: 0.5;
            cursor: default;
        }
        .log {
            flex: 1 1 18rem;
            min-inline-size: 0;
            min-block-size: 2lh;
            color: var(--p-data-grid-muted-text-color);
        }

        .editor {
            line-height: normal;
        }

        .paste {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.5rem 1rem;
            padding: 0.5rem 0.75rem;
            border-bottom: 1px solid var(--p-data-grid-border-color);
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class InventoryDemo {
    readonly plugins = [editingPlugin(), historyPlugin(), paginationPlugin(), exportPlugin()];
    readonly rows = signal<Product[]>(createProducts(30_000));
    readonly log = signal('Double click a cell, or press Enter on it, to edit; the price may not fall below the cost.');
    readonly sample = '48\\t3.10\\n120\\t2.75\\n15\\t9.40';
    readonly warehouses = ['Rotterdam', 'Leipzig', 'Memphis', 'Reno'];
    readonly stock = (row: unknown) => {
        const { quantity } = row as Product;

        return quantity <= 0 ? 'Out of Stock' : quantity < LOW_STOCK ? 'Low Stock' : 'In Stock';
    };
    readonly money = (value: unknown) => (value == null ? '' : \`$\${(value as number).toFixed(2)}\`);
    readonly validate = (value: unknown, row: unknown, field: string): string | null => {
        const product = row as Product;

        if (field === 'quantity' && (value as number) < 0) return 'Quantity cannot be negative';

        if (field === 'price' && (value as number) < product.cost) return \`Price cannot be below the cost of $\${product.cost.toFixed(2)}\`;

        return null;
    };

    edited(event: DataGridCellEditCompleteEvent): void {
        this.log.set(\`\${event.field} of row \${event.rowIndex + 1} changed from \${String(event.value)} to \${String(event.newValue)}\`);
    }

    written(event: DataGridCellEditEvent): void {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));

        if (event.origin === 'paste') this.log.set(\`Pasted \${event.changes.length} \${event.changes.length === 1 ? 'cell' : 'cells'}; one undo takes them all back.\`);
    }
}`
    };
}
