import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesEditingBasicEditingDemo } from '../../demos/features-editing-basic-editing-demo';
import { DgFeaturesEditingReadyMadeEditingDemo } from '../../demos/features-editing-ready-made-editing-demo';

@Component({
    selector: 'dg-editing-overview-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesEditingBasicEditingDemo, DgFeaturesEditingReadyMadeEditingDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Enter saves and Escape cancels. Use editing for data entry and for fixing records in place.</p>
            <p>The grid does not change the rows. It checks what the user typed and emits <i>(cellEdit)</i> with the change, and the handler writes it to the data.</p>
            <h3 id="overview-from-parts">From parts</h3>
            <p>Click a Name or Price cell, type and press Enter. The line above the grid shows the change the handler received.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-basic-editing-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Three things make the grid editable:</p>
            <ol>
                <li><i>editingPlugin()</i> in the root's <i>plugins</i>.</li>
                <li><i>editMode="cell"</i> on the root.</li>
                <li><i>[editable]="true"</i> on the header cell of each column that may change.</li>
            </ol>
            <p>Then apply the changes in <i>(cellEdit)</i>:</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>applyCellChanges</i> returns a new array. Without it the cell shows its old value again, because the grid shows what <i>data</i> holds.</p>
            <p>The built-in editor is a text field, or a checkbox for a boolean column. A <i>dataType</i> of <i>number</i> or <i>date</i> refuses text that does not parse, with a message from <i>localeText</i>.</p>
            <h3 id="overview-ready-made-grid">Ready-made grid</h3>
            <p>Click a Name or Price cell and type.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-ready-made-editing-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                <i>editable</i> opens an editor for the column's type in every cell, and <i>[(data)]</i> receives the edited rows. <i>p-data-grid-ui</i> is one of the UI parts copied into the project; see
                <a [routerLink]="'/datagrid'" fragment="data-grid-ui" class="doc-link">Copy the parts</a>.
            </p>
            <h3 id="overview-what-users-get-without-more-code">What users get without more code</h3>
            <ul>
                <li>A click, <i>Enter</i>, <i>F2</i> or a printable key opens a cell. <i>Enter</i> saves and moves down, <i>Tab</i> saves and moves right, <i>Escape</i> cancels.</li>
                <li>Screen readers hear each edit and each refused value. See <a [routerLink]="'/datagrid/editing'" fragment="accessibility" class="doc-link">Editing accessibility</a>.</li>
            </ul>
            <p>Undo and redo, unsaved-change marks, row commands and the fill handle each come from a plugin. See <a [routerLink]="'/datagrid/editing'" fragment="options" class="doc-link">Options and events</a>.</p>
            <h3 id="overview-large-data">Large data</h3>
            <p>
                The grid prepares for the first edit in idle time after <i>data</i> is set, so a very large grid does not stall. For a grid with no editable column, set <i>prepareKeys</i> on the root to do the same.
                <i>engine.warmKeys(count)</i> prepares <i>count</i> more rows per call and returns true when it is done.
            </p>
            <h3 id="overview-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/editing'" fragment="cell" class="doc-link">Cell edit</a></li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="apply" class="doc-link">Applying changes</a></li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="row" class="doc-link">Row edit</a></li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="validation" class="doc-link">Validation</a></li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="locked-cells" class="doc-link">Read-only cells</a></li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="editors" class="doc-link">Custom editors</a></li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="editor-components" class="doc-link">Editor components</a></li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="add-remove" class="doc-link">Add and remove rows</a></li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="undo-redo" class="doc-link">Undo and redo</a></li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="changes" class="doc-link">Unsaved changes</a></li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="paste" class="doc-link">Paste</a></li>
                <li><a [routerLink]="'/datagrid/clipboard'" fragment="overview" class="doc-link">Clipboard</a></li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="from-code" class="doc-link">Editing from code</a></li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="options" class="doc-link">Options and events</a></li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="accessibility" class="doc-link">Editing accessibility</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgEditingOverviewDoc {
    readonly code1: Code = {
        typescript: `import { Component, signal } from '@angular/core';
import { applyCellChanges, DataGridParts, type DataGridCellEditEvent, editingPlugin } from '@primeui/angular-datagrid';

@Component({
    imports: [DataGridParts],
    template: \`
        <p-data-grid-root [data]="rows()" dataKey="id" [plugins]="plugins" editMode="cell" ariaLabel="Products" (cellEdit)="onCellEdit($event)">
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="1" [editable]="true"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [editable]="true"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows()">
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`
})
export class Products {
    readonly plugins = [editingPlugin()];
    readonly rows = signal([{ id: 1, name: 'Keyboard', price: 49 }]);

    onCellEdit(event: DataGridCellEditEvent) {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
    }
}`
    };
    readonly code2: Code = { html: `<p-data-grid-ui [data]="rows" dataKey="id" [columns]="columns" ariaLabel="Products" editable />` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { applyCellChanges, type DataGridCellEditEvent, DataGridParts, editingPlugin } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-basic-editing-demo',
    imports: [DataGridParts],
    standalone: true,
    template: \`
        <p class="status" role="status">{{ status() }}</p>
        <p-data-grid-root [data]="rows()" dataKey="id" [plugins]="plugins" editMode="cell" ariaLabel="Products with editable names and prices" (cellEdit)="onCellEdit($event)" [rowHover]="true">
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="code" [width]="140"><p-data-grid-thead-title>Code</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200" [editable]="true"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="120" [editable]="true"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows()">
                            <p-data-grid-cell field="code" />
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    styles: \`
        .status {
            margin: 0 0 0.75rem;
            min-height: 1.5rem;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class BasicEditingDemo {
    readonly plugins = [editingPlugin()];
    readonly rows = signal<Product[]>(createProducts(200));
    readonly status = signal('Click a Name or Price cell and type. Enter saves, Escape cancels.');

    onCellEdit(event: DataGridCellEditEvent<Product>): void {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));

        const [change] = event.changes;

        this.status.set(\`Changed \${change.field} of product \${change.key} from \${change.oldValue} to \${change.value}.\`);
    }
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridUI, type DataGridUIColumn } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-ready-made-editing-demo',
    imports: [DataGridUI],
    standalone: true,
    template: \`<p-data-grid-ui [(data)]="rows" dataKey="id" [columns]="columns" ariaLabel="Products with editable cells" editable />\`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ReadyMadeEditingDemo {
    rows: readonly Product[] = createProducts(200);
    readonly columns: DataGridUIColumn<Product>[] = [
        'name',
        'category',
        { field: 'price', dataType: 'number', align: 'end', format: { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } },
        { field: 'quantity', dataType: 'number', align: 'end' }
    ];
}`
    };
}
