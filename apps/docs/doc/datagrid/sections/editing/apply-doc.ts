import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesEditingChangeOriginsDemo } from '../../demos/features-editing-change-origins-demo';

@Component({
    selector: 'dg-editing-apply-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesEditingChangeOriginsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The grid does not change the rows passed to it. Typing, row save, paste, fill, undo and revert all end in the same output, <i>(cellEdit)</i>, with a list of changes.</p>
            <h3 id="apply-applying-a-change">Applying a change</h3>
            <p>
                <i>(cellEdit)</i> carries the cells to change, each with its key, field, old value and new value, and the origin of the change. <i>applyCellChanges(rows, changes, dataKey)</i> applies them and returns a new array in which only the
                changed rows are new objects. Set that array as the data; without new data the cell shows its old value again.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The event takes the row type of <i>[data]</i>, so <i>$event</i> is a <i>DataGridCellEditEvent&lt;Product&gt;</i> in the template. Each change names one field of <i>Product</i>: after <i>change.field === 'price'</i> the <i>value</i> is
                a <i>number | null</i>. The value is what the grid parsed from the typed text, and <i>null</i> for a cell left empty. A custom editor writes the value it gives.
            </p>
            <p>A column with a <i>valueGetter</i> shows a value the row does not hold under its field; give it a <i>valueSetter</i> or apply its changes in code.</p>
            <h3 id="apply-computed-columns-and-valuesetter">Computed columns and valueSetter</h3>
            <p>
                A column that computes its value with <i>valueGetter</i>, or keeps it in a nested field, says how to write a value back with <i>valueSetter(row, value)</i>. It returns the new row, or changes its copy of the row and returns nothing.
                <i>applyCellChanges</i> calls the setter of a changed column, so a user's action is still one change and one undo step.
            </p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Pass the <i>changes</i> of the event to <i>applyCellChanges</i> as they are: the list carries the setters, and a copy of it (a <i>filter</i> or a spread) does not. <i>newRowData</i> of <i>(cellEditComplete)</i> and <i>newData</i> of a
                row save go through the setter too. Return a new row for a nested field.
            </p>
            <h3 id="apply-the-origin-of-a-change">The origin of a change</h3>
            <p><i>event.origin</i> says where the change came from, so a handler can treat a typed change differently from an undo.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Origin</th>
                            <th>Comes from</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>edit</i></td>
                            <td>Typing in a cell or saving a row</td>
                        </tr>
                        <tr>
                            <td><i>paste</i></td>
                            <td>A paste, see <a [routerLink]="'/datagrid/editing'" fragment="paste" class="doc-link">Paste</a></td>
                        </tr>
                        <tr>
                            <td><i>fill</i></td>
                            <td>The fill handle or Ctrl or Cmd with D or R</td>
                        </tr>
                        <tr>
                            <td><i>replace</i></td>
                            <td>Find and replace</td>
                        </tr>
                        <tr>
                            <td><i>undo</i>, <i>redo</i></td>
                            <td>History, see <a [routerLink]="'/datagrid/editing'" fragment="undo-redo" class="doc-link">Undo and redo</a></td>
                        </tr>
                        <tr>
                            <td><i>revert</i></td>
                            <td><i>revertChanges()</i>, which puts original values back</td>
                        </tr>
                        <tr>
                            <td><i>api</i></td>
                            <td>A value set from code with <i>grid.setCellValue(key, field, value)</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>Edit a cell in the demo, then press Raise first price 10% (the <i>api</i> origin), Undo and Revert all. The list under the grid shows the origin of each change.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-change-origins-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="apply-columnar-data-and-server-rows">Columnar data and server rows</h3>
            <p>
                To apply changes to a <i>ColumnarSource</i>, call <i>applyColumnChanges(source, event.changes, (key) =&gt; grid.engine.rowOfKey(key))</i>. It copies the vector of each changed field with the new values and hands it to the source's
                <i>update</i>. Add <i>liveDataPlugin()</i> so the grid places the rows that changed; without it the sort and the filters read that field again.
            </p>
            <p>For a server data source, put the saved row in place of the loaded one with <i>applyTransaction(&#123; update: [row] &#125;)</i> on the root.</p>
            <h3 id="apply-how-the-grid-follows-new-data">How the grid follows new data</h3>
            <p>Set a new array after an edit and the grid updates only what changed. A sort or filter on another column keeps its result, and an edited row in a sorted column is placed without sorting everything again.</p>
            <p>
                <i>[resortOnEdit]="false"</i> keeps the row where it is until the sort itself changes. An array the grid cannot follow (rows in another order, rows put between others, other keys) is set anew, like a first data set. Several changed
                rows at once, and changes the grid did not report, need <i>liveDataPlugin()</i>; without it a sorted column is sorted again when more than one cell changed.
            </p>
            <h3 id="apply-mutating-data-in-place">Mutating data in place</h3>
            <p>
                Prefer a new array and new row objects. The grid cannot see a row pushed into the same array, or a field set on the same object. Where code outside the application mutates the data, call <i>refresh()</i> on the root after the change.
                It reads every row again.
            </p>
            <h3 id="apply-details">Details</h3>
            <ul>
                <li>A dot path field copies the objects on its path and shares the rest.</li>
                <li>On a large array, give <i>applyCellChanges</i> the grid's key lookup as a fourth argument, <i>(key) =&gt; grid.engine.rowOfKey(key)</i>.</li>
            </ul>
            <h3 id="apply-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/editing'" fragment="cell" class="doc-link">Cell edit</a></li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="validation" class="doc-link">Validation</a></li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="changes" class="doc-link">Unsaved changes</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgEditingApplyDoc {
    readonly code1: Code = {
        typescript: `export class ProductGrid {
    readonly rows = signal<Product[]>(products);
    readonly plugins = [editingPlugin()];

    onCellEdit(event: DataGridCellEditEvent<Product>): void {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
    }
}`
    };
    readonly code2: Code = { html: `<p-data-grid-root [data]="rows()" dataKey="id" [plugins]="plugins" editMode="cell" (cellEdit)="onCellEdit($event)">...</p-data-grid-root>` };
    readonly code3: Code = { html: `<p-data-grid-thead-cell field="fullName" [editable]="true" [valueGetter]="fullName" [valueSetter]="setFullName" />` };
    readonly code4: Code = {
        typescript: `readonly fullName = (row: Person) => \`\${row.first} \${row.last}\`;

readonly setFullName = (row: Person, value: unknown) => {
    const [first, ...rest] = String(value).split(' ');

    return { ...row, first, last: rest.join(' ') };
};`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { applyCellChanges, changesPlugin, type DataGridCellEditEvent, DataGridParts, type DataGridRoot, editingPlugin, historyPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts, type Product } from '../data/products';

interface LogEntry {
    id: number;
    origin: string;
    text: string;
}

@Component({
    selector: 'data-grid-change-origins-demo',
    imports: [DataGridParts, ButtonDirective],
    standalone: true,
    template: \`
        <div class="flex items-center gap-3 mb-3">
            <button pButton type="button" severity="secondary" (click)="raise(grid)">Raise first price 10%</button>
            <button pButton type="button" severity="secondary" [disabled]="!grid.canUndo()" (click)="grid.undo()">Undo</button>
            <button pButton type="button" severity="secondary" [disabled]="grid.pendingChanges().cells === 0" (click)="grid.revertChanges()">Revert all</button>
        </div>
        <p-data-grid-root #grid="pDataGrid" [data]="rows()" dataKey="id" [plugins]="plugins" editMode="cell" ariaLabel="Products whose changes are logged with their origin" (cellEdit)="onCellEdit($event)">
            <p-data-grid-table-container [style.height.px]="240">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="code" [width]="140">
                                <p-data-grid-thead-title>Code</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200" [editable]="true">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="120" [editable]="true">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="gross" dataType="number" [flex]="1" [minWidth]="180" [editable]="true" [valueGetter]="gross" [valueSetter]="setGross">
                                <p-data-grid-thead-title>Price with 20% tax</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="code" />
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="price" />
                            <p-data-grid-cell field="gross" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
        <ol class="mt-3" aria-label="Changes the grid emitted, newest first">
            @for (entry of log(); track entry.id) {
                <li>{{ entry.origin }}: {{ entry.text }}</li>
            } @empty {
                <li>Edit a cell, or use the buttons. Every change appears here with its origin.</li>
            }
        </ol>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ChangeOriginsDemo {
    readonly plugins = [editingPlugin(), changesPlugin(), historyPlugin()];
    readonly rows = signal<Product[]>(createProducts(200));
    readonly log = signal<LogEntry[]>([]);
    readonly gross = (row: Product) => Math.round(row.price * 120) / 100;
    readonly setGross = (row: Product, value: unknown): void => {
        row.price = Math.round((Number(value) / 1.2) * 100) / 100;
    };
    private next = 1;

    onCellEdit(event: DataGridCellEditEvent<Product>): void {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));

        const entries = event.changes.map((change) => ({ id: this.next++, origin: event.origin, text: \`\${change.field} of product \${change.key}: \${change.oldValue} to \${change.value}\` }));

        this.log.update((log) => [...entries.reverse(), ...log].slice(0, 5));
    }

    raise(grid: DataGridRoot<Product>): void {
        const first = this.rows()[0];

        grid.setCellValue(first.id, 'price', Math.round(first.price * 110) / 100);
    }
}`
    };
}
