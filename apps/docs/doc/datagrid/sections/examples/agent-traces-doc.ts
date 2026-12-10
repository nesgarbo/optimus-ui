import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgExamplesAiAgentTracesDemo } from '../../demos/examples-ai-agent-traces-demo';

@Component({
    selector: 'dg-examples-agent-traces-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgExamplesAiAgentTracesDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-agent-traces-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="agent-traces-try-it">Try it</h3>
            <ol>
                <li>Expand a run to see its spans in the order they ran, each with a bar on the run's timeline.</li>
                <li>Open a span's panel to read its input and output.</li>
                <li>Start the arrivals: new runs land at the top while the open runs stay open.</li>
                <li>Tick error in the Status list to see each failed span under its run.</li>
            </ol>
            <h3 id="agent-traces-how-it-is-built">How it is built</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/tree'" fragment="overview" class="doc-link">Tree</a> for runs and their spans.</li>
                <li><a [routerLink]="'/datagrid/row-detail'" fragment="overview" class="doc-link">Row detail</a> for the span panels.</li>
                <li>Live data for the arrivals.</li>
                <li><a [routerLink]="'/datagrid/tree'" fragment="lazy" class="doc-link">Lazy tree</a> for a trace store too large to load at once.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExamplesAgentTracesDoc {
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { columnResizePlugin, type DataGridKey, DataGridParts, DataGridRoot, DataGridRowToggleIconsUI, DataGridSortIconsUI, DataGridUIModule, detailPlugin, exportPlugin, flashPlugin, liveDataPlugin, treePlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { personName, pick } from '../data/people';
import { seededRandom } from '../data/random';

type Kind = 'run' | 'llm' | 'tool' | 'retrieval' | 'guard';
type Status = 'ok' | 'error' | 'retried' | 'running';

interface Span {
    id: number;
    parent: number | null;
    kind: Kind;
    name: string;
    status: Status;
    user: string;
    model: string;
    started: Date;
    offset: number;
    duration: number;
    runLength: number;
    seq: number;
    tokensIn: number;
    tokensOut: number;
    cost: number;
    input: string;
    output: string;
}

const RUNS = 600;
const AGENTS = ['Support triage agent', 'Refund assistant', 'Code review agent', 'Research planner', 'Onboarding guide'];
const MODELS = ['Orion 34B', 'Kestrel Pro', 'Halcyon 2'];
const TOOLS = ['search_orders', 'fetch_policy', 'create_ticket', 'run_tests', 'read_file', 'send_email', 'lookup_customer', 'calculate'];
const RETRIEVALS = ['knowledge base', 'ticket history', 'product sheets', 'policy documents'];
const TICK_MS = 1200;
const BASE = new Date(2026, 9, 31, 9, 0, 0).getTime();

function spansOf(random: () => number, firstId: number, startedAt: number): { spans: Span[]; nextId: number } {
    let id = firstId;
    const runId = id++;
    const agent = pick(random, AGENTS);
    const model = pick(random, MODELS);
    const steps = 3 + Math.floor(random() * 6);
    const spans: Span[] = [];
    const children: Span[] = [];
    let offset = 0;
    let tokensIn = 0;
    let tokensOut = 0;
    let cost = 0;
    let failed = false;

    for (let s = 0; s < steps; s++) {
        const roll = random();
        const kind: Kind = s === 0 || roll < 0.45 ? 'llm' : roll < 0.75 ? 'tool' : roll < 0.9 ? 'retrieval' : 'guard';
        const duration = kind === 'llm' ? 400 + Math.floor(random() * 2600) : kind === 'tool' ? 80 + Math.floor(random() * 900) : 60 + Math.floor(random() * 400);
        const error = !failed && random() < 0.02;
        const retried = !error && random() < 0.08;
        const spanIn = kind === 'llm' ? 500 + Math.floor(random() * 3000) : 0;
        const spanOut = kind === 'llm' ? 50 + Math.floor(random() * 600) : 0;
        const spanCost = kind === 'llm' ? Math.round(((spanIn + spanOut * 3) / 1000) * 0.0018 * 1_000_000) / 1_000_000 : 0;
        const name = kind === 'llm' ? (s === 0 ? 'Plan the reply' : 'Draft the next step') : kind === 'tool' ? pick(random, TOOLS) : kind === 'retrieval' ? \`Retrieve from \${pick(random, RETRIEVALS)}\` : 'Policy guard';

        children.push({
            id: id++,
            parent: runId,
            kind,
            name,
            status: error ? 'error' : retried ? 'retried' : 'ok',
            user: '',
            model: kind === 'llm' ? model : '',
            started: new Date(startedAt + offset),
            offset,
            duration,
            runLength: 0,
            seq: offset,
            tokensIn: spanIn,
            tokensOut: spanOut,
            cost: spanCost,
            input: kind === 'tool' ? \`{ "query": "order 48\${Math.floor(random() * 900) + 100}" }\` : kind === 'llm' ? 'messages: 4, temperature: 0.2' : kind === 'retrieval' ? 'top_k: 6, filter: current' : 'rules: pii, refunds',
            output: error
                ? 'TimeoutError: upstream did not answer within 8 s'
                : kind === 'tool'
                  ? '{ "status": "found", "rows": 1 }'
                  : kind === 'llm'
                    ? 'A short reply with the next action.'
                    : kind === 'retrieval'
                      ? '6 passages, best score 0.81'
                      : 'allowed'
        });
        offset += duration + (retried ? duration : 0);
        tokensIn += spanIn;
        tokensOut += spanOut;
        cost += spanCost;

        if (error) {
            failed = true;
            break;
        }
    }

    const run: Span = {
        id: runId,
        parent: null,
        kind: 'run',
        name: agent,
        status: failed ? 'error' : 'ok',
        user: personName(random),
        model,
        started: new Date(startedAt),
        offset: 0,
        duration: offset,
        runLength: offset,
        seq: -startedAt,
        tokensIn,
        tokensOut,
        cost: Math.round(cost * 1_000_000) / 1_000_000,
        input: 'User message and the account context',
        output: failed ? 'Escalated to a person' : 'Reply sent'
    };

    spans.push(run);

    for (const child of children) spans.push({ ...child, runLength: offset });

    return { spans, nextId: id };
}

function createTraces(): { rows: Span[]; nextId: number } {
    const random = seededRandom(53);
    const rows: Span[] = [];
    let nextId = 1;

    for (let r = 0; r < RUNS; r++) {
        const made = spansOf(random, nextId, BASE + r * 17_000);

        rows.push(...made.spans);
        nextId = made.nextId;
    }

    return { rows, nextId };
}

@Component({
    selector: 'data-grid-agent-traces-demo',
    imports: [DataGridRowToggleIconsUI, DataGridSortIconsUI, DataGridParts, DataGridUIModule, ButtonDirective],
    standalone: true,
    template: \`
        <p-data-grid-root
            #grid="pDataGrid"
            [data]="rows"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="Agent run traces"
            [prepareKeys]="true"
            liveSort="deferred"
            [sort]="[{ field: 'seq', order: 1 }]"
            [rowClassName]="rowClass"
            [detailHeight]="96"
            [(expandedRows)]="open"
            [resizableColumns]="true"
            density="compact"
        >
            <p-data-grid-toolbar-ui fileName="traces">
                <button pButton type="button" class="feed" [severity]="running() ? 'secondary' : 'contrast'" [outlined]="running()" [attr.data-running]="running()" (click)="toggle()">
                    @if (running()) {
                        <i class="pi pi-pause" aria-hidden="true"></i>
                    } @else {
                        <i class="pi pi-play" aria-hidden="true"></i>
                    }
                    {{ running() ? 'Pause arrivals' : 'Start arrivals' }}
                </button>
                <button pButton type="button" severity="secondary" [outlined]="true" (click)="grid.expandAllRows()"><i class="pi pi-angle-double-down" aria-hidden="true"></i> Expand all</button>
                <button pButton type="button" severity="secondary" [outlined]="true" (click)="grid.collapseAllRows()"><i class="pi pi-angle-double-up" aria-hidden="true"></i> Collapse all</button>
                <span class="rate" role="status">
                    <b>{{ runs() }}</b> runs, <b>{{ errors() }}</b> with an error</span
                >
            </p-data-grid-toolbar-ui>
            <div class="desk">
                <p-data-grid-table-container [style.height]="'var(--demo-grid-height, 540px)'">
                    <p-data-grid-new-rows />
                    <p-data-grid-table>
                        <p-data-grid-thead>
                            <p-data-grid-thead-row>
                                <p-data-grid-thead-cell field="name" [width]="260" frozen="start">
                                    <p-data-grid-sort><p-data-grid-thead-title>Run and spans</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="kind" [width]="90">
                                    <p-data-grid-sort><p-data-grid-thead-title>Kind</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="status" [width]="130">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Status</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="timeline" [width]="220" [sortable]="false" [exportable]="false"><p-data-grid-thead-title>Timeline</p-data-grid-thead-title></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="duration" dataType="number" [width]="140" [valueFormatter]="ms" align="end">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Duration</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="started" dataType="date" [width]="100" [valueFormatter]="time">
                                    <p-data-grid-sort><p-data-grid-thead-title>Started</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="model" [width]="126">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Model</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="tokensIn" dataType="number" [width]="90">
                                    <p-data-grid-sort><p-data-grid-thead-title>In</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="tokensOut" dataType="number" [width]="90">
                                    <p-data-grid-sort><p-data-grid-thead-title>Out</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="cost" dataType="number" [width]="110" [valueFormatter]="dollars" align="end">
                                    <p-data-grid-sort><p-data-grid-thead-title>Cost</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="user" [width]="160"><p-data-grid-thead-title>User</p-data-grid-thead-title></p-data-grid-thead-cell>
                            </p-data-grid-thead-row>
                        </p-data-grid-thead>
                        <p-data-grid-tbody>
                            <p-data-grid-row *pDataGridRowDef="let row of rows">
                                @for (field of grid.renderedColumns(); track $index) {
                                    @switch (field) {
                                        @case ('name') {
                                            <p-data-grid-cell [field]="field">
                                                <span class="line" [class.child]="row.kind !== 'run'">
                                                    <p-data-grid-row-toggle [target]="row.kind === 'run' ? 'node' : 'detail'"><p-data-grid-row-toggle-icons-ui /></p-data-grid-row-toggle>
                                                    <span class="name" [attr.data-kind]="row.kind">{{ row.name }}</span>
                                                </span>
                                            </p-data-grid-cell>
                                        }
                                        @case ('kind') {
                                            <p-data-grid-cell [field]="field">
                                                <span class="kind" [attr.data-kind]="row.kind">{{ row.kind }}</span>
                                            </p-data-grid-cell>
                                        }
                                        @case ('status') {
                                            <p-data-grid-cell [field]="field">
                                                <span class="chip" [attr.data-status]="row.status">{{ row.status }}</span>
                                            </p-data-grid-cell>
                                        }
                                        @case ('timeline') {
                                            <p-data-grid-cell [field]="field">
                                                <span class="timeline" role="img" [attr.aria-label]="timelineLabel(row)" [attr.data-kind]="row.kind" [attr.data-status]="row.status">
                                                    <i [style.left.%]="row.runLength ? (row.offset / row.runLength) * 100 : 0" [style.width.%]="row.runLength ? Math.max(1.5, (row.duration / row.runLength) * 100) : 100"></i>
                                                </span>
                                            </p-data-grid-cell>
                                        }
                                        @default {
                                            <p-data-grid-cell [field]="field" />
                                        }
                                    }
                                }
                            </p-data-grid-row>
                            <ng-template pDataGridDetailRowDef let-item let-panel="panel">
                                <div class="panel">
                                    <dl>
                                        <dt>Input</dt>
                                        <dd>
                                            <code>{{ item.input }}</code>
                                        </dd>
                                        <dt>Output</dt>
                                        <dd>
                                            <code>{{ item.output }}</code>
                                        </dd>
                                    </dl>
                                    <button pButton type="button" severity="secondary" [text]="true" size="small" tabindex="-1" (click)="panel.collapse()"><i class="pi pi-times" aria-hidden="true"></i> Close</button>
                                </div>
                            </ng-template>
                        </p-data-grid-tbody>
                        <p-data-grid-empty-tbody>
                            <ng-template pDataGridEmptyDef let-filtered="filtered">{{ filtered ? 'No runs match the search and filters' : 'No runs yet' }}</ng-template>
                        </p-data-grid-empty-tbody>
                    </p-data-grid-table>
                </p-data-grid-table-container>
                <aside class="side" aria-label="Status filter">
                    <h3>Status</h3>
                    <p-data-grid-set-filter-ui field="status" display="row" [scrollHeight]="160" />
                    <h3>Kind</h3>
                    <p-data-grid-set-filter-ui field="kind" display="row" [scrollHeight]="200" />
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
        .desk {
            display: grid;
            grid-template-columns: minmax(0, 1fr) auto;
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
            gap: 0.5rem;
            padding: 0.75rem;
            border: 1px solid var(--p-data-grid-border-color);
            border-radius: var(--p-data-grid-border-radius, 6px);
            margin: 0.75rem 0.75rem 0.75rem 0;
        }
        @container (max-width: 1100px) {
            .side {
                margin: 0 0.75rem 0.75rem;
            }
        }
        .side h3 {
            margin: 0;
            font-size: 0.8125rem;
            color: var(--p-data-grid-muted-text-color);
        }
        .rate {
            flex: 1 1 12rem;
            min-inline-size: 0;
            color: var(--p-data-grid-muted-text-color);
            text-align: end;
        }
        .rate b {
            font-variant-numeric: tabular-nums;
            font-weight: 600;
            color: var(--p-data-grid-text-color);
        }
        .line {
            display: inline-flex;
            align-items: center;
            min-width: 0;
        }
        .line.child {
            padding-inline-start: 1.5rem;
        }
        .name {
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
        .name[data-kind='run'] {
            font-weight: 600;
        }
        .kind {
            font-family: ui-monospace, Menlo, monospace;
            font-size: 0.75rem;
            color: var(--p-data-grid-muted-text-color);
        }
        .chip {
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
        .chip[data-status='ok'] {
            background: light-dark(#dcfce7, #14532d);
            color: light-dark(#166534, #bbf7d0);
        }
        .chip[data-status='retried'] {
            background: light-dark(#fef3c7, #713f12);
            color: light-dark(#92400e, #fde68a);
        }
        .chip[data-status='error'] {
            background: light-dark(#fee2e2, #7f1d1d);
            color: light-dark(#991b1b, #fecaca);
        }
        .timeline {
            position: relative;
            display: inline-block;
            vertical-align: middle;
            width: 100%;
            height: 0.8rem;
            border-radius: 2px;
            background: color-mix(in srgb, var(--p-data-grid-text-color) 6%, transparent);
        }
        .timeline i {
            position: absolute;
            top: 0;
            bottom: 0;
            border-radius: 2px;
            background: light-dark(#6366f1, #a5b4fc);
        }
        .timeline[data-kind='tool'] i {
            background: light-dark(#0d9488, #5eead4);
        }
        .timeline[data-kind='retrieval'] i {
            background: light-dark(#7c3aed, #a78bfa);
        }
        .timeline[data-kind='guard'] i {
            background: light-dark(#64748b, #cbd5e1);
        }
        .timeline[data-kind='run'] i {
            background: color-mix(in srgb, var(--p-data-grid-text-color) 45%, transparent);
        }
        .timeline[data-status='error'] i {
            background: light-dark(#dc2626, #f87171);
        }
        :host ::ng-deep .failed-run [data-part='cell'][data-field='name'] {
            box-shadow: inset 3px 0 0 light-dark(#dc2626, #f87171);
        }
        .panel {
            display: flex;
            gap: 1.5rem;
            align-items: start;
            padding: 0.5rem 0.75rem;
        }
        .panel dl {
            display: grid;
            grid-template-columns: auto 1fr;
            gap: 0.25rem 1rem;
            margin: 0;
            font-size: 0.8125rem;
        }
        .panel dt {
            color: var(--p-data-grid-muted-text-color);
        }
        .panel dd {
            margin: 0;
        }
        .panel code {
            font-size: 0.75rem;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class AgentTracesDemo {
    readonly plugins = [columnResizePlugin(), treePlugin({ parentKey: 'parent', defaultExpandedDepth: 0, filterMode: 'strict' }), detailPlugin(), liveDataPlugin({ pauseButton: true }), flashPlugin(), exportPlugin()];
    private readonly grid = viewChild.required<DataGridRoot>('grid');
    private readonly random = seededRandom(29);
    private timer: ReturnType<typeof setInterval> | null = null;
    private nextId: number;
    private clock = BASE + RUNS * 17_000;

    readonly rows: Span[];
    readonly open = signal<readonly DataGridKey[]>([]);
    readonly running = signal(false);
    readonly runs = signal(RUNS);
    readonly errors = signal(0);
    readonly Math = Math;
    readonly timelineLabel = (span: Span) => (span.kind === 'run' ? \`the whole run, \${this.ms(span.duration)}\` : \`starts at \${this.ms(span.offset)}, lasts \${this.ms(span.duration)} of \${this.ms(span.runLength)}\`);
    readonly rowClass = (data: unknown) => {
        const span = data as Span;

        return span.kind === 'run' && span.status === 'error' ? 'failed-run' : undefined;
    };
    private readonly money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', minimumFractionDigits: 4, maximumFractionDigits: 4 });
    private readonly clockFormat = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    readonly dollars = (value: unknown) => (value == null || value === 0 ? '' : this.money.format(Number(value)));
    readonly ms = (value: unknown) => (value == null ? '' : Number(value) >= 1000 ? \`\${(Number(value) / 1000).toFixed(2)} s\` : \`\${value} ms\`);
    readonly time = (value: unknown) => (value instanceof Date ? this.clockFormat.format(value) : '');

    constructor() {
        const made = createTraces();

        this.rows = made.rows;
        this.nextId = made.nextId;
        this.errors.set(this.rows.filter((span) => span.kind === 'run' && span.status === 'error').length);
        inject(DestroyRef).onDestroy(() => this.stop());
    }

    toggle(): void {
        if (this.running()) this.stop();
        else this.start();
    }

    private start(): void {
        this.running.set(true);
        this.timer = setInterval(() => {
            this.clock += 17_000;

            const made = spansOf(this.random, this.nextId, this.clock);

            this.nextId = made.nextId;
            this.grid()
                .applyTransactionAsync({ add: made.spans })
                .catch(() => undefined);
            this.runs.update((count) => count + 1);

            if (made.spans[0].status === 'error') this.errors.update((count) => count + 1);
        }, TICK_MS);
    }

    private stop(): void {
        if (this.timer !== null) clearInterval(this.timer);

        this.timer = null;
        this.running.set(false);
    }
}`
    };
}
