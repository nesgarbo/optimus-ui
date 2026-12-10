import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts, DataGridRowToggleIconsUI, type DataGridSelection, DataGridSelectionCheckboxUI, EMPTY_SELECTION, paginationPlugin, treePlugin } from '@openng/optimus-ui/datagrid';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Paginator } from '@openng/optimus-ui/paginator';

interface Node {
    id: number;
    parent: number | null;
    name: string;
    kind: 'region' | 'team' | 'person';
    headcount: number;
}

const PEOPLE = [
    'Priya Nair',
    'Tomas Berg',
    'Amara Okafor',
    'Liam Walsh',
    'Sofia Moretti',
    'Kenji Mori',
    'Hana Novak',
    'Diego Ramos',
    'Ingrid Holm',
    'Yusuf Demir',
    'Chloe Martin',
    'Arjun Mehta',
    'Elena Petrova',
    'Marcus Webb',
    'Nadia Haddad',
    'Oskar Lind',
    'Grace Mwangi',
    'Pablo Ortiz',
    'Mei Lin',
    'Felix Braun',
    'Zainab Idris',
    'Ravi Kapoor',
    'Clara Dubois',
    'Jonas Keller',
    'Aisha Rahman',
    'Lucas Silva',
    'Freya Olsen',
    'Omar Farouk',
    'Tess Walker',
    'Dmitri Volkov',
    'Leila Aziz',
    'Noah Fischer',
    'Maya Patel',
    'Henrik Dahl',
    'Rosa Alvarez',
    'Ethan Brooks'
];

function createOrganization(): Node[] {
    const nodes: Node[] = [];
    let id = 0;
    let next = 0;

    for (const region of ['North', 'South', 'East', 'West', 'Central', 'Overseas']) {
        const regionId = ++id;

        nodes.push({ id: regionId, parent: null, name: region, kind: 'region', headcount: 6 });

        for (const team of ['Sales', 'Support']) {
            const teamId = ++id;

            nodes.push({ id: teamId, parent: regionId, name: `${region} ${team}`, kind: 'team', headcount: 3 });

            for (let person = 0; person < 3; person++) nodes.push({ id: ++id, parent: teamId, name: PEOPLE[next++], kind: 'person', headcount: 1 });
        }
    }

    return nodes;
}

@Component({
    selector: 'data-grid-paginated-tree-demo',
    imports: [DataGridRowToggleIconsUI, DataGridSelectionCheckboxUI, DataGridParts, FormsModule, InputText, Paginator],
    standalone: true,
    template: `
        <div class="flex flex-wrap items-center gap-3 mb-3">
            <label class="flex items-center gap-2">Filter by name <input pInputText type="search" placeholder="for example Priya" [ngModel]="search()" (ngModelChange)="search.set($event)" /></label>
            <p class="status m-0">{{ people() }} {{ people() === 1 ? 'person' : 'people' }} selected.</p>
        </div>
        <p-data-grid-root
            [data]="rows"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="Organization, three regions per page"
            selectionMode="multiple"
            [(selection)]="selection"
            [paginator]="true"
            [(page)]="page"
            [rows]="3"
            [globalFilter]="search()"
            [globalFilterFields]="['name']"
        >
            <p-data-grid-table-container [style.height.px]="360">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="300"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="headcount" dataType="number" [flex]="1" [minWidth]="120"><p-data-grid-thead-title>People</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
                            <p-data-grid-cell field="name">
                                <div class="flex items-center gap-2">
                                    <p-data-grid-row-toggle><p-data-grid-row-toggle-icons-ui /></p-data-grid-row-toggle>
                                    <p-data-grid-selection-checkbox-ui />
                                    <span class="label">{{ item.name }}</span>
                                </div>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="headcount" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-pagination #pg="pDataGridPagination">
                <nav aria-label="Pages of regions">
                    <p-paginator
                        appendTo="body"
                        [first]="pg.first()"
                        [rows]="pg.rows()"
                        [totalRecords]="pg.totalRecords()"
                        [showCurrentPageReport]="true"
                        currentPageReportTemplate="Page {currentPage} of {totalPages} ({totalRecords} regions)"
                        (onPageChange)="pg.paginate($event)"
                    />
                </nav>
            </p-data-grid-pagination>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesTreePaginatedTreeDemo {
    readonly plugins = [treePlugin({ parentKey: 'parent', selectFilteredOut: false, filterMode: 'strict' }), paginationPlugin()];
    readonly rows: Node[] = createOrganization();
    readonly page = signal(0);
    readonly search = signal('');
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly people = computed(() => this.rows.filter((row) => row.kind === 'person' && this.selection().keys.has(row.id)).length);
}
