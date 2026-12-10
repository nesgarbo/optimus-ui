import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgExamplesAiTrainingJobsDemo } from '../../demos/examples-ai-training-jobs-demo';

@Component({
    selector: 'dg-examples-training-jobs-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgExamplesAiTrainingJobsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-training-jobs-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="training-jobs-try-it">Try it</h3>
            <ol>
                <li>Press Start reporting; the loss curves and GPU load move.</li>
                <li>Drag a row by its handle to move it in the queue.</li>
                <li>Edit a priority; a number from 1 to 5 is accepted, anything else is refused.</li>
                <li>Press Undo while the jobs keep reporting.</li>
            </ol>
            <h3 id="training-jobs-how-it-is-built">How it is built</h3>
            <ul>
                <li>Live data for the reports.</li>
                <li><a [routerLink]="'/datagrid/row-reorder'" fragment="overview" class="doc-link">Row reordering</a> for the queue.</li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="cell" class="doc-link">Editing</a> and <a [routerLink]="'/datagrid/editing'" fragment="undo-redo" class="doc-link">undo and redo</a> for the edits.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExamplesTrainingJobsDoc {
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { columnResizePlugin, type DataGridCellEditEvent, DataGridParts, DataGridRoot, type DataGridRowReorderEvent, DataGridSortIconsUI, DataGridUIModule, editingPlugin, exportPlugin, flashPlugin, historyPlugin, liveDataPlugin } from '@openng/optimus-ui/datagrid';
import { ChartAccessibility, ChartLine, ChartSvg, ChartYAxis } from '@openng/optimus-ui/charts';
import { byIndex, byValue, SeriesLabelPipe, SeriesPipe } from '../data/series';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { personName, pick } from '../data/people';
import { seededRandom } from '../data/random';

type Status = 'Queued' | 'Running' | 'Evaluating' | 'Done' | 'Failed';

interface Job {
    id: number;
    name: string;
    team: string;
    owner: string;
    status: Status;
    priority: number;
    cluster: string;
    gpus: number;
    gpuType: string;
    step: number;
    steps: number;
    loss: Float32Array;
    utilization: Float32Array;
    throughput: number;
    eta: Date | null;
    cost: number;
    note: string;
}

const JOBS = 400;
const TEAMS = ['Search relevance', 'Speech', 'Vision', 'Assistant', 'Forecasting', 'Safety'];
const CLUSTERS = ['north-a100', 'north-h100', 'east-h100', 'east-mi300'];
const GPU_TYPES = ['A100 80G', 'H100 80G', 'MI300X'];
const STATUSES: readonly Status[] = ['Queued', 'Running', 'Evaluating', 'Done', 'Failed'];
const NAMES = ['rerank', 'asr', 'ocr', 'intent', 'demand', 'toxicity', 'embed', 'caption', 'summarize', 'router'];
const TICK_MS = 500;
const POINTS = 40;
const HOURLY = [3.1, 4.9, 4.2];

function series(random: () => number, start: number, drift: number, spread: number, floor: number, ceiling: number): Float32Array {
    const out = new Float32Array(POINTS);
    let level = start;

    for (let k = 0; k < POINTS; k++) {
        level = Math.max(floor, Math.min(ceiling, level + drift + (random() - 0.5) * spread));
        out[k] = Math.round(level * 1000) / 1000;
    }

    return out;
}

function createJobs(count: number): Job[] {
    const random = seededRandom(37);
    const rows = new Array<Job>(count);

    for (let i = 0; i < count; i++) {
        const status = STATUSES[Math.min(4, Math.floor(random() * 5.2))];
        const steps = (10 + Math.floor(random() * 90)) * 1000;
        const step = status === 'Queued' ? 0 : status === 'Done' || status === 'Failed' ? steps : Math.floor(random() * steps);
        const cluster = pick(random, CLUSTERS);
        const gpuType = cluster.endsWith('a100') ? GPU_TYPES[0] : cluster.endsWith('h100') ? GPU_TYPES[1] : GPU_TYPES[2];
        const gpus = [8, 16, 32, 64, 128][Math.floor(random() * 5)];
        const running = status === 'Running' || status === 'Evaluating';
        const throughput = running ? Math.round(900 + random() * 2600) : 0;

        rows[i] = {
            id: i + 1,
            name: \`\${pick(random, NAMES)}-v\${1 + Math.floor(random() * 9)}-\${String(1000 + i)}\`,
            team: pick(random, TEAMS),
            owner: personName(random),
            status,
            priority: 1 + Math.floor(random() * 5),
            cluster,
            gpus,
            gpuType,
            step,
            steps,
            loss: series(random, 2.4 - (step / steps) * 1.6, -0.01, 0.12, 0.2, 4),
            utilization: running ? series(random, 70 + random() * 25, 0, 14, 20, 100) : new Float32Array(POINTS),
            throughput,
            eta: running ? new Date(Date.now() + ((steps - step) / Math.max(1, throughput)) * 1000) : null,
            cost: Math.round(gpus * HOURLY[GPU_TYPES.indexOf(gpuType)] * (step / 1000) * 100) / 100,
            note: ''
        };
    }

    return rows;
}

@Component({
    selector: 'data-grid-training-jobs-demo',
    imports: [ChartAccessibility, ChartLine, ChartSvg, ChartYAxis, SeriesLabelPipe, SeriesPipe, DataGridSortIconsUI, DataGridParts, DataGridUIModule, ButtonDirective],
    standalone: true,
    template: \`
        <p-data-grid-root
            #grid="pDataGrid"
            [data]="rows()"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="Training job queue"
            [prepareKeys]="true"
            [reorderableRows]="true"
            editMode="cell"
            [validate]="validate"
            [rowClassName]="rowClass"
            [resizableColumns]="true"
            density="compact"
            (rowReorder)="onReorder($event)"
            (cellEdit)="onCellEdit($event)"
        >
            <p-data-grid-toolbar-ui fileName="training-jobs">
                <button pButton type="button" class="feed" [severity]="running() ? 'secondary' : 'contrast'" [outlined]="running()" [attr.data-running]="running()" (click)="toggle()">
                    @if (running()) {
                        <i class="pi pi-pause" aria-hidden="true"></i>
                    } @else {
                        <i class="pi pi-play" aria-hidden="true"></i>
                    }
                    {{ running() ? 'Pause reporting' : 'Start reporting' }}
                </button>
                <button pButton type="button" severity="secondary" [outlined]="true" (click)="grid.undo()"><i class="pi pi-undo" aria-hidden="true"></i> Undo</button>
                <button pButton type="button" severity="secondary" [outlined]="true" (click)="grid.redo()"><i class="pi pi-refresh" aria-hidden="true"></i> Redo</button>
                <span class="rate" role="status">
                    <b>{{ active() }}</b> running on <b>{{ busyGpus() }}</b> GPUs, <b>{{ queued() }}</b> queued</span
                >
            </p-data-grid-toolbar-ui>
            <p-data-grid-table-container [style.height]="'var(--demo-grid-height, 540px)'">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="grip" [width]="44" frozen="start" [sortable]="false" [resizable]="false" [exportable]="false">
                                <p-data-grid-thead-title><span class="sr-only">Reorder</span></p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [width]="200" frozen="start">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Job</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="status" [width]="130">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Status</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="priority" dataType="number" [width]="90" [editable]="true">
                                <p-data-grid-sort><p-data-grid-thead-title>Priority</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="progress" [width]="170" [sortable]="false" [exportable]="false"><p-data-grid-thead-title>Progress</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="loss" [width]="130" [sortable]="false" [exportable]="false"><p-data-grid-thead-title>Loss, 40 steps</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="utilization" [width]="130" [sortable]="false" [exportable]="false"><p-data-grid-thead-title>GPU load</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="throughput" dataType="number" [width]="110" [valueFormatter]="perSecond">
                                <p-data-grid-sort><p-data-grid-thead-title>Samples/s</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="eta" dataType="date" [width]="110" [valueFormatter]="time">
                                <p-data-grid-sort><p-data-grid-thead-title>ETA</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="gpus" dataType="number" [width]="70">
                                <p-data-grid-sort><p-data-grid-thead-title>GPUs</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="gpuType" [width]="100">
                                <p-data-grid-sort><p-data-grid-thead-title>Type</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="cluster" [width]="120">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Cluster</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="team" [width]="140">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Team</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="owner" [width]="160"><p-data-grid-thead-title>Owner</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="cost" dataType="number" [width]="110" [valueFormatter]="dollars" align="end">
                                <p-data-grid-sort><p-data-grid-thead-title>Cost so far</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="note" [width]="200" [editable]="true"><p-data-grid-thead-title>Note</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows(); let index = index">
                            @for (field of grid.renderedColumns(); track $index) {
                                @switch (field) {
                                    @case ('grip') {
                                        <p-data-grid-cell [field]="field"><p-data-grid-row-reorder [rowIndex]="index" /></p-data-grid-cell>
                                    }
                                    @case ('status') {
                                        <p-data-grid-cell [field]="field">
                                            <span class="chip" [attr.data-status]="row.status">{{ row.status }}</span>
                                        </p-data-grid-cell>
                                    }
                                    @case ('priority') {
                                        <p-data-grid-cell [field]="field"><p-data-grid-cell-editor field="priority" /></p-data-grid-cell>
                                    }
                                    @case ('progress') {
                                        <p-data-grid-cell [field]="field">
                                            <span class="progress" [attr.data-status]="row.status">
                                                <i [style.width.%]="(row.step / row.steps) * 100"></i>
                                                <b>{{ thousands(row.step) }} / {{ thousands(row.steps) }}</b>
                                            </span>
                                        </p-data-grid-cell>
                                    }
                                    @case ('loss') {
                                        <p-data-grid-cell [field]="field">
                                            <p-chart-svg class="spark loss" role="img" [attr.aria-label]="row.loss | seriesLabel: 'Training loss, last forty steps'" [height]="28" [animation]="false">
                                                <p-chart-accessibility [enabled]="false" />
                                                <p-chart-y-axis [visible]="false" [min]="0" [max]="4" />
                                                <p-chart-line [data]="row.loss | series" [categoryXField]="byIndex" [valueYField]="byValue" color="var(--chart-color)" [lineStrokeWidth]="1.5" />
                                            </p-chart-svg>
                                        </p-data-grid-cell>
                                    }
                                    @case ('utilization') {
                                        <p-data-grid-cell [field]="field">
                                            @if (row.status === 'Running' || row.status === 'Evaluating') {
                                                <p-chart-svg class="spark load" role="img" [attr.aria-label]="row.utilization | seriesLabel: 'GPU utilization, last forty readings'" [height]="28" [animation]="false">
                                                    <p-chart-accessibility [enabled]="false" />
                                                    <p-chart-y-axis [visible]="false" [min]="0" [max]="100" />
                                                    <p-chart-line [data]="row.utilization | series" [categoryXField]="byIndex" [valueYField]="byValue" color="var(--chart-color)" [fillOpacity]="0.25" [lineStrokeWidth]="1.5" />
                                                </p-chart-svg>
                                            }
                                        </p-data-grid-cell>
                                    }
                                    @case ('note') {
                                        <p-data-grid-cell [field]="field"><p-data-grid-cell-editor field="note" /></p-data-grid-cell>
                                    }
                                    @default {
                                        <p-data-grid-cell [field]="field" />
                                    }
                                }
                            }
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                    <p-data-grid-empty-tbody>
                        <ng-template pDataGridEmptyDef let-filtered="filtered">{{ filtered ? 'No jobs match the search and filters' : 'No jobs yet' }}</ng-template>
                    </p-data-grid-empty-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-status-bar-ui />
        </p-data-grid-root>
    \`,
    styles: \`
        .spark {
            display: flex;
            align-items: center;
        }
        :host {
            font-variant-numeric: tabular-nums;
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
        .sr-only {
            position: absolute;
            width: 1px;
            height: 1px;
            overflow: hidden;
            clip-path: inset(50%);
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
        .chip[data-status='Running'] {
            background: light-dark(#dbeafe, #1e3a8a);
            color: light-dark(#1e40af, #bfdbfe);
        }
        .chip[data-status='Evaluating'] {
            background: transparent;
            box-shadow: inset 0 0 0 1px currentColor;
            color: light-dark(#1e40af, #60a5fa);
        }
        .chip[data-status='Done'] {
            background: light-dark(#dcfce7, #14532d);
            color: light-dark(#166534, #bbf7d0);
        }
        .chip[data-status='Failed'] {
            background: light-dark(#fee2e2, #7f1d1d);
            color: light-dark(#991b1b, #fecaca);
        }
        .progress {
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
        .progress i {
            position: absolute;
            inset: 0 auto 0 0;
            background: light-dark(#93c5fd, #1e40af);
        }
        .progress[data-status='Done'] i {
            background: light-dark(#86efac, #166534);
        }
        .progress[data-status='Failed'] i {
            background: light-dark(#fecaca, #7f1d1d);
        }
        .progress b {
            position: relative;
            padding-inline-start: 0.35rem;
            font-size: 0.7rem;
            font-weight: 500;
            font-variant-numeric: tabular-nums;
        }
        :host ::ng-deep .loss {
            --chart-color: light-dark(#7c3aed, #a78bfa);
        }
        :host ::ng-deep .load {
            --chart-color: light-dark(#0f766e, #5eead4);
        }
        :host ::ng-deep .failed [data-part='cell'][data-field='name'] {
            box-shadow: inset 3px 0 0 light-dark(#dc2626, #f87171);
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class TrainingJobsDemo {
    readonly plugins = [columnResizePlugin(), editingPlugin(), liveDataPlugin({ pauseButton: true }), flashPlugin(), historyPlugin(), exportPlugin()];
    readonly byIndex = byIndex;
    readonly byValue = byValue;

    private readonly grid = viewChild.required<DataGridRoot>('grid');
    private readonly random = seededRandom(43);
    private readonly current = new Map<number, Job>();
    private timer: ReturnType<typeof setInterval> | null = null;

    readonly rows = signal<Job[]>(createJobs(JOBS));
    readonly running = signal(false);
    readonly active = signal(0);
    readonly busyGpus = signal(0);
    readonly queued = signal(0);
    readonly rowClass = (data: unknown) => ((data as Job).status === 'Failed' ? 'failed' : undefined);
    private readonly whole = new Intl.NumberFormat('en');
    private readonly money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 });
    private readonly clockFormat = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' });
    readonly thousands = (value: number) => this.whole.format(value);
    readonly perSecond = (value: unknown) => (value == null || value === 0 ? '' : this.whole.format(Number(value)));
    readonly dollars = (value: unknown) => (value == null ? '' : this.money.format(Number(value)));
    readonly time = (value: unknown) => (value instanceof Date ? this.clockFormat.format(value) : '');
    readonly validate = (value: unknown, _row: unknown, field: string): string | null => (field === 'priority' && (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > 5) ? 'A priority is a whole number from 1 to 5' : null);

    constructor() {
        for (const row of this.rows()) this.current.set(row.id, row);

        this.count();
        inject(DestroyRef).onDestroy(() => this.stop());
    }

    toggle(): void {
        if (this.running()) this.stop();
        else this.start();
    }

    onReorder(event: DataGridRowReorderEvent): void {
        this.rows.set((event.value as Job[]).map((row) => this.current.get(row.id) ?? row));
    }

    onCellEdit(event: DataGridCellEditEvent): void {
        const update: Job[] = [];

        for (const change of event.changes) {
            const row = this.current.get(change.key as number);

            if (!row) continue;

            const next = { ...row, [change.field]: change.value };

            this.current.set(next.id, next);
            update.push(next);
        }

        this.grid().applyTransaction({ update });
    }

    private count(): void {
        let active = 0;
        let gpus = 0;
        let queued = 0;

        for (const row of this.current.values()) {
            if (row.status === 'Running' || row.status === 'Evaluating') {
                active++;
                gpus += row.gpus;
            } else if (row.status === 'Queued') queued++;
        }

        this.active.set(active);
        this.busyGpus.set(gpus);
        this.queued.set(queued);
    }

    private start(): void {
        this.running.set(true);
        this.timer = setInterval(() => {
            const update: Job[] = [];

            for (const row of this.current.values()) {
                if (row.status !== 'Running' && row.status !== 'Evaluating') {
                    if (row.status === 'Queued' && this.random() < 0.004) {
                        const next = { ...row, status: 'Running' as Status, throughput: Math.round(900 + this.random() * 2600), utilization: series(this.random, 80, 0, 14, 20, 100) };

                        this.current.set(row.id, next);
                        update.push(next);
                    }

                    continue;
                }

                const loss = new Float32Array(POINTS);
                const utilization = new Float32Array(POINTS);

                loss.set(row.loss.subarray(1));
                utilization.set(row.utilization.subarray(1));
                loss[POINTS - 1] = Math.max(0.2, Math.round((row.loss[POINTS - 1] - 0.004 + (this.random() - 0.5) * 0.08) * 1000) / 1000);
                utilization[POINTS - 1] = Math.max(20, Math.min(100, Math.round(row.utilization[POINTS - 1] + (this.random() - 0.5) * 14)));

                const step = Math.min(row.steps, row.step + Math.round(row.throughput * (TICK_MS / 1000) * 0.3));
                const done = step >= row.steps;
                const failed = !done && this.random() < 0.0005;
                const status: Status = failed ? 'Failed' : done ? 'Done' : row.status;
                const throughput = done || failed ? 0 : Math.max(200, Math.round(row.throughput + (this.random() - 0.5) * 120));
                const next: Job = {
                    ...row,
                    loss,
                    utilization: done || failed ? new Float32Array(POINTS) : utilization,
                    step,
                    status,
                    throughput,
                    eta: done || failed ? null : new Date(Date.now() + ((row.steps - step) / Math.max(1, throughput)) * 1000),
                    cost: Math.round(row.gpus * HOURLY[GPU_TYPES.indexOf(row.gpuType)] * (step / 1000) * 100) / 100
                };

                this.current.set(row.id, next);
                update.push(next);
            }

            this.grid()
                .applyTransactionAsync({ update })
                .catch(() => undefined);
            this.count();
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
