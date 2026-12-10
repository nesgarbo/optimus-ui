import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesEditingRowCommandsDemo } from '../../demos/features-editing-row-commands-demo';

@Component({
    selector: 'dg-editing-add-remove-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesEditingRowCommandsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Add, duplicate and remove rows, for lists a user maintains: contacts, line items, a checklist. The grid does not write the data. <i>insertRow</i>, <i>duplicateRows</i> and <i>removeRows</i> ask for a change, and the grid emits
                <i>(rowsAdd)</i> or <i>(rowsRemove)</i> with the new array in <i>event.value</i>.
            </p>
            <h3 id="add-remove-add-remove-and-undo-rows">Add, remove and undo rows</h3>
            <p>Select a row, then use the buttons above the grid. Press <i>Insert</i> on a cell to add a row below it, or <i>Delete</i> to remove the selected rows. Press Undo delete to put a row back.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-row-commands-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>rowCommandsPlugin()</i> brings the commands; without it in <i>plugins</i> they do nothing and the console names the plugin. Two inputs make them work:</p>
            <ul>
                <li><i>newRow</i> makes the row. It is called with <i>null</i> for a new row and with the source row for a copy, and it gives each row its own key.</li>
                <li><i>rowCommands</i> turns on the keys. It is off by default.</li>
            </ul>
            <h3 id="add-remove-the-methods">The methods</h3>
            <p>All three are on the root and take the key of the target row, or none: then they use the selected rows, or else the active row.</p>
            <ul>
                <li><i>insertRow(position, key, originalEvent?, &#123; edit: true &#125;)</i> adds a row before or after the row of <i>key</i>. With <i>edit</i>, the new row opens for typing.</li>
                <li><i>duplicateRows(keys)</i> adds a copy of each row of <i>keys</i>, after the last of them.</li>
                <li><i>removeRows(keys)</i> removes the rows of <i>keys</i>. The event carries the removed rows, so they can be kept and put back, as the demo does.</li>
            </ul>
            <p>
                <i>(rowsAdd)</i> carries <i>origin</i> (<i>insert</i> or <i>duplicate</i>), the new <i>rows</i>, the <i>index</i> where they go and <i>value</i>, which is <i>data</i> with them added. <i>(rowsRemove)</i> carries <i>keys</i>,
                <i>rows</i> and <i>value</i>, which is <i>data</i> without them. Both carry the <i>originalEvent</i> of a key or click.
            </p>
            <h3 id="add-remove-details">Details</h3>
            <ul>
                <li>While cells are selected (<i>selectionUnit</i> is <i>cell</i> or <i>range</i>), <i>Delete</i> clears the editable cells instead of removing rows.</li>
                <li>Selected rows that a filter or a closed group hides are left alone.</li>
                <li><i>data</i> must be an array, not a columnar source.</li>
                <li>The commands emit <i>(rowsAdd)</i> and <i>(rowsRemove)</i>, not <i>(cellEdit)</i>, so undo and redo skip them.</li>
            </ul>
            <h3 id="add-remove-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/editing'" fragment="undo-redo" class="doc-link">Undo and redo</a></li>
                <li><a [routerLink]="'/datagrid/keyboard'" fragment="keys" class="doc-link">Keys</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgEditingAddRemoveDoc {
    readonly code1: Code = { html: `<p-data-grid-root [data]="rows()" dataKey="id" [plugins]="plugins" [newRow]="newRow" [rowCommands]="true" (rowsAdd)="rows.set($event.value)" (rowsRemove)="rows.set($event.value)"></p-data-grid-root>` };
    readonly code2: Code = {
        typescript: `import { rowCommandsPlugin } from '@primeui/angular-datagrid';

interface Contact {
    id: number;
    name: string;
    email: string;
    city: string;
}

export class Contacts {
    plugins = [rowCommandsPlugin()];
    nextId = 1000;
    newRow = (source: Contact | null): Contact => (source ? { ...source, id: this.nextId++ } : { id: this.nextId++, name: 'New contact', email: '', city: '' });
}`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { applyCellChanges, type DataGridCellEditEvent, DataGridParts, type DataGridRowsAddEvent, type DataGridRowsRemoveEvent, type DataGridSelection, editingPlugin, EMPTY_SELECTION, rowCommandsPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';

interface Contact {
    id: number;
    name: string;
    email: string;
    city: string;
}

const PEOPLE: ReadonlyArray<readonly [string, string, string]> = [
    ['Amara Okafor', 'amara.okafor@example.com', 'Lagos'],
    ['Lukas Brenner', 'lukas.brenner@example.com', 'Munich'],
    ['Sofia Marquez', 'sofia.marquez@example.com', 'Valencia'],
    ['Kenji Watanabe', 'kenji.watanabe@example.com', 'Osaka'],
    ['Nadia Petrova', 'nadia.petrova@example.com', 'Sofia'],
    ['Tomás Ribeiro', 'tomas.ribeiro@example.com', 'Porto'],
    ['Hannah Lindqvist', 'hannah.lindqvist@example.com', 'Gothenburg'],
    ['Omar Haddad', 'omar.haddad@example.com', 'Amman'],
    ['Chloé Laurent', 'chloe.laurent@example.com', 'Lyon'],
    ['Mateo Rossi', 'mateo.rossi@example.com', 'Turin'],
    ['Priya Raman', 'priya.raman@example.com', 'Chennai'],
    ['Jonas Weber', 'jonas.weber@example.com', 'Hamburg'],
    ['Elif Yıldız', 'elif.yildiz@example.com', 'Izmir'],
    ['Daniel Kowalski', 'daniel.kowalski@example.com', 'Kraków'],
    ['Grace Mwangi', 'grace.mwangi@example.com', 'Nairobi'],
    ['Ruairí Byrne', 'ruairi.byrne@example.com', 'Dublin'],
    ['Ingrid Solberg', 'ingrid.solberg@example.com', 'Bergen'],
    ['Hiroshi Tanaka', 'hiroshi.tanaka@example.com', 'Sapporo'],
    ['Camille Dubois', 'camille.dubois@example.com', 'Bordeaux'],
    ['Felix Hoffmann', 'felix.hoffmann@example.com', 'Leipzig'],
    ['Aisha Rahman', 'aisha.rahman@example.com', 'Dhaka'],
    ['Pedro Alves', 'pedro.alves@example.com', 'Lisbon'],
    ['Zara Ahmed', 'zara.ahmed@example.com', 'Manchester'],
    ['Viktor Novak', 'viktor.novak@example.com', 'Ljubljana']
];

@Component({
    selector: 'data-grid-row-commands-demo',
    imports: [DataGridParts, ButtonDirective],
    standalone: true,
    template: \`
        <div class="flex items-center gap-3 mb-3" role="toolbar" aria-label="Rows">
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="grid.insertRow('before', undefined, $event)">Insert above</button>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="grid.insertRow('after', undefined, $event)">Insert below</button>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="grid.duplicateRows(undefined, $event)">Duplicate</button>
            <button pButton type="button" severity="danger" [outlined]="true" (click)="grid.removeRows(undefined, $event)">Delete</button>
            <button pButton type="button" severity="secondary" [outlined]="true" [disabled]="!trash().length" (click)="restore()">Undo delete</button>
        </div>
        <p class="mb-3" aria-live="polite">{{ status() }}</p>
        <p-data-grid-root
            #grid="pDataGrid"
            [data]="rows()"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="Contacts with row commands"
            selectionMode="multiple"
            editMode="cell"
            editTrigger="dblclick"
            [rowCommands]="true"
            [newRow]="newRow"
            [(selection)]="selection"
            (rowsAdd)="onAdd($event)"
            (rowsRemove)="onRemove($event)"
            (cellEdit)="onCellEdit($event)"
        >
            <p-data-grid-table-container [style.height.px]="340">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="1" [minWidth]="150" [editable]="true">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="email" [flex]="1" [minWidth]="210" [editable]="true">
                                <p-data-grid-thead-title>Email</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="city" [width]="130" [editable]="true">
                                <p-data-grid-thead-title>City</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="name">
                                <p-data-grid-cell-editor />
                            </p-data-grid-cell>
                            <p-data-grid-cell field="email">
                                <p-data-grid-cell-editor />
                            </p-data-grid-cell>
                            <p-data-grid-cell field="city">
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
export class RowCommandsDemo {
    readonly plugins = [editingPlugin(), rowCommandsPlugin()];
    readonly rows = signal<Contact[]>(PEOPLE.map(([name, email, city], i) => ({ id: i + 1, name, email, city })));
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly trash = signal<Contact[][]>([]);
    readonly status = signal('');
    private nextId = 1000;

    readonly newRow = (source: Contact | null): Contact => (source ? { ...source, id: this.nextId++, name: \`\${source.name} (copy)\` } : { id: this.nextId++, name: 'New contact', email: '', city: '' });

    onAdd(event: DataGridRowsAddEvent<Contact>): void {
        this.rows.set(event.value);
        this.status.set(event.origin === 'insert' ? 'Added a row.' : \`Copied \${event.rows.length} \${event.rows.length === 1 ? 'row' : 'rows'}.\`);
    }

    onRemove(event: DataGridRowsRemoveEvent<Contact>): void {
        this.rows.set(event.value);
        this.trash.update((trash) => [...trash, event.rows]);
        this.selection.set(EMPTY_SELECTION);
        this.status.set(\`Deleted \${event.rows.length} \${event.rows.length === 1 ? 'row' : 'rows'}. Undo delete puts them back.\`);
    }

    restore(): void {
        const last = this.trash().at(-1);

        if (!last) return;

        this.trash.update((trash) => trash.slice(0, -1));
        this.rows.update((rows) => [...rows, ...last].sort((a, b) => a.id - b.id));
        this.status.set(\`Restored \${last.length} \${last.length === 1 ? 'row' : 'rows'}.\`);
    }

    onCellEdit(event: DataGridCellEditEvent): void {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
    }
}`
    };
}
