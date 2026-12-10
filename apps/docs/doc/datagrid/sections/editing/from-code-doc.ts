import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesEditingEditFromCodeDemo } from '../../demos/features-editing-edit-from-code-demo';

@Component({
    selector: 'dg-editing-from-code-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesEditingEditFromCodeDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Sometimes the page, not the user, decides when an edit starts or ends: a button that jumps to the first invalid cell, or a save that cancels what is open. The root has methods for this, and the events of
                <a [routerLink]="'/datagrid/editing'" fragment="cell" class="doc-link">Cell edit</a> fire with the <i>originalEvent</i> passed in.
            </p>
            <h3 id="from-code-start-commit-and-cancel">Start, commit and cancel</h3>
            <p>Press Edit the first price, then Commit 19.99, or Cancel the edit.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-edit-from-code-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Call them on a reference to the root (<i>#grid="pDataGrid"</i>). Each method covers both edit modes.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Method</th>
                            <th>What it does</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>startEdit</i></td>
                            <td><i>startEdit(key, field, &#123; mode?, text?, originalEvent? &#125;)</i> opens an editable cell, or its row with <i>mode: 'row'</i>. False while <i>editMode</i> is unset.</td>
                        </tr>
                        <tr>
                            <td><i>commitEdit</i></td>
                            <td><i>commitEdit(value?, key?, originalEvent?)</i> validates and emits the active edit, or the open row of <i>key</i>. False when a value is refused or the handler prevents it, and the edit stays open.</td>
                        </tr>
                        <tr>
                            <td><i>cancelEdit</i></td>
                            <td><i>cancelEdit(key?, originalEvent?)</i> closes the active edit, or the open row of <i>key</i>, without a change.</td>
                        </tr>
                        <tr>
                            <td><i>isRowEditing</i></td>
                            <td><i>isRowEditing(key)</i> tells whether the row has an open edit. It reads a signal, so a <i>computed</i> follows it.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                <i>commitEdit(value)</i> commits that value for the open cell instead of the draft. <i>grid.setCellValue(key, field, value)</i> writes a value without opening an editor and validates it as typed text. It returns <i>false</i> when the
                cell is not editable, the value is refused or the cell already holds it. An accepted change arrives in <i>(cellEdit)</i> with the origin <i>api</i> (<a [routerLink]="'/datagrid/editing'" fragment="apply" class="doc-link"
                    >Applying changes</a
                >). To focus a cell without editing it, use <a [routerLink]="'/datagrid/keyboard'" fragment="focus" class="doc-link"><i>focusCell</i></a
                >.
            </p>
            <h3 id="from-code-an-edit-that-outlives-its-row">An edit that outlives its row</h3>
            <p>A cell that is open keeps its text when its row scrolls out of view. If new data replaces the row of an open edit (a new object for its key, or an update in a transaction), <i>editOnDataChange</i> decides:</p>
            <ul>
                <li><i>keep</i> (the default) leaves the editor open with its text.</li>
                <li><i>commit</i> emits the text as a change against the new data.</li>
                <li><i>cancel</i> drops it.</li>
            </ul>
            <p>
                New data that replaces only other rows leaves the edit alone. A row that is gone from the new data ends the edit whatever the setting. The <a [routerLink]="'/datagrid/editing'" fragment="options" class="doc-link">options demo</a> has
                a button that replaces the data during an edit.
            </p>
        </app-docsectiontext>
    `
})
export class DgEditingFromCodeDoc {
    readonly code1: Code = {
        typescript: `const opened = grid.startEdit(rows()[0].id, 'price');
grid.commitEdit(19.99);`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { applyCellChanges, type DataGridCellEditEvent, DataGridParts, type DataGridRoot, editingPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-edit-from-code-demo',
    imports: [DataGridParts, ButtonDirective],
    standalone: true,
    template: \`
        <div class="bar">
            <button pButton type="button" severity="secondary" (click)="start(grid)"><i class="pi pi-pencil" aria-hidden="true"></i> Edit the first price</button>
            <button pButton type="button" severity="secondary" (click)="commit(grid)"><i class="pi pi-check" aria-hidden="true"></i> Commit 19.99</button>
            <button pButton type="button" severity="secondary" (click)="grid.cancelEdit()"><i class="pi pi-times" aria-hidden="true"></i> Cancel the edit</button>
        </div>
        <p class="status" role="status">{{ status() }}</p>
        <p-data-grid-root
            #grid="pDataGrid"
            [data]="rows()"
            dataKey="id"
            [plugins]="plugins"
            editMode="cell"
            ariaLabel="Products whose edits are started and ended from code"
            (cellEdit)="onCellEdit($event)"
            (cellEditInit)="status.set('Edit open on ' + $event.field + ' of product ' + $event.key + '.')"
            (cellEditCancel)="status.set('Edit cancelled, nothing was written.')"
            [rowHover]="true"
        >
            <p-data-grid-table-container [style.height.px]="280">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="code" [width]="140"><p-data-grid-thead-title>Code</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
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
        .bar {
            display: flex;
            flex-wrap: wrap;
            gap: 0.5rem;
        }
        .status {
            margin: 0.75rem 0;
            min-height: 1.5rem;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class EditFromCodeDemo {
    readonly plugins = [editingPlugin()];
    readonly rows = signal<Product[]>(createProducts(100));
    readonly status = signal('No edit is open.');

    start(grid: DataGridRoot<Product>): void {
        const opened = grid.startEdit(this.rows()[0].id, 'price');

        if (!opened) this.status.set('The edit did not open.');
    }

    commit(grid: DataGridRoot<Product>): void {
        if (!grid.commitEdit(19.99)) this.status.set('There is no open edit to commit.');
    }

    onCellEdit(event: DataGridCellEditEvent<Product>): void {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
        this.status.set(\`Committed: price of product \${event.changes[0].key} is now \${event.changes[0].value}.\`);
    }
}`
    };
}
