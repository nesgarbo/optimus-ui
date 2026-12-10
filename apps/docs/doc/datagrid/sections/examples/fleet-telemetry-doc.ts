import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgExamplesDatacenterFleetTelemetryDemo } from '../../demos/examples-datacenter-fleet-telemetry-demo';

@Component({
    selector: 'dg-examples-fleet-telemetry-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgExamplesDatacenterFleetTelemetryDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-fleet-telemetry-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="fleet-telemetry-try-it">Try it</h3>
            <ol>
                <li>Watch the group rows recompute their averages and peaks as readings arrive.</li>
                <li>Change the grouping to region and role while the readings keep coming.</li>
                <li>Drag over the power column; the status bar sums the range.</li>
                <li>Export the fleet; group rows arrive as subtotal rows.</li>
            </ol>
            <h3 id="fleet-telemetry-how-it-is-built">How it is built</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/grouping'" fragment="overview" class="doc-link">Grouping</a> and <a [routerLink]="'/datagrid/grouping'" fragment="aggregates" class="doc-link">aggregates</a> for the averages and peaks.</li>
                <li>Live data for the readings.</li>
                <li><a [routerLink]="'/datagrid/more'" fragment="charts" class="doc-link">Charts</a> for the trends in the cells.</li>
                <li><a [routerLink]="'/datagrid/export'" fragment="overview" class="doc-link">Export</a> for the file.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExamplesFleetTelemetryDoc {
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { columnResizePlugin, DataGridGroupLabelUI, DataGridParts, DataGridRoot, type DataGridSelection, DataGridSortIconsUI, DataGridUIModule, EMPTY_SELECTION, exportPlugin, flashPlugin, groupPlugin, liveDataPlugin } from '@openng/optimus-ui/datagrid';
import { ChartAccessibility, ChartBar, ChartLine, ChartSvg, ChartYAxis } from '@openng/optimus-ui/charts';
import { byIndex, byValue, SeriesLabelPipe, SeriesPipe } from '../data/series';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { seededRandom } from '../data/random';

type Health = 'Healthy' | 'Degraded' | 'Down';

interface Server {
    id: number;
    host: string;
    region: string;
    hall: string;
    rack: string;
    role: string;
    health: Health;
    cpu: number;
    cpuTrend: Float32Array;
    memory: number;
    memoryTrend: Float32Array;
    temp: number;
    tempTrend: Float32Array;
    netIn: number;
    netOut: number;
    power: number;
    uptimeDays: number;
    kernel: string;
}

const SERVERS = 40_000;
const REGIONS = ['us-east', 'us-west', 'eu-central', 'eu-north', 'ap-south', 'ap-east'];
const HALLS = ['Hall A', 'Hall B', 'Hall C', 'Hall D'];
const ROLES = ['web', 'api', 'db', 'cache', 'queue', 'batch', 'storage', 'ml'];
const KERNELS = ['6.8.12', '6.6.31', '6.1.90', '5.15.160'];
const TICK_MS = 100;
const TICK_SIZE = 400;
const POINTS = 24;

function trendOf(random: () => number, base: number, spread: number, floor = 0, ceiling = 100): Float32Array {
    const out = new Float32Array(POINTS);
    let level = base;

    for (let k = 0; k < POINTS; k++) {
        level = Math.max(floor, Math.min(ceiling, level + (random() - 0.5) * spread));
        out[k] = Math.round(level * 10) / 10;
    }

    return out;
}

function healthOf(cpu: number, temp: number, memory: number): Health {
    if (temp > 38 || cpu > 97) return 'Down';

    return cpu > 85 || memory > 90 || temp > 32 ? 'Degraded' : 'Healthy';
}

function createServers(count: number): Server[] {
    const random = seededRandom(17);
    const rows = new Array<Server>(count);

    for (let i = 0; i < count; i++) {
        const region = REGIONS[Math.floor(i / (count / REGIONS.length))];
        const hall = HALLS[Math.floor(random() * HALLS.length)];
        const rackNo = 1 + Math.floor(random() * 48);
        const role = ROLES[Math.floor(random() * ROLES.length)];
        const hot = random() < 0.03;
        const cpuTrend = trendOf(random, hot ? 92 : 10 + random() * 60, 12);
        const memoryTrend = trendOf(random, 30 + random() * 55, 4);
        const tempTrend = trendOf(random, hot ? 36 : 22 + random() * 8, 1.5, 15, 45);
        const cpu = cpuTrend[POINTS - 1];
        const memory = memoryTrend[POINTS - 1];
        const temp = tempTrend[POINTS - 1];

        rows[i] = {
            id: i + 1,
            host: \`\${role}-\${region.replace('-', '')}-\${String(i + 1).padStart(5, '0')}\`,
            region,
            hall,
            rack: \`R\${String(rackNo).padStart(2, '0')}\`,
            role,
            health: healthOf(cpu, temp, memory),
            cpu,
            cpuTrend,
            memory,
            memoryTrend,
            temp,
            tempTrend,
            netIn: Math.round(random() * 900),
            netOut: Math.round(random() * 600),
            power: Math.round(180 + cpu * 3 + random() * 40),
            uptimeDays: Math.floor(random() * 400),
            kernel: KERNELS[Math.floor(random() * KERNELS.length)]
        };
    }

    return rows;
}

@Component({
    selector: 'data-grid-fleet-telemetry-demo',
    imports: [ChartAccessibility, ChartBar, ChartLine, ChartSvg, ChartYAxis, SeriesLabelPipe, SeriesPipe, DataGridGroupLabelUI, DataGridSortIconsUI, DataGridParts, DataGridUIModule, ButtonDirective, Select, FormsModule],
    standalone: true,
    template: \`
        <p-data-grid-root
            #grid="pDataGrid"
            [data]="rows"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="Datacenter fleet telemetry"
            [prepareKeys]="true"
            liveSort="deferred"
            [liveSortInterval]="2000"
            selectionMode="multiple"
            selectionUnit="range"
            [(selection)]="selection"
            [groupRowsBy]="grouping()"
            [stickyGroupRows]="true"
            [rowClassName]="rowClass"
            [resizableColumns]="true"
            density="compact"
        >
            <p-data-grid-toolbar-ui fileName="fleet">
                <button pButton type="button" class="feed" [severity]="running() ? 'secondary' : 'contrast'" [outlined]="running()" [attr.data-running]="running()" (click)="toggle()">
                    @if (running()) {
                        <i class="pi pi-pause" aria-hidden="true"></i>
                    } @else {
                        <i class="pi pi-play" aria-hidden="true"></i>
                    }
                    {{ running() ? 'Pause telemetry' : 'Start telemetry' }}
                </button>
                <span class="switch">
                    <span id="fleet-telemetry-group-by">Group by</span>
                    <p-select [options]="groupings" optionLabel="label" optionValue="value" [ngModel]="grouping().join(',')" (ngModelChange)="setGrouping($event)" ariaLabelledBy="fleet-telemetry-group-by" appendTo="body" />
                </span>
                <span class="rate" role="status">
                    <b>{{ readings() }}</b> readings a second</span
                >
            </p-data-grid-toolbar-ui>
            <p-data-grid-table-container [style.height]="'var(--demo-grid-height, 540px)'">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-column-group-cell [colSpan]="1">Host</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="3">Server</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="2">Compute</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="2">Memory</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="2">Thermal</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="5">Network, power and age</p-data-grid-column-group-cell>
                        </p-data-grid-thead-row>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="host" [width]="220" frozen="start">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Host</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="health" [width]="130">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Health</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="role" [width]="110">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Role</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="rack" [width]="70"><p-data-grid-thead-title>Rack</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="cpu" dataType="number" [width]="110" aggregate="avg" [valueFormatter]="percent">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>CPU</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="cpuTrend" [width]="120" [sortable]="false" [exportable]="false"><p-data-grid-thead-title>4 min</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="memory" dataType="number" [width]="120" aggregate="avg" [valueFormatter]="percent">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Used</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="memoryTrend" [width]="120" [sortable]="false" [exportable]="false"><p-data-grid-thead-title>4 min</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="temp" dataType="number" [width]="112" aggregate="max" [valueFormatter]="celsius">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Inlet</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="tempTrend" [width]="120" [sortable]="false" [exportable]="false"><p-data-grid-thead-title>4 min</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="netIn" dataType="number" [width]="90" aggregate="sum" [valueFormatter]="mbps">
                                <p-data-grid-sort><p-data-grid-thead-title>In</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="netOut" dataType="number" [width]="90" aggregate="sum" [valueFormatter]="mbps">
                                <p-data-grid-sort><p-data-grid-thead-title>Out</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="power" dataType="number" [width]="90" aggregate="sum" [valueFormatter]="watts">
                                <p-data-grid-sort><p-data-grid-thead-title>Power</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="uptimeDays" dataType="number" [width]="80">
                                <p-data-grid-sort><p-data-grid-thead-title>Up, days</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="kernel" [width]="90"><p-data-grid-thead-title>Kernel</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            @for (field of grid.renderedColumns(); track $index) {
                                @switch (field) {
                                    @case ('health') {
                                        <p-data-grid-cell [field]="field"><span class="dot" [attr.data-health]="row.health"></span>{{ row.health }}</p-data-grid-cell>
                                    }
                                    @case ('cpuTrend') {
                                        <p-data-grid-cell [field]="field">
                                            <p-chart-svg class="spark cpu" role="img" [attr.aria-label]="row.cpuTrend | seriesLabel: 'CPU, last four minutes'" [height]="28" [animation]="false">
                                                <p-chart-accessibility [enabled]="false" />
                                                <p-chart-y-axis [visible]="false" [min]="0" [max]="100" />
                                                <p-chart-line [data]="row.cpuTrend | series" [categoryXField]="byIndex" [valueYField]="byValue" color="var(--chart-color)" [fillOpacity]="0.25" [lineStrokeWidth]="1.5" />
                                            </p-chart-svg>
                                        </p-data-grid-cell>
                                    }
                                    @case ('memoryTrend') {
                                        <p-data-grid-cell [field]="field">
                                            <p-chart-svg class="spark mem" role="img" [attr.aria-label]="row.memoryTrend | seriesLabel: 'Memory, last four minutes'" [height]="28" [animation]="false">
                                                <p-chart-accessibility [enabled]="false" />
                                                <p-chart-y-axis [visible]="false" [min]="0" [max]="100" />
                                                <p-chart-line [data]="row.memoryTrend | series" [categoryXField]="byIndex" [valueYField]="byValue" color="var(--chart-color)" [lineStrokeWidth]="1.5" />
                                            </p-chart-svg>
                                        </p-data-grid-cell>
                                    }
                                    @case ('tempTrend') {
                                        <p-data-grid-cell [field]="field">
                                            <p-chart-svg class="spark heat" role="img" [attr.aria-label]="row.tempTrend | seriesLabel: 'Inlet temperature, last four minutes'" [height]="28" [animation]="false">
                                                <p-chart-accessibility [enabled]="false" />
                                                <p-chart-y-axis [visible]="false" [min]="15" [max]="45" />
                                                <p-chart-bar [data]="row.tempTrend | series" [categoryXField]="byIndex" [valueYField]="byValue" color="var(--chart-color)" [categoryGap]="0.2" />
                                            </p-chart-svg>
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
                        <ng-template pDataGridEmptyDef let-filtered="filtered">{{ filtered ? 'No servers match the search and filters' : 'No servers yet' }}</ng-template>
                    </p-data-grid-empty-tbody>
                    <p-data-grid-footer-row>Fleet</p-data-grid-footer-row>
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

        .switch {
            display: inline-flex;
            align-items: center;
            gap: 0.4rem;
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
        .dot {
            display: inline-block;
            width: 0.55rem;
            height: 0.55rem;
            border-radius: 50%;
            margin-inline-end: 0.4rem;
            background: light-dark(#16a34a, #4ade80);
        }
        .dot[data-health='Degraded'] {
            background: light-dark(#d97706, #fbbf24);
        }
        .dot[data-health='Down'] {
            background: light-dark(#dc2626, #f87171);
        }
        :host ::ng-deep .cpu {
            --chart-color: light-dark(#4f46e5, #a5b4fc);
        }
        :host ::ng-deep .mem {
            --chart-color: light-dark(#0f766e, #5eead4);
        }
        :host ::ng-deep .heat {
            --chart-color: light-dark(#7c3aed, #a78bfa);
        }
        :host ::ng-deep .down [data-part='cell'][data-field='host'] {
            box-shadow: inset 3px 0 0 light-dark(#dc2626, #f87171);
        }
        :host ::ng-deep .degraded [data-part='cell'][data-field='host'] {
            box-shadow: inset 3px 0 0 light-dark(#d97706, #fbbf24);
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FleetTelemetryDemo {
    readonly plugins = [columnResizePlugin(), groupPlugin({ defaultExpandedDepth: -1 }), liveDataPlugin({ pauseButton: true }), flashPlugin(), exportPlugin()];
    readonly byIndex = byIndex;
    readonly byValue = byValue;

    private readonly grid = viewChild.required<DataGridRoot>('grid');
    private readonly random = seededRandom(5);
    private readonly current = new Map<number, Server>();
    private timer: ReturnType<typeof setInterval> | null = null;
    private counted = 0;
    private since = 0;

    readonly rows: Server[] = createServers(SERVERS);
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    private paused = false;
    readonly running = signal(false);
    readonly readings = signal(0);
    readonly grouping = signal<readonly string[]>(['region', 'hall', 'rack']);
    readonly groupings = [
        { label: 'Region, hall, rack', value: 'region,hall,rack' },
        { label: 'Region, role', value: 'region,role' },
        { label: 'Health', value: 'health' },
        { label: 'Nothing', value: '' }
    ];
    readonly rowClass = (data: unknown) => {
        const health = (data as Server).health;

        return health === 'Down' ? 'down' : health === 'Degraded' ? 'degraded' : undefined;
    };
    private readonly whole = new Intl.NumberFormat('en', { maximumFractionDigits: 0 });
    readonly percent = (value: unknown) => (value == null ? '' : \`\${Number(value).toFixed(0)}%\`);
    readonly celsius = (value: unknown) => (value == null ? '' : \`\${Number(value).toFixed(1)}°\`);
    readonly mbps = (value: unknown) => (value == null ? '' : \`\${this.whole.format(Number(value))} Mb/s\`);
    readonly watts = (value: unknown) => (value == null ? '' : \`\${this.whole.format(Number(value))} W\`);

    constructor() {
        for (const row of this.rows) this.current.set(row.id, row);

        const destroy = inject(DestroyRef);
        const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

        queueMicrotask(() => {
            if (typeof IntersectionObserver !== 'function') return;

            const observer = new IntersectionObserver(([entry]) => {
                if (entry.isIntersecting && !this.paused) {
                    if (!this.running()) this.start();
                } else if (this.running()) this.stop();
            });

            observer.observe(host);
            destroy.onDestroy(() => observer.disconnect());
        });
        destroy.onDestroy(() => this.stop());
    }

    setGrouping(value: string): void {
        this.grouping.set(value ? value.split(',') : []);
    }

    toggle(): void {
        this.paused = this.running();

        if (this.running()) this.stop();
        else this.start();
    }

    private start(): void {
        this.running.set(true);
        this.since = performance.now();
        this.counted = 0;
        this.timer = setInterval(() => {
            const update: Server[] = [];

            for (let k = 0; k < TICK_SIZE; k++) {
                const id = 1 + Math.floor(this.random() * SERVERS);
                const row = this.current.get(id)!;
                const cpuTrend = new Float32Array(POINTS);
                const memoryTrend = new Float32Array(POINTS);
                const tempTrend = new Float32Array(POINTS);

                cpuTrend.set(row.cpuTrend.subarray(1));
                memoryTrend.set(row.memoryTrend.subarray(1));
                tempTrend.set(row.tempTrend.subarray(1));

                const cpu = Math.max(0, Math.min(100, Math.round((row.cpu + (this.random() - 0.5) * 14 + (45 - row.cpu) * 0.04) * 10) / 10));
                const memory = Math.max(0, Math.min(100, Math.round((row.memory + (this.random() - 0.5) * 3 + (60 - row.memory) * 0.02) * 10) / 10));
                const temp = Math.max(15, Math.min(45, Math.round((row.temp + (this.random() - 0.5) * 1.2 + (cpu > 85 ? 0.3 : 0) + (26 - row.temp) * 0.05) * 10) / 10));

                cpuTrend[POINTS - 1] = cpu;
                memoryTrend[POINTS - 1] = memory;
                tempTrend[POINTS - 1] = temp;

                const next: Server = {
                    ...row,
                    cpu,
                    cpuTrend,
                    memory,
                    memoryTrend,
                    temp,
                    tempTrend,
                    health: healthOf(cpu, temp, memory),
                    netIn: Math.max(0, Math.round(row.netIn + (this.random() - 0.5) * 80)),
                    netOut: Math.max(0, Math.round(row.netOut + (this.random() - 0.5) * 60)),
                    power: Math.round(180 + cpu * 3 + this.random() * 40)
                };

                this.current.set(id, next);
                update.push(next);
            }

            this.grid()
                .applyTransactionAsync({ update })
                .catch(() => undefined);
            this.counted += update.length;

            const elapsed = (performance.now() - this.since) / 1000;

            if (elapsed >= 1) {
                this.readings.set(Math.round(this.counted / elapsed));
                this.counted = 0;
                this.since = performance.now();
            }
        }, TICK_MS);
    }

    private stop(): void {
        if (this.timer !== null) clearInterval(this.timer);

        this.timer = null;
        this.running.set(false);
        this.readings.set(0);
    }
}`
    };
}
