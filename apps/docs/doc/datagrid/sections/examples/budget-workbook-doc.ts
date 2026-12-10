import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgExamplesWorkbookBudgetWorkbookDemo } from '../../demos/examples-workbook-budget-workbook-demo';

@Component({
    selector: 'dg-examples-budget-workbook-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgExamplesWorkbookBudgetWorkbookDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-budget-workbook-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="budget-workbook-try-it">Try it</h3>
            <ol>
                <li>Press one of the four checks to see only the rows that fail it, with the cell at fault marked.</li>
                <li>Double click a marked cell and correct it; the count under the grid drops.</li>
                <li>Press Set totals to the sum of their quarters to fix every wrong total in one step.</li>
                <li>Press Download the reviewed workbook to get the corrected sheets and a Changes sheet.</li>
            </ol>
            <h3 id="budget-workbook-how-it-is-built">How it is built</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/export'" fragment="import" class="doc-link">Import from Excel</a> for reading the file.</li>
                <li><a [routerLink]="'/datagrid/export'" fragment="excel" class="doc-link">Excel export</a> for writing it back.</li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="cell" class="doc-link">Editing</a> for the corrections.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExamplesBudgetWorkbookDoc {
    readonly demo0: Code = {
        typescript: `import { DecimalPipe } from '@angular/common';
import { afterNextRender, ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { applyCellChanges, type DataGridCellEditEvent, type DataGridColumnDef, DataGridImportError, DataGridParts, DataGridSortIconsUI, downloadDataGridExport, editingPlugin, readXlsx, writeXlsxWorkbook, type XlsxColumn, type XlsxSheetInput, type ZipCompressor } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';

type Row = Record<string, unknown> & { n: number };
type RuleId = 'sum' | 'negative' | 'blank' | 'code';

interface Edit {
    readonly n: number;
    readonly field: string;
    readonly from: unknown;
    readonly to: unknown;
    readonly at: number;
}

interface Sheet {
    readonly name: string;
    readonly columns: DataGridColumnDef[];
    readonly rows: Row[];
    readonly edits: ReadonlyMap<string, Edit>;
}

interface Report {
    readonly cells: Map<number, Map<string, RuleId>>;
    readonly rows: Record<RuleId, Set<number>>;
    readonly counts: Record<RuleId, number>;
    readonly open: number;
}

interface Source {
    readonly name: string;
    readonly bytes: number;
    readonly rows: number;
    readonly took: number;
}

const RULES: ReadonlyArray<{ readonly id: RuleId; readonly title: string }> = [
    { id: 'sum', title: 'Quarters do not add up to the total' },
    { id: 'negative', title: 'Negative amount among positive ones' },
    { id: 'blank', title: 'Empty cell in a filled column' },
    { id: 'code', title: 'Cost centre is not CC and four digits' }
];
const RULE_TITLES: Record<RuleId, string> = { sum: RULES[0].title, negative: RULES[1].title, blank: RULES[2].title, code: RULES[3].title };
const QUARTERS = ['q1', 'q2', 'q3', 'q4'];
const RARE = 0.02;
const LISTED = 40;
const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const WHOLE = new Intl.NumberFormat('en-US');
const AMOUNT = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const DAY = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' });
const deflate: ZipCompressor = async (chunks) => new Uint8Array(await new Response(new Blob([...chunks] as BlobPart[]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());

const REGIONS = ['EMEA', 'Americas', 'APAC'];
const LINES = 12_000;
const DEPARTMENTS = ['Engineering', 'Field Sales', 'Marketing', 'Customer Support', 'Finance', 'People', 'Legal', 'Facilities', 'IT Operations', 'Research', 'Procurement', 'Product', 'Security', 'Logistics'];
const ACCOUNTS = ['6100 Travel', '6210 Software licences', '6220 Cloud services', '6300 Contractors', '6410 Training', '6500 Events', '6610 Equipment', '6700 Office rent', '6810 Insurance', '6900 Recruiting', '7100 Freight', '7200 Utilities'];
const OWNERS = ['A. Lindqvist', 'B. Okafor', 'C. Marchetti', 'D. Yilmaz', 'E. Tanaka', 'F. Novak', 'G. Haddad', 'H. Brennan', 'I. Castillo', 'J. Sorensen', 'K. Mbeki', 'L. Arslan', 'M. Dubois', 'N. Ivanova', 'O. Fischer', 'P. Rao'];
const BUDGET_COLUMNS: readonly XlsxColumn[] = [
    { field: 'centre', title: 'Cost centre', type: 'string' },
    { field: 'department', title: 'Department', type: 'string' },
    { field: 'account', title: 'Account', type: 'string' },
    { field: 'owner', title: 'Owner', type: 'string' },
    { field: 'q1', title: 'Q1', type: 'number', format: '#,##0' },
    { field: 'q2', title: 'Q2', type: 'number', format: '#,##0' },
    { field: 'q3', title: 'Q3', type: 'number', format: '#,##0' },
    { field: 'q4', title: 'Q4', type: 'number', format: '#,##0' },
    { field: 'total', title: 'Total', type: 'number', format: '#,##0' },
    { field: 'approved', title: 'Approved on', type: 'date' },
    { field: 'recurring', title: 'Recurring', type: 'boolean' }
];

function mix(a: number, b: number): number {
    let h = Math.imul(a ^ Math.imul(b + 1, 0x9e3779b1), 0x85ebca6b);

    h ^= h >>> 15;
    h = Math.imul(h, 0xc2b2ae35);

    return (h ^ (h >>> 13)) >>> 0;
}

function budgetLine(region: number, index: number): unknown[] {
    const seed = region * 1_000_003 + index;
    const pick = (salt: number, size: number) => mix(seed, salt) % size;
    const digits = String(1000 + pick(1, 9000));
    const base = (20 + pick(2, 2400)) * 100;
    const quarters = [0, 1, 2, 3].map((q) => Math.round((base * (80 + pick(10 + q, 45))) / 10000) * 100);

    if (pick(20, 1100) === 0) quarters[pick(21, 4)] *= -1;

    const sum = quarters.reduce((a, b) => a + b, 0);

    return [
        pick(22, 900) === 0 ? (pick(23, 2) ? \`CC \${digits}\` : digits) : \`CC-\${digits}\`,
        DEPARTMENTS[pick(3, DEPARTMENTS.length)],
        ACCOUNTS[pick(4, ACCOUNTS.length)],
        pick(24, 700) === 0 ? null : OWNERS[pick(5, OWNERS.length)],
        ...quarters,
        pick(25, 300) === 0 ? sum + (pick(26, 2) ? 900 : -2700) : sum,
        new Date(2026, 8 + pick(6, 3), 1 + pick(7, 28)),
        pick(8, 10) < 6
    ];
}

function letters(index: number): string {
    let text = '';

    for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) text = String.fromCharCode(65 + ((n - 1) % 26)) + text;

    return text;
}

function blank(value: unknown): boolean {
    return value == null || value === '';
}

function same(a: unknown, b: unknown): boolean {
    if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();

    return (blank(a) && blank(b)) || Object.is(a, b);
}

function inspect(sheet: Sheet): Report {
    const cells = new Map<number, Map<string, RuleId>>();
    const rows: Record<RuleId, Set<number>> = { sum: new Set(), negative: new Set(), blank: new Set(), code: new Set() };
    const counts: Record<RuleId, number> = { sum: 0, negative: 0, blank: 0, code: 0 };

    const flag = (n: number, field: string, rule: RuleId) => {
        let own = cells.get(n);

        if (!own) cells.set(n, (own = new Map()));

        if (own.has(field)) return;

        own.set(field, rule);
        rows[rule].add(n);
        counts[rule]++;
    };

    const limit = sheet.rows.length * RARE;
    const fields = sheet.columns.map((column) => column.field);
    const has = (field: string) => fields.includes(field);
    const budget = has('total') && QUARTERS.every(has);
    const filled: string[] = [];
    const positive: string[] = [];

    for (const column of sheet.columns) {
        let empty = 0;
        let below = 0;

        for (const row of sheet.rows) {
            const value = row[column.field];

            if (blank(value)) empty++;
            else if (typeof value === 'number' && value < 0) below++;
        }

        if (empty > 0 && empty <= limit) filled.push(column.field);

        if (column.dataType === 'number' && below > 0 && below <= limit) positive.push(column.field);
    }

    for (const row of sheet.rows) {
        for (const field of positive) if ((row[field] as number) < 0) flag(row.n, field, 'negative');

        for (const field of filled) if (blank(row[field])) flag(row.n, field, 'blank');

        if (budget) {
            const values = QUARTERS.map((field) => row[field]);

            if (typeof row['total'] === 'number' && values.every((value) => typeof value === 'number') && Math.abs((values as number[]).reduce((a, b) => a + b, 0) - row['total']) > 0.5) flag(row.n, 'total', 'sum');
        }

        if (has('cost_centre') && !blank(row['cost_centre']) && !/^CC-\\d{4}$/.test(String(row['cost_centre']))) flag(row.n, 'cost_centre', 'code');
    }

    return { cells, rows, counts, open: counts.sum + counts.negative + counts.blank + counts.code };
}

@Component({
    selector: 'data-grid-budget-workbook-demo',
    imports: [DataGridParts, DataGridSortIconsUI, ButtonDirective, DecimalPipe],
    standalone: true,
    template: \`
        <section class="book" [class.over]="over()" (dragover)="hover($event)" (dragleave)="over.set(false)" (drop)="drop($event)">
            <header class="file">
                <i class="pi pi-file-excel file-icon" aria-hidden="true"></i>
                <div class="file-text">
                    <strong class="file-name">{{ source()?.name ?? 'No workbook yet' }}</strong>
                    @if (source(); as file) {
                        <span class="facts">
                            <span>{{ sheets().length }} {{ sheets().length === 1 ? 'sheet' : 'sheets' }}</span>
                            <span>{{ file.rows | number }} rows</span>
                            <span>{{ file.bytes / 1024 | number: '1.0-0' }} KB</span>
                            <span>read in {{ file.took | number }} ms</span>
                        </span>
                    }
                </div>
                <div class="file-actions">
                    <input #picker type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden (change)="choose(picker)" />
                    <button pButton type="button" severity="secondary" [outlined]="true" [attr.aria-disabled]="busy() ? 'true' : null" (click)="busy() || picker.click()"><i class="pi pi-upload" aria-hidden="true"></i>Open a workbook</button>
                    <button pButton severity="contrast" type="button" [attr.aria-disabled]="busy() || !sheets().length ? 'true' : null" (click)="download()"><i class="pi pi-download" aria-hidden="true"></i>Download the reviewed workbook</button>
                </div>
            </header>
            <p class="status" role="status">{{ status() }}</p>
            @if (sheet(); as current) {
                <p class="rail-title" id="bw-checks">
                    Checks
                    @if (open() === 0) {
                        <span class="pass"><i class="pi pi-check-circle" aria-hidden="true"></i>All pass</span>
                    } @else {
                        <span class="count">{{ open() | number }} {{ open() === 1 ? 'cell' : 'cells' }} in the workbook</span>
                    }
                </p>
                <ul class="rules" aria-labelledby="bw-checks">
                    @for (rule of rules; track rule.id) {
                        <li>
                            <button type="button" class="rule" [class.clear]="report().counts[rule.id] === 0" [attr.aria-pressed]="only() === rule.id" (click)="only.set(only() === rule.id ? null : rule.id)">
                                <span class="rule-title">{{ rule.title }}</span>
                                <span class="rule-count">{{ report().counts[rule.id] | number }}</span>
                            </button>
                            @if (rule.id === 'sum') {
                                <button pButton type="button" size="small" severity="secondary" [text]="true" class="fix" [disabled]="report().counts.sum === 0" (click)="fixTotals()">
                                    <i class="pi pi-wrench" aria-hidden="true"></i>
                                    @if (report().counts.sum > 0) {
                                        Set {{ report().counts.sum | number }} {{ report().counts.sum === 1 ? 'total' : 'totals' }} to the sum of their quarters
                                    } @else {
                                        Every total matches its quarters
                                    }
                                </button>
                            }
                        </li>
                    }
                </ul>
                <div class="sheet">
                    <p-data-grid-root #grid="pDataGrid" [data]="shown()" dataKey="n" [plugins]="plugins" editMode="cell" editTrigger="dblclick" [ariaLabel]="'Sheet ' + current.name" (cellEdit)="onCellEdit($event)" [rowHover]="true">
                        <p-data-grid-table-container>
                            <p-data-grid-table>
                                <p-data-grid-thead>
                                    <p-data-grid-thead-row>
                                        @for (column of columns(); track column.field) {
                                            @if (column.field === 'n') {
                                                <p-data-grid-thead-cell field="n" [dataType]="column.dataType" [width]="column.width" [editable]="column.editable"><p-data-grid-thead-title>Row</p-data-grid-thead-title></p-data-grid-thead-cell>
                                            } @else {
                                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [width]="column.width" [editable]="column.editable" [format]="column.format">
                                                    <p-data-grid-sort>
                                                        <p-data-grid-thead-title>{{ column.header ?? column.field }}</p-data-grid-thead-title>
                                                        <p-data-grid-sort-icons-ui />
                                                    </p-data-grid-sort>
                                                </p-data-grid-thead-cell>
                                            }
                                        }
                                    </p-data-grid-thead-row>
                                </p-data-grid-thead>
                                <p-data-grid-tbody>
                                    <p-data-grid-row *pDataGridRowDef="let row of shown()">
                                        @for (field of grid.renderedColumns(); track field) {
                                            @if (field === 'n') {
                                                <p-data-grid-cell field="n">
                                                    <span class="row-number">{{ row.n }}</span>
                                                </p-data-grid-cell>
                                            } @else {
                                                <p-data-grid-cell [field]="field" [class.flagged]="flagged(row.n, field)" [class.edited]="edited(row.n, field)" [attr.aria-description]="noteOf(row.n, field)">
                                                    <p-data-grid-cell-editor />
                                                </p-data-grid-cell>
                                            }
                                        }
                                    </p-data-grid-row>
                                </p-data-grid-tbody>
                                <p-data-grid-empty-tbody>No row of this sheet fails the check any more.</p-data-grid-empty-tbody>
                            </p-data-grid-table>
                        </p-data-grid-table-container>
                    </p-data-grid-root>
                    <div class="tabs" role="group" aria-label="Sheets of the workbook">
                        @for (item of sheets(); track item.name; let i = $index) {
                            <button type="button" class="tab" [attr.aria-pressed]="active() === i" (click)="show(i)">
                                {{ item.name }}
                                @if (reports()[i].open) {
                                    <span class="tab-count">{{ reports()[i].open | number }}</span>
                                }
                            </button>
                        }
                        <span class="tab-rows">{{ shown().length | number }} {{ only() ? 'of ' + (current.rows.length | number) + ' ' : '' }}rows</span>
                    </div>
                </div>
                <p class="rail-title" id="bw-edits">
                    Edits
                    <span class="count">{{ edits().length | number }}</span>
                    @if (edits().length) {
                        <button pButton type="button" size="small" severity="secondary" [text]="true" class="revert-all" (click)="revertAll()">Revert all</button>
                    }
                </p>
                @if (edits().length) {
                    <ol class="edits" aria-labelledby="bw-edits">
                        @for (edit of listed(); track edit.id) {
                            <li>
                                <span class="ref">
                                    <span class="ref-sheet">{{ edit.name }}</span> {{ edit.cell }}</span
                                >
                                <span class="change">
                                    <s>{{ edit.before }}</s> {{ edit.after }}</span
                                >
                                <button type="button" class="revert" [attr.aria-label]="'Revert ' + edit.ref" (click)="revert(edit.sheet, edit.n, edit.field)"><i class="pi pi-undo" aria-hidden="true"></i></button>
                            </li>
                        }
                    </ol>
                    @if (edits().length > listed().length) {
                        <p class="more">and {{ edits().length - listed().length | number }} earlier edits</p>
                    }
                } @else {
                    <p class="hint">Double click a cell to change it. Every edit is listed here, and the download carries them on a sheet of their own.</p>
                }
            }
        </section>
    \`,
    styles: \`
        .book {
            --flag: var(--p-amber-500);
            display: grid;
            gap: 0.75rem;
            border-radius: var(--p-content-border-radius);
            outline: 2px dashed transparent;
            outline-offset: 0.375rem;
        }
        .book.over {
            outline-color: var(--p-primary-color);
        }
        .file {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.75rem 1rem;
            padding: 0.75rem 1rem;
            border: 1px solid var(--p-content-border-color);
            border-radius: var(--p-content-border-radius);
            background: var(--p-content-background);
        }
        .file-icon {
            inline-size: 1.75rem;
            block-size: 1.75rem;
            color: var(--p-green-500);
        }
        .file-text {
            display: grid;
            gap: 0.125rem;
            flex: 1 1 14rem;
            min-inline-size: 0;
        }
        .file-name {
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
        .facts {
            display: flex;
            flex-wrap: wrap;
            gap: 0.125rem 1rem;
            font-size: 0.875rem;
            color: var(--p-text-muted-color);
            font-variant-numeric: tabular-nums;
        }
        .file-actions {
            display: flex;
            flex-wrap: wrap;
            gap: 0.5rem;
        }
        .status {
            margin: 0;
            min-block-size: 1lh;
            font-size: 0.875rem;
            color: var(--p-text-muted-color);
        }
        .rail-title {
            display: flex;
            align-items: baseline;
            gap: 0.5rem;
            margin: 0;
            font-weight: 600;
        }
        .count,
        .pass {
            font-size: 0.875rem;
            font-weight: 400;
            color: var(--p-text-muted-color);
            font-variant-numeric: tabular-nums;
        }
        .pass {
            display: inline-flex;
            align-items: center;
            gap: 0.25rem;
            color: var(--p-green-500);
        }
        .revert-all {
            margin-inline-start: auto;
        }
        .rules,
        .edits {
            display: grid;
            gap: 0.375rem;
            align-items: start;
            margin: 0;
            padding: 0;
            list-style: none;
        }
        .rules {
            grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
        }
        .edits {
            grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr));
            max-block-size: 9.5rem;
            overflow: auto;
        }
        .rule {
            display: flex;
            align-items: center;
            gap: 0.75rem;
            inline-size: 100%;
            min-block-size: 2.75rem;
            padding: 0.5rem 0.625rem;
            border: 1px solid var(--p-content-border-color);
            border-inline-start: 3px solid var(--flag);
            border-radius: var(--p-content-border-radius);
            background: var(--p-content-background);
            color: var(--p-text-color);
            font: inherit;
            font-size: 0.875rem;
            text-align: start;
            cursor: pointer;
        }
        .rule:hover {
            background: var(--p-content-hover-background);
        }
        .rule[aria-pressed='true'] {
            border-color: var(--p-primary-color);
            border-inline-start-color: var(--flag);
            background: var(--p-highlight-background);
            color: var(--p-highlight-color);
        }
        .rule.clear {
            border-inline-start-color: var(--p-green-500);
            color: var(--p-text-muted-color);
        }
        .rule:focus-visible,
        .tab:focus-visible,
        .revert:focus-visible {
            outline: 2px solid var(--p-primary-color);
            outline-offset: 2px;
        }
        .rule-title {
            flex: 1;
        }
        .rule-count {
            font-weight: 600;
            font-variant-numeric: tabular-nums;
        }
        .fix {
            margin-block-start: 0.125rem;
            text-align: start;
        }
        .edits li {
            display: grid;
            grid-template-columns: minmax(0, 1fr) auto;
            gap: 0 0.5rem;
            align-items: center;
            padding: 0.375rem 0.25rem 0.375rem 0.625rem;
            border-inline-start: 2px solid var(--p-primary-color);
            font-size: 0.875rem;
        }
        .ref {
            font-weight: 600;
            font-variant-numeric: tabular-nums;
        }
        .ref-sheet {
            font-weight: 400;
            color: var(--p-text-muted-color);
        }
        .change {
            grid-column: 1;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            font-variant-numeric: tabular-nums;
        }
        .change s {
            color: var(--p-text-muted-color);
        }
        .revert {
            grid-column: 2;
            grid-row: 1 / span 2;
            display: inline-grid;
            place-items: center;
            inline-size: 2rem;
            block-size: 2rem;
            border: 0;
            border-radius: var(--p-content-border-radius);
            background: transparent;
            color: var(--p-text-muted-color);
            cursor: pointer;
        }
        .revert:hover {
            background: var(--p-content-hover-background);
            color: var(--p-text-color);
        }
        .hint,
        .more {
            margin: 0;
            font-size: 0.875rem;
            color: var(--p-text-muted-color);
        }
        .sheet {
            min-inline-size: 0;
        }
        p-data-grid-table-container {
            block-size: 440px;
        }
        .row-number {
            color: var(--p-data-grid-muted-text-color);
            font-variant-numeric: tabular-nums;
        }
        p-data-grid-cell.flagged {
            background: color-mix(in srgb, var(--flag) 16%, transparent);
            box-shadow: inset 3px 0 0 var(--flag);
        }
        p-data-grid-cell.edited {
            box-shadow: inset 0 -2px 0 var(--p-primary-color);
        }
        p-data-grid-cell.flagged.edited {
            box-shadow:
                inset 3px 0 0 var(--flag),
                inset 0 -2px 0 var(--p-primary-color);
        }
        .tabs {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.25rem;
            padding-block-start: 0.375rem;
        }
        .tab {
            display: inline-flex;
            align-items: center;
            gap: 0.5rem;
            padding: 0.375rem 0.875rem;
            border: 1px solid var(--p-content-border-color);
            border-block-start-color: transparent;
            border-radius: 0 0 var(--p-content-border-radius) var(--p-content-border-radius);
            background: transparent;
            color: var(--p-text-muted-color);
            font: inherit;
            font-size: 0.875rem;
            cursor: pointer;
        }
        .tab:hover {
            color: var(--p-text-color);
        }
        .tab[aria-pressed='true'] {
            background: var(--p-content-background);
            border-block-end: 2px solid var(--p-green-500);
            color: var(--p-text-color);
            font-weight: 600;
        }
        .tab-count {
            padding-inline: 0.375rem;
            border-radius: 1rem;
            background: color-mix(in srgb, var(--flag) 22%, transparent);
            color: var(--p-text-color);
            font-size: 0.75rem;
            font-weight: 600;
            font-variant-numeric: tabular-nums;
        }
        .tab-rows {
            margin-inline-start: auto;
            font-size: 0.875rem;
            color: var(--p-text-muted-color);
            font-variant-numeric: tabular-nums;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class BudgetWorkbookDemo {
    readonly plugins = [editingPlugin()];
    readonly rules = RULES;
    readonly sheets = signal<Sheet[]>([]);
    readonly active = signal(0);
    readonly only = signal<RuleId | null>(null);
    readonly source = signal<Source | null>(null);
    readonly busy = signal(false);
    readonly over = signal(false);
    readonly status = signal('Writing a sample workbook of three sheets...');
    readonly sheet = computed<Sheet | undefined>(() => this.sheets()[this.active()]);
    readonly reports = computed(() => this.sheets().map((sheet) => this.reportOf(sheet)));
    readonly report = computed(() => this.reports()[this.active()]);
    readonly open = computed(() => this.reports().reduce((sum, report) => sum + report.open, 0));
    readonly shown = computed(() => {
        const sheet = this.sheet();
        const rule = this.only();

        if (!sheet) return [];

        if (!rule) return sheet.rows;

        const failing = this.report().rows[rule];

        return sheet.rows.filter((row) => failing.has(row.n));
    });
    readonly columns = computed(() => {
        const sheet = this.sheet();
        const rule = this.only();

        if (!sheet || !rule) return sheet?.columns ?? [];

        const failing = new Set<string>();

        for (const cells of this.report().cells.values()) for (const [field, failed] of cells) if (failed === rule) failing.add(field);

        const read = new Set(rule === 'sum' ? QUARTERS : []);
        const pick = (wanted: (field: string, index: number) => boolean) => sheet.columns.filter((column, index) => wanted(column.field, index));

        return [...pick((_, index) => index === 0), ...pick((field) => failing.has(field)), ...pick((field) => read.has(field)), ...pick((field, index) => index === 1 && !failing.has(field) && !read.has(field))];
    });
    readonly edits = computed(() =>
        this.sheets()
            .flatMap((sheet, index) => [...sheet.edits.values()].map((edit) => ({ edit, sheet, index })))
            .sort((a, b) => b.edit.at - a.edit.at)
    );
    readonly listed = computed(() =>
        this.edits()
            .slice(0, LISTED)
            .map(({ edit, sheet, index }) => {
                const position = sheet.columns.findIndex((column) => column.field === edit.field) - 1;

                return {
                    id: \`\${index}:\${edit.n}:\${edit.field}\`,
                    sheet: index,
                    n: edit.n,
                    field: edit.field,
                    name: sheet.name,
                    cell: \`\${letters(position)}\${edit.n}\`,
                    ref: \`\${sheet.name} \${letters(position)}\${edit.n}\`,
                    before: this.text(edit.from),
                    after: this.text(edit.to)
                };
            })
    );
    private readonly memo = new WeakMap<Sheet, Report>();
    private clock = 0;

    constructor() {
        afterNextRender(() => void this.sample());
    }

    flagged(n: number, field: string): boolean {
        return this.report().cells.get(n)?.has(field) ?? false;
    }

    edited(n: number, field: string): boolean {
        return this.sheet()?.edits.has(\`\${n}:\${field}\`) ?? false;
    }

    noteOf(n: number, field: string): string | null {
        const rule = this.report().cells.get(n)?.get(field);
        const notes = [rule ? \`Check: \${RULE_TITLES[rule]}.\` : '', this.edited(n, field) ? 'Edited.' : ''].filter(Boolean);

        return notes.length ? notes.join(' ') : null;
    }

    show(index: number): void {
        this.active.set(index);
        this.only.set(null);
    }

    hover(event: DragEvent): void {
        event.preventDefault();
        this.over.set(true);
    }

    async drop(event: DragEvent): Promise<void> {
        event.preventDefault();
        this.over.set(false);

        const file = event.dataTransfer?.files[0];

        if (file && !this.busy()) await this.load(file.name, new Uint8Array(await file.arrayBuffer()));
    }

    async choose(picker: HTMLInputElement): Promise<void> {
        const file = picker.files?.[0];

        picker.value = '';

        if (file) await this.load(file.name, new Uint8Array(await file.arrayBuffer()));
    }

    onCellEdit(event: DataGridCellEditEvent): void {
        this.apply(
            this.active(),
            event.changes.map((change) => ({ n: change.key as number, field: change.field, value: change.value as unknown }))
        );
    }

    fixTotals(): void {
        const sheet = this.sheet();

        if (!sheet) return;

        this.apply(
            this.active(),
            [...this.report().rows.sum].map((n) => ({ n, field: 'total', value: QUARTERS.reduce((sum, field) => sum + (sheet.rows[n - 2][field] as number), 0) }))
        );
        this.status.set('Totals set to the sum of their quarters. Each one is an edit that can be reverted.');
    }

    revert(index: number, n: number, field: string): void {
        const edit = this.sheets()[index]?.edits.get(\`\${n}:\${field}\`);

        if (edit) this.apply(index, [{ n, field, value: edit.from }]);
    }

    revertAll(): void {
        this.sheets().forEach((sheet, index) =>
            this.apply(
                index,
                [...sheet.edits.values()].map((edit) => ({ n: edit.n, field: edit.field, value: edit.from }))
            )
        );
    }

    async download(): Promise<void> {
        const sheets = this.sheets();
        const source = this.source();

        if (this.busy() || !sheets.length || !source) return;

        this.busy.set(true);

        const inputs: XlsxSheetInput[] = sheets.map((sheet) => {
            const columns: XlsxColumn[] = sheet.columns.slice(1).map((column) => ({
                field: column.field,
                title: column.header ?? column.field,
                type: column.dataType === 'number' || column.dataType === 'date' || column.dataType === 'boolean' ? column.dataType : 'string',
                format: column.dataType === 'number' ? '#,##0.##' : undefined
            }));

            return { name: sheet.name, columns, rowCount: sheet.rows.length, compress: deflate, row: (index: number) => ({ kind: 'data' as const, level: 0, values: columns.map((column) => sheet.rows[index][column.field]) }) };
        });
        const edits = this.edits();

        if (edits.length) {
            const columns: XlsxColumn[] = ['Sheet', 'Cell', 'Column', 'Before', 'After'].map((title) => ({ field: title.toLowerCase(), title, type: 'string' }));

            const line = ({ edit, sheet }: (typeof edits)[number]) => {
                const position = sheet.columns.findIndex((column) => column.field === edit.field);

                return [sheet.name, \`\${letters(position - 1)}\${edit.n}\`, sheet.columns[position].header ?? edit.field, this.text(edit.from), this.text(edit.to)];
            };

            inputs.push({ name: sheets.some((sheet) => sheet.name === 'Changes') ? 'Review changes' : 'Changes', columns, rowCount: edits.length, row: (index: number) => ({ kind: 'data' as const, level: 0, values: line(edits[index]) }) });
        }

        const bytes = await writeXlsxWorkbook(inputs);
        const fileName = source.name.replace(/(\\.xlsx)?$/i, '-reviewed.xlsx');

        downloadDataGridExport({ blob: new Blob([bytes as BlobPart], { type: XLSX_TYPE }), fileName });
        this.status.set(\`\${fileName} written: \${WHOLE.format(Math.round(bytes.length / 1024))} KB, \${inputs.length} sheets\${edits.length ? \`, the last one listing \${WHOLE.format(edits.length)} \${edits.length === 1 ? 'edit' : 'edits'}\` : ''}.\`);
        this.busy.set(false);
    }

    private async sample(): Promise<void> {
        const bytes = await writeXlsxWorkbook(REGIONS.map((name, region) => ({ name, columns: BUDGET_COLUMNS, rowCount: LINES, row: (index: number) => ({ kind: 'data' as const, level: 0, values: budgetLine(region, index) }), compress: deflate })));

        await this.load('budget-2027.xlsx', bytes);
    }

    private async load(name: string, bytes: Uint8Array): Promise<void> {
        this.busy.set(true);
        this.status.set(\`Reading \${name}...\`);

        const started = performance.now();

        try {
            const first = await readXlsx(bytes, { sheet: 0 });
            const reads = [first];

            for (let index = 1; index < first.sheets.length; index++) reads.push(await readXlsx(bytes, { sheet: index }));

            const sheets = reads.map((read): Sheet => {
                const columns: DataGridColumnDef[] = read.columns.map((column) => ({ ...column, width: column.dataType === 'string' ? 150 : 112, editable: true, format: column.dataType === 'date' ? { dateStyle: 'medium' } : undefined }));

                return {
                    name: read.sheet,
                    columns: [{ field: 'n', header: 'Row', dataType: 'number', width: 72, editable: false }, ...columns],
                    rows: read.rows.map((row, index) => Object.assign(row, { n: index + 2 })),
                    edits: new Map()
                };
            });
            const rows = sheets.reduce((sum, sheet) => sum + sheet.rows.length, 0);

            this.active.set(0);
            this.only.set(null);
            this.sheets.set(sheets);
            this.source.set({ name, bytes: bytes.length, rows, took: Math.round(performance.now() - started) });
            this.status.set(this.open() ? \`\${WHOLE.format(this.open())} \${this.open() === 1 ? 'cell fails' : 'cells fail'} a check. Press a check to see only its rows and the columns it reads.\` : 'Every check passes on this workbook.');
        } catch (error) {
            this.status.set(error instanceof DataGridImportError ? \`\${name} could not be read: \${error.message}\` : \`\${name} could not be read.\`);
        } finally {
            this.busy.set(false);
        }
    }

    private apply(index: number, changes: ReadonlyArray<{ n: number; field: string; value: unknown }>): void {
        if (!changes.length) return;

        this.sheets.update((sheets) =>
            sheets.map((sheet, at) => {
                if (at !== index) return sheet;

                const edits = new Map(sheet.edits);

                for (const { n, field, value } of changes) {
                    const id = \`\${n}:\${field}\`;
                    const from = edits.has(id) ? edits.get(id)!.from : sheet.rows[n - 2][field];

                    edits.delete(id);

                    if (!same(from, value)) edits.set(id, { n, field, from, to: value, at: ++this.clock });
                }

                return {
                    ...sheet,
                    edits,
                    rows: applyCellChanges(
                        sheet.rows,
                        changes.map(({ n, field, value }) => ({ key: n, field, value, oldValue: sheet.rows[n - 2][field] })),
                        'n',
                        (key) => (key as number) - 2
                    )
                };
            })
        );
    }

    private reportOf(sheet: Sheet): Report {
        let report = this.memo.get(sheet);

        if (!report) this.memo.set(sheet, (report = inspect(sheet)));

        return report;
    }

    private text(value: unknown): string {
        if (blank(value)) return 'empty';

        if (value instanceof Date) return DAY.format(value);

        if (typeof value === 'number') return AMOUNT.format(value);

        return typeof value === 'boolean' ? (value ? 'Yes' : 'No') : String(value);
    }
}`
    };
}
