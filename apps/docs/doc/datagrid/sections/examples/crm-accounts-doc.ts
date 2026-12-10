import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgExamplesCrmCrmAccountsDemo } from '../../demos/examples-crm-crm-accounts-demo';

@Component({
    selector: 'dg-examples-crm-accounts-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgExamplesCrmCrmAccountsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-crm-accounts-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="crm-accounts-try-it">Try it</h3>
            <ol>
                <li>Choose Group by, then edit a revenue figure; the group sums follow.</li>
                <li>Filter by Stage, or type a minimum for Annual revenue.</li>
                <li>Arrange the grid, type a name and choose Save view; pick it from Saved views later.</li>
                <li>Select rows with the checkboxes and export the selection.</li>
            </ol>
            <h3 id="crm-accounts-how-it-is-built">How it is built</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/grouping'" fragment="overview" class="doc-link">Grouping</a> and <a [routerLink]="'/datagrid/grouping'" fragment="aggregates" class="doc-link">aggregates</a> for the sums.</li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="overview" class="doc-link">Editing</a> with <a [routerLink]="'/datagrid/editing'" fragment="validation" class="doc-link">validation</a> for the cells.</li>
                <li>
                    <a [routerLink]="'/datagrid/toolbar'" fragment="overview" class="doc-link">Toolbar</a>, <a [routerLink]="'/datagrid/pagination'" fragment="overview" class="doc-link">pagination</a> and the
                    <a [routerLink]="'/datagrid/more'" fragment="status-bar" class="doc-link">status bar</a> for the page around the grid.
                </li>
                <li><a [routerLink]="'/datagrid'" fragment="phones-and-touch" class="doc-link">Phones and touch</a> for the frozen columns.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExamplesCrmAccountsDoc {
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { applyCellChanges, type DataGridCellEditEvent, type DataGridColumnState, type DataGridFilterMeta, DataGridGroupLabelUI, DataGridParts, type DataGridSelection, DataGridSelectionCheckboxUI, DataGridSortIconsUI, type DataGridSortMeta, DataGridUIModule, editingPlugin, EMPTY_SELECTION, exportPlugin, groupPlugin, paginationPlugin, parseGridState } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { type Account, createAccounts } from '../data/accounts';

interface SavedView {
    name: string;
    columns: DataGridColumnState[];
    sort: DataGridSortMeta[];
    filters: DataGridFilterMeta;
    groupBy: string[];
}

const STORAGE_KEY = 'primeui-datagrid-demo-crm-views';

function readView(stored: Partial<SavedView> | null): SavedView | null {
    const state = stored && typeof stored.name === 'string' ? parseGridState(JSON.stringify({ version: 2, columns: stored.columns, sort: stored.sort, filters: stored.filters })) : null;

    if (!stored || !state) return null;

    return {
        name: stored.name!,
        columns: [...(state.columns ?? [])],
        sort: [...(state.sort ?? [])],
        filters: state.filters ?? {},
        groupBy: Array.isArray(stored.groupBy) ? stored.groupBy.filter((field) => typeof field === 'string') : []
    };
}

function loadViews(): SavedView[] {
    try {
        const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');

        return Array.isArray(stored) ? stored.map(readView).filter((view) => view !== null) : [];
    } catch {
        return [];
    }
}

@Component({
    selector: 'data-grid-crm-accounts-demo',
    imports: [DataGridGroupLabelUI, DataGridSelectionCheckboxUI, DataGridSortIconsUI, DataGridParts, DataGridUIModule, FormsModule, InputNumber, InputText, Select, ButtonDirective],
    standalone: true,
    template: \`
        <p-data-grid-root
            #grid="pDataGrid"
            [data]="rows()"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="CRM accounts"
            (cellEdit)="onCellEdit($event)"
            selectionMode="multiple"
            [(selection)]="selection"
            [(filters)]="filters"
            [(sort)]="sort"
            [(columnState)]="columns"
            editMode="cell"
            [validate]="validate"
            [paginator]="true"
            [rows]="50"
            [rowsPerPageOptions]="[50, 100, 250]"
            [(groupRowsBy)]="groupBy"
            [stickyGroupRows]="true"
            [stripedRows]="true"
        >
            <p-data-grid-toolbar-ui fileName="accounts" ariaLabel="Account tools">
                <span class="field">
                    <span id="crm-group-by">Group by</span>
                    <p-select [options]="groupings" optionLabel="label" optionValue="value" [ngModel]="groupBy()?.[0] ?? ''" (ngModelChange)="groupBy.set($event ? [$event] : [])" ariaLabelledBy="crm-group-by" appendTo="body" />
                </span>
                <p-data-grid-filter field="stage">
                    <ng-template pDataGridFilterDef let-value="value" let-set="set" let-setMatchMode="setMatchMode">
                        <span class="field">
                            <span id="crm-stage-filter">Stage</span>
                            <p-select [options]="stageFilters" optionLabel="label" optionValue="value" [ngModel]="value ?? ''" (ngModelChange)="setMatchMode('equals'); set($event)" ariaLabelledBy="crm-stage-filter" appendTo="body" />
                        </span>
                    </ng-template>
                </p-data-grid-filter>
                <p-data-grid-filter field="revenue">
                    <ng-template pDataGridFilterDef let-value="value" let-set="set" let-setMatchMode="setMatchMode">
                        <span class="field">
                            <label for="crm-revenue-filter">Revenue at least</label>
                            <p-inputnumber inputId="crm-revenue-filter" [min]="0" [step]="1000000" [ngModel]="value ?? null" (ngModelChange)="setMatchMode('gte'); set($event)" />
                        </span>
                    </ng-template>
                </p-data-grid-filter>
            </p-data-grid-toolbar-ui>
            <div class="views" role="group" aria-label="Views">
                <span class="field">
                    <label for="crm-view-name">Name of the view</label>
                    <input pInputText #viewName id="crm-view-name" type="text" (keydown.enter)="saveView(viewName.value); viewName.value = ''" />
                </span>
                <button pButton type="button" severity="contrast" (click)="saveView(viewName.value); viewName.value = ''"><i class="pi pi-save" aria-hidden="true"></i> Save view</button>
                <span class="field">
                    <span id="crm-saved-views">Saved views</span>
                    <p-select [options]="views()" optionLabel="name" optionValue="name" placeholder="Choose a view" [ngModel]="null" (ngModelChange)="applyView($event)" ariaLabelledBy="crm-saved-views" appendTo="body" />
                </span>
                <button pButton type="button" severity="secondary" [outlined]="true" (click)="clearView()"><i class="pi pi-filter-slash" aria-hidden="true"></i> Clear sort, filters and grouping</button>
            </div>
            <p-data-grid-table-container [style.height]="'var(--demo-grid-height, 520px)'">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="select" [width]="48" [frozen]="wide() ? 'start' : false"><p-data-grid-selection-checkbox-ui /></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [width]="220" [frozen]="wide() ? 'start' : false">
                                <p-data-grid-sort><p-data-grid-thead-title>Account</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="owner" [width]="150" [editable]="true">
                                <p-data-grid-sort><p-data-grid-thead-title>Owner</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="stage" [width]="130" [editable]="true">
                                <p-data-grid-sort><p-data-grid-thead-title>Stage</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="industry" [width]="150">
                                <p-data-grid-sort><p-data-grid-thead-title>Industry</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="country" [width]="150">
                                <p-data-grid-sort><p-data-grid-thead-title>Country</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="employees" dataType="number" [width]="180" align="end" aggregate="sum" [editable]="true">
                                <p-data-grid-sort><p-data-grid-thead-title>Employees</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="revenue" dataType="number" [width]="220" align="end" aggregate="sum" [valueFormatter]="money" [editable]="true">
                                <p-data-grid-sort><p-data-grid-thead-title>Annual revenue</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="health" dataType="number" [width]="110" align="end" aggregate="avg">
                                <p-data-grid-sort><p-data-grid-thead-title>Health</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="lastContact" dataType="date" [width]="140">
                                <p-data-grid-sort><p-data-grid-thead-title>Last contact</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows()">
                            @for (field of grid.renderedColumns(); track $index) {
                                @switch (field) {
                                    @case ('select') {
                                        <p-data-grid-cell [field]="field"><p-data-grid-selection-checkbox-ui /></p-data-grid-cell>
                                    }
                                    @case ('owner') {
                                        <p-data-grid-cell [field]="field">
                                            <p-data-grid-cell-editor field="owner">
                                                <p-data-grid-cell-editor-content #ownerEdit="pDataGridCellEditorContent">
                                                    <p-select class="editor" [options]="owners" [ngModel]="ownerEdit.value()" (ngModelChange)="ownerEdit.set($event)" appendTo="body" size="small" fluid ariaLabel="Owner" />
                                                </p-data-grid-cell-editor-content>
                                            </p-data-grid-cell-editor>
                                        </p-data-grid-cell>
                                    }
                                    @case ('stage') {
                                        <p-data-grid-cell [field]="field">
                                            <p-data-grid-cell-editor field="stage">
                                                <p-data-grid-cell-editor-content #stageEdit="pDataGridCellEditorContent">
                                                    <p-select class="editor" [options]="stages" [ngModel]="stageEdit.value()" (ngModelChange)="stageEdit.set($event)" appendTo="body" size="small" fluid ariaLabel="Stage" />
                                                </p-data-grid-cell-editor-content>
                                            </p-data-grid-cell-editor>
                                        </p-data-grid-cell>
                                    }
                                    @case ('employees') {
                                        <p-data-grid-cell [field]="field">
                                            <p-data-grid-cell-editor field="employees">
                                                <p-data-grid-cell-editor-content #employeesEdit="pDataGridCellEditorContent">
                                                    <p-inputnumber
                                                        class="editor"
                                                        [ngModel]="employeesEdit.value()"
                                                        (ngModelChange)="employeesEdit.set($event)"
                                                        [invalid]="!!employeesEdit.error()"
                                                        [ariaDescribedBy]="employeesEdit.error() ? employeesEdit.errorId : undefined"
                                                        size="small"
                                                        fluid
                                                        ariaLabel="Employees"
                                                    />
                                                </p-data-grid-cell-editor-content>
                                            </p-data-grid-cell-editor>
                                        </p-data-grid-cell>
                                    }
                                    @case ('revenue') {
                                        <p-data-grid-cell [field]="field">
                                            <p-data-grid-cell-editor field="revenue">
                                                <p-data-grid-cell-editor-content #revenueEdit="pDataGridCellEditorContent">
                                                    <p-inputnumber
                                                        class="editor"
                                                        [ngModel]="revenueEdit.value()"
                                                        (ngModelChange)="revenueEdit.set($event)"
                                                        [invalid]="!!revenueEdit.error()"
                                                        [ariaDescribedBy]="revenueEdit.error() ? revenueEdit.errorId : undefined"
                                                        [maxFractionDigits]="0"
                                                        size="small"
                                                        fluid
                                                        ariaLabel="Annual revenue"
                                                    />
                                                </p-data-grid-cell-editor-content>
                                            </p-data-grid-cell-editor>
                                        </p-data-grid-cell>
                                    }
                                    @case ('health') {
                                        <p-data-grid-cell [field]="field">
                                            <span class="health" [class.low]="item.health < 40" [class.high]="item.health >= 75">{{ item.health }}</span>
                                        </p-data-grid-cell>
                                    }
                                    @default {
                                        <p-data-grid-cell [field]="field" />
                                    }
                                }
                            }
                        </p-data-grid-row>
                        <ng-template pDataGridGroupRowDef>
                            <p-data-grid-group-row><p-data-grid-group-label-ui /></p-data-grid-group-row>
                        </ng-template>
                    </p-data-grid-tbody>
                    <p-data-grid-empty-tbody>
                        <ng-template pDataGridEmptyDef let-filtered="filtered">{{ filtered ? 'No accounts match the search and filters' : 'No accounts yet' }}</ng-template>
                    </p-data-grid-empty-tbody>
                    <p-data-grid-footer-row />
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-status-bar-ui />
            <p-data-grid-paginator-ui ariaLabel="Account pages" />
        </p-data-grid-root>
    \`,
    styles: \`
        .editor {
            line-height: normal;
        }

        .field {
            display: inline-flex;
            align-items: center;
            flex-wrap: wrap;
            gap: 0.375rem;
            max-inline-size: 100%;
        }

        .views {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.5rem 1rem;
            padding: 0.5rem 0.75rem;
            border-bottom: 1px solid var(--p-data-grid-border-color);
        }

        .health {
            display: inline-block;
            min-width: 2.5rem;
            padding: 0 0.375rem;
            border-radius: 999px;
            text-align: center;
            color: light-dark(#1f2937, #f4f4f5);
            background: light-dark(#e5e7eb, #3f3f46);
        }

        .health.low {
            color: light-dark(#7f1d1d, #fee2e2);
            background: light-dark(#fecaca, #7f1d1d);
        }

        .health.high {
            color: light-dark(#14532d, #dcfce7);
            background: light-dark(#bbf7d0, #14532d);
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class CrmAccountsDemo {
    readonly plugins = [editingPlugin(), paginationPlugin(), exportPlugin(), groupPlugin({ aggregations: { employees: 'sum', revenue: 'sum', health: 'avg' }, defaultExpandedDepth: 1 })];
    readonly rows = signal<Account[]>(createAccounts(50_000));
    readonly wide = signal(true);

    constructor() {
        const query = typeof window === 'undefined' ? null : window.matchMedia('(min-width: 768px)');

        if (!query) return;

        const update = () => this.wide.set(query.matches);

        update();
        query.addEventListener('change', update);
        inject(DestroyRef).onDestroy(() => query.removeEventListener('change', update));
    }

    onCellEdit(event: DataGridCellEditEvent): void {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
    }
    readonly stages = ['Prospect', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'];
    readonly owners = ['Elena Marsh', 'Daniel Okafor', 'Priya Raman', 'Tomás Ruiz', 'Hannah Becker', 'Marcus Lee', 'Sofia Rossi', 'Kenji Watanabe'];
    readonly stageFilters = [{ label: 'Any', value: '' }, ...this.stages.map((stage) => ({ label: stage, value: stage }))];
    readonly groupings = [
        { label: 'Nothing', value: '' },
        { label: 'Owner', value: 'owner' },
        { label: 'Stage', value: 'stage' },
        { label: 'Industry', value: 'industry' }
    ];
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly groupBy = signal<readonly string[] | undefined>([]);
    readonly filters = signal<DataGridFilterMeta>({});
    readonly sort = signal<readonly DataGridSortMeta[] | undefined>(undefined);
    readonly columns = signal<readonly DataGridColumnState[] | undefined>(undefined);
    readonly views = signal<SavedView[]>(loadViews());

    private readonly dollars = new Intl.NumberFormat('en', { maximumFractionDigits: 0 });
    readonly money = (value: unknown) => \`$\${this.dollars.format(Math.round(value as number))}\`;
    readonly validate = (value: unknown, _row: unknown, field: string): string | null => {
        if (field === 'employees' && (!Number.isInteger(value) || (value as number) < 1)) return 'Employees must be a whole number of at least 1';

        if (field === 'revenue' && (value as number) < 0) return 'Revenue cannot be negative';

        return null;
    };

    saveView(name: string): void {
        const trimmed = name.trim();

        if (!trimmed) return;

        const view: SavedView = { name: trimmed, columns: [...(this.columns() ?? [])], sort: [...(this.sort() ?? [])], filters: this.filters(), groupBy: [...(this.groupBy() ?? [])] };

        this.persist([...this.views().filter((saved) => saved.name !== trimmed), view]);
    }

    applyView(name: string): void {
        const view = this.views().find((saved) => saved.name === name);

        if (!view) return;

        this.columns.set(view.columns);
        this.sort.set(view.sort);
        this.filters.set(view.filters);
        this.groupBy.set(view.groupBy);
    }

    clearView(): void {
        this.sort.set([]);
        this.filters.set({});
        this.groupBy.set([]);
    }

    private persist(views: SavedView[]): void {
        this.views.set(views);

        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(views));
        } catch {
            return;
        }
    }
}`
    };
}
