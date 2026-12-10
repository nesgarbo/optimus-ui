import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgExamplesNetworkNetworkOpsDemo } from '../../demos/examples-network-network-ops-demo';

@Component({
    selector: 'dg-examples-network-ops-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgExamplesNetworkNetworkOpsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-network-ops-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="network-ops-try-it">Try it</h3>
            <ol>
                <li>Press Start polling; each row draws its traffic and latency trend.</li>
                <li>Use the link filter beside the table to show only the links that need a hand.</li>
                <li>Group by site and device to see traffic, latency and errors summed per level.</li>
                <li>Sort by latency or loss; the rows move into order every two seconds.</li>
            </ol>
            <h3 id="network-ops-how-it-is-built">How it is built</h3>
            <ul>
                <li>Live data for the polling.</li>
                <li><a [routerLink]="'/datagrid/grouping'" fragment="overview" class="doc-link">Grouping</a> and <a [routerLink]="'/datagrid/grouping'" fragment="aggregates" class="doc-link">aggregates</a> for the sums.</li>
                <li><a [routerLink]="'/datagrid/more'" fragment="charts" class="doc-link">Charts</a> for the trends.</li>
                <li><a [routerLink]="'/datagrid/virtualization'" fragment="overview" class="doc-link">Virtualization</a> for the thousands of rows.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExamplesNetworkOpsDoc {
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { columnReorderPlugin, columnResizePlugin, DataGridGroupLabelUI, DataGridParts, DataGridRoot, type DataGridSelection, DataGridSortIconsUI, DataGridUIModule, EMPTY_SELECTION, exportPlugin, flashPlugin, groupPlugin, liveDataPlugin } from '@openng/optimus-ui/datagrid';
import { ChartAccessibility, ChartLine, ChartSvg, ChartYAxis } from '@openng/optimus-ui/charts';
import { byIndex, byValue, SeriesLabelPipe, SeriesPipe } from '../data/series';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { CITIES, pick } from '../data/people';
import { seededRandom } from '../data/random';

type Link = 'Up' | 'Degraded' | 'Flapping' | 'Down';

interface Port {
    id: number;
    site: string;
    device: string;
    role: string;
    port: string;
    peer: string;
    link: Link;
    inbound: number;
    inboundTrend: Float32Array;
    outbound: number;
    outboundTrend: Float32Array;
    capacity: number;
    utilization: number;
    latency: number;
    latencyTrend: Float32Array;
    packetLoss: number;
    errors: number;
    discards: number;
    vlan: number;
    firmware: string;
}

const PORTS = 12_000;
const ROLES = ['core', 'spine', 'leaf', 'edge', 'firewall', 'wan'];
const CAPACITIES = [1_000, 10_000, 25_000, 40_000, 100_000];
const FIRMWARE = ['9.4.2', '9.3.8', '9.2.11', '8.9.6'];
const TICK_MS = 100;
const TICK_SIZE = 300;
const POINTS = 24;

function trendOf(random: () => number, base: number, spread: number, floor: number, ceiling: number): Float32Array {
    const out = new Float32Array(POINTS);
    let level = base;

    for (let k = 0; k < POINTS; k++) {
        level = Math.max(floor, Math.min(ceiling, level + (random() - 0.5) * spread));
        out[k] = Math.round(level * 10) / 10;
    }

    return out;
}

function linkOf(utilization: number, latency: number, packetLoss: number, down: boolean): Link {
    if (down) return 'Down';

    if (packetLoss > 2 || latency > 120) return 'Flapping';

    return utilization > 85 || packetLoss > 0.5 || latency > 60 ? 'Degraded' : 'Up';
}

function createPorts(count: number): Port[] {
    const random = seededRandom(71);
    const rows = new Array<Port>(count);

    for (let i = 0; i < count; i++) {
        const site = CITIES[Math.floor(i / (count / CITIES.length))];
        const role = pick(random, ROLES);
        const device = \`\${site.slice(0, 3).toLowerCase()}-\${role}-\${String(1 + Math.floor((i % 500) / 48)).padStart(2, '0')}\`;
        const capacity = pick(random, CAPACITIES);
        const hot = random() < 0.04;
        const down = random() < 0.01;
        const inboundTrend = down ? new Float32Array(POINTS) : trendOf(random, capacity * (hot ? 0.9 : 0.1 + random() * 0.5), capacity * 0.08, 0, capacity);
        const outboundTrend = down ? new Float32Array(POINTS) : trendOf(random, capacity * (hot ? 0.8 : 0.05 + random() * 0.4), capacity * 0.08, 0, capacity);
        const latencyTrend = trendOf(random, hot ? 70 : 2 + random() * 25, 8, 0.5, 250);
        const inbound = inboundTrend[POINTS - 1];
        const outbound = outboundTrend[POINTS - 1];
        const latency = latencyTrend[POINTS - 1];
        const packetLoss = Math.round((hot ? random() * 3 : random() * 0.3) * 100) / 100;
        const utilization = Math.round((Math.max(inbound, outbound) / capacity) * 1000) / 10;

        rows[i] = {
            id: i + 1,
            site,
            device,
            role,
            port: \`\${role === 'wan' ? 'xe' : 'et'}-0/0/\${i % 48}\`,
            peer: \`\${pick(random, CITIES).slice(0, 3).toLowerCase()}-\${pick(random, ROLES)}-\${String(1 + Math.floor(random() * 12)).padStart(2, '0')}\`,
            link: linkOf(utilization, latency, packetLoss, down),
            inbound,
            inboundTrend,
            outbound,
            outboundTrend,
            capacity,
            utilization,
            latency,
            latencyTrend,
            packetLoss,
            errors: Math.floor(random() * (hot ? 400 : 5)),
            discards: Math.floor(random() * (hot ? 900 : 10)),
            vlan: 100 + Math.floor(random() * 900),
            firmware: pick(random, FIRMWARE)
        };
    }

    return rows;
}

@Component({
    selector: 'data-grid-network-ops-demo',
    imports: [ChartAccessibility, ChartLine, ChartSvg, ChartYAxis, SeriesLabelPipe, SeriesPipe, DataGridGroupLabelUI, DataGridSortIconsUI, DataGridParts, DataGridUIModule, ButtonDirective, ToggleSwitch, FormsModule],
    standalone: true,
    template: \`
        <p-data-grid-root
            #grid="pDataGrid"
            [data]="rows"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="Network operations center"
            [prepareKeys]="true"
            liveSort="deferred"
            [liveSortInterval]="2000"
            selectionMode="multiple"
            selectionUnit="range"
            [(selection)]="selection"
            [groupRowsBy]="grouped() ? ['site', 'device'] : []"
            [stickyGroupRows]="true"
            [rowClassName]="rowClass"
            [resizableColumns]="true"
            [reorderableColumns]="true"
            density="compact"
        >
            <p-data-grid-toolbar-ui fileName="network">
                <button pButton type="button" class="feed" [severity]="running() ? 'secondary' : 'contrast'" [outlined]="running()" [attr.data-running]="running()" (click)="toggle()">
                    @if (running()) {
                        <i class="pi pi-pause" aria-hidden="true"></i>
                    } @else {
                        <i class="pi pi-play" aria-hidden="true"></i>
                    }
                    {{ running() ? 'Pause polling' : 'Start polling' }}
                </button>
                <label class="switch" for="network-grouped"><p-toggleswitch inputId="network-grouped" [ngModel]="grouped()" (ngModelChange)="grouped.set($event)" /> Group by site and device</label>
                <span class="rate" role="status">
                    <b>{{ down() }}</b> down, <b>{{ flapping() }}</b> flapping, <b>{{ degraded() }}</b> degraded</span
                >
            </p-data-grid-toolbar-ui>
            <div class="desk">
                <p-data-grid-table-container [style.height]="'var(--demo-grid-height, 540px)'">
                    <p-data-grid-table>
                        <p-data-grid-thead>
                            <p-data-grid-thead-row>
                                <p-data-grid-column-group-cell [colSpan]="4">Port</p-data-grid-column-group-cell>
                                <p-data-grid-column-group-cell [colSpan]="5">Traffic</p-data-grid-column-group-cell>
                                <p-data-grid-column-group-cell [colSpan]="5">Health</p-data-grid-column-group-cell>
                                <p-data-grid-column-group-cell [colSpan]="3">Device</p-data-grid-column-group-cell>
                            </p-data-grid-thead-row>
                            <p-data-grid-thead-row>
                                <p-data-grid-thead-cell field="device" [width]="160">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Device</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="port" [width]="90">
                                    <p-data-grid-sort><p-data-grid-thead-title>Port</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="link" [width]="110">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Link</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="peer" [width]="140">
                                    <p-data-grid-sort><p-data-grid-thead-title>Peer</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="utilization" dataType="number" [width]="150" aggregate="max" [valueFormatter]="percent">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Utilization</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="inbound" dataType="number" [width]="100" aggregate="sum" [valueFormatter]="mbps">
                                    <p-data-grid-sort><p-data-grid-thead-title>In</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="inboundTrend" [width]="120" [sortable]="false" [exportable]="false"><p-data-grid-thead-title>2 min</p-data-grid-thead-title></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="outbound" dataType="number" [width]="100" aggregate="sum" [valueFormatter]="mbps">
                                    <p-data-grid-sort><p-data-grid-thead-title>Out</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="outboundTrend" [width]="120" [sortable]="false" [exportable]="false"><p-data-grid-thead-title>2 min</p-data-grid-thead-title></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="latency" dataType="number" [width]="90" aggregate="max" [valueFormatter]="ms">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Latency</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="latencyTrend" [width]="120" [sortable]="false" [exportable]="false"><p-data-grid-thead-title>2 min</p-data-grid-thead-title></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="packetLoss" dataType="number" [width]="90" aggregate="max" [valueFormatter]="percentFine">
                                    <p-data-grid-sort><p-data-grid-thead-title>Loss</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="errors" dataType="number" [width]="80" aggregate="sum">
                                    <p-data-grid-sort><p-data-grid-thead-title>Errors</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="discards" dataType="number" [width]="90" aggregate="sum">
                                    <p-data-grid-sort><p-data-grid-thead-title>Discards</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="site" [width]="110">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Site</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="role" [width]="90">
                                    <p-data-grid-sort><p-data-grid-thead-title>Role</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="firmware" [width]="90"><p-data-grid-thead-title>Firmware</p-data-grid-thead-title></p-data-grid-thead-cell>
                            </p-data-grid-thead-row>
                        </p-data-grid-thead>
                        <p-data-grid-tbody>
                            <p-data-grid-row *pDataGridRowDef="let row of rows">
                                @for (field of grid.renderedColumns(); track $index) {
                                    @switch (field) {
                                        @case ('link') {
                                            <p-data-grid-cell [field]="field"><span class="dot" [attr.data-link]="row.link"></span>{{ row.link }}</p-data-grid-cell>
                                        }
                                        @case ('utilization') {
                                            <p-data-grid-cell [field]="field">
                                                <span class="load" [attr.data-level]="row.utilization > 85 ? 'high' : row.utilization > 60 ? 'mid' : 'low'">
                                                    <i [style.width.%]="row.utilization"></i>
                                                    <b>{{ row.utilization.toFixed(0) }}%</b>
                                                </span>
                                            </p-data-grid-cell>
                                        }
                                        @case ('inboundTrend') {
                                            <p-data-grid-cell [field]="field">
                                                <p-chart-svg class="spark in" role="img" [attr.aria-label]="row.inboundTrend | seriesLabel: 'Inbound traffic, last two minutes'" [height]="28" [animation]="false">
                                                    <p-chart-accessibility [enabled]="false" />
                                                    <p-chart-y-axis [visible]="false" [min]="0" [max]="row.capacity" />
                                                    <p-chart-line [data]="row.inboundTrend | series" [categoryXField]="byIndex" [valueYField]="byValue" color="var(--chart-color)" [fillOpacity]="0.25" [lineStrokeWidth]="1.5" />
                                                </p-chart-svg>
                                            </p-data-grid-cell>
                                        }
                                        @case ('outboundTrend') {
                                            <p-data-grid-cell [field]="field">
                                                <p-chart-svg class="spark out" role="img" [attr.aria-label]="row.outboundTrend | seriesLabel: 'Outbound traffic, last two minutes'" [height]="28" [animation]="false">
                                                    <p-chart-accessibility [enabled]="false" />
                                                    <p-chart-y-axis [visible]="false" [min]="0" [max]="row.capacity" />
                                                    <p-chart-line [data]="row.outboundTrend | series" [categoryXField]="byIndex" [valueYField]="byValue" color="var(--chart-color)" [fillOpacity]="0.25" [lineStrokeWidth]="1.5" />
                                                </p-chart-svg>
                                            </p-data-grid-cell>
                                        }
                                        @case ('latencyTrend') {
                                            <p-data-grid-cell [field]="field">
                                                <p-chart-svg class="spark lat" role="img" [attr.aria-label]="row.latencyTrend | seriesLabel: 'Latency, last two minutes'" [height]="28" [animation]="false">
                                                    <p-chart-accessibility [enabled]="false" />
                                                    <p-chart-y-axis [visible]="false" [min]="0" [max]="250" />
                                                    <p-chart-line [data]="row.latencyTrend | series" [categoryXField]="byIndex" [valueYField]="byValue" color="var(--chart-color)" [lineStrokeWidth]="1.5" />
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
                            <ng-template pDataGridEmptyDef let-filtered="filtered">{{ filtered ? 'No ports match the search and filters' : 'No ports yet' }}</ng-template>
                        </p-data-grid-empty-tbody>
                        <p-data-grid-footer-row>Network</p-data-grid-footer-row>
                    </p-data-grid-table>
                </p-data-grid-table-container>
                <aside class="side" aria-label="Link and role filters">
                    <h3>Link</h3>
                    <p-data-grid-set-filter-ui field="link" display="row" [scrollHeight]="160" />
                    <h3>Role</h3>
                    <p-data-grid-set-filter-ui field="role" display="row" [scrollHeight]="200" />
                </aside>
            </div>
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
            display: block;
            container-type: inline-size;
        }
        .desk {
            display: grid;
            grid-template-columns: minmax(0, 1fr) 200px;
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
            padding: 0.75rem;
            border: 1px solid var(--p-data-grid-border-color);
            border-radius: var(--p-data-grid-border-radius, 6px);
        }
        .side h3 {
            margin: 0;
            font-size: 0.8125rem;
            color: var(--p-data-grid-muted-text-color);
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
        .dot[data-link='Degraded'] {
            background: light-dark(#d97706, #fbbf24);
        }
        .dot[data-link='Flapping'] {
            background: transparent;
            box-shadow: inset 0 0 0 2px light-dark(#d97706, #fbbf24);
        }
        .dot[data-link='Down'] {
            background: light-dark(#dc2626, #f87171);
        }
        .load {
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
        .load i {
            position: absolute;
            inset: 0 auto 0 0;
            background: light-dark(#86efac, #166534);
        }
        .load[data-level='mid'] i {
            background: light-dark(#fde68a, #92400e);
        }
        .load[data-level='high'] i {
            background: light-dark(#fca5a5, #991b1b);
        }
        .load b {
            position: relative;
            padding-inline-start: 0.35rem;
            font-size: 0.75rem;
            font-variant-numeric: tabular-nums;
        }
        :host ::ng-deep .in {
            --chart-color: light-dark(#2563eb, #60a5fa);
        }
        :host ::ng-deep .out {
            --chart-color: light-dark(#7c3aed, #c4b5fd);
        }
        :host ::ng-deep .lat {
            --chart-color: light-dark(#0f766e, #5eead4);
        }
        :host ::ng-deep .down [data-part='cell'][data-field='device'] {
            box-shadow: inset 3px 0 0 light-dark(#dc2626, #f87171);
        }
        :host ::ng-deep .flapping [data-part='cell'][data-field='device'] {
            box-shadow: inset 3px 0 0 light-dark(#d97706, #fbbf24);
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class NetworkOpsDemo {
    readonly plugins = [columnResizePlugin(), columnReorderPlugin(), groupPlugin({ defaultExpandedDepth: -1 }), liveDataPlugin({ pauseButton: true }), flashPlugin(), exportPlugin()];
    readonly byIndex = byIndex;
    readonly byValue = byValue;

    private readonly grid = viewChild.required<DataGridRoot>('grid');
    private readonly random = seededRandom(13);
    private readonly current = new Map<number, Port>();
    private timer: ReturnType<typeof setInterval> | null = null;

    readonly rows: Port[] = createPorts(PORTS);
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly running = signal(false);
    readonly grouped = signal(false);
    readonly down = signal(0);
    readonly flapping = signal(0);
    readonly degraded = signal(0);
    readonly rowClass = (data: unknown) => {
        const link = (data as Port).link;

        return link === 'Down' ? 'down' : link === 'Flapping' ? 'flapping' : undefined;
    };
    private readonly whole = new Intl.NumberFormat('en', { maximumFractionDigits: 0 });
    private readonly tenths = new Intl.NumberFormat('en', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    readonly percent = (value: unknown) => (value == null ? '' : \`\${Number(value).toFixed(0)}%\`);
    readonly percentFine = (value: unknown) => (value == null ? '' : \`\${Number(value).toFixed(2)}%\`);
    readonly mbps = (value: unknown) => (value == null ? '' : Number(value) >= 1000 ? \`\${this.tenths.format(Number(value) / 1000)} Gb/s\` : \`\${this.whole.format(Number(value))} Mb/s\`);
    readonly ms = (value: unknown) => (value == null ? '' : \`\${Number(value).toFixed(1)} ms\`);

    constructor() {
        for (const row of this.rows) this.current.set(row.id, row);

        this.count();
        inject(DestroyRef).onDestroy(() => this.stop());
    }

    toggle(): void {
        if (this.running()) this.stop();
        else this.start();
    }

    private count(): void {
        let down = 0;
        let flapping = 0;
        let degraded = 0;

        for (const row of this.current.values()) {
            if (row.link === 'Down') down++;
            else if (row.link === 'Flapping') flapping++;
            else if (row.link === 'Degraded') degraded++;
        }

        this.down.set(down);
        this.flapping.set(flapping);
        this.degraded.set(degraded);
    }

    private start(): void {
        this.running.set(true);
        this.timer = setInterval(() => {
            const update: Port[] = [];

            for (let k = 0; k < TICK_SIZE; k++) {
                const id = 1 + Math.floor(this.random() * PORTS);
                const row = this.current.get(id)!;
                const inboundTrend = new Float32Array(POINTS);
                const outboundTrend = new Float32Array(POINTS);
                const latencyTrend = new Float32Array(POINTS);

                inboundTrend.set(row.inboundTrend.subarray(1));
                outboundTrend.set(row.outboundTrend.subarray(1));
                latencyTrend.set(row.latencyTrend.subarray(1));

                const down = row.link === 'Down' ? this.random() > 0.3 : this.random() < 0.002;
                const inbound = down ? 0 : Math.max(0, Math.min(row.capacity, Math.round(row.inbound + (this.random() - 0.5) * row.capacity * 0.1)));
                const outbound = down ? 0 : Math.max(0, Math.min(row.capacity, Math.round(row.outbound + (this.random() - 0.5) * row.capacity * 0.1)));
                const latency = Math.max(0.5, Math.min(250, Math.round((row.latency + (this.random() - 0.5) * 8) * 10) / 10));
                const packetLoss = Math.max(0, Math.round((row.packetLoss + (this.random() - 0.5) * 0.3 - row.packetLoss * 0.05) * 100) / 100);
                const utilization = Math.round((Math.max(inbound, outbound) / row.capacity) * 1000) / 10;

                inboundTrend[POINTS - 1] = inbound;
                outboundTrend[POINTS - 1] = outbound;
                latencyTrend[POINTS - 1] = latency;

                const next: Port = {
                    ...row,
                    inbound,
                    inboundTrend,
                    outbound,
                    outboundTrend,
                    latency,
                    latencyTrend,
                    packetLoss,
                    utilization,
                    link: linkOf(utilization, latency, packetLoss, down),
                    errors: row.errors + (packetLoss > 1 ? Math.floor(this.random() * 3) : 0),
                    discards: row.discards + (utilization > 90 ? Math.floor(this.random() * 5) : 0)
                };

                this.current.set(id, next);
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
