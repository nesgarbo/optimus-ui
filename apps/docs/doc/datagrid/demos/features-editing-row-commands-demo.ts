import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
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
    template: `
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
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesEditingRowCommandsDemo {
    readonly plugins = [editingPlugin(), rowCommandsPlugin()];
    readonly rows = signal<Contact[]>(PEOPLE.map(([name, email, city], i) => ({ id: i + 1, name, email, city })));
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly trash = signal<Contact[][]>([]);
    readonly status = signal('');
    private nextId = 1000;

    readonly newRow = (source: Contact | null): Contact => (source ? { ...source, id: this.nextId++, name: `${source.name} (copy)` } : { id: this.nextId++, name: 'New contact', email: '', city: '' });

    onAdd(event: DataGridRowsAddEvent<Contact>): void {
        this.rows.set(event.value);
        this.status.set(event.origin === 'insert' ? 'Added a row.' : `Copied ${event.rows.length} ${event.rows.length === 1 ? 'row' : 'rows'}.`);
    }

    onRemove(event: DataGridRowsRemoveEvent<Contact>): void {
        this.rows.set(event.value);
        this.trash.update((trash) => [...trash, event.rows]);
        this.selection.set(EMPTY_SELECTION);
        this.status.set(`Deleted ${event.rows.length} ${event.rows.length === 1 ? 'row' : 'rows'}. Undo delete puts them back.`);
    }

    restore(): void {
        const last = this.trash().at(-1);

        if (!last) return;

        this.trash.update((trash) => trash.slice(0, -1));
        this.rows.update((rows) => [...rows, ...last].sort((a, b) => a.id - b.id));
        this.status.set(`Restored ${last.length} ${last.length === 1 ? 'row' : 'rows'}.`);
    }

    onCellEdit(event: DataGridCellEditEvent): void {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
    }
}
