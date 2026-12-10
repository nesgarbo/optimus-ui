import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesTreePaginatedTreeDemo } from '../../demos/features-tree-paginated-tree-demo';

@Component({
    selector: 'dg-tree-selection-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesTreePaginatedTreeDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-paginated-tree-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="selection-pagination">Pagination</h3>
            <p>
                With <i>paginationPlugin()</i> a tree pages by its roots: <i>rows</i> and <i>totalRecords</i> count roots, and a page holds them with their open descendants. Opening a node never moves a root to another page. See
                <a [routerLink]="'/datagrid/pagination'" fragment="overview" class="doc-link">Pagination</a>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="selection-select-a-node-with-its-descendants">Select a node with its descendants</h3>
            <p>
                A checkbox from <i>p-data-grid-selection</i> selects a node and every descendant, and settles the ancestors. A node with only some descendants selected shows the partial mark, which the slot reports as <i>isPartiallySelected</i>. A
                row click selects one row. In the demo, check a team and the region above it turns partial.
            </p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>See <a [routerLink]="'/datagrid/selection'" fragment="checkbox" class="doc-link">Selection</a>.</p>
            <h3 id="selection-selecting-in-a-filtered-tree">Selecting in a filtered tree</h3>
            <p>
                By default a checkbox also selects descendants the filters hide. <i>treePlugin(&#123; selectFilteredOut: false &#125;)</i> selects only what the filters keep. Type Priya in the demo's filter and check that team: only Priya is
                selected.
            </p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Clearing the filter brings the rest of the team back, and the ancestor shows the partial mark.</p>
        </app-docsectiontext>
    `
})
export class DgTreeSelectionDoc {
    readonly code1: Code = { typescript: `readonly plugins = [treePlugin({ parentKey: 'parent' }), paginationPlugin()];` };
    readonly code2: Code = { html: `<p-data-grid-cell field="name"><p-data-grid-row-toggle /><p-data-grid-selection-checkbox-ui />{{ item.name }}</p-data-grid-cell>` };
    readonly code3: Code = { typescript: `readonly plugins = [treePlugin({ parentKey: 'parent', selectFilteredOut: false, filterMode: 'strict' })];` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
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

            nodes.push({ id: teamId, parent: regionId, name: \`\${region} \${team}\`, kind: 'team', headcount: 3 });

            for (let person = 0; person < 3; person++) nodes.push({ id: ++id, parent: teamId, name: PEOPLE[next++], kind: 'person', headcount: 1 });
        }
    }

    return nodes;
}

@Component({
    selector: 'data-grid-paginated-tree-demo',
    imports: [DataGridRowToggleIconsUI, DataGridSelectionCheckboxUI, DataGridParts, FormsModule, InputText, Paginator],
    standalone: true,
    template: \`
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
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PaginatedTreeDemo {
    readonly plugins = [treePlugin({ parentKey: 'parent', selectFilteredOut: false, filterMode: 'strict' }), paginationPlugin()];
    readonly rows: Node[] = createOrganization();
    readonly page = signal(0);
    readonly search = signal('');
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly people = computed(() => this.rows.filter((row) => row.kind === 'person' && this.selection().keys.has(row.id)).length);
}`
    };
}
