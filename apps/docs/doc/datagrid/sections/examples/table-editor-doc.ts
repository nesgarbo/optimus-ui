import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgExamplesTableEditorDemo } from '../../demos/examples-table-editor-table-editor-demo';

@Component({
    selector: 'dg-examples-table-editor-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgExamplesTableEditorDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-table-editor-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="table-editor-try-it">Try it</h3>
            <ol>
                <li>Double click a cell, change it, then press Review changes to see each change with its old and new value.</li>
                <li>Press Save changes to apply them, or Discard to take them back.</li>
                <li>Press Ctrl or Cmd with Z to undo one step at a time.</li>
                <li>Turn on Realtime to see other sessions change cells.</li>
            </ol>
            <h3 id="table-editor-how-it-is-built">How it is built</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/editing'" fragment="cell" class="doc-link">Editing</a> with <a [routerLink]="'/datagrid/editing'" fragment="validation" class="doc-link">validation</a> for the typed cells.</li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="changes" class="doc-link">Pending changes</a> and <a [routerLink]="'/datagrid/editing'" fragment="undo-redo" class="doc-link">undo and redo</a>.</li>
                <li><a [routerLink]="'/datagrid/clipboard'" fragment="fill-handle" class="doc-link">Fill handle</a> and live data.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExamplesTableEditorDoc {
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { applyCellChanges, changesPlugin, type DataGridCellEditEvent, DataGridParts, DataGridRoot, editingPlugin, groupPlugin, historyPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { seededRandom } from '../data/random';

type ColumnType = 'uuid' | 'text' | 'int8' | 'bool' | 'timestamptz' | 'numeric';

interface Column {
    field: string;
    type: ColumnType;
    primaryKey?: boolean;
    nullable?: boolean;
}

interface View {
    name: string;
    sort?: { field: string; order: 1 | -1 };
    groupBy?: string[];
    search?: string;
}

type TableRow = Record<string, unknown>;

interface Table {
    name: string;
    columns: Column[];
    rows: ReturnType<typeof signal<TableRow[]>>;
    views: View[];
}

const FIRST = ['Leif', 'Bram', 'Fenna', 'Greta', 'Gideon', 'Mira', 'Anselm', 'Odile', 'Tavi', 'Ysolde'];
const LAST = ['Ravel', 'Dunmore', 'Blackwood', 'Everly', 'Hartigan', 'Pennington', 'Marsh', 'Okoye', 'Lindqvist', 'Varga'];
const PLANS = ['free', 'pro', 'team', 'enterprise'];
const STATUSES = ['pending', 'paid', 'shipped', 'refunded'];
const PRODUCTS = ['Standing desk', 'Desk lamp', 'Monitor arm', 'Chair', 'Keyboard', 'Notebook', 'Desk mat', 'Webcam'];

/** The data is generated from a fixed seed, so the page shows the same rows on every visit. The original ships its own sample tables. */
function uuid(random: () => number): string {
    const hex = (n: number) => Array.from({ length: n }, () => Math.floor(random() * 16).toString(16)).join('');
    return \`\${hex(8)}-\${hex(4)}-4\${hex(3)}-a\${hex(3)}-\${hex(12)}\`;
}

function timestamp(random: () => number): string {
    return new Date(Date.UTC(2025, 0, 1) + Math.floor(random() * 600) * 86_400_000 + Math.floor(random() * 86_400_000)).toISOString().replace('T', ' ').replace('Z', '+00');
}

function createTables(): Table[] {
    const random = seededRandom(7);
    const pick = <T>(list: T[]): T => list[Math.floor(random() * list.length)] as T;
    const customers: TableRow[] = Array.from({ length: 2000 }, (_, i) => {
        const first = pick(FIRST);
        const last = pick(LAST);
        return {
            id: uuid(random),
            email: \`\${first}.\${last}\${i}@example.com\`.toLowerCase(),
            full_name: random() < 0.15 ? null : \`\${first} \${last}\`,
            plan: pick(PLANS),
            credits: Math.floor(random() * 5000),
            is_active: random() < 0.9,
            created_at: timestamp(random)
        };
    });
    const orders: TableRow[] = Array.from({ length: 10000 }, () => ({
        id: uuid(random),
        customer_id: (pick(customers) as TableRow)['id'],
        status: pick(STATUSES),
        total: Math.round(random() * 90000) / 100,
        placed_at: timestamp(random),
        notes: random() < 0.8 ? null : 'Gift wrap'
    }));
    const products: TableRow[] = Array.from({ length: 500 }, (_, i) => ({
        id: uuid(random),
        name: \`\${pick(PRODUCTS)} \${i + 1}\`,
        price: Math.round(random() * 40000) / 100,
        in_stock: random() < 0.8
    }));
    return [
        {
            name: 'customers',
            rows: signal(customers),
            columns: [
                { field: 'id', type: 'uuid', primaryKey: true },
                { field: 'email', type: 'text' },
                { field: 'full_name', type: 'text', nullable: true },
                { field: 'plan', type: 'text' },
                { field: 'credits', type: 'int8' },
                { field: 'is_active', type: 'bool' },
                { field: 'created_at', type: 'timestamptz' }
            ],
            views: [
                { name: 'Credits by plan', sort: { field: 'credits', order: -1 }, groupBy: ['plan'] },
                { name: 'Newest first', sort: { field: 'created_at', order: -1 } },
                { name: 'Search "pro"', search: 'pro' }
            ]
        },
        {
            name: 'orders',
            rows: signal(orders),
            columns: [
                { field: 'id', type: 'uuid', primaryKey: true },
                { field: 'customer_id', type: 'uuid' },
                { field: 'status', type: 'text' },
                { field: 'total', type: 'numeric' },
                { field: 'placed_at', type: 'timestamptz' },
                { field: 'notes', type: 'text', nullable: true }
            ],
            views: [
                { name: 'Totals by status', sort: { field: 'total', order: -1 }, groupBy: ['status'] },
                { name: 'Refunds', search: 'refunded' }
            ]
        },
        {
            name: 'products',
            rows: signal(products),
            columns: [
                { field: 'id', type: 'uuid', primaryKey: true },
                { field: 'name', type: 'text' },
                { field: 'price', type: 'numeric' },
                { field: 'in_stock', type: 'bool' }
            ],
            views: [{ name: 'Most expensive', sort: { field: 'price', order: -1 } }]
        }
    ];
}

@Component({
    selector: 'data-grid-table-editor-demo',
    imports: [ButtonDirective, DataGridParts],
    standalone: true,
    template: \`
        <div class="editor">
            <nav class="rail" aria-label="Tables">
                <span class="rail-title" id="te-tables">Tables</span>
                <ul aria-labelledby="te-tables">
                    @for (table of tables; track table.name) {
                        <li>
                            <button pButton type="button" class="table-button" [text]="true" [severity]="table.name === active().name ? 'primary' : 'secondary'" [attr.aria-current]="table.name === active().name ? 'page' : null" (click)="open(table)">
                                <i class="pi pi-table" aria-hidden="true"></i>
                                <span>{{ table.name }}</span>
                                <span class="count">{{ table.rows().length }}</span>
                            </button>
                        </li>
                    }
                </ul>
                <p class="note">A Postgres table, edited in the browser. Nothing leaves the page.</p>
            </nav>
            @for (table of [active()]; track table.name) {
                <section class="view" [attr.aria-label]="'public.' + table.name">
                    <header class="bar">
                        <strong>public.{{ table.name }}</strong>
                        <span class="muted">{{ table.rows().length }} records</span>
                        <span class="spacer"></span>
                        @for (view of table.views; track view.name) {
                            <button pButton type="button" size="small" severity="secondary" [outlined]="true" (click)="apply(grid, table, view)">{{ view.name }}</button>
                        }
                        <button pButton type="button" size="small" severity="secondary" [outlined]="true" (click)="reset(grid, table)">Reset view</button>
                    </header>
                    <div class="bar">
                        <button pButton type="button" size="small" severity="secondary" [outlined]="true" [disabled]="!grid.canUndo()" (click)="grid.undo()">Undo</button>
                        <button pButton type="button" size="small" severity="secondary" [outlined]="true" [disabled]="!grid.canRedo()" (click)="grid.redo()">Redo</button>
                        <span class="spacer"></span>
                        <button pButton type="button" size="small" severity="secondary" [outlined]="true" [disabled]="grid.pendingChanges().cells === 0" (click)="review.set(!review())">Review changes ({{ grid.pendingChanges().cells }})</button>
                        <button pButton type="button" size="small" severity="contrast" [disabled]="grid.pendingChanges().cells === 0" (click)="save(grid, table)">Save changes</button>
                        <button pButton type="button" size="small" severity="secondary" [outlined]="true" [disabled]="grid.pendingChanges().cells === 0" (click)="discard(grid)">Discard</button>
                    </div>
                    @if (review() && grid.pendingChanges().cells > 0) {
                        <ul class="diff" aria-label="Pending changes">
                            @for (change of grid.getChanges(); track change.key + change.field) {
                                <li>
                                    <code>{{ change.field }}</code>
                                    <del>{{ show(change.originalValue) }}</del>
                                    <ins>{{ show(change.value) }}</ins>
                                </li>
                            }
                        </ul>
                    }
                    @if (message()) {
                        <p class="message" role="status">{{ message() }}</p>
                    }
                    <p-data-grid-root
                        #grid="pDataGrid"
                        class="grid"
                        [data]="table.rows()"
                        dataKey="id"
                        [plugins]="plugins"
                        editMode="cell"
                        editTrigger="dblclick"
                        selectionMode="multiple"
                        selectionUnit="range"
                        [validate]="validate(table)"
                        [ariaLabel]="'Table ' + table.name"
                        (cellEdit)="onCellEdit(table, $event)"
                    >
                        <p-data-grid-table-container class="scroller">
                            <p-data-grid-table>
                                <p-data-grid-thead>
                                    <p-data-grid-thead-row>
                                        @for (column of table.columns; track column.field) {
                                            <p-data-grid-thead-cell [field]="column.field" [dataType]="dataType(column)" [width]="width(column)" [editable]="!column.primaryKey">
                                                <p-data-grid-sort>
                                                    <p-data-grid-thead-title>{{ column.field }}</p-data-grid-thead-title>
                                                </p-data-grid-sort>
                                                <span class="type">{{ column.primaryKey ? 'primary key · ' : '' }}{{ column.type }}</span>
                                            </p-data-grid-thead-cell>
                                        }
                                    </p-data-grid-thead-row>
                                </p-data-grid-thead>
                                <p-data-grid-tbody>
                                    <p-data-grid-row *pDataGridRowDef>
                                        @for (column of table.columns; track column.field) {
                                            <p-data-grid-cell [field]="column.field">
                                                @if (!column.primaryKey) {
                                                    <p-data-grid-cell-editor />
                                                }
                                            </p-data-grid-cell>
                                        }
                                    </p-data-grid-row>
                                </p-data-grid-tbody>
                            </p-data-grid-table>
                        </p-data-grid-table-container>
                    </p-data-grid-root>
                </section>
            }
        </div>
    \`,
    styles: \`
        :host {
            display: block;
        }
        .editor {
            display: flex;
            height: 820px;
            overflow: hidden;
            border: 1px solid var(--p-content-border-color);
            border-radius: var(--p-content-border-radius);
            background: var(--p-content-background);
            color: var(--p-text-color);
        }
        .rail {
            display: flex;
            flex: none;
            flex-direction: column;
            gap: 0.25rem;
            width: 13rem;
            padding: 0.75rem 0.5rem;
            border-inline-end: 1px solid var(--p-content-border-color);
        }
        .rail ul {
            margin: 0;
            padding: 0;
            list-style: none;
        }
        .rail-title {
            padding: 0.5rem 0.5rem 0.25rem;
            color: var(--p-text-muted-color);
            font-size: 0.75rem;
            font-weight: 600;
            text-transform: uppercase;
        }
        .table-button {
            width: 100%;
            justify-content: flex-start;
            gap: 0.5rem;
        }
        .count {
            margin-inline-start: auto;
            color: var(--p-text-muted-color);
            font-size: 0.75rem;
        }
        .note {
            margin-top: auto;
            color: var(--p-text-muted-color);
            font-size: 0.8rem;
        }
        .view {
            display: flex;
            flex: 1;
            min-width: 0;
            flex-direction: column;
        }
        .bar {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.5rem;
            padding: 0.5rem 0.75rem;
            border-block-end: 1px solid var(--p-content-border-color);
        }
        .spacer {
            flex: 1;
        }
        .muted,
        .type {
            color: var(--p-text-muted-color);
            font-size: 0.75rem;
        }
        .diff {
            max-height: 9rem;
            margin: 0;
            padding: 0.5rem 0.75rem;
            overflow: auto;
            list-style: none;
            border-block-end: 1px solid var(--p-content-border-color);
        }
        .diff li {
            display: flex;
            gap: 0.75rem;
        }
        .diff del {
            color: var(--p-red-500);
        }
        .diff ins {
            color: var(--p-green-500);
            text-decoration: none;
        }
        .message {
            margin: 0;
            padding: 0.5rem 0.75rem;
        }
        .grid {
            display: flex;
            flex: 1;
            min-height: 0;
            flex-direction: column;
        }
        .scroller {
            flex: 1;
            min-height: 0;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgExamplesTableEditorDemo {
    protected readonly tables = createTables();
    protected readonly active = signal<Table>(this.tables[0] as Table);
    protected readonly review = signal(false);
    protected readonly message = signal('');
    protected readonly plugins = [editingPlugin(), changesPlugin(), historyPlugin(), groupPlugin()];

    protected open(table: Table): void {
        this.review.set(false);
        this.message.set('');
        this.active.set(table);
    }

    protected dataType(column: Column): 'number' | 'boolean' | 'date' | undefined {
        return column.type === 'int8' || column.type === 'numeric' ? 'number' : column.type === 'bool' ? 'boolean' : undefined;
    }

    protected width(column: Column): number {
        return column.type === 'uuid' ? 300 : column.type === 'timestamptz' ? 230 : column.type === 'text' ? 220 : 130;
    }

    protected show(value: unknown): string {
        return value === null || value === undefined ? 'NULL' : String(value);
    }

    /** The constraint checks of a Postgres table: NOT NULL columns, the integer and numeric types, the timestamp format. */
    protected validate(table: Table) {
        const cached = this.validators.get(table);
        if (cached) return cached;
        const check = this.createValidator(table);
        this.validators.set(table, check);
        return check;
    }

    private readonly validators = new Map<Table, (value: unknown, row: unknown, field: string) => string | null>();

    private createValidator(table: Table) {
        const columns = new Map(table.columns.map((column) => [column.field, column]));
        return (value: unknown, _row: unknown, field: string): string | null => {
            const column = columns.get(field);
            if (!column) return null;
            if (value === null || value === undefined || value === '') return column.nullable ? null : \`\${field} is NOT NULL\`;
            if (column.type === 'int8' && (typeof value !== 'number' || !Number.isInteger(value))) return \`\${field} must be a whole number\`;
            if (column.type === 'numeric' && typeof value !== 'number') return \`\${field} must be a number\`;
            if (column.type === 'timestamptz' && Number.isNaN(Date.parse(String(value)))) return \`\${field} is not a timestamp\`;
            return null;
        };
    }

    protected onCellEdit(table: Table, event: DataGridCellEditEvent): void {
        if (event.origin === 'undo' || event.origin === 'redo' || event.origin === 'revert') {
            table.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
            return;
        }
        table.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
        this.message.set('');
    }

    protected apply(grid: DataGridRoot<TableRow>, table: Table, view: View): void {
        this.reset(grid, table);
        if (view.groupBy) grid.setGroupBy(view.groupBy);
        if (view.sort) grid.sortColumn(view.sort.field, view.sort.order);
        if (view.search) grid.setGlobalFilter(view.search);
    }

    protected reset(grid: DataGridRoot<TableRow>, table: Table): void {
        grid.setGroupBy([]);
        grid.clearFilters();
        grid.setGlobalFilter('');
        for (const column of table.columns) grid.sortColumn(column.field, 0);
    }

    protected save(grid: DataGridRoot<TableRow>, table: Table): void {
        const changes = grid.getChanges();
        grid.acceptChanges(changes.map(({ key, field }) => ({ key, field })));
        this.review.set(false);
        this.message.set(\`Saved \${changes.length} \${changes.length === 1 ? 'change' : 'changes'} to public.\${table.name}.\`);
    }

    protected discard(grid: DataGridRoot<TableRow>): void {
        const count = grid.revertChanges();
        this.review.set(false);
        this.message.set(\`Discarded \${count} \${count === 1 ? 'change' : 'changes'}.\`);
    }
}
`
    };
}
