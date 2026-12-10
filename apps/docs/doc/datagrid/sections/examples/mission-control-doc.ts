import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgExamplesSpaceMissionControlDemo } from '../../demos/examples-space-mission-control-demo';

@Component({
    selector: 'dg-examples-mission-control-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgExamplesSpaceMissionControlDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-mission-control-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="mission-control-try-it">Try it</h3>
            <ol>
                <li>Watch channels drift toward a limit; a channel past its limit turns its row and blinks until acknowledged.</li>
                <li>Acknowledge one alarm from either grid, or all at once from the toolbar.</li>
                <li>Group by subsystem or by limit state while the readings keep coming.</li>
                <li>Sort by Limit to bring every red channel to the top of its group.</li>
            </ol>
            <h3 id="mission-control-how-it-is-built">How it is built</h3>
            <ul>
                <li>Live data for the readings.</li>
                <li><a [routerLink]="'/datagrid/frozen-rows'" fragment="overview" class="doc-link">Frozen rows</a> for the pinned alarms.</li>
                <li><a [routerLink]="'/datagrid/grouping'" fragment="overview" class="doc-link">Grouping</a> for the subsystems.</li>
                <li><a [routerLink]="'/datagrid/more'" fragment="charts" class="doc-link">Charts</a> for the trend in each row.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExamplesMissionControlDoc {
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { columnResizePlugin, DataGridGroupLabelUI, DataGridParts, DataGridRoot, DataGridSortIconsUI, DataGridUIModule, exportPlugin, flashPlugin, groupPlugin, liveDataPlugin } from '@openng/optimus-ui/datagrid';
import { ChartAccessibility, ChartLine, ChartSvg, ChartYAxis } from '@openng/optimus-ui/charts';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { Tag } from '@openng/optimus-ui/tag';
import { FrameMeter } from '../data/frame-meter';
import { seededRandom } from '../data/random';
import { byIndex, byValue, SeriesLabelPipe, SeriesPipe } from '../data/series';

type Subsystem = 'Propulsion' | 'Avionics' | 'Power' | 'Thermal' | 'GNC' | 'Comms';
type Limit = 'Nominal' | 'Yellow' | 'Red';

interface Channel {
    id: number;
    mnemonic: string;
    description: string;
    subsystem: Subsystem;
    stage: string;
    unit: string;
    decimals: number;
    value: number;
    trend: Float32Array;
    state: Limit;
    lowRed: number;
    lowYellow: number;
    highYellow: number;
    highRed: number;
    since: number | null;
    acknowledged: boolean;
}

interface Template {
    code: string;
    name: string;
    unit: string;
    base: number;
    noise: number;
    yellow: number;
    red: number;
    decimals: number;
}

const TEMPLATES: Record<Subsystem, readonly Template[]> = {
    Propulsion: [
        { code: 'LOXP', name: 'LOX tank pressure', unit: 'psi', base: 52, noise: 0.6, yellow: 6, red: 10, decimals: 1 },
        { code: 'FUP', name: 'Fuel tank pressure', unit: 'psi', base: 48, noise: 0.6, yellow: 6, red: 10, decimals: 1 },
        { code: 'TPS', name: 'Turbopump speed', unit: 'krpm', base: 32, noise: 0.4, yellow: 3, red: 5, decimals: 2 },
        { code: 'CHT', name: 'Chamber wall temperature', unit: 'K', base: 640, noise: 4, yellow: 60, red: 110, decimals: 0 },
        { code: 'VLV', name: 'Main valve position', unit: '%', base: 72, noise: 0.8, yellow: 12, red: 20, decimals: 1 }
    ],
    Avionics: [
        { code: 'BUSV', name: 'Bus voltage', unit: 'V', base: 28, noise: 0.08, yellow: 1.2, red: 2, decimals: 2 },
        { code: 'CPU', name: 'Flight computer load', unit: '%', base: 46, noise: 1.5, yellow: 22, red: 34, decimals: 0 },
        { code: 'BRDT', name: 'Board temperature', unit: '°C', base: 38, noise: 0.4, yellow: 14, red: 22, decimals: 1 },
        { code: 'FRM', name: 'Telemetry frame rate', unit: 'Hz', base: 100, noise: 0.5, yellow: 6, red: 12, decimals: 1 }
    ],
    Power: [
        { code: 'BATV', name: 'Battery voltage', unit: 'V', base: 33.4, noise: 0.06, yellow: 1.4, red: 2.4, decimals: 2 },
        { code: 'BATI', name: 'Battery current', unit: 'A', base: 18, noise: 0.5, yellow: 7, red: 11, decimals: 1 },
        { code: 'SOC', name: 'State of charge', unit: '%', base: 88, noise: 0.1, yellow: 10, red: 18, decimals: 1 },
        { code: 'CELT', name: 'Cell temperature', unit: '°C', base: 24, noise: 0.3, yellow: 9, red: 15, decimals: 1 }
    ],
    Thermal: [
        { code: 'PNLT', name: 'Panel temperature', unit: '°C', base: 12, noise: 0.5, yellow: 18, red: 30, decimals: 1 },
        { code: 'HTR', name: 'Heater duty cycle', unit: '%', base: 40, noise: 1.2, yellow: 25, red: 38, decimals: 0 },
        { code: 'CLF', name: 'Coolant flow', unit: 'L/min', base: 6.2, noise: 0.08, yellow: 1.4, red: 2.4, decimals: 2 }
    ],
    GNC: [
        { code: 'RATE', name: 'Body rate', unit: '°/s', base: 0, noise: 0.05, yellow: 1.5, red: 3, decimals: 2 },
        { code: 'GMB', name: 'Engine gimbal angle', unit: '°', base: 0, noise: 0.12, yellow: 4, red: 6, decimals: 2 },
        { code: 'IMUT', name: 'IMU temperature', unit: '°C', base: 31, noise: 0.2, yellow: 7, red: 12, decimals: 1 },
        { code: 'ACC', name: 'Axial acceleration', unit: 'g', base: 1.2, noise: 0.02, yellow: 1.6, red: 2.6, decimals: 2 }
    ],
    Comms: [
        { code: 'RSSI', name: 'Downlink signal', unit: 'dBm', base: -72, noise: 0.8, yellow: 12, red: 20, decimals: 0 },
        { code: 'LMG', name: 'Link margin', unit: 'dB', base: 9, noise: 0.3, yellow: 4, red: 7, decimals: 1 },
        { code: 'TXT', name: 'Transmitter temperature', unit: '°C', base: 44, noise: 0.4, yellow: 12, red: 20, decimals: 1 },
        { code: 'PKL', name: 'Packet loss', unit: '%', base: 0.4, noise: 0.05, yellow: 1.2, red: 2.4, decimals: 2 }
    ]
};
const SUBSYSTEMS = Object.keys(TEMPLATES) as Subsystem[];
const STAGES = [
    { code: 'S1', name: 'Stage 1' },
    { code: 'S2', name: 'Stage 2' },
    { code: 'PL', name: 'Payload' }
];
const CHANNELS_PER_SUBSYSTEM = 100;
const POINTS = 40;
const TICK_MS = 250;
const START_MET = -90;
const SEVERITY: Record<Limit, number> = { Nominal: 0, Yellow: 1, Red: 2 };

function limitOf(value: number, row: Pick<Channel, 'lowRed' | 'lowYellow' | 'highYellow' | 'highRed'>): Limit {
    if (value <= row.lowRed || value >= row.highRed) return 'Red';

    return value <= row.lowYellow || value >= row.highYellow ? 'Yellow' : 'Nominal';
}

function createChannels(): Channel[] {
    const random = seededRandom(61);
    const rows: Channel[] = [];

    for (const subsystem of SUBSYSTEMS) {
        const templates = TEMPLATES[subsystem];

        for (let n = 0; n < CHANNELS_PER_SUBSYSTEM; n++) {
            const template = templates[n % templates.length];
            const stage = STAGES[Math.floor(n / templates.length) % STAGES.length];
            const unit = 1 + Math.floor(n / (templates.length * STAGES.length));
            const limits = { lowRed: template.base - template.red, lowYellow: template.base - template.yellow, highYellow: template.base + template.yellow, highRed: template.base + template.red };
            const drifting = random() < 0.012;
            const target = drifting ? template.base + (random() < 0.5 ? -1 : 1) * (template.yellow + (template.red - template.yellow) * (0.3 + random())) : template.base + (random() - 0.5) * template.noise * 4;
            const trend = new Float32Array(POINTS);
            let level = drifting ? template.base : target;

            for (let k = 0; k < POINTS; k++) {
                level += (random() - 0.5) * template.yellow * 0.14 + (target - level) * (drifting ? 0.12 : 0.2);
                trend[k] = template.unit === '%' ? Math.max(0, Math.min(100, level)) : level;
            }

            rows.push({
                id: rows.length + 1,
                mnemonic: \`\${subsystem.slice(0, 4).toUpperCase()}-\${template.code}-\${stage.code}-\${String(unit).padStart(2, '0')}\`,
                description: \`\${template.name}, unit \${unit}\`,
                subsystem,
                stage: stage.name,
                unit: template.unit,
                decimals: template.decimals,
                value: trend[POINTS - 1],
                trend,
                state: limitOf(trend[POINTS - 1], limits),
                ...limits,
                since: limitOf(trend[POINTS - 1], limits) === 'Nominal' ? null : START_MET - 1 - Math.floor(random() * 6),
                acknowledged: false
            });
        }
    }

    return rows;
}

function clockOf(met: number): string {
    const total = Math.abs(Math.trunc(met));
    const hours = String(Math.floor(total / 3600)).padStart(2, '0');
    const minutes = String(Math.floor((total % 3600) / 60)).padStart(2, '0');
    const seconds = String(total % 60).padStart(2, '0');

    return \`T\${met < 0 ? '-' : '+'}\${hours}:\${minutes}:\${seconds}\`;
}

function phaseOf(met: number): string {
    if (met < -10) return 'Terminal count';

    if (met < 0) return 'Ignition sequence';

    if (met < 8) return 'Liftoff';

    if (met < 62) return 'Ascent';

    if (met < 82) return 'Max Q';

    if (met < 148) return 'Ascent';

    if (met < 156) return 'Stage separation';

    return 'Second stage burn';
}

@Component({
    selector: 'data-grid-mission-control-demo',
    imports: [
        ChartAccessibility,
        ChartLine,
        ChartSvg,
        ChartYAxis,
        SeriesLabelPipe,
        SeriesPipe,
        DataGridGroupLabelUI,
        DataGridParts,
        DataGridUIModule,
        FrameMeter,
        ButtonDirective,
        Select,
        Tag,
        FormsModule,
        DataGridSortIconsUI
    ],
    standalone: true,
    template: \`
        <section class="console" aria-label="Mission status">
            <div class="figure">
                <span class="label">Mission</span>
                <strong>Lumen 12, Aster III vehicle</strong>
            </div>
            <div class="figure">
                <span class="label">{{ met() < 0 ? 'Countdown' : 'Mission elapsed time' }}</span>
                <strong class="clock" role="timer">{{ clockText() }}</strong>
            </div>
            <p-tag [severity]="met() < 0 ? 'secondary' : 'info'" [value]="phase()" [rounded]="true" />
            <div class="counts" role="status">
                <span class="count red">
                    <b>{{ reds() }}</b> red</span
                >
                <span class="count yellow">
                    <b>{{ yellows() }}</b> yellow</span
                >
                <span class="count">
                    <b>{{ unacknowledged() }}</b> to acknowledge</span
                >
            </div>
            <data-grid-frame-meter [rate]="running() ? rate() : undefined" rateLabel="readings/s" />
        </section>
        <section class="stack" aria-labelledby="mission-control-stack">
            <h3 id="mission-control-stack">
                Alarm stack <span>{{ alarms().length }} to acknowledge</span>
            </h3>
            <p-data-grid-root #stack="pDataGrid" [data]="alarms()" dataKey="id" [plugins]="plugins" ariaLabel="Channels out of limits, not acknowledged" [rowClassName]="rowClass" density="compact">
                <p-data-grid-table-container [style.height.px]="196">
                    <p-data-grid-table>
                        <p-data-grid-thead>
                            <p-data-grid-thead-row>
                                <p-data-grid-thead-cell field="mnemonic" [width]="180" frozen="start"><p-data-grid-thead-title>Mnemonic</p-data-grid-thead-title></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="state" [width]="120"><p-data-grid-thead-title>Limit</p-data-grid-thead-title></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="value" dataType="number" [width]="120" align="end"><p-data-grid-thead-title>Value</p-data-grid-thead-title></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="since" dataType="number" [width]="110" [valueFormatter]="metText"><p-data-grid-thead-title>Since</p-data-grid-thead-title></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="acknowledged" [width]="150"><p-data-grid-thead-title>Controller</p-data-grid-thead-title></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="description" [width]="230"><p-data-grid-thead-title>Description</p-data-grid-thead-title></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="subsystem" [width]="120"><p-data-grid-thead-title>Subsystem</p-data-grid-thead-title></p-data-grid-thead-cell>
                            </p-data-grid-thead-row>
                        </p-data-grid-thead>
                        <p-data-grid-tbody>
                            <p-data-grid-row *pDataGridRowDef="let row of alarms()">
                                @for (field of stack.renderedColumns(); track $index) {
                                    @switch (field) {
                                        @case ('mnemonic') {
                                            <p-data-grid-cell [field]="field">
                                                <span class="mnemonic">{{ row.mnemonic }}</span>
                                            </p-data-grid-cell>
                                        }
                                        @case ('state') {
                                            <p-data-grid-cell [field]="field">
                                                <span class="chip" [attr.data-state]="row.state" data-blink="true">{{ row.state + ' limit' }}</span>
                                            </p-data-grid-cell>
                                        }
                                        @case ('value') {
                                            <p-data-grid-cell [field]="field">
                                                <span class="reading" [attr.data-state]="row.state"
                                                    >{{ row.value.toFixed(row.decimals) }} <small>{{ row.unit }}</small>
                                                </span>
                                            </p-data-grid-cell>
                                        }
                                        @case ('acknowledged') {
                                            <p-data-grid-cell [field]="field">
                                                <button pButton type="button" severity="danger" [outlined]="true" size="small" class="ack" tabindex="-1" [attr.aria-label]="'Acknowledge ' + row.mnemonic" (click)="acknowledge(row)">
                                                    <i class="pi pi-bell" aria-hidden="true"></i> Acknowledge
                                                </button>
                                            </p-data-grid-cell>
                                        }
                                        @default {
                                            <p-data-grid-cell [field]="field" />
                                        }
                                    }
                                }
                            </p-data-grid-row>
                        </p-data-grid-tbody>
                        <p-data-grid-empty-tbody>
                            <ng-template pDataGridEmptyDef>Every channel is inside its limits, or acknowledged</ng-template>
                        </p-data-grid-empty-tbody>
                    </p-data-grid-table>
                </p-data-grid-table-container>
            </p-data-grid-root>
        </section>
        <p-data-grid-root
            #grid="pDataGrid"
            [data]="rows"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="Launch vehicle telemetry channels"
            [prepareKeys]="true"
            [groupRowsBy]="grouping()"
            [stickyGroupRows]="true"
            [rowClassName]="rowClass"
            [resizableColumns]="true"
            density="compact"
        >
            <p-data-grid-toolbar-ui fileName="telemetry">
                <button pButton type="button" class="feed" [severity]="running() ? 'secondary' : 'contrast'" [outlined]="running()" [attr.data-running]="running()" (click)="toggle()">
                    @if (running()) {
                        <i class="pi pi-pause" aria-hidden="true"></i>
                    } @else {
                        <i class="pi pi-play" aria-hidden="true"></i>
                    }
                    {{ running() ? 'Hold the count' : met() === start ? 'Start the count' : 'Resume the count' }}
                </button>
                <span class="switch">
                    <span id="mission-control-group-by">Group by</span>
                    <p-select [options]="groupings" optionLabel="label" optionValue="value" [ngModel]="grouping().join(',')" (ngModelChange)="setGrouping($event)" ariaLabelledBy="mission-control-group-by" appendTo="body" />
                </span>
                <button pButton type="button" severity="secondary" [outlined]="true" [attr.aria-disabled]="unacknowledged() === 0" (click)="acknowledgeAll()"><i class="pi pi-check-circle" aria-hidden="true"></i> Acknowledge all</button>
            </p-data-grid-toolbar-ui>
            <p-data-grid-table-container [style.height.px]="560">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-column-group-cell [colSpan]="1">Channel</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="3">Reading</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="2">Alarm</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="4">Limits</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="3">Source</p-data-grid-column-group-cell>
                        </p-data-grid-thead-row>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="mnemonic" [width]="180" frozen="start">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Mnemonic</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="state" [width]="120" [comparator]="bySeverity">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Limit</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="value" dataType="number" [width]="120" align="end">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Value</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="trend" [width]="150" [sortable]="false" [exportable]="false"><p-data-grid-thead-title>Last 10 s</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="since" dataType="number" [width]="118" [valueFormatter]="metText">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Since</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="acknowledged" [width]="150" [sortable]="false" [exportable]="false"><p-data-grid-thead-title>Controller</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="lowRed" dataType="number" [width]="84" align="end" [valueFormatter]="limit"><p-data-grid-thead-title>Low red</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="lowYellow" dataType="number" [width]="94" align="end" [valueFormatter]="limit"><p-data-grid-thead-title>Low yellow</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="highYellow" dataType="number" [width]="94" align="end" [valueFormatter]="limit"><p-data-grid-thead-title>High yellow</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="highRed" dataType="number" [width]="86" align="end" [valueFormatter]="limit"><p-data-grid-thead-title>High red</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="description" [width]="230">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Description</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="subsystem" [width]="120">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Subsystem</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="stage" [width]="100">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Stage</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            @for (field of grid.renderedColumns(); track $index) {
                                @switch (field) {
                                    @case ('mnemonic') {
                                        <p-data-grid-cell [field]="field">
                                            <span class="mnemonic">{{ row.mnemonic }}</span>
                                        </p-data-grid-cell>
                                    }
                                    @case ('state') {
                                        <p-data-grid-cell [field]="field">
                                            <span class="chip" [attr.data-state]="row.state" [attr.data-blink]="row.state !== 'Nominal' && !row.acknowledged">{{ row.state === 'Nominal' ? 'Nominal' : row.state + ' limit' }}</span>
                                        </p-data-grid-cell>
                                    }
                                    @case ('value') {
                                        <p-data-grid-cell [field]="field">
                                            <span class="reading" [attr.data-state]="row.state"
                                                >{{ row.value.toFixed(row.decimals) }} <small>{{ row.unit }}</small>
                                            </span>
                                        </p-data-grid-cell>
                                    }
                                    @case ('trend') {
                                        <p-data-grid-cell [field]="field">
                                            <p-chart-svg class="spark" [attr.data-state]="row.state" role="img" [attr.aria-label]="row.trend | seriesLabel: row.description + ', last ten seconds'" [height]="28" [animation]="false">
                                                <p-chart-accessibility [enabled]="false" />
                                                <p-chart-y-axis [visible]="false" [min]="row.lowRed" [max]="row.highRed" />
                                                <p-chart-line [data]="row.trend | series" [categoryXField]="byIndex" [valueYField]="byValue" color="var(--chart-color)" [lineStrokeWidth]="1.5" />
                                            </p-chart-svg>
                                        </p-data-grid-cell>
                                    }
                                    @case ('acknowledged') {
                                        <p-data-grid-cell [field]="field">
                                            @if (row.state !== 'Nominal' && !row.acknowledged) {
                                                <button pButton type="button" severity="danger" [outlined]="true" size="small" class="ack" tabindex="-1" [attr.aria-label]="'Acknowledge ' + row.mnemonic" (click)="acknowledge(row)">
                                                    <i class="pi pi-bell" aria-hidden="true"></i> Acknowledge
                                                </button>
                                            } @else if (row.state !== 'Nominal') {
                                                <span class="quiet">Acknowledged</span>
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
                        <ng-template pDataGridEmptyDef let-filtered="filtered">{{ filtered ? 'No channels match the search and filters' : 'No channels yet' }}</ng-template>
                    </p-data-grid-empty-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-status-bar-ui />
        </p-data-grid-root>
    \`,
    styles: \`
        :host {
            font-variant-numeric: tabular-nums;
            display: block;
        }
        .console {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.75rem 1.5rem;
            margin-bottom: 0.75rem;
            padding: 0.75rem 1rem;
            border: 1px solid var(--p-data-grid-border-color);
            border-radius: var(--p-data-grid-border-radius, 6px);
        }
        .figure {
            display: flex;
            flex-direction: column;
            min-width: 0;
        }
        .label {
            font-size: 0.75rem;
            color: var(--p-text-muted-color);
        }
        .figure strong {
            font-size: 1rem;
            color: var(--p-text-color);
        }
        .figure .clock {
            font-size: 1.375rem;
            font-weight: 700;
            letter-spacing: 0.02em;
            min-inline-size: 11ch;
        }
        .counts {
            display: flex;
            flex-wrap: wrap;
            gap: 0.25rem 1rem;
            font-size: 0.875rem;
            color: var(--p-text-muted-color);
        }
        .console p-tag {
            min-inline-size: 7.5rem;
            justify-content: center;
        }
        .count b {
            display: inline-block;
            min-inline-size: 2ch;
            text-align: end;
            font-weight: 700;
            color: var(--p-text-color);
        }
        .count.red b {
            color: light-dark(#b91c1c, #fca5a5);
        }
        .count.yellow b {
            color: light-dark(#92400e, #fde68a);
        }
        .stack {
            margin-bottom: 0.75rem;
        }
        .stack h3 {
            display: flex;
            align-items: baseline;
            gap: 0.75rem;
            margin: 0 0 0.5rem;
            font-size: 0.9375rem;
            font-weight: 600;
            color: var(--p-text-color);
        }
        .stack h3 span {
            font-size: 0.8125rem;
            font-weight: 400;
            color: var(--p-text-muted-color);
        }
        data-grid-frame-meter {
            margin-inline-start: auto;
        }
        .switch {
            display: inline-flex;
            align-items: center;
            gap: 0.4rem;
        }
        .feed {
            min-inline-size: 11.75rem;
        }
        button[aria-disabled='true'] {
            opacity: 0.5;
            cursor: default;
        }
        .mnemonic {
            font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
            font-size: 0.8125rem;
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
            background: light-dark(#dcfce7, #14532d);
            color: light-dark(#166534, #bbf7d0);
        }
        .chip[data-state='Yellow'] {
            background: light-dark(#fef3c7, #713f12);
            color: light-dark(#92400e, #fde68a);
        }
        .chip[data-state='Red'] {
            background: light-dark(#fee2e2, #7f1d1d);
            color: light-dark(#991b1b, #fecaca);
        }
        .chip[data-blink='true'] {
            animation: blink 0.8s steps(2, jump-none) infinite;
        }
        @keyframes blink {
            from {
                box-shadow: 0 0 0 2px currentColor;
            }
            to {
                box-shadow: 0 0 0 2px transparent;
            }
        }
        .ack {
            --p-button-outlined-danger-color: light-dark(var(--p-red-700), var(--p-red-400));
            --p-button-outlined-danger-border-color: light-dark(var(--p-red-700), var(--p-red-400));
            animation: pulse 1s ease-in-out infinite alternate;
        }
        @keyframes pulse {
            from {
                box-shadow: 0 0 0 0 light-dark(#dc262680, #f8717180);
            }
            to {
                box-shadow: 0 0 0 4px light-dark(#dc262600, #f8717100);
            }
        }
        @media (prefers-reduced-motion: reduce) {
            .chip[data-blink='true'],
            .ack {
                animation: none;
            }
        }
        .quiet {
            font-size: 0.75rem;
            color: var(--p-data-grid-muted-text-color);
        }
        .reading {
            font-weight: 600;
        }
        .reading small {
            font-weight: 400;
            color: var(--p-data-grid-muted-text-color);
        }
        .reading[data-state='Red'] {
            color: light-dark(#b91c1c, #fca5a5);
        }
        .reading[data-state='Yellow'] {
            color: light-dark(#92400e, #fde68a);
        }
        .spark {
            display: flex;
            align-items: center;
            --chart-color: light-dark(#0f766e, #5eead4);
        }
        .spark[data-state='Yellow'] {
            --chart-color: light-dark(#b45309, #fbbf24);
        }
        .spark[data-state='Red'] {
            --chart-color: light-dark(#dc2626, #f87171);
        }
        :host ::ng-deep .red [data-part='cell'] {
            background: light-dark(#fef2f2, #2a1212);
        }
        :host ::ng-deep .red [data-part='cell'][data-field='mnemonic'] {
            box-shadow: inset 3px 0 0 light-dark(#dc2626, #f87171);
        }
        :host ::ng-deep .yellow [data-part='cell'][data-field='mnemonic'] {
            box-shadow: inset 3px 0 0 light-dark(#d97706, #fbbf24);
        }
        :host ::ng-deep .p-data-grid-cell[data-flash]:not([data-field='state'])::after {
            display: none;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class MissionControlDemo {
    readonly plugins = [columnResizePlugin(), groupPlugin({ defaultExpandedDepth: -1 }), liveDataPlugin({ pauseButton: true }), flashPlugin(), exportPlugin()];
    readonly byIndex = byIndex;
    readonly byValue = byValue;
    readonly start = START_MET;

    private readonly grid = viewChild.required<DataGridRoot>('grid');
    private readonly random = seededRandom(8);
    private readonly current = new Map<number, Channel>();
    private readonly excursions = new Map<number, { step: number; ticks: number }>();
    private timer: ReturnType<typeof setInterval> | null = null;
    private counted = 0;
    private since = 0;

    readonly rows: Channel[] = createChannels();
    private paused = false;
    readonly running = signal(false);
    readonly rate = signal(0);
    readonly met = signal(START_MET);
    readonly reds = signal(0);
    readonly yellows = signal(0);
    readonly unacknowledged = signal(0);
    readonly alarms = signal<Channel[]>([]);
    readonly clockText = computed(() => clockOf(this.met()));
    readonly phase = computed(() => phaseOf(this.met()));
    readonly grouping = signal<readonly string[]>(['subsystem']);
    readonly groupings = [
        { label: 'Subsystem', value: 'subsystem' },
        { label: 'Subsystem, stage', value: 'subsystem,stage' },
        { label: 'Limit state', value: 'state' },
        { label: 'Nothing', value: '' }
    ];
    readonly metText = (value: unknown) => (value == null ? '' : clockOf(Number(value)));
    readonly limit = (value: unknown) => (value == null ? '' : String(Math.round(Number(value) * 100) / 100));
    readonly bySeverity = (a: unknown, b: unknown) => SEVERITY[a as Limit] - SEVERITY[b as Limit];
    readonly rowClass = (data: unknown) => {
        const state = (data as Channel).state;

        return state === 'Red' ? 'red' : state === 'Yellow' ? 'yellow' : undefined;
    };

    constructor() {
        for (const row of this.rows) this.current.set(row.id, row);

        this.summarize();
        const destroy = inject(DestroyRef);
        const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

        queueMicrotask(() => {
            if (typeof IntersectionObserver !== 'function') return;

            const observer = new IntersectionObserver(([entry]) => {
                if (entry.isIntersecting && !this.paused) {
                    if (!this.running()) this.begin();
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
        else this.begin();
    }

    acknowledge(row: Channel): void {
        const next = { ...this.current.get(row.id)!, acknowledged: true };

        this.current.set(next.id, next);
        this.grid().applyTransaction({ update: [next] });
        this.summarize();
    }

    acknowledgeAll(): void {
        const update: Channel[] = [];

        for (const row of this.current.values()) {
            if (row.state === 'Nominal' || row.acknowledged) continue;

            const next = { ...row, acknowledged: true };

            this.current.set(next.id, next);
            update.push(next);
        }

        if (update.length === 0) return;

        this.grid().applyTransaction({ update });
        this.summarize();
    }

    private summarize(): void {
        let reds = 0;
        let yellows = 0;
        const open: Channel[] = [];

        for (const row of this.current.values()) {
            if (row.state === 'Red') reds++;
            else if (row.state === 'Yellow') yellows++;

            if (row.state !== 'Nominal' && !row.acknowledged) open.push(row);
        }

        open.sort((a, b) => SEVERITY[b.state] - SEVERITY[a.state] || (a.since ?? 0) - (b.since ?? 0));
        this.reds.set(reds);
        this.yellows.set(yellows);
        this.unacknowledged.set(open.length);
        this.alarms.set(open);
    }

    private begin(): void {
        this.running.set(true);
        this.since = performance.now();
        this.counted = 0;
        this.timer = setInterval(() => {
            const met = Math.round((this.met() + TICK_MS / 1000) * 100) / 100;
            const update: Channel[] = [];

            this.met.set(met);

            if (this.random() < 0.45) {
                const id = 1 + Math.floor(this.random() * this.rows.length);
                const row = this.current.get(id)!;
                const span = row.highRed - row.highYellow;

                this.excursions.set(id, { step: (this.random() < 0.5 ? -1 : 1) * span * (0.08 + this.random() * 0.1), ticks: 12 + Math.floor(this.random() * 30) });
            }

            for (const row of this.current.values()) {
                const centre = (row.highYellow + row.lowYellow) / 2;
                const noise = (row.highYellow - row.lowYellow) * 0.035;
                const excursion = this.excursions.get(row.id);
                let value = row.value + (this.random() - 0.5) * noise * 2;

                if (excursion) {
                    value += excursion.step;
                    excursion.ticks--;

                    if (excursion.ticks <= 0) this.excursions.delete(row.id);
                } else {
                    value += (centre - value) * 0.12;
                }

                if (row.unit === '%') value = Math.max(0, Math.min(100, value));

                const trend = new Float32Array(POINTS);

                trend.set(row.trend.subarray(1));
                trend[POINTS - 1] = value;

                const state = limitOf(value, row);
                const out = state !== 'Nominal';
                const next: Channel = { ...row, value, trend, state, since: out ? (row.since ?? met) : null, acknowledged: out && row.acknowledged && SEVERITY[state] <= SEVERITY[row.state] };

                this.current.set(row.id, next);
                update.push(next);
            }

            this.grid()
                .applyTransactionAsync({ update })
                .catch(() => undefined);
            this.summarize();
            this.counted += update.length;

            const elapsed = (performance.now() - this.since) / 1000;

            if (elapsed >= 1) {
                this.rate.set(Math.round(this.counted / elapsed));
                this.counted = 0;
                this.since = performance.now();
            }
        }, TICK_MS);
    }

    private stop(): void {
        if (this.timer !== null) clearInterval(this.timer);

        this.timer = null;
        this.running.set(false);
        this.rate.set(0);
    }
}`
    };
}
