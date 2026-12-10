import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesEditingEditOptionsDemo } from '../../demos/features-editing-edit-options-demo';

@Component({
    selector: 'dg-editing-options-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesEditingEditOptionsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="options-inputs-on-the-root">Inputs on the root</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Input</th>
                            <th>Default</th>
                            <th>What it does</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>editMode</i></td>
                            <td>unset</td>
                            <td>
                                <i>cell</i> edits one cell at a time, <i>row</i> opens every editable cell of a row. Unset, nothing can be edited. It can change while the grid is in use. See
                                <a [routerLink]="'/datagrid/editing'" fragment="cell" class="doc-link">Cell edit</a> and <a [routerLink]="'/datagrid/editing'" fragment="row" class="doc-link">Row edit</a>.
                            </td>
                        </tr>
                        <tr>
                            <td><i>editTrigger</i></td>
                            <td><i>click</i></td>
                            <td>What opens a cell besides <i>Enter</i>, <i>F2</i> and typing: <i>click</i>, <i>dblclick</i> or <i>key</i>.</td>
                        </tr>
                        <tr>
                            <td><i>[(editingKeys)]</i></td>
                            <td>unset</td>
                            <td>The open rows in row mode, as <i>&#123; [key]: true &#125;</i>.</td>
                        </tr>
                        <tr>
                            <td><i>validate</i></td>
                            <td>unset</td>
                            <td><i>(value, row, field) =&gt; string | null</i> or a promise of it. See <a [routerLink]="'/datagrid/editing'" fragment="validation" class="doc-link">Validation</a>.</td>
                        </tr>
                        <tr>
                            <td><i>validateRow</i></td>
                            <td>unset</td>
                            <td><i>(draft, row) =&gt; Record&lt;string, string&gt; | null</i>. Checks a row session as a whole when it is saved. See <a [routerLink]="'/datagrid/editing'" fragment="validation" class="doc-link">Validation</a>.</td>
                        </tr>
                        <tr>
                            <td><i>cellEditable</i></td>
                            <td>unset</td>
                            <td><i>(row, field) =&gt; boolean</i>: <i>false</i> keeps a cell of an editable column read only. See <a [routerLink]="'/datagrid/editing'" fragment="locked-cells" class="doc-link">Read-only cells</a>.</td>
                        </tr>
                        <tr>
                            <td><i>resortOnEdit</i></td>
                            <td><i>true</i></td>
                            <td>An edited row in a sorted column moves to its new place when the edit commits. Off, it stays until the sort changes.</td>
                        </tr>
                        <tr>
                            <td><i>editOnDataChange</i></td>
                            <td><i>keep</i></td>
                            <td>What an open edit does when new data replaces its row: <i>keep</i>, <i>commit</i> or <i>cancel</i>. See <a [routerLink]="'/datagrid/editing'" fragment="from-code" class="doc-link">Editing from code</a>.</td>
                        </tr>
                        <tr>
                            <td><i>newRow</i></td>
                            <td>unset</td>
                            <td>Makes the rows that <i>insertRow</i> and <i>duplicateRows</i> add; needs <i>rowCommandsPlugin()</i>. See <a [routerLink]="'/datagrid/editing'" fragment="add-remove" class="doc-link">Add and remove rows</a>.</td>
                        </tr>
                        <tr>
                            <td><i>rowCommands</i></td>
                            <td><i>false</i></td>
                            <td>Turns on the <i>Insert</i> and <i>Delete</i> keys; needs <i>rowCommandsPlugin()</i>.</td>
                        </tr>
                        <tr>
                            <td><i>history</i></td>
                            <td>unset</td>
                            <td>A <i>DataGridHistory</i> shared by several grids. See <a [routerLink]="'/datagrid/editing'" fragment="undo-redo" class="doc-link">Undo and redo</a>.</td>
                        </tr>
                        <tr>
                            <td><i>prepareKeys</i></td>
                            <td><i>false</i></td>
                            <td>Builds the key index in idle time, for a grid with no editable column. See <a [routerLink]="'/datagrid/editing'" fragment="overview" class="doc-link">Large data</a>.</td>
                        </tr>
                        <tr>
                            <td><i>fillHandle</i></td>
                            <td><i>false</i></td>
                            <td>Shows the fill handle; needs <i>fillHandlePlugin()</i>. See <a [routerLink]="'/datagrid/clipboard'" fragment="fill-handle" class="doc-link">Fill handle</a>.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="options-inputs-on-the-header-cell">Inputs on the header cell</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Input</th>
                            <th>What it does</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>editable</i></td>
                            <td>The cells of the column can be edited, pasted into and filled.</td>
                        </tr>
                        <tr>
                            <td><i>dataType</i></td>
                            <td><i>number</i>, <i>date</i>, <i>boolean</i> and others: the typed text is parsed for that type, and refused when it does not parse.</td>
                        </tr>
                        <tr>
                            <td><i>valueParser</i></td>
                            <td>Turns typed or pasted text into the value. <i>undefined</i> means the text is not a value: a pasted cell is skipped, and typed text is refused with the <i>invalidValue</i> message.</td>
                        </tr>
                        <tr>
                            <td><i>valueGetter</i>, <i>valueFormatter</i></td>
                            <td>What the cell reads and shows. Edits write to the field, so a column with a <i>valueGetter</i> needs custom code to apply them.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="options-outputs">Outputs</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Output</th>
                            <th>Fires with</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>(cellEdit)</i></td>
                            <td><i>&#123; changes, origin &#125;</i> for every change, whatever its origin: <a [routerLink]="'/datagrid/editing'" fragment="apply" class="doc-link">Applying changes</a></td>
                        </tr>
                        <tr>
                            <td><i>(cellEditInit)</i></td>
                            <td>The start of a cell edit</td>
                        </tr>
                        <tr>
                            <td><i>(cellEditComplete)</i>, <i>(cellEditCancel)</i></td>
                            <td>The end of a cell edit: <a [routerLink]="'/datagrid/editing'" fragment="cell" class="doc-link">Cell edit</a></td>
                        </tr>
                        <tr>
                            <td><i>(rowEditInit)</i>, <i>(rowEditSave)</i>, <i>(rowEditCancel)</i></td>
                            <td>A row edit: <a [routerLink]="'/datagrid/editing'" fragment="row" class="doc-link">Row edit</a></td>
                        </tr>
                        <tr>
                            <td><i>(rowsAdd)</i>, <i>(rowsRemove)</i></td>
                            <td>Rows to add or remove: <a [routerLink]="'/datagrid/editing'" fragment="add-remove" class="doc-link">Add and remove rows</a></td>
                        </tr>
                        <tr>
                            <td><i>(cellsPaste)</i></td>
                            <td>The parsed clipboard text: <a [routerLink]="'/datagrid/editing'" fragment="paste" class="doc-link">Paste</a></td>
                        </tr>
                        <tr>
                            <td><i>(cellsRefused)</i></td>
                            <td>The cells a validator that answered late refused: <a [routerLink]="'/datagrid/editing'" fragment="validation" class="doc-link">Validation</a></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="options-plugins">Plugins</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Plugin</th>
                            <th>Adds</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>editingPlugin()</i></td>
                            <td>Editing itself.</td>
                        </tr>
                        <tr>
                            <td><i>historyPlugin()</i></td>
                            <td><i>undo()</i>, <i>redo()</i>, <i>canUndo</i>, <i>canRedo</i> and the keys.</td>
                        </tr>
                        <tr>
                            <td><i>changesPlugin()</i></td>
                            <td><i>pendingChanges</i>, <i>getChanges()</i>, <i>revertChanges()</i>, <i>acceptChanges()</i>.</td>
                        </tr>
                        <tr>
                            <td><i>fillHandlePlugin()</i></td>
                            <td>The fill handle and the fill keys, after <i>editingPlugin()</i>.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="options-everything-together">Everything together</h3>
            <p>Edit a price, or switch Edit to "a whole row at a time", to see the options and the row events in the log.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-edit-options-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class DgEditingOptionsDoc {
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { applyCellChanges, type DataGridCellEditEvent, type DataGridEditingKeys, type DataGridEditMode, type DataGridEditOnDataChange, DataGridParts, editingPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Select } from '@openng/optimus-ui/select';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-edit-options-demo',
    imports: [DataGridParts, FormsModule, Checkbox, Select, ButtonDirective],
    standalone: true,
    template: \`
        <div class="flex flex-wrap items-center gap-4 mb-3">
            <span class="flex flex-wrap items-center gap-2">
                <span id="edit-options-mode">Edit</span>
                <p-select [options]="modes" optionLabel="label" optionValue="value" [ngModel]="mode()" (ngModelChange)="mode.set($event)" ariaLabelledBy="edit-options-mode" />
            </span>
            <span class="flex flex-wrap items-center gap-2">
                <p-checkbox inputId="edit-options-stay" [binary]="true" [ngModel]="stay()" (ngModelChange)="stay.set($event)" />
                <label for="edit-options-stay">An edited row stays where it is in the sort</label>
            </span>
            <span class="flex flex-wrap items-center gap-2">
                <span id="edit-options-replace">When the data is replaced during an edit</span>
                <p-select [options]="replaceOptions" optionLabel="label" optionValue="value" [ngModel]="onReplace()" (ngModelChange)="onReplace.set($event)" ariaLabelledBy="edit-options-replace" />
            </span>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="replace()">Replace the data</button>
        </div>
        <p-data-grid-root
            [data]="rows()"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="Products sorted by price with edit options"
            [editMode]="mode()"
            [(editingKeys)]="editing"
            [resortOnEdit]="!stay()"
            [editOnDataChange]="onReplace()"
            [sort]="[{ field: 'price', order: 1 }]"
            (cellEditInit)="log('cell edit started on ' + $event.field + ' of row ' + ($event.rowIndex + 1))"
            (cellEditCancel)="log('cell edit of ' + $event.field + ' cancelled')"
            (rowEditInit)="log('row ' + $event.key + ' opened')"
            (rowEditSave)="log('row ' + $event.key + ' saved: ' + $event.changes?.length + ' cells')"
            (rowEditCancel)="log('row ' + $event.key + ' cancelled')"
            (cellEdit)="onCellEdit($event)"
        >
            <p-data-grid-table-container [style.height.px]="300">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="code" [width]="90">
                                <p-data-grid-thead-title>Code</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="150" [editable]="true">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="110" [editable]="true" [valueParser]="parsePrice">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="actions" [width]="190">
                                <p-data-grid-thead-title>Row</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="code" />
                            <p-data-grid-cell field="name"><p-data-grid-cell-editor /></p-data-grid-cell>
                            <p-data-grid-cell field="price"><p-data-grid-cell-editor /></p-data-grid-cell>
                            <p-data-grid-cell field="actions">
                                <p-data-grid-row-editor>
                                    <ng-template pDataGridRowEditorDef let-editing="editing" let-init="init" let-save="save" let-cancel="cancel">
                                        @if (editing) {
                                            <button pButton type="button" severity="secondary" [text]="true" size="small" tabindex="-1" (click)="save($event)">Keep</button>
                                            <button pButton type="button" severity="secondary" [text]="true" size="small" tabindex="-1" (click)="cancel($event)">Discard</button>
                                        } @else {
                                            <button pButton type="button" severity="secondary" [text]="true" size="small" tabindex="-1" (click)="init($event)">Change</button>
                                        }
                                    </ng-template>
                                </p-data-grid-row-editor>
                            </p-data-grid-cell>
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
        <p class="mt-3" role="status">{{ open() }} {{ open() === 1 ? 'row' : 'rows' }} open. {{ last() }}</p>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class EditOptionsDemo {
    readonly plugins = [editingPlugin()];
    readonly rows = signal<Product[]>(createProducts(1000));
    readonly mode = signal<DataGridEditMode>('cell');
    readonly stay = signal(false);
    readonly onReplace = signal<DataGridEditOnDataChange>('keep');
    readonly modes: { label: string; value: DataGridEditMode }[] = [
        { label: 'one cell at a time', value: 'cell' },
        { label: 'a whole row at a time', value: 'row' }
    ];
    readonly replaceOptions: { label: string; value: DataGridEditOnDataChange }[] = [
        { label: 'keep the editor open', value: 'keep' },
        { label: 'commit the draft', value: 'commit' },
        { label: 'drop the draft', value: 'cancel' }
    ];
    readonly editing = signal<DataGridEditingKeys>({});
    readonly last = signal('Edit a price to see where the row goes. A price typed as $12.5 or 12,5 is read as a number and stored to the cent.');
    readonly open = computed(() => Object.values(this.editing()).filter(Boolean).length);

    log(text: string): void {
        this.last.set(text);
    }

    readonly parsePrice = (text: string): number | undefined => {
        const number = Number(
            text
                .trim()
                .replace(/^[$€£]\\s*/, '')
                .replace(',', '.')
        );

        return text.trim() === '' || Number.isNaN(number) ? undefined : number;
    };

    onCellEdit(event: DataGridCellEditEvent): void {
        const changes = event.changes.map((change) => (change.field === 'price' && typeof change.value === 'number' ? { ...change, value: Math.round(change.value * 100) / 100 } : change));

        this.rows.update((rows) => applyCellChanges(rows, changes, 'id'));
    }

    replace(): void {
        this.rows.update((rows) => rows.map((row) => ({ ...row })));
    }
}`
    };
}
