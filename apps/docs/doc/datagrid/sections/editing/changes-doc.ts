import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesEditingUnsavedChangesDemo } from '../../demos/features-editing-unsaved-changes-demo';

@Component({
    selector: 'dg-editing-changes-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesEditingUnsavedChangesDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Users who edit many cells before they save want to see what changed, and the server should receive only that. <i>changesPlugin()</i> marks changed cells, lists them, and accepts them after a save or reverts them. It writes nothing to
                the data.
            </p>
            <h3 id="changes-track-and-save-changes">Track and save changes</h3>
            <p>Add the plugin to the root. The example also adds history, so Revert all is one undo step. <i>pendingChanges()</i> is a signal, so a button can disable itself while there is nothing to save.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Double click a cell to edit it, then press Save or Revert all.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-unsaved-changes-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="changes-what-the-plugin-adds">What the plugin adds</h3>
            <p>A changed cell and its row get <i>data-modified</i>, and the cell gets a corner mark. The plugin adds these to the root:</p>
            <ul>
                <li><i>pendingChanges</i> is a signal with the number of changed cells and rows.</li>
                <li><i>getChanges()</i> lists each changed cell with its key, field, original value and current value.</li>
                <li><i>revertChanges()</i> asks for the original values back, of every cell or of the named cells and rows. They arrive in <i>(cellEdit)</i> with the origin <i>revert</i>, and with history on they are one undo step.</li>
                <li><i>acceptChanges()</i> forgets changes without a write. Call it after a successful save.</li>
            </ul>
            <h3 id="changes-when-a-mark-goes-away">When a mark goes away</h3>
            <ul>
                <li>A cell that holds its original value again, by an edit, an undo, a revert or a reload, is unchanged.</li>
                <li>A change that has not been applied yet keeps its mark.</li>
                <li>A row that leaves the data takes its changes with it.</li>
            </ul>
            <h3 id="changes-styling">Styling</h3>
            <p>Change the mark with <i>--p-data-grid-modified-color</i> and <i>--p-data-grid-modified-size</i>. In forced colors it uses the system highlight color.</p>
            <h3 id="changes-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/editing'" fragment="apply" class="doc-link">Applying changes</a></li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="undo-redo" class="doc-link">Undo and redo</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgEditingChangesDoc {
    readonly code1: Code = {
        typescript: `interface Product {
    id: number;
    name: string;
    price: number;
}

@Component({
    imports: [DataGridParts],
    template: \`
        <button type="button" [disabled]="grid.pendingChanges().cells === 0" (click)="save(grid)">Save</button>
        <button type="button" [disabled]="grid.pendingChanges().cells === 0" (click)="grid.revertChanges()">Revert all</button>
        <p-data-grid-root #grid="pDataGrid" [data]="rows()" dataKey="id" [plugins]="plugins" editMode="cell" ariaLabel="Products" (cellEdit)="onCellEdit($event)">...</p-data-grid-root>
    \`
})
export class Products {
    readonly plugins = [editingPlugin(), changesPlugin(), historyPlugin()];
    readonly rows = signal<Product[]>([{ id: 1, name: 'Keyboard', price: 49 }]);

    onCellEdit(event: DataGridCellEditEvent) {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
    }

    async save(grid: DataGridRoot<Product>) {
        const changes = grid.getChanges();
        const keys = new Set(changes.map((change) => change.key));

        await fetch('/api/products', { method: 'PATCH', body: JSON.stringify(this.rows().filter((row) => keys.has(row.id))) });
        grid.acceptChanges(changes.map(({ key, field }) => ({ key, field })));
    }
}`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { applyCellChanges, changesPlugin, type DataGridCellEditEvent, DataGridParts, type DataGridRoot, editingPlugin, historyPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-unsaved-changes-demo',
    imports: [DataGridParts, ButtonDirective],
    standalone: true,
    template: \`
        <div class="flex items-center gap-3 mb-3">
            <button pButton severity="contrast" type="button" [disabled]="grid.pendingChanges().cells === 0 || saving()" (click)="save(grid)">{{ saving() ? 'Saving' : 'Save' }}</button>
            <button pButton type="button" severity="secondary" [outlined]="true" [disabled]="grid.pendingChanges().cells === 0 || saving()" (click)="grid.revertChanges()">Revert all</button>
            <button pButton type="button" severity="secondary" [outlined]="true" [disabled]="!grid.canUndo()" (click)="grid.undo()">Undo</button>
        </div>
        <p class="mb-3" aria-live="polite">
            @if (grid.pendingChanges().cells === 0) {
                {{ saved() ? 'All changes saved.' : '' }}
            } @else {
                {{ grid.pendingChanges().cells }} changed {{ grid.pendingChanges().cells === 1 ? 'cell' : 'cells' }} in {{ grid.pendingChanges().rows }} {{ grid.pendingChanges().rows === 1 ? 'row' : 'rows' }}.
            }
        </p>
        <p-data-grid-root
            #grid="pDataGrid"
            [data]="rows()"
            dataKey="id"
            [plugins]="plugins"
            editMode="cell"
            editTrigger="dblclick"
            ariaLabel="Products with unsaved changes"
            selectionMode="multiple"
            selectionUnit="range"
            (cellEdit)="onCellEdit($event)"
        >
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
                                <p-data-grid-cell-editor />
                            </p-data-grid-cell>
                            <p-data-grid-cell field="price">
                                <p-data-grid-cell-editor />
                            </p-data-grid-cell>
                            <p-data-grid-cell field="quantity">
                                <p-data-grid-cell-editor />
                            </p-data-grid-cell>
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class UnsavedChangesDemo {
    readonly plugins = [editingPlugin(), changesPlugin(), historyPlugin()];
    readonly rows = signal<Product[]>(createProducts(1000));
    readonly saving = signal(false);
    readonly saved = signal(false);

    onCellEdit(event: DataGridCellEditEvent) {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
        this.saved.set(false);
    }

    async save(grid: DataGridRoot<Product>) {
        const changes = grid.getChanges();
        const keys = new Set(changes.map((change) => change.key));

        this.saving.set(true);
        await this.send(this.rows().filter((row) => keys.has(row.id)));
        grid.acceptChanges(changes.map(({ key, field }) => ({ key, field })));
        this.saving.set(false);
        this.saved.set(true);
    }

    private send(rows: Product[]): Promise<number> {
        return new Promise((resolve) => setTimeout(() => resolve(rows.length), 600));
    }

    readonly columns = [
        { field: 'code', title: 'Code', width: 90, flex: undefined, dataType: undefined, editable: false },
        { field: 'name', title: 'Name', width: 150, flex: 2, dataType: undefined, editable: true },
        { field: 'price', title: 'Price', width: 110, flex: 1, dataType: 'number' as const, editable: true },
        { field: 'quantity', title: 'Quantity', width: 100, flex: undefined, dataType: 'number' as const, editable: true }
    ];
}`
    };
}
