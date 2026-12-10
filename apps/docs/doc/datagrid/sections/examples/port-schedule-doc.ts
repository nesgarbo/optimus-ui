import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgExamplesMaritimePortScheduleDemo } from '../../demos/examples-maritime-port-schedule-demo';

@Component({
    selector: 'dg-examples-port-schedule-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgExamplesMaritimePortScheduleDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-port-schedule-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="port-schedule-try-it">Try it</h3>
            <ol>
                <li>Press Run the week; vessels approach, berth, work and sail, and changed statuses flash.</li>
                <li>Switch to All calls for the whole week.</li>
                <li>Sort by Delay or by ETB from its column menu.</li>
                <li>Group by terminal to sum discharge and load in every terminal row.</li>
            </ol>
            <h3 id="port-schedule-how-it-is-built">How it is built</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/columns'" fragment="groups" class="doc-link">Column groups</a> for the headers.</li>
                <li>Live data for the clock.</li>
                <li><a [routerLink]="'/datagrid/grouping'" fragment="overview" class="doc-link">Grouping</a> for the terminals.</li>
                <li><a [routerLink]="'/datagrid/more'" fragment="charts" class="doc-link">Charts</a> for the crane productivity.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExamplesPortScheduleDoc {
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { columnResizePlugin, type DataGridFilterMeta, DataGridGroupLabelUI, DataGridParts, DataGridRoot, DataGridSortIconsUI, DataGridUIModule, exportPlugin, flashPlugin, groupPlugin, liveDataPlugin } from '@openng/optimus-ui/datagrid';
import { ChartAccessibility, ChartBar, ChartSvg, ChartYAxis } from '@openng/optimus-ui/charts';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { ProgressBar } from '@openng/optimus-ui/progressbar';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { FrameMeter } from '../data/frame-meter';
import { pick } from '../data/people';
import { seededRandom } from '../data/random';
import { byIndex, byValue, SeriesLabelPipe, SeriesPipe } from '../data/series';

type Status = 'Scheduled' | 'Approaching' | 'Anchored' | 'Berthed' | 'Working' | 'Sailed';

interface Call {
    id: number;
    vessel: string;
    line: string;
    flag: string;
    capacity: number;
    status: Status;
    scheduled: Date;
    eta: Date;
    delay: number;
    terminal: string;
    berth: string;
    etb: Date;
    etd: Date;
    cranes: number;
    discharge: number;
    load: number;
    mix: [number, number, number, number];
    progress: number;
    rate: number | null;
    productivity: Float32Array;
}

const TERMINALS = [
    { name: 'North Quay', code: 'NQ', berths: 8 },
    { name: 'Riverside', code: 'RV', berths: 6 },
    { name: 'East Basin', code: 'EB', berths: 5 }
];
const LINES = ['Halden Line', 'Corvo Shipping', 'Bluewake Lines', 'Oriel Container Line', 'Tessaro Maritime', 'Kastell Lines'];
const FLAGS = ['Panama', 'Liberia', 'Marshall Islands', 'Malta', 'Singapore', 'Bahamas', 'Greece', 'Cyprus'];
const FIRST = ['Northern', 'Silver', 'Coral', 'Amber', 'Polar', 'Golden', 'Harbor', 'Ocean', 'Crimson', 'Misty', 'Iron', 'Azure', 'Southern', 'Swift', 'Bright', 'Western', 'Cobalt', 'Tidal'];
const SECOND = ['Aurora', 'Spirit', 'Crest', 'Voyager', 'Horizon', 'Tide', 'Falcon', 'Pioneer', 'Star', 'Wave', 'Breeze', 'Heron'];
const CALLS = 210;
const WEEK = new Date(2026, 10, 2, 0, 0).getTime();
const START = WEEK + (2 * 24 + 6) * 3_600_000;
const HOUR = 3_600_000;
const TICK_MS = 1000;
const MINUTES_PER_TICK = 15;
const POINTS = 12;
const IN_PORT: Status[] = ['Approaching', 'Anchored', 'Berthed', 'Working'];

function statusAt(now: number, call: Pick<Call, 'eta' | 'etb' | 'etd'>): Status {
    const eta = call.eta.getTime();
    const etb = call.etb.getTime();
    const etd = call.etd.getTime();

    if (now >= etd) return 'Sailed';

    if (now >= etb + HOUR && now < etd - HOUR) return 'Working';

    if (now >= etb) return 'Berthed';

    if (now >= eta) return 'Anchored';

    return now >= eta - 24 * HOUR ? 'Approaching' : 'Scheduled';
}

function progressAt(now: number, call: Pick<Call, 'etb' | 'etd'>): number {
    const start = call.etb.getTime() + HOUR;
    const end = call.etd.getTime() - HOUR;

    return Math.round(Math.max(0, Math.min(1, (now - start) / (end - start))) * 100);
}

function createCalls(): Call[] {
    const random = seededRandom(29);
    const arrivals: Array<Omit<Call, 'terminal' | 'berth' | 'etb' | 'etd' | 'status' | 'progress' | 'rate' | 'productivity'>> = [];
    const names = FIRST.flatMap((first) => SECOND.map((second) => \`\${first} \${second}\`));

    for (let k = names.length - 1; k > 0; k--) {
        const j = Math.floor(random() * (k + 1));

        [names[k], names[j]] = [names[j], names[k]];
    }

    for (let i = 0; i < CALLS; i++) {
        const capacity = Math.round((1_800 + random() * random() * 22_000) / 100) * 100;
        const scheduled = WEEK + Math.floor(random() * 7 * 24 * 4) * 15 * 60_000;
        const roll = random();
        const delay = roll < 0.6 ? Math.round((random() - 0.4) * 90) : roll < 0.9 ? 60 + Math.round(random() * 660) : 720 + Math.round(random() * 1_440);
        const dry = 55 + Math.round(random() * 25);
        const reefer = Math.round(random() * Math.min(25, 100 - dry));
        const hazardous = Math.round(random() * Math.min(6, 100 - dry - reefer));

        arrivals.push({
            id: 0,
            vessel: names[i],
            line: pick(random, LINES),
            flag: pick(random, FLAGS),
            capacity,
            scheduled: new Date(scheduled),
            eta: new Date(scheduled + delay * 60_000),
            delay,
            cranes: Math.max(2, Math.min(7, Math.round(capacity / 3_500) + 1)),
            discharge: Math.round(capacity * (0.08 + random() * 0.16)),
            load: Math.round(capacity * (0.08 + random() * 0.16)),
            mix: [dry, reefer, hazardous, 100 - dry - reefer - hazardous]
        });
    }

    arrivals.sort((a, b) => a.eta.getTime() - b.eta.getTime());

    const free = TERMINALS.map((terminal) => new Array<number>(terminal.berths).fill(WEEK - 12 * HOUR));
    const random2 = seededRandom(71);

    return arrivals.map((arrival, index) => {
        const t = Math.floor(random2() * TERMINALS.length);
        const berths = free[t];
        let b = 0;

        for (let k = 1; k < berths.length; k++) if (berths[k] < berths[b]) b = k;

        const etb = Math.max(arrival.eta.getTime() + 45 * 60_000, berths[b] + HOUR);
        const moves = (arrival.discharge + arrival.load) / 1.6;
        const etd = etb + HOUR + Math.ceil((moves / (arrival.cranes * 27)) * 4) * 15 * 60_000 + HOUR;

        berths[b] = etd;

        const productivity = new Float32Array(POINTS);

        for (let k = 0; k < POINTS; k++) productivity[k] = Math.round(22 + random2() * 12);

        const call: Call = {
            ...arrival,
            id: index + 1,
            terminal: TERMINALS[t].name,
            berth: \`\${TERMINALS[t].code}\${b + 1}\`,
            etb: new Date(etb),
            etd: new Date(etd),
            status: 'Scheduled',
            progress: 0,
            rate: null,
            productivity
        };

        call.status = statusAt(START, call);
        call.progress = progressAt(START, call);
        call.rate = call.status === 'Working' ? productivity[POINTS - 1] : null;

        return call;
    });
}

@Component({
    selector: 'data-grid-port-schedule-demo',
    imports: [
        ChartAccessibility,
        ChartBar,
        ChartSvg,
        ChartYAxis,
        SeriesLabelPipe,
        SeriesPipe,
        DataGridGroupLabelUI,
        DataGridParts,
        DataGridUIModule,
        FrameMeter,
        ButtonDirective,
        ProgressBar,
        SelectButton,
        ToggleSwitch,
        FormsModule,
        DataGridSortIconsUI
    ],
    standalone: true,
    template: \`
        <p-data-grid-root
            #grid="pDataGrid"
            [data]="rows"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="Port vessel schedule"
            [prepareKeys]="true"
            [sort]="[{ field: 'eta', order: 1 }]"
            liveSort="deferred"
            [liveSortInterval]="2000"
            [(filters)]="filters"
            [groupRowsBy]="grouped() ? ['terminal'] : []"
            [stickyGroupRows]="true"
            [rowClassName]="rowClass"
            [resizableColumns]="true"
            density="compact"
        >
            <div class="port">
                <div class="figure">
                    <span class="label">Port clock</span>
                    <strong class="clock" role="timer">{{ clockText() }}</strong>
                </div>
                <div class="counts" role="status">
                    <span>
                        <b>{{ working() }}</b> working</span
                    >
                    <span>
                        <b>{{ berthed() }}</b> alongside</span
                    >
                    <span class="anchored">
                        <b>{{ anchored() }}</b> at anchor</span
                    >
                    <span>
                        <b>{{ sailed() }}</b> sailed this week</span
                    >
                </div>
                <data-grid-frame-meter [rate]="running() ? changes() : undefined" rateLabel="calls changed/s" />
            </div>
            <p-data-grid-toolbar-ui fileName="vessel-schedule">
                <button pButton type="button" class="feed" [severity]="running() ? 'secondary' : 'contrast'" [outlined]="running()" [attr.data-running]="running()" (click)="toggle()">
                    @if (running()) {
                        <i class="pi pi-pause" aria-hidden="true"></i>
                    } @else {
                        <i class="pi pi-play" aria-hidden="true"></i>
                    }
                    {{ running() ? 'Stop the clock' : 'Run the week' }}
                </button>
                <span id="port-schedule-scope" class="sr-only">Calls</span>
                <p-selectbutton [options]="scopes" [ngModel]="scope()" (ngModelChange)="setScope($event)" [allowEmpty]="false" ariaLabelledBy="port-schedule-scope" />
                <label class="switch" for="port-schedule-grouped"><p-toggleswitch inputId="port-schedule-grouped" [ngModel]="grouped()" (ngModelChange)="grouped.set($event)" /> Group by terminal</label>
            </p-data-grid-toolbar-ui>
            <p-data-grid-table-container [style.height]="'var(--demo-grid-height, 540px)'">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-column-group-cell [colSpan]="1">Vessel</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="4">Arrival</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="5">Berth</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="4">Cargo</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="2">Crane productivity</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="3">Line and vessel</p-data-grid-column-group-cell>
                        </p-data-grid-thead-row>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="vessel" [width]="170" frozen="start">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Vessel</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="status" [width]="124">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Status</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="scheduled" dataType="date" [width]="110" [valueFormatter]="time">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>STA</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="eta" dataType="date" [width]="110" [valueFormatter]="time">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>ETA</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="delay" dataType="number" [width]="118" align="end">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Delay</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="terminal" [width]="144">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Terminal</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="berth" [width]="76"><p-data-grid-thead-title>Berth</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="etb" dataType="date" [width]="110" [valueFormatter]="time">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>ETB</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="etd" dataType="date" [width]="110" [valueFormatter]="time">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>ETD</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="cranes" dataType="number" [width]="76" align="end"><p-data-grid-thead-title>Cranes</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="discharge" dataType="number" [width]="100" align="end" aggregate="sum" [valueFormatter]="teu">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Discharge</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="load" dataType="number" [width]="100" align="end" aggregate="sum" [valueFormatter]="teu">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Load</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="mix" [width]="150" [sortable]="false" [exportable]="false"><p-data-grid-thead-title>Cargo mix</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="progress" dataType="number" [width]="140" aggregate="avg">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Moves done</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="rate" dataType="number" [width]="96" align="end" aggregate="avg" [valueFormatter]="perHour">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Moves/h</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="productivity" [width]="140" [sortable]="false" [exportable]="false"><p-data-grid-thead-title>Last 12 h</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="line" [width]="170">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Line</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="flag" [width]="130">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Flag</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="capacity" dataType="number" [width]="100" align="end" [valueFormatter]="teu"><p-data-grid-thead-title>Size</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            @for (field of grid.renderedColumns(); track $index) {
                                @switch (field) {
                                    @case ('vessel') {
                                        <p-data-grid-cell [field]="field">
                                            <span class="vessel">{{ row.vessel }}</span>
                                        </p-data-grid-cell>
                                    }
                                    @case ('status') {
                                        <p-data-grid-cell [field]="field">
                                            <span class="chip" [attr.data-status]="row.status">{{ row.status }}</span>
                                        </p-data-grid-cell>
                                    }
                                    @case ('delay') {
                                        <p-data-grid-cell [field]="field">
                                            <span class="delay" [attr.data-level]="row.delay >= 360 ? 'late' : row.delay >= 60 ? 'behind' : 'ok'">{{ delayText(row.delay) }}</span>
                                        </p-data-grid-cell>
                                    }
                                    @case ('mix') {
                                        <p-data-grid-cell [field]="field">
                                            <span class="mix" role="img" [attr.aria-label]="mixLabel(row.mix)">
                                                <i class="dry" [style.flex-grow]="row.mix[0]"></i>
                                                <i class="reefer" [style.flex-grow]="row.mix[1]"></i>
                                                <i class="hazardous" [style.flex-grow]="row.mix[2]"></i>
                                                <i class="empty" [style.flex-grow]="row.mix[3]"></i>
                                            </span>
                                        </p-data-grid-cell>
                                    }
                                    @case ('progress') {
                                        <p-data-grid-cell [field]="field">
                                            <span class="progress">
                                                <p-progressbar [value]="row.progress" [showValue]="false" aria-hidden="true" />
                                                <span>{{ row.progress }}%</span>
                                            </span>
                                        </p-data-grid-cell>
                                    }
                                    @case ('productivity') {
                                        <p-data-grid-cell [field]="field">
                                            @if (row.status === 'Working' || row.status === 'Sailed') {
                                                <p-chart-svg class="spark" role="img" [attr.aria-label]="row.productivity | seriesLabel: 'Moves per crane hour, last twelve hours'" [height]="28" [animation]="false">
                                                    <p-chart-accessibility [enabled]="false" />
                                                    <p-chart-y-axis [visible]="false" [min]="0" [max]="40" />
                                                    <p-chart-bar [data]="row.productivity | series" [categoryXField]="byIndex" [valueYField]="byValue" color="var(--chart-color)" [categoryGap]="0.25" />
                                                </p-chart-svg>
                                            } @else {
                                                <span class="quiet">No moves yet</span>
                                            }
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
                        <ng-template pDataGridEmptyDef let-filtered="filtered">{{ filtered ? 'No vessel calls match the search and filters' : 'No vessel calls yet' }}</ng-template>
                    </p-data-grid-empty-tbody>
                    <p-data-grid-footer-row>Port</p-data-grid-footer-row>
                </p-data-grid-table>
            </p-data-grid-table-container>
            <div class="legend" aria-hidden="true">
                <span><i class="dry"></i> Dry</span>
                <span><i class="reefer"></i> Reefer</span>
                <span><i class="hazardous"></i> Hazardous</span>
                <span><i class="empty"></i> Empty</span>
            </div>
            <p-data-grid-status-bar-ui />
        </p-data-grid-root>
    \`,
    styles: \`
        p-selectbutton {
            --p-togglebutton-color: light-dark(var(--p-surface-600), var(--p-surface-300));
        }
        :host {
            font-variant-numeric: tabular-nums;
            display: block;
            --dry: light-dark(#64748b, #94a3b8);
            --reefer: light-dark(#0284c7, #38bdf8);
            --hazardous: light-dark(#dc2626, #f87171);
            --empty: light-dark(#cbd5e1, #475569);
        }
        .port {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.5rem 1.5rem;
            padding: 0.5rem 0.75rem;
            border-bottom: 1px solid var(--p-data-grid-border-color);
        }
        .figure {
            display: flex;
            flex-direction: column;
        }
        .label {
            font-size: 0.75rem;
            color: var(--p-data-grid-muted-text-color);
        }
        .clock {
            font-size: 1.125rem;
            font-weight: 700;
            min-inline-size: 12ch;
        }
        .counts {
            display: flex;
            flex-wrap: wrap;
            gap: 0.25rem 1rem;
            font-size: 0.875rem;
            color: var(--p-data-grid-muted-text-color);
        }
        .counts b {
            font-weight: 700;
            color: var(--p-data-grid-text-color);
        }
        .counts .anchored b {
            color: light-dark(#b45309, #fbbf24);
        }
        data-grid-frame-meter {
            margin-inline-start: auto;
        }
        .switch {
            display: inline-flex;
            align-items: center;
            gap: 0.4rem;
        }
        .sr-only {
            position: absolute;
            inline-size: 1px;
            block-size: 1px;
            overflow: hidden;
            clip-path: inset(50%);
            white-space: nowrap;
        }
        .vessel {
            font-weight: 600;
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
        .chip[data-status='Approaching'] {
            background: transparent;
            box-shadow: inset 0 0 0 1px currentColor;
            color: light-dark(#1e40af, #93c5fd);
        }
        .chip[data-status='Anchored'] {
            background: light-dark(#fef3c7, #713f12);
            color: light-dark(#92400e, #fde68a);
        }
        .chip[data-status='Berthed'] {
            background: light-dark(#dbeafe, #1e3a8a);
            color: light-dark(#1e40af, #bfdbfe);
        }
        .chip[data-status='Working'] {
            background: light-dark(#dcfce7, #14532d);
            color: light-dark(#166534, #bbf7d0);
        }
        .chip[data-status='Sailed'] {
            background: transparent;
            color: var(--p-data-grid-muted-text-color);
        }
        .delay[data-level='ok'] {
            color: var(--p-data-grid-muted-text-color);
        }
        .delay[data-level='behind'] {
            font-weight: 600;
            color: light-dark(#92400e, #fde68a);
        }
        .delay[data-level='late'] {
            font-weight: 600;
            color: light-dark(#b91c1c, #fca5a5);
        }
        .mix {
            display: flex;
            gap: 1px;
            width: 100%;
            height: 0.75rem;
            border-radius: 3px;
            overflow: hidden;
            vertical-align: middle;
        }
        .mix i,
        .legend i {
            display: block;
            min-width: 0;
        }
        .dry {
            background: var(--dry);
        }
        .reefer {
            background: var(--reefer);
        }
        .hazardous {
            background: var(--hazardous);
        }
        .empty {
            background: var(--empty);
        }
        .legend {
            display: flex;
            flex-wrap: wrap;
            gap: 0.25rem 1rem;
            padding: 0.5rem 0.75rem;
            font-size: 0.8125rem;
            color: var(--p-data-grid-muted-text-color);
        }
        .legend span {
            display: inline-flex;
            align-items: center;
            gap: 0.35rem;
        }
        .legend i {
            width: 0.75rem;
            height: 0.75rem;
            border-radius: 2px;
        }
        .progress {
            display: inline-flex;
            align-items: center;
            gap: 0.5rem;
            inline-size: 100%;
        }
        .progress p-progressbar {
            flex: 1;
            --p-progressbar-height: 0.375rem;
        }
        .progress span {
            min-inline-size: 4ch;
            text-align: end;
            font-size: 0.75rem;
        }
        .spark {
            display: flex;
            align-items: center;
            --chart-color: light-dark(#0f766e, #5eead4);
        }
        .quiet {
            font-size: 0.75rem;
            color: var(--p-data-grid-muted-text-color);
        }
        :host ::ng-deep .anchored [data-part='cell'][data-field='vessel'] {
            box-shadow: inset 3px 0 0 light-dark(#d97706, #fbbf24);
        }
        :host ::ng-deep .late [data-part='cell'][data-field='vessel'] {
            box-shadow: inset 3px 0 0 light-dark(#dc2626, #f87171);
        }
        :host ::ng-deep .sailed [data-part='cell'] {
            color: var(--p-data-grid-muted-text-color);
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PortScheduleDemo {
    readonly plugins = [columnResizePlugin(), groupPlugin({ defaultExpandedDepth: 1 }), liveDataPlugin({ pauseButton: true }), flashPlugin(), exportPlugin()];
    readonly byIndex = byIndex;
    readonly byValue = byValue;

    private readonly grid = viewChild.required<DataGridRoot>('grid');
    private readonly random = seededRandom(19);
    private readonly current = new Map<number, Call>();
    private timer: ReturnType<typeof setInterval> | null = null;

    readonly rows: Call[] = createCalls();
    readonly running = signal(false);
    readonly grouped = signal(false);
    readonly scope = signal('In port');
    readonly scopes = ['In port', 'All calls'];
    readonly filters = signal<DataGridFilterMeta>({ status: { value: IN_PORT, matchMode: 'in' } });
    readonly now = signal(START);
    readonly changes = signal(0);
    readonly working = signal(0);
    readonly berthed = signal(0);
    readonly anchored = signal(0);
    readonly sailed = signal(0);
    private readonly dayTime = new Intl.DateTimeFormat('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' });
    readonly clockText = computed(() => this.dayTime.format(this.now()));
    private readonly whole = new Intl.NumberFormat('en', { maximumFractionDigits: 0 });
    readonly time = (value: unknown) => (value instanceof Date ? this.dayTime.format(value) : '');
    readonly teu = (value: unknown) => (value == null ? '' : \`\${this.whole.format(Number(value))} TEU\`);
    readonly perHour = (value: unknown) => (value == null ? '' : Number(value).toFixed(0));
    readonly rowClass = (data: unknown) => {
        const call = data as Call;

        return call.status === 'Sailed' ? 'sailed' : call.status === 'Anchored' ? 'anchored' : call.delay >= 360 && call.status !== 'Working' ? 'late' : undefined;
    };

    constructor() {
        for (const row of this.rows) this.current.set(row.id, row);

        this.summarize();
        inject(DestroyRef).onDestroy(() => this.stop());
    }

    setScope(value: string): void {
        const { status: _status, ...rest } = this.filters();

        this.scope.set(value);
        this.filters.set(value === 'In port' ? { ...rest, status: { value: IN_PORT, matchMode: 'in' } } : rest);
    }

    delayText(minutes: number): string {
        if (minutes < 15 && minutes > -15) return 'on time';

        const span = Math.abs(minutes) >= 60 ? \`\${Math.floor(Math.abs(minutes) / 60)} h \${String(Math.abs(minutes) % 60).padStart(2, '0')} m\` : \`\${Math.abs(minutes)} m\`;

        return minutes < 0 ? \`\${span} early\` : \`+\${span}\`;
    }

    mixLabel(mix: readonly number[]): string {
        return \`Cargo mix: \${mix[0]}% dry, \${mix[1]}% reefer, \${mix[2]}% hazardous, \${mix[3]}% empty\`;
    }

    toggle(): void {
        if (this.running()) this.stop();
        else this.start();
    }

    private summarize(): void {
        let working = 0;
        let berthed = 0;
        let anchored = 0;
        let sailed = 0;

        for (const row of this.current.values()) {
            if (row.status === 'Working') working++;
            else if (row.status === 'Berthed') berthed++;
            else if (row.status === 'Anchored') anchored++;
            else if (row.status === 'Sailed') sailed++;
        }

        this.working.set(working);
        this.berthed.set(berthed + working);
        this.anchored.set(anchored);
        this.sailed.set(sailed);
    }

    private start(): void {
        this.running.set(true);
        this.timer = setInterval(() => {
            const now = this.now() + MINUTES_PER_TICK * 60_000;
            const onHour = now % HOUR === 0;
            const update: Call[] = [];

            this.now.set(now);

            for (const row of this.current.values()) {
                if (row.status === 'Sailed') continue;

                const status = statusAt(now, row);
                const progress = progressAt(now, row);
                let productivity = row.productivity;
                let rate = status === 'Working' ? row.rate : null;

                if (status === 'Working' && onHour) {
                    productivity = new Float32Array(POINTS);
                    productivity.set(row.productivity.subarray(1));
                    productivity[POINTS - 1] = Math.round(this.random() < 0.08 ? 8 + this.random() * 10 : 22 + this.random() * 13);
                    rate = productivity[POINTS - 1];
                }

                if (status === 'Working' && rate === null) rate = row.productivity[POINTS - 1];

                if (status === row.status && progress === row.progress && productivity === row.productivity && rate === row.rate) continue;

                const next: Call = { ...row, status, progress, productivity, rate };

                this.current.set(row.id, next);
                update.push(next);
            }

            if (update.length > 0) {
                this.grid()
                    .applyTransactionAsync({ update })
                    .catch(() => undefined);
                this.summarize();
            }

            this.changes.set(update.length);

            if (now >= WEEK + 9 * 24 * HOUR) this.stop();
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
