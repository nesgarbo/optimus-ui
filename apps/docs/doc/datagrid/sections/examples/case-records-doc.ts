import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgExamplesPublicCaseRecordsDemo } from '../../demos/examples-public-case-records-demo';

@Component({
    selector: 'dg-examples-case-records-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgExamplesPublicCaseRecordsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-case-records-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="case-records-try-it">Try it</h3>
            <ol>
                <li>Switch the clearance and watch columns hide, values mask and cells lock.</li>
                <li>Change a status or reassign a case; the audit history lists the change with its old and new value.</li>
                <li>Undo the change; the undo is written to the history too.</li>
                <li>Pick a saved view, or arrange a new one and save it under a name.</li>
            </ol>
            <h3 id="case-records-how-it-is-built">How it is built</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/editing'" fragment="locked-cells" class="doc-link">Locked cells</a> for the cells that refuse an edit.</li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="undo-redo" class="doc-link">Undo and redo</a> for the history.</li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="saving-layout" class="doc-link">Saving the layout</a> for the saved views.</li>
                <li><a [routerLink]="'/datagrid/data-binding'" fragment="columnar-sources" class="doc-link">Columnar sources</a> for the data.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExamplesCaseRecordsDoc {
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { applyColumnChanges, columnResizePlugin, type ColumnVector, createColumnarSource, type DataGridCellEditEvent, type DataGridFilterMeta, DataGridGroupLabelUI, DataGridParts, DataGridSortIconsUI, type DataGridSortMeta, type DataGridSortOrder, DataGridUIModule, dataGridWorker, editingPlugin, exportPlugin, flashPlugin, groupPlugin, historyPlugin, parseGridState, rowProxyPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { personName } from '../data/people';
import { seededRandom } from '../data/random';

type Role = 'desk' | 'officer' | 'supervisor' | 'auditor';

interface CaseRow {
    id: number;
    type: string;
    office: string;
    status: string;
    priority: string;
    assignee: string;
    applicant: string;
    birth: Date;
    risk: number;
    opened: Date;
    due: Date;
}

interface View {
    name: string;
    filters: DataGridFilterMeta;
    sortField: string | undefined;
    sortOrder: DataGridSortOrder | undefined;
    groupBy: string[];
}

function sortOf(view: View): readonly DataGridSortMeta[] {
    return view.sortField && view.sortOrder ? [{ field: view.sortField, order: view.sortOrder }] : [];
}

interface AuditEntry {
    id: number;
    at: string;
    role: string;
    caseNo: string;
    field: string;
    from: string;
    to: string;
    origin: string;
}

const CASES = 200_000;
const DAY = 86_400_000;
const TODAY = new Date(2026, 10, 4).getTime();
const TYPES = ['Building permit', 'Benefit claim', 'Inspection', 'Investigation', 'License renewal', 'Complaint'];
const SLA_DAYS = [30, 21, 14, 90, 30, 10];
const OFFICES = ['Millbrook', 'Harlow Ridge', 'Ashford Vale', 'Kestrel Bay', 'Linden Park', 'Stonebridge', 'Willow Cross', 'Elmstead', 'Fairhaven', 'Redmoor', 'Brackenford', 'Northgate'];
const STATUSES = ['Intake', 'Open', 'In review', 'Awaiting info', 'Decided', 'Closed'];
const OPEN_STATUSES = STATUSES.slice(0, 4);
const PRIORITIES = ['Low', 'Normal', 'High', 'Urgent'];
const INVESTIGATION = TYPES.indexOf('Investigation');
const ROLES: ReadonlyArray<{ value: Role; label: string; note: string }> = [
    { value: 'desk', label: 'Front desk', note: 'Applicants masked, birth dates and risk hidden. Assigns intake cases only.' },
    { value: 'officer', label: 'Case officer', note: 'Applicants shown, birth dates masked, risk hidden. Edits open cases; investigations are locked.' },
    { value: 'supervisor', label: 'Supervisor', note: 'Everything shown. Edits every open case, investigations included.' },
    { value: 'auditor', label: 'Auditor', note: 'Everything shown, nothing editable. Reads the history.' }
];
const STORAGE_KEY = 'primeui-datagrid-demo-case-views';
const PRESETS: readonly View[] = [
    { name: 'Open, by deadline', filters: { status: { value: OPEN_STATUSES, matchMode: 'in' } }, sortField: 'due', sortOrder: 1, groupBy: [] },
    { name: 'All cases', filters: {}, sortField: undefined, sortOrder: undefined, groupBy: [] },
    { name: 'Overdue, by office', filters: { status: { value: OPEN_STATUSES, matchMode: 'in' }, due: { value: new Date(TODAY), matchMode: 'dateBefore' } }, sortField: 'due', sortOrder: 1, groupBy: ['office'] },
    { name: 'Urgent and high, open', filters: { priority: { value: ['Urgent', 'High'], matchMode: 'in' }, status: { value: OPEN_STATUSES, matchMode: 'in' } }, sortField: 'due', sortOrder: 1, groupBy: [] },
    { name: 'Unassigned intake', filters: { assignee: { value: 'Unassigned', matchMode: 'equals' }, status: { value: 'Intake', matchMode: 'equals' } }, sortField: 'opened', sortOrder: 1, groupBy: ['office'] }
];

function createCases() {
    const random = seededRandom(83);
    const officers = ['Unassigned', ...Array.from({ length: 48 }, () => personName(random))];
    const applicants = Array.from({ length: 4_000 }, () => personName(random));
    const id = new Int32Array(CASES);
    const type = new Uint8Array(CASES);
    const office = new Uint8Array(CASES);
    const status = new Uint8Array(CASES);
    const priority = new Uint8Array(CASES);
    const assignee = new Uint8Array(CASES);
    const applicant = new Uint16Array(CASES);
    const birth = new Float64Array(CASES);
    const risk = new Uint8Array(CASES);
    const opened = new Float64Array(CASES);
    const due = new Float64Array(CASES);

    for (let i = 0; i < CASES; i++) {
        const kind = Math.floor(random() * TYPES.length);
        const age = Math.floor(Math.pow(random(), 2.2) * 420);
        const waiting = random() < (age > 120 ? 0 : age > 45 ? 0.04 : age > 14 ? 0.45 : 0.9);
        const state = waiting ? (age <= 7 && random() < 0.5 ? 0 : 1 + Math.floor(random() * 3)) : random() < 0.25 ? 4 : 5;

        id[i] = i + 1;
        type[i] = kind;
        office[i] = Math.floor(random() * OFFICES.length);
        status[i] = state;
        priority[i] = random() < 0.06 ? 3 : random() < 0.2 ? 2 : random() < 0.75 ? 1 : 0;
        assignee[i] = state === 0 && random() < 0.6 ? 0 : 1 + Math.floor(random() * (officers.length - 1));
        applicant[i] = Math.floor(random() * applicants.length);
        birth[i] = new Date(1940 + Math.floor(random() * 66), Math.floor(random() * 12), 1 + Math.floor(random() * 28)).getTime();
        risk[i] = Math.round(kind === INVESTIGATION ? 40 + random() * 60 : random() * 70);
        opened[i] = TODAY - age * DAY - Math.floor(random() * DAY);
        due[i] = opened[i] + SLA_DAYS[kind] * DAY * (priority[i] === 3 ? 0.5 : 1);
    }

    const columns: Record<string, ColumnVector> = {
        id: { type: 'number', values: id },
        type: { type: 'string', codes: type, dictionary: TYPES },
        office: { type: 'string', codes: office, dictionary: OFFICES },
        status: { type: 'string', codes: status, dictionary: STATUSES },
        priority: { type: 'string', codes: priority, dictionary: PRIORITIES },
        assignee: { type: 'string', codes: assignee, dictionary: officers },
        applicant: { type: 'string', codes: applicant, dictionary: applicants },
        birth: { type: 'date', values: birth },
        risk: { type: 'number', values: risk },
        opened: { type: 'date', values: opened },
        due: { type: 'date', values: due }
    };

    return { source: createColumnarSource(CASES, columns, { validateCodes: false }), officers };
}

function caseNo(id: number): string {
    return \`CS-\${String(id).padStart(7, '0')}\`;
}

function loadViews(): View[] {
    try {
        const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
        const views: View[] = [];

        for (const view of Array.isArray(stored) ? (stored as Partial<View>[]) : []) {
            const filters = view && typeof view.name === 'string' ? parseGridState(JSON.stringify({ version: 2, filters: view.filters }))?.filters : undefined;

            if (!filters) continue;

            for (const meta of Object.values(filters) as Array<{ value: unknown; matchMode?: string }>) {
                if (meta.matchMode?.startsWith('date') && typeof meta.value === 'string') meta.value = new Date(meta.value);
            }

            views.push({
                name: view.name!,
                filters,
                sortField: typeof view.sortField === 'string' ? view.sortField : undefined,
                sortOrder: view.sortOrder === 1 || view.sortOrder === -1 ? view.sortOrder : undefined,
                groupBy: Array.isArray(view.groupBy) ? view.groupBy.filter((field) => typeof field === 'string') : []
            });
        }

        return views;
    } catch {
        return [];
    }
}

@Component({
    selector: 'data-grid-case-records-demo',
    imports: [DataGridGroupLabelUI, DataGridParts, DataGridUIModule, FormsModule, ButtonDirective, InputText, Select, ToggleSwitch, DataGridSortIconsUI],
    standalone: true,
    template: \`
        <p-data-grid-root
            #grid="pDataGrid"
            [data]="source"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="Case records"
            [groupRowsBy]="groupBy()"
[stickyGroupRows]="true"
            [(filters)]="filters"
            [(sort)]="sort"
            [globalFilterFields]="searchFields()"
            editMode="cell"
            [cellEditable]="editable"
            [resizableColumns]="true"
            density="compact"
            (cellEdit)="onCellEdit($event)"
        >
            <p-data-grid-toolbar-ui fileName="cases">
                <button pButton type="button" severity="secondary" [outlined]="true" [disabled]="!grid.canUndo() || role() === 'auditor'" (click)="grid.undo()"><i class="pi pi-undo" aria-hidden="true"></i> Undo</button>
                <button pButton type="button" severity="secondary" [outlined]="true" [disabled]="!grid.canRedo() || role() === 'auditor'" (click)="grid.redo()"><i class="pi pi-refresh" aria-hidden="true"></i> Redo</button>
                <label class="switch" for="cases-by-office"><p-toggleswitch inputId="cases-by-office" [ngModel]="groupBy().length > 0" (ngModelChange)="groupBy.set($event ? ['office'] : [])" /> Group by office</label>
            </p-data-grid-toolbar-ui>
            <div class="bar" role="group" aria-label="Clearance and views">
                <span class="field">
                    <span id="cases-role">Clearance</span>
                    <p-select [options]="roles" optionLabel="label" optionValue="value" [ngModel]="role()" (ngModelChange)="setRole($event)" ariaLabelledBy="cases-role" appendTo="body" />
                </span>
                <span class="note" role="status">{{ roleNote() }}</span>
                <span class="field">
                    <span id="cases-view">View</span>
                    <p-select [options]="views()" optionLabel="name" optionValue="name" [ngModel]="view()" (ngModelChange)="applyView($event)" ariaLabelledBy="cases-view" appendTo="body" />
                </span>
                <span class="field">
                    <label for="cases-view-name">Save as</label>
                    <input pInputText #viewName id="cases-view-name" type="text" placeholder="Name of the view" (keydown.enter)="saveView(viewName.value); viewName.value = ''" />
                    <button pButton type="button" severity="secondary" [outlined]="true" (click)="saveView(viewName.value); viewName.value = ''"><i class="pi pi-save" aria-hidden="true"></i> Save</button>
                </span>
            </div>
            <div class="desk">
                <p-data-grid-table-container [style.height]="'var(--demo-grid-height, 540px)'">
                    <p-data-grid-table>
                        <p-data-grid-thead>
                            <p-data-grid-thead-row>
                                <p-data-grid-thead-cell field="id" dataType="number" [width]="160" frozen="start" align="start" [valueFormatter]="caseText">
                                    <p-data-grid-sort><p-data-grid-thead-title>Case</p-data-grid-thead-title><p-data-grid-sort-icons-ui /><p-data-grid-sort-priority /></p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="status" [width]="150" [editable]="true">
                                    <p-data-grid-sort><p-data-grid-thead-title>Status</p-data-grid-thead-title><p-data-grid-sort-icons-ui /><p-data-grid-sort-priority /></p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="assignee" [width]="180" [editable]="true">
                                    <p-data-grid-sort><p-data-grid-thead-title>Assigned to</p-data-grid-thead-title><p-data-grid-sort-icons-ui /><p-data-grid-sort-priority /></p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="due" dataType="date" [width]="140" [valueFormatter]="date">
                                    <p-data-grid-sort><p-data-grid-thead-title>Deadline</p-data-grid-thead-title><p-data-grid-sort-icons-ui /><p-data-grid-sort-priority /></p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="priority" [width]="134" [comparator]="byPriority">
                                    <p-data-grid-sort><p-data-grid-thead-title>Priority</p-data-grid-thead-title><p-data-grid-sort-icons-ui /><p-data-grid-sort-priority /></p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="applicant" [width]="170" [sortable]="role() !== 'desk'" [exportable]="role() !== 'desk'">
                                    <p-data-grid-sort><p-data-grid-thead-title>Applicant</p-data-grid-thead-title><p-data-grid-sort-icons-ui /><p-data-grid-sort-priority /></p-data-grid-sort>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="type" [width]="150">
                                    <p-data-grid-sort><p-data-grid-thead-title>Type</p-data-grid-thead-title><p-data-grid-sort-icons-ui /><p-data-grid-sort-priority /></p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="office" [width]="140">
                                    <p-data-grid-sort><p-data-grid-thead-title>Office</p-data-grid-thead-title><p-data-grid-sort-icons-ui /><p-data-grid-sort-priority /></p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                @if (role() !== 'desk') {
                                    <p-data-grid-thead-cell field="birth" dataType="date" [width]="120" [exportable]="seesAll()">
                                        <p-data-grid-thead-title>Born</p-data-grid-thead-title>
                                    </p-data-grid-thead-cell>
                                }
                                @if (seesAll()) {
                                    <p-data-grid-thead-cell field="risk" dataType="number" [width]="120" aggregate="avg" [valueFormatter]="score">
                                        <p-data-grid-sort><p-data-grid-thead-title>Risk score</p-data-grid-thead-title><p-data-grid-sort-icons-ui /><p-data-grid-sort-priority /></p-data-grid-sort>
                                        <p-data-grid-column-menu-ui />
                                    </p-data-grid-thead-cell>
                                }
                                <p-data-grid-thead-cell field="opened" dataType="date" [width]="120" [valueFormatter]="date">
                                    <p-data-grid-sort><p-data-grid-thead-title>Opened</p-data-grid-thead-title><p-data-grid-sort-icons-ui /><p-data-grid-sort-priority /></p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                            </p-data-grid-thead-row>
                        </p-data-grid-thead>
                        <p-data-grid-tbody>
                            <p-data-grid-row *pDataGridRowDef="let row of rows">
                                @for (field of grid.renderedColumns(); track $index) {
                                    @switch (field) {
                                        @case ('status') {
                                            <p-data-grid-cell [field]="field">
                                                <p-data-grid-cell-editor field="status">
                                                    <p-data-grid-cell-editor-display #statusView="pDataGridCellEditorDisplay"><span class="chip" [attr.data-status]="statusView.value()">{{ statusView.value() }}</span>
                                                        @if (!editable(row, 'status')) {
                                                            <i class="pi pi-lock locked" aria-hidden="true"></i>
                                                        }
                                                    </p-data-grid-cell-editor-display>
                                                    <p-data-grid-cell-editor-content #statusEdit="pDataGridCellEditorContent"><p-select class="editor" [options]="statuses" [ngModel]="statusEdit.value()" (ngModelChange)="statusEdit.set($event)" (onChange)="statusEdit.commit()" appendTo="body" size="small" fluid ariaLabel="Status" />
</p-data-grid-cell-editor-content> </p-data-grid-cell-editor>
                                            </p-data-grid-cell>
                                        }
                                        @case ('assignee') {
                                            <p-data-grid-cell [field]="field">
                                                <p-data-grid-cell-editor field="assignee">
                                                    <p-data-grid-cell-editor-display #assigneeView="pDataGridCellEditorDisplay"><span [class.muted]="assigneeView.value() === 'Unassigned'">{{ assigneeView.value() }}</span>
                                                        @if (!editable(row, 'assignee')) {
                                                            <i class="pi pi-lock locked" aria-hidden="true"></i>
                                                        }
                                                    </p-data-grid-cell-editor-display>
                                                    <p-data-grid-cell-editor-content #assigneeEdit="pDataGridCellEditorContent"><p-select class="editor" [options]="officers" [ngModel]="assigneeEdit.value()" (ngModelChange)="assigneeEdit.set($event)" (onChange)="assigneeEdit.commit()" [filter]="true" appendTo="body" size="small" fluid ariaLabel="Assigned to" />
</p-data-grid-cell-editor-content> </p-data-grid-cell-editor>
                                            </p-data-grid-cell>
                                        }
                                        @case ('priority') {
                                            <p-data-grid-cell [field]="field">
                                                <span class="priority" [attr.data-priority]="row.priority">{{ row.priority }}</span>
                                            </p-data-grid-cell>
                                        }
                                        @case ('due') {
                                            <p-data-grid-cell [field]="field">
                                                @if (row.status === 'Decided' || row.status === 'Closed') {
                                                    <span class="muted">{{ date(row.due) }}</span>
                                                } @else {
                                                    <span class="sla" [attr.data-sla]="slaLevel(row.due)">{{ slaText(row.due) }}</span>
                                                }
                                            </p-data-grid-cell>
                                        }
                                        @case ('applicant') {
                                            <p-data-grid-cell [field]="field">
                                                @if (role() === 'desk') {
                                                    <span class="masked" [attr.aria-label]="'Masked: ' + initials(row.applicant)">{{ mask(row.applicant) }}</span>
                                                } @else {
                                                    {{ row.applicant }}
                                                }
                                            </p-data-grid-cell>
                                        }
                                        @case ('birth') {
                                            <p-data-grid-cell [field]="field">
                                                @if (role() === 'officer') {
                                                    <span class="masked" [attr.aria-label]="'Masked, born ' + row.birth.getFullYear()">•• ••• {{ row.birth.getFullYear() }}</span>
                                                } @else {
                                                    {{ date(row.birth) }}
                                                }
                                            </p-data-grid-cell>
                                        }
                                        @case ('risk') {
                                            <p-data-grid-cell [field]="field">
                                                <span class="risk" [attr.data-level]="row.risk >= 70 ? 'high' : row.risk >= 40 ? 'mid' : 'low'">
                                                    <i [style.width.%]="row.risk"></i>
                                                    <b>{{ row.risk }}</b>
                                                </span>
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
                            <ng-template pDataGridEmptyDef let-filtered="filtered">{{ filtered ? 'No cases match the view, search and filters' : 'No cases yet' }}</ng-template>
                        </p-data-grid-empty-tbody>
                    </p-data-grid-table>
                </p-data-grid-table-container>
                <aside class="side" aria-labelledby="cases-audit">
                    <h3 id="cases-audit">Audit history</h3>
                    @if (audit().length === 0) {
                        <p class="empty">Every assignment and status change is written here, with who made it and how. Undo and redo are recorded too.</p>
                    } @else {
                        <ol class="log" role="log" aria-label="Changes, newest first">
                            @for (entry of audit(); track entry.id) {
                                <li>
                                    <span class="when">{{ entry.at }} · {{ entry.role }}</span>
                                    <span>
                                        <b>{{ entry.caseNo }}</b> {{ entry.field }}</span
                                    >
                                    <span class="change"
                                        >{{ entry.from }} <span class="muted">to</span> {{ entry.to }}
                                        @if (entry.origin !== 'edit') {
                                            <em>{{ entry.origin }}</em>
                                        }
                                    </span>
                                </li>
                            }
                        </ol>
                    }
                </aside>
            </div>
            <p-data-grid-status-bar-ui />
        </p-data-grid-root>
    \`,
    styles: \`
        :host {
            font-variant-numeric: tabular-nums;
            display: block;
            container-type: inline-size;
        }
        .switch {
            display: inline-flex;
            align-items: center;
            gap: 0.4rem;
        }
        .bar {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.5rem 1rem;
            padding: 0.5rem 0.75rem;
            border-bottom: 1px solid var(--p-data-grid-border-color);
        }
        .field {
            display: inline-flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.375rem;
        }
        .field input {
            inline-size: 10rem;
        }
        .note {
            flex: 1 1 16rem;
            font-size: 0.8125rem;
            color: var(--p-data-grid-muted-text-color);
        }
        .desk {
            display: grid;
            grid-template-columns: minmax(0, 1fr) 260px;
            gap: 1rem;
            align-items: start;
        }
        @container (max-width: 1100px) {
            .desk {
                grid-template-columns: minmax(0, 1fr);
            }
        }
        .side {
            display: grid;
            margin: 0.75rem;
            gap: 0.5rem;
            align-content: start;
            max-height: 540px;
            padding: 0.75rem;
            border: 1px solid var(--p-data-grid-border-color);
            border-radius: var(--p-data-grid-border-radius, 6px);
            overflow: auto;
        }
        .side h3 {
            margin: 0;
            font-size: 0.8125rem;
            color: var(--p-data-grid-muted-text-color);
        }
        .empty {
            margin: 0;
            font-size: 0.8125rem;
            color: var(--p-data-grid-muted-text-color);
        }
        .log {
            display: grid;
            gap: 0.5rem;
            margin: 0;
            padding: 0;
            list-style: none;
            font-size: 0.8125rem;
        }
        .log li {
            display: grid;
            gap: 0.125rem;
            padding-block-end: 0.5rem;
            border-bottom: 1px solid var(--p-data-grid-border-color);
        }
        .when {
            font-size: 0.75rem;
            color: var(--p-data-grid-muted-text-color);
        }
        .change em {
            margin-inline-start: 0.375rem;
            font-size: 0.75rem;
            color: light-dark(#6d28d9, #c4b5fd);
        }
        .editor {
            line-height: normal;
        }
        .muted {
            color: var(--p-data-grid-muted-text-color);
        }
        .locked {
            display: inline-block;
            width: 0.75rem;
            height: 0.75rem;
            margin-inline-start: 0.375rem;
            vertical-align: middle;
            color: var(--p-data-grid-muted-text-color);
        }
        .masked {
            letter-spacing: 0.05em;
            color: var(--p-data-grid-muted-text-color);
        }
        .chip,
        .sla {
            display: inline-flex;
            align-items: center;
            height: 1.375rem;
            padding: 0 0.625rem;
            line-height: 1;
            vertical-align: middle;
            border-radius: 999px;
            font-size: 0.75rem;
            font-weight: 600;
            background: color-mix(in srgb, var(--p-data-grid-text-color) 10%, transparent);
        }
        .chip[data-status='Intake'] {
            background: light-dark(#dbeafe, #1e3a8a);
            color: light-dark(#1e40af, #bfdbfe);
        }
        .chip[data-status='Awaiting info'] {
            background: light-dark(#fef3c7, #713f12);
            color: light-dark(#92400e, #fde68a);
        }
        .chip[data-status='Decided'] {
            background: light-dark(#dcfce7, #14532d);
            color: light-dark(#166534, #bbf7d0);
        }
        .chip[data-status='Closed'] {
            background: transparent;
            box-shadow: inset 0 0 0 1px currentColor;
            color: var(--p-data-grid-muted-text-color);
        }
        .sla {
            background: transparent;
            padding: 0;
            font-weight: 500;
        }
        .sla[data-sla='soon'] {
            padding: 0 0.625rem;
            background: light-dark(#fef3c7, #713f12);
            color: light-dark(#92400e, #fde68a);
        }
        .sla[data-sla='overdue'] {
            padding: 0 0.625rem;
            background: light-dark(#fee2e2, #7f1d1d);
            color: light-dark(#991b1b, #fecaca);
        }
        .priority[data-priority='Urgent'] {
            font-weight: 700;
            color: light-dark(#b91c1c, #fca5a5);
        }
        .priority[data-priority='High'] {
            font-weight: 600;
            color: light-dark(#b45309, #fcd34d);
        }
        .priority[data-priority='Low'] {
            color: var(--p-data-grid-muted-text-color);
        }
        .risk {
            position: relative;
            display: inline-flex;
            vertical-align: middle;
            align-items: center;
            width: 100%;
            height: 1.25rem;
            border-radius: 3px;
            background: color-mix(in srgb, var(--p-data-grid-text-color) 8%, transparent);
            overflow: hidden;
        }
        .risk i {
            position: absolute;
            inset: 0 auto 0 0;
            background: light-dark(#86efac, #166534);
        }
        .risk[data-level='mid'] i {
            background: light-dark(#fde68a, #92400e);
        }
        .risk[data-level='high'] i {
            background: light-dark(#fca5a5, #991b1b);
        }
        .risk b {
            position: relative;
            padding-inline-start: 0.35rem;
            font-size: 0.75rem;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class CaseRecordsDemo {
    readonly plugins = [columnResizePlugin(), editingPlugin(), dataGridWorker(), groupPlugin({ defaultExpandedDepth: 1 }), flashPlugin(), historyPlugin(), exportPlugin(), rowProxyPlugin({ capacity: 512 })];
    private readonly made = createCases();
    private entries = 0;

    readonly source = this.made.source;
    readonly rows: readonly CaseRow[] = [];
    readonly officers = this.made.officers;
    readonly statuses = STATUSES;
    readonly roles = [...ROLES];
    readonly role = signal<Role>('officer');
    readonly seesAll = computed(() => this.role() === 'supervisor' || this.role() === 'auditor');
    readonly roleNote = computed(() => ROLES.find((role) => role.value === this.role())!.note);
    readonly searchFields = computed(() => (this.role() === 'desk' ? ['type', 'status', 'office', 'assignee'] : ['type', 'status', 'office', 'assignee', 'applicant']));
    readonly filters = signal<DataGridFilterMeta>(PRESETS[0].filters);
    readonly sort = signal<readonly DataGridSortMeta[] | undefined>(sortOf(PRESETS[0]));
    readonly groupBy = signal<string[]>([]);
    readonly saved = signal<View[]>(loadViews());
    readonly views = computed(() => [...PRESETS, ...this.saved()]);
    readonly view = signal(PRESETS[0].name);
    readonly audit = signal<AuditEntry[]>([]);

    private readonly dayFormat = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    private readonly clockFormat = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    readonly caseText = (value: unknown) => (value == null ? '' : caseNo(Number(value)));
    readonly date = (value: unknown) => (value instanceof Date ? this.dayFormat.format(value) : '');
    readonly score = (value: unknown) => (value == null ? '' : Math.round(Number(value)).toString());
    readonly byPriority = (a: unknown, b: unknown) => PRIORITIES.indexOf(String(a)) - PRIORITIES.indexOf(String(b));
    readonly editable = (row: unknown, field: string): boolean => {
        const item = row as CaseRow;
        const role = this.role();

        if (role === 'auditor' || item.status === 'Closed') return false;

        if (role === 'desk') return field === 'assignee' && item.status === 'Intake';

        return role === 'supervisor' || item.type !== 'Investigation';
    };

    setRole(role: Role): void {
        this.role.set(role);
    }

    slaLevel(due: Date): 'overdue' | 'soon' | 'ok' {
        const days = Math.floor((due.getTime() - TODAY) / DAY);

        return days < 0 ? 'overdue' : days <= 3 ? 'soon' : 'ok';
    }

    slaText(due: Date): string {
        const days = Math.floor((due.getTime() - TODAY) / DAY);

        return days < 0 ? \`Overdue \${-days} d\` : days === 0 ? 'Due today' : \`\${days} d left\`;
    }

    mask(name: string): string {
        return name
            .split(' ')
            .map((part) => part[0] + '•'.repeat(Math.max(2, part.length - 1)))
            .join(' ');
    }

    initials(name: string): string {
        return name
            .split(' ')
            .map((part) => part[0])
            .join(' ');
    }

    applyView(name: string): void {
        const view = this.views().find((item) => item.name === name);

        if (!view) return;

        this.view.set(name);
        this.filters.set(view.filters);
        this.sort.set(sortOf(view));
        this.groupBy.set(view.groupBy);
    }

    saveView(name: string): void {
        const trimmed = name.trim();

        if (!trimmed || PRESETS.some((preset) => preset.name === trimmed)) return;

        const view: View = { name: trimmed, filters: this.filters(), sortField: this.sort()?.[0]?.field, sortOrder: this.sort()?.[0]?.order, groupBy: this.groupBy() };
        const views = [...this.saved().filter((item) => item.name !== trimmed), view];

        this.saved.set(views);
        this.view.set(trimmed);

        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(views));
        } catch {
            return;
        }
    }

    onCellEdit(event: DataGridCellEditEvent): void {
        applyColumnChanges(this.source, event.changes, (key) => Number(key) - 1);

        const at = this.clockFormat.format(new Date());
        const role = ROLES.find((item) => item.value === this.role())!.label;
        const added = event.changes.map((change) => ({
            id: ++this.entries,
            at,
            role,
            caseNo: caseNo(Number(change.key)),
            field: change.field === 'assignee' ? 'assigned' : change.field,
            from: String(change.oldValue ?? ''),
            to: String(change.value ?? ''),
            origin: event.origin
        }));

        this.audit.update((entries) => [...added.reverse(), ...entries].slice(0, 200));
    }
}`
    };
}
