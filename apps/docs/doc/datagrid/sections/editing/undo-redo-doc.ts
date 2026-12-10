import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesEditingUndoRedoDemo } from '../../demos/features-editing-undo-redo-demo';
import { DgFeaturesEditingSharedHistoryDemo } from '../../demos/features-editing-shared-history-demo';

@Component({
    selector: 'dg-editing-undo-redo-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesEditingUndoRedoDemo, DgFeaturesEditingSharedHistoryDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Undo and redo take back edits and replay them. Add the history plugin to one grid, or give a <i>DataGridHistory</i> to several grids that share it. Both report their steps through <i>(cellEdit)</i>, so apply them like any other
                change; see <a [routerLink]="'/datagrid/editing'" fragment="apply" class="doc-link">Applying changes</a>.
            </p>
            <h3 id="undo-redo-the-history-plugin">The history plugin</h3>
            <p>History is a plugin. Give it to the root in <i>plugins</i>, after <i>editingPlugin()</i>. Its options go in a pair, and a list that holds a pair needs its type written:</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Double click a few cells in the demo, then press <i>Ctrl</i> or <i>Cmd</i> with <i>Z</i> to undo and with <i>Shift</i> and <i>Z</i> (or <i>Ctrl</i> with <i>Y</i>) to redo, or use the buttons. Pasting a block is one step.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-undo-redo-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>With the plugin, <i>undo()</i>, <i>redo()</i>, <i>canUndo</i> and <i>canRedo</i> are on the root.</p>
            <p>
                The keys act on a cell; inside an open editor <i>Ctrl</i> or <i>Cmd</i> with <i>Z</i> belongs to the text field. Each action, such as a commit, a row save, a paste or a fill, is one step. Undo emits <i>(cellEdit)</i> with the old
                values and the origin <i>undo</i>, and redo with the new values and <i>redo</i>.
            </p>
            <h4>Limits and new data</h4>
            <p>
                <i>historyLimit</i> (100 by default) bounds the steps and <i>cellLimit</i> (1,000,000) the cells across all of them; the newest step stays. New data the grid follows keeps the history. Data it has to set anew clears it, unless that
                data holds the last changes the grid emitted, such as the same rows reloaded from a server.
            </p>
            <h4>A cell that changed after the edit</h4>
            <p>
                Undo writes back the value a cell held before the edit. If the cell has changed since (a live feed, another user or the application), the plugin leaves it as it is and undoes the other cells of the step. A step with no cell left to
                undo is dropped, and redo follows the same rule.
            </p>
            <p>
                The grid announces such a step itself, for example "Undid the last change. 1 cell was left as it is, it changed since" (<i>undoConflict</i>). <i>onConflict</i> receives the changes that were left alone and the direction,
                <i>'undo'</i> or <i>'redo'</i>, so the page can show it too. To write the old value over the newer one anyway, set <i>conflicts: 'overwrite'</i>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>In the demo above, edit a cell, press Change outside the grid, then press Undo. The status line names the cell that undo skipped.</p>
            <h3 id="undo-redo-one-history-for-several-grids">One history for several grids</h3>
            <p>
                Give a <i>DataGridHistory</i> to several roots as <i>[history]</i> when two grids are one screen, such as a source list and a target list. An edit in any of them is a step, and so is a change of the sort, the filters, the column
                layout or the grouping. A resize drag settles into one step.
            </p>
            <p>
                Undo and redo take back the last step, in whichever grid it happened: <i>history.undo()</i>, the root's <i>undo()</i>, or <i>Ctrl</i> or <i>Cmd</i> with <i>Z</i> in any of the grids. <i>history.state()</i> is a signal with the number
                of steps to undo and to redo. The grids need no <i>historyPlugin()</i> for it.
            </p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Edit a cell in either grid, sort one of them, then press Undo: the buttons count the steps of both grids together.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-shared-history-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="undo-redo-details">Details</h3>
            <ul>
                <li>
                    <i>historyPlugin()</i> also registers the commands <i>history.undo</i> and <i>history.redo</i>. Its options are <i>historyLimit</i>, <i>cellLimit</i>, <i>conflicts</i> and <i>onConflict</i>; see
                    <a [routerLink]="'/datagrid/reference'" fragment="plugins" class="doc-link">Plugins</a>.
                </li>
                <li>A live update right after an edit is a conflict on undo, as a later one is.</li>
            </ul>
            <h3 id="undo-redo-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/editing'" fragment="changes" class="doc-link">Unsaved changes</a></li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="paste" class="doc-link">Paste</a></li>
                <li><a [routerLink]="'/datagrid/keyboard'" fragment="keys" class="doc-link">Keys</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgEditingUndoRedoDoc {
    readonly code1: Code = {
        typescript: `@Component({
    imports: [DataGridParts],
    template: \`<p-data-grid-root [data]="rows()" dataKey="id" [plugins]="plugins" editMode="cell" ariaLabel="Products" (cellEdit)="onCellEdit($event)">...</p-data-grid-root>\`
})
export class Products {
    readonly plugins: DataGridPluginEntry[] = [editingPlugin(), [historyPlugin(), { historyLimit: 200 }]];
    readonly rows = signal([{ id: 1, name: 'Keyboard' }]);

    onCellEdit(event: DataGridCellEditEvent) {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
    }
}`
    };
    readonly code2: Code = {
        typescript: `@Component({
    imports: [DataGridParts],
    template: \`
        <p role="status">{{ status() }}</p>
        <p-data-grid-root [data]="rows()" dataKey="id" [plugins]="plugins" editMode="cell" ariaLabel="Products" (cellEdit)="onCellEdit($event)">...</p-data-grid-root>
    \`
})
export class Products {
    readonly status = signal('');
    readonly rows = signal([{ id: 1, name: 'Keyboard' }]);
    readonly plugins: DataGridPluginEntry[] = [
        editingPlugin(),
        [historyPlugin(), { conflicts: 'skip', onConflict: (changes: readonly DataGridCellChange[], direction: 'undo' | 'redo') => this.status.set(\`\${direction} skipped \${changes.length} cells that changed after the edit\`) }]
    ];

    onCellEdit(event: DataGridCellEditEvent) {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
    }
}`
    };
    readonly code3: Code = {
        typescript: `import { DataGridHistory } from '@primeui/angular-datagrid';

export const history = new DataGridHistory(200);`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { applyCellChanges, type DataGridCellChange, type DataGridCellEditEvent, DataGridParts, type DataGridPluginEntry, editingPlugin, historyPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts, type Product } from '../data/products';

type Editable = 'name' | 'price' | 'quantity';

@Component({
    selector: 'data-grid-undo-redo-demo',
    imports: [DataGridParts, ButtonDirective],
    standalone: true,
    template: \`
        <div class="flex items-center gap-3 mb-3">
            <button pButton type="button" severity="secondary" [outlined]="true" [disabled]="!grid.canUndo()" (click)="grid.undo()">Undo</button>
            <button pButton type="button" severity="secondary" [outlined]="true" [disabled]="!grid.canRedo()" (click)="grid.redo()">Redo</button>
            <button pButton type="button" severity="secondary" [outlined]="true" [disabled]="!last()" (click)="changeElsewhere()">Change outside the grid</button>
        </div>
        <p class="mb-3" role="status">{{ status() }}</p>
        <p-data-grid-root
            #grid="pDataGrid"
            [data]="rows()"
            dataKey="id"
            [plugins]="plugins"
            editMode="cell"
            editTrigger="dblclick"
            ariaLabel="Products with undo and redo"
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
export class UndoRedoDemo {
    readonly status = signal('');
    readonly last = signal<{ key: number; field: Editable } | null>(null);
    readonly rows = signal<Product[]>(createProducts(1000));
    readonly plugins: DataGridPluginEntry[] = [
        editingPlugin(),
        [historyPlugin(), { historyLimit: 200, conflicts: 'skip', onConflict: (changes: readonly DataGridCellChange[], direction: 'undo' | 'redo') => this.status.set(this.skipped(changes, direction)) }]
    ];

    onCellEdit(event: DataGridCellEditEvent) {
        const change = event.changes.at(-1);

        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));

        if (!change || event.origin === 'undo' || event.origin === 'redo') return;

        this.last.set({ key: change.key as number, field: change.field as Editable });
        this.status.set('');
    }

    changeElsewhere() {
        const last = this.last();

        if (!last) return;

        this.rows.update((rows) => rows.map((row) => (row.id === last.key ? { ...row, [last.field]: last.field === 'name' ? \`\${row.name} (changed)\` : row[last.field] + 1 } : row)));
        this.status.set(\`\${this.titleOf(last.field)} of \${this.codeOf(last.key)} changed outside the grid after the edit. Press Undo to see what the grid does.\`);
    }

    private skipped(changes: readonly DataGridCellChange[], direction: 'undo' | 'redo'): string {
        const step = direction === 'undo' ? 'Undo' : 'Redo';
        const [first] = changes;

        return changes.length === 1 ? \`\${step} skipped \${this.titleOf(first.field)} of \${this.codeOf(first.key as number)} because it changed after the edit.\` : \`\${step} skipped \${changes.length} cells because they changed after the edit.\`;
    }

    private titleOf(field: string): string {
        return this.columns.find((column) => column.field === field)?.title ?? field;
    }

    private codeOf(key: number): string {
        return this.rows().find((row) => row.id === key)?.code ?? String(key);
    }

    readonly columns = [
        { field: 'code', title: 'Code', width: 90, flex: undefined, dataType: undefined, editable: false },
        { field: 'name', title: 'Name', width: 150, flex: 2, dataType: undefined, editable: true },
        { field: 'price', title: 'Price', width: 110, flex: 1, dataType: 'number' as const, editable: true },
        { field: 'quantity', title: 'Quantity', width: 100, flex: undefined, dataType: 'number' as const, editable: true }
    ];
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { applyCellChanges, type DataGridCellEditEvent, DataGridHistory, DataGridParts, DataGridSortIconsUI, editingPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';

interface Line {
    id: number;
    item: string;
    quantity: number;
}

const ITEMS = ['Desk', 'Chair', 'Lamp', 'Monitor', 'Keyboard', 'Headset'];

@Component({
    selector: 'data-grid-shared-history-demo',
    imports: [DataGridSortIconsUI, DataGridParts, ButtonDirective],
    standalone: true,
    template: \`
        <div class="flex items-center gap-3 mb-3">
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="history.undo()" [disabled]="!history.state().undo">Undo ({{ history.state().undo }})</button>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="history.redo()" [disabled]="!history.state().redo">Redo ({{ history.state().redo }})</button>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            @for (side of sides; track side.label) {
                <p-data-grid-root [data]="side.rows()" dataKey="id" [plugins]="plugins" [ariaLabel]="side.label" editMode="cell" editTrigger="dblclick" [history]="history" (cellEdit)="apply(side.rows, $event)">
                    <p-data-grid-table-container [style.height.px]="240">
                        <p-data-grid-table>
                            <p-data-grid-thead>
                                <p-data-grid-thead-row>
                                    <p-data-grid-thead-cell field="item" [flex]="1" [minWidth]="90" [editable]="true">
                                        <p-data-grid-sort>
                                            <p-data-grid-thead-title>{{ side.label }}</p-data-grid-thead-title>
                                            <p-data-grid-sort-icons-ui />
                                        </p-data-grid-sort>
                                    </p-data-grid-thead-cell>
                                    <p-data-grid-thead-cell field="quantity" dataType="number" [width]="130" [editable]="true">
                                        <p-data-grid-sort>
                                            <p-data-grid-thead-title>Quantity</p-data-grid-thead-title>
                                            <p-data-grid-sort-icons-ui />
                                        </p-data-grid-sort>
                                    </p-data-grid-thead-cell>
                                </p-data-grid-thead-row>
                            </p-data-grid-thead>
                            <p-data-grid-tbody>
                                <p-data-grid-row *pDataGridRowDef>
                                    <p-data-grid-cell field="item">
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
            }
        </div>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SharedHistoryDemo {
    readonly plugins = [editingPlugin()];
    readonly history = new DataGridHistory();
    readonly sides = ['Order', 'Return'].map((label, side) => ({
        label,
        rows: signal<Line[]>(Array.from({ length: 6 }, (_, i) => ({ id: i + 1, item: ITEMS[(i + side * 2) % ITEMS.length], quantity: 1 + ((i * 3 + side) % 7) })))
    }));

    apply(rows: ReturnType<typeof signal<Line[]>>, event: DataGridCellEditEvent): void {
        rows.update((current) => applyCellChanges(current, event.changes, 'id'));
    }
}`
    };
}
