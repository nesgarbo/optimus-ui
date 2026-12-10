import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgExamplesAirlineAirlineOpsDemo } from '../../demos/examples-airline-airline-ops-demo';

@Component({
    selector: 'dg-examples-airline-ops-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgExamplesAirlineAirlineOpsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-airline-ops-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="airline-ops-try-it">Try it</h3>
            <ol>
                <li>Press Run the day: the clock moves, flights board and depart, and changed statuses flash.</li>
                <li>Watch the cancelled and most delayed flights stay pinned under the header while the board scrolls.</li>
                <li>Sort by delay or by estimated departure from the column menu.</li>
                <li>Press a status chip to narrow the board, or open Advanced filter to build conditions.</li>
            </ol>
            <h3 id="airline-ops-how-it-is-built">How it is built</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/columns'" fragment="groups" class="doc-link">Column groups</a> for the Departure and Arrival headers.</li>
                <li><a [routerLink]="'/datagrid/frozen-rows'" fragment="overview" class="doc-link">Frozen rows</a> for the pinned flights.</li>
                <li>Live data for the clock and the flashing cells.</li>
                <li><a [routerLink]="'/datagrid/more'" fragment="charts" class="doc-link">Charts</a> for the check-in chart in the cells.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExamplesAirlineOpsDoc {
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { columnResizePlugin, type DataGridFilterCondition, type DataGridFilterGroup, type DataGridFilterMeta, DataGridParts, DataGridRoot, DataGridSortIconsUI, DataGridUIModule, exportPlugin, flashPlugin, frozenPlugin, liveDataPlugin } from '@openng/optimus-ui/datagrid';
import { ChartAccessibility, ChartLine, ChartSvg, ChartTooltip, ChartTooltipDef, ChartYAxis } from '@openng/optimus-ui/charts';
import { byIndex, byValue, SeriesLabelPipe, SeriesPipe } from '../data/series';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Tag } from '@openng/optimus-ui/tag';
import { personName, pick } from '../data/people';
import { seededRandom } from '../data/random';

type Status = 'Scheduled' | 'Boarding' | 'Departed' | 'En route' | 'Landed' | 'Delayed' | 'Cancelled';

interface Flight {
    id: number;
    flight: string;
    airline: string;
    origin: string;
    destination: string;
    scheduledOut: Date;
    estimatedOut: Date;
    scheduledIn: Date;
    estimatedIn: Date;
    gate: string;
    aircraft: string;
    registration: string;
    status: Status;
    delay: number;
    passengers: number;
    seats: number;
    checkIn: Int16Array;
    captain: string;
    firstOfficer: string;
    crew: number;
    note: string;
}

const AIRLINES = [
    { code: 'NV', name: 'Northvale Air' },
    { code: 'SL', name: 'Skylark' },
    { code: 'AW', name: 'Azure Wings' },
    { code: 'HR', name: 'Harbor Jet' },
    { code: 'ML', name: 'Meridian Lines' }
];
const AIRPORTS = ['NVL', 'HRW', 'KEL', 'ASH', 'BRK', 'CST', 'DUN', 'EVR', 'FLK', 'GRN', 'HLW', 'ISV', 'JRV', 'LND'];
const AIRCRAFT = [
    { type: 'A320neo', seats: 180 },
    { type: 'A321neo', seats: 220 },
    { type: '737-8', seats: 178 },
    { type: 'A350-900', seats: 325 },
    { type: '787-9', seats: 296 },
    { type: 'E195-E2', seats: 132 }
];
const FLIGHTS = 1_200;
const DAY = new Date(2026, 9, 31, 4, 30).getTime();
const TICK_MS = 1000;
const STATUSES: readonly Status[] = ['Delayed', 'Cancelled', 'Boarding', 'En route', 'Landed', 'Scheduled', 'Departed'];

const QUERY_FIELDS: readonly string[] = ['airline', 'origin', 'destination', 'aircraft', 'gate', 'flight', 'delay', 'passengers'];
const choices = (values: readonly string[]) => values.map((value) => ({ label: value, value }));
const QUERY_OPTIONS = {
    airline: choices(AIRLINES.map((airline) => airline.name)),
    origin: choices(AIRPORTS),
    destination: choices(AIRPORTS),
    aircraft: choices(AIRCRAFT.map((aircraft) => aircraft.type))
};

const QUERY_TITLES: Record<string, string> = { airline: 'Airline', origin: 'From', destination: 'To', aircraft: 'Aircraft', gate: 'Gate', flight: 'Flight', delay: 'Delay', passengers: 'Passengers' };
const MODE_WORDS: Partial<Record<string, string>> = {
    equals: 'is',
    notEquals: 'is not',
    contains: 'contains',
    notContains: 'does not contain',
    startsWith: 'starts with',
    endsWith: 'ends with',
    lt: '<',
    lte: '≤',
    gt: '>',
    gte: '≥',
    between: 'between',
    isEmpty: 'is empty',
    isNotEmpty: 'is not empty'
};

function describeCondition(condition: DataGridFilterCondition): string {
    const title = QUERY_TITLES[condition.field] ?? condition.field;
    const words = MODE_WORDS[condition.matchMode] ?? condition.matchMode;

    if (condition.matchMode === 'isEmpty' || condition.matchMode === 'isNotEmpty') return \`\${title} \${words}\`;

    const value = Array.isArray(condition.value) ? condition.value.join(' and ') : String(condition.value);

    return \`\${title} \${words} \${value}\`;
}

function describeGroup(group: DataGridFilterGroup, outermost = false): string {
    const parts = group.conditions
        .map((item) =>
            'conditions' in item ? describeGroup(item) : item.value === null || item.value === undefined || item.value === '' ? (item.matchMode === 'isEmpty' || item.matchMode === 'isNotEmpty' ? describeCondition(item) : '') : describeCondition(item)
        )
        .filter((text) => text !== '');
    const text = parts.join(group.operator === 'or' ? ' or ' : ' and ');

    return outermost || parts.length < 2 ? text : \`(\${text})\`;
}

function passes(row: Flight, condition: DataGridFilterCondition): boolean {
    const { value, matchMode } = condition;
    const cell = row[condition.field as keyof Flight] as unknown;

    if (value === null || value === undefined || value === '') return true;

    if (typeof cell === 'number') {
        const target = Number(value);

        return matchMode === 'equals'
            ? cell === target
            : matchMode === 'notEquals'
              ? cell !== target
              : matchMode === 'lt'
                ? cell < target
                : matchMode === 'lte'
                  ? cell <= target
                  : matchMode === 'gt'
                    ? cell > target
                    : matchMode === 'gte'
                      ? cell >= target
                      : true;
    }

    const text = String(cell ?? '').toLowerCase();
    const needle = String(value).toLowerCase();

    return matchMode === 'contains'
        ? text.includes(needle)
        : matchMode === 'notContains'
          ? !text.includes(needle)
          : matchMode === 'startsWith'
            ? text.startsWith(needle)
            : matchMode === 'endsWith'
              ? text.endsWith(needle)
              : matchMode === 'notEquals'
                ? text !== needle
                : text === needle;
}

function matches(row: Flight, group: DataGridFilterGroup): boolean {
    const results = group.conditions.map((item) => ('conditions' in item ? matches(row, item) : passes(row, item)));

    return results.length === 0 || (group.operator === 'or' ? results.some(Boolean) : results.every(Boolean));
}

function createFlights(count: number): Flight[] {
    const random = seededRandom(13);
    const rows = new Array<Flight>(count);

    for (let i = 0; i < count; i++) {
        const airline = pick(random, AIRLINES);
        const aircraft = pick(random, AIRCRAFT);
        const origin = pick(random, AIRPORTS);
        let destination = pick(random, AIRPORTS);

        while (destination === origin) destination = pick(random, AIRPORTS);

        const scheduledOut = DAY + Math.floor(random() * 18 * 60) * 60_000;
        const block = (45 + Math.floor(random() * 420)) * 60_000;
        const delay = random() < 0.22 ? 5 + Math.floor(random() * 120) : random() < 0.5 ? 0 : -Math.floor(random() * 6);
        const cancelled = random() < 0.02;
        const passengers = Math.round(aircraft.seats * (0.55 + random() * 0.45));
        const checkIn = new Int16Array(12);
        let checked = 0;

        for (let h = 0; h < 12; h++) {
            checked = Math.min(passengers, checked + Math.round(passengers * (0.02 + random() * 0.16)));
            checkIn[h] = checked;
        }

        rows[i] = {
            id: i + 1,
            flight: \`\${airline.code}\${100 + i}\`,
            airline: airline.name,
            origin,
            destination,
            scheduledOut: new Date(scheduledOut),
            estimatedOut: new Date(scheduledOut + Math.max(0, delay) * 60_000),
            scheduledIn: new Date(scheduledOut + block),
            estimatedIn: new Date(scheduledOut + block + Math.max(0, delay) * 60_000),
            gate: \`\${'ABCD'[Math.floor(random() * 4)]}\${1 + Math.floor(random() * 42)}\`,
            aircraft: aircraft.type,
            registration: \`N\${100 + Math.floor(random() * 900)}\${'ABCDEFGHJKLMNPRSTUVWXYZ'[Math.floor(random() * 23)]}\${'ABCDEFGHJKLMNPRSTUVWXYZ'[Math.floor(random() * 23)]}\`,
            status: cancelled ? 'Cancelled' : delay > 15 ? 'Delayed' : 'Scheduled',
            delay: cancelled ? 0 : delay,
            passengers: cancelled ? 0 : passengers,
            seats: aircraft.seats,
            checkIn,
            captain: personName(random),
            firstOfficer: personName(random),
            crew: aircraft.seats > 250 ? 10 : aircraft.seats > 170 ? 6 : 4,
            note: cancelled ? 'Crew duty time exceeded' : ''
        };
    }

    return rows.sort((a, b) => a.scheduledOut.getTime() - b.scheduledOut.getTime());
}

function statusAt(now: number, row: Pick<Flight, 'status' | 'estimatedOut' | 'estimatedIn' | 'delay'>): Status {
    if (row.status === 'Cancelled') return 'Cancelled';

    const out = row.estimatedOut.getTime();

    if (now >= row.estimatedIn.getTime()) return 'Landed';

    if (now >= out + 15 * 60_000) return 'En route';

    if (now >= out) return 'Departed';

    if (now >= out - 30 * 60_000) return 'Boarding';

    return row.delay > 15 ? 'Delayed' : 'Scheduled';
}

@Component({
    selector: 'data-grid-airline-ops-demo',
    imports: [ChartAccessibility, ChartLine, ChartSvg, ChartTooltip, ChartTooltipDef, ChartYAxis, SeriesLabelPipe, SeriesPipe, DataGridSortIconsUI, DataGridParts, DataGridUIModule, ButtonDirective, Tag],
    standalone: true,
    template: \`
        <p-data-grid-root
            #grid="pDataGrid"
            [data]="rows"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="Airline operations board"
            [prepareKeys]="true"
            [frozenValue]="pinnedShown()"
            [(filters)]="filters"
            [(filterQuery)]="query"
            [rowClassName]="rowClass"
            [resizableColumns]="true"
            [rowHover]="true"
            [columnHover]="true"
            density="compact"
        >
            <p-data-grid-toolbar class="board-tools" ariaLabel="Operations board tools">
                <button pButton type="button" size="small" class="feed" [severity]="running() ? 'secondary' : 'contrast'" [outlined]="running()" [attr.data-running]="running()" (click)="toggle()">
                    @if (running()) {
                        <i class="pi pi-pause" aria-hidden="true"></i>
                    } @else {
                        <i class="pi pi-play" aria-hidden="true"></i>
                    }
                    {{ running() ? 'Stop the clock' : 'Run the day' }}
                </button>
                <span class="clock" role="timer">{{ clockText() }}</span>
                <span class="rate" role="status">
                    <b>{{ airborne() }}</b> airborne, <b>{{ delayed() }}</b> delayed, <b>{{ cancelled() }}</b> cancelled</span
                >
                <div class="views">
                    <p-data-grid-column-chooser-ui />
                    <p-data-grid-density-ui />
                    <p-data-grid-export-ui fileName="operations" />
                </div>
            </p-data-grid-toolbar>
            <div class="filters" role="group" aria-label="Filter the flights">
                <div class="quick" role="group" aria-label="Status">
                    @for (status of statuses; track status) {
                        <button type="button" class="quick-chip" [attr.data-status]="status" [attr.aria-pressed]="picked().has(status)" (click)="toggleStatus(status)">
                            <i class="dot" aria-hidden="true"></i>{{ status }}<span class="n">{{ counts()[status] ?? 0 }}</span>
                        </button>
                    }
                </div>
                <button type="button" class="advanced" [attr.aria-expanded]="advancedOpen()" [attr.data-active]="conditionCount() > 0 ? '' : null" aria-controls="airline-query" (click)="advancedOpen.set(!advancedOpen())">
                    <i class="pi pi-filter" aria-hidden="true"></i>
                    <span class="advanced-title">Advanced filter</span>
                    @if (conditionCount() > 0) {
                        <span class="n" [attr.aria-label]="conditionCount() + ' conditions'">{{ conditionCount() }}</span>
                    }
                    <i class="pi pi-chevron-down caret" aria-hidden="true"></i>
                </button>
                @if (anyFilter()) {
                    <button pButton type="button" severity="secondary" [text]="true" size="small" class="clear" (click)="clearAll()">Clear all</button>
                }
            </div>
            @if (advancedOpen()) {
                <p-data-grid-filter-builder-ui id="airline-query" class="query" [fields]="queryFields" [options]="queryOptions" [maxDepth]="2" />
            } @else if (summary()) {
                <button type="button" class="summary" aria-controls="airline-query" (click)="advancedOpen.set(true)">
                    <span class="summary-label">Showing flights where</span>
                    <span class="summary-text">{{ summary() }}</span>
                </button>
            }
            <p-data-grid-table-container [style.height]="'var(--demo-grid-height, 540px)'">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-column-group-cell [colSpan]="1">Flight</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="2">Status</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="4">Departure</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="3">Arrival</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="5">Aircraft and load</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="3">Crew</p-data-grid-column-group-cell>
                        </p-data-grid-thead-row>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="flight" [width]="120" frozen="start">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Flight</p-data-grid-thead-title>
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
                            <p-data-grid-thead-cell field="airline" [width]="140">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Airline</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="origin" aria-label="Departure airport" [width]="80">
                                <p-data-grid-sort><p-data-grid-thead-title>From</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="scheduledOut" aria-label="Scheduled departure" dataType="date" [width]="90" [valueFormatter]="time">
                                <p-data-grid-sort><p-data-grid-thead-title>STD</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="estimatedOut" aria-label="Estimated departure" dataType="date" [width]="90" [valueFormatter]="time">
                                <p-data-grid-sort><p-data-grid-thead-title>ETD</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="gate" [width]="78">
                                <p-data-grid-sort><p-data-grid-thead-title>Gate</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="destination" aria-label="Arrival airport" [width]="70">
                                <p-data-grid-sort><p-data-grid-thead-title>To</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="scheduledIn" aria-label="Scheduled arrival" dataType="date" [width]="90" [valueFormatter]="time">
                                <p-data-grid-sort><p-data-grid-thead-title>STA</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="estimatedIn" aria-label="Estimated arrival" dataType="date" [width]="90" [valueFormatter]="time">
                                <p-data-grid-sort><p-data-grid-thead-title>ETA</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="delay" aria-label="Delay in minutes" dataType="number" [width]="124" [valueFormatter]="minutes" align="end">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Delay</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="aircraft" aria-label="Aircraft type" [width]="100">
                                <p-data-grid-sort><p-data-grid-thead-title>Type</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="registration" aria-label="Registration" [width]="90"><p-data-grid-thead-title>Reg</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="passengers" aria-label="Passengers on board" dataType="number" [width]="130">
                                <p-data-grid-sort><p-data-grid-thead-title>Load</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="checkIn" aria-label="Check-in over the last 12 hours" [width]="120" [sortable]="false" [exportable]="false">
                                <p-data-grid-thead-title>Check-in, 12 h</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="captain" [width]="150">
                                <p-data-grid-sort><p-data-grid-thead-title>Captain</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="firstOfficer" [width]="150"><p-data-grid-thead-title>First officer</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="crew" aria-label="Cabin crew" dataType="number" [width]="70"><p-data-grid-thead-title>Cabin</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-frozen-tbody />
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
                            @for (field of grid.renderedColumns(); track $index) {
                                @switch (field) {
                                    @case ('flight') {
                                        <p-data-grid-cell [field]="field">
                                            <span class="flight">
                                                <svg class="tail" [attr.data-airline]="item.flight.slice(0, 2)" viewBox="0 0 24 24" aria-hidden="true">
                                                    <rect width="24" height="24" rx="6" />
                                                    <path class="fin" d="M6 19 14 5h3.5L19 19z" />
                                                    <path class="stripe" d="M10 12h8.25l.21 2H8.86z" />
                                                </svg>
                                                <b>{{ item.flight }}</b>
                                            </span>
                                        </p-data-grid-cell>
                                    }
                                    @case ('status') {
                                        <p-data-grid-cell [field]="field">
                                            <p-tag [value]="item.status" [severity]="statusTone[item.status]" [attr.data-status]="item.status">
                                                @if (item.status === 'Departed' || item.status === 'En route' || item.status === 'Landed') {
                                                    <svg class="plane" viewBox="0 0 16 16" aria-hidden="true"><path d="M1 7.2h5.2L9.6 1.5h1.6L9.4 7.2h3.4l1.4-1.8h1.2l-.8 2.6.8 2.6h-1.2l-1.4-1.8H9.4l1.8 5.7H9.6L6.2 8.8H1z" /></svg>
                                                }
                                            </p-tag>
                                        </p-data-grid-cell>
                                    }
                                    @case ('passengers') {
                                        <p-data-grid-cell [field]="field">
                                            <span class="load">
                                                <b>{{ item.passengers }} / {{ item.seats }}</b>
                                                <span class="track" aria-hidden="true"><i [style.width.%]="(item.passengers / item.seats) * 100"></i></span>
                                            </span>
                                        </p-data-grid-cell>
                                    }
                                    @case ('checkIn') {
                                        <p-data-grid-cell [field]="field">
                                            <p-chart-svg class="spark" role="img" [attr.aria-label]="item.checkIn | seriesLabel: 'Passengers checked in by hour'" [height]="28" [animation]="false">
                                                <p-chart-accessibility [enabled]="false" />
                                                <p-chart-y-axis [visible]="false" [min]="0" />
                                                <p-chart-line [data]="item.checkIn | series" [categoryXField]="byIndex" [valueYField]="byValue" [fillOpacity]="0.12" [lineStrokeWidth]="1.5" />
                                                <p-chart-tooltip [offsetY]="-6">
                                                    <ng-template pChartTooltipDef let-ctx>
                                                        <span class="reading">{{ ctx.value }} checked in</span>
                                                    </ng-template>
                                                </p-chart-tooltip>
                                            </p-chart-svg>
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
                        <ng-template pDataGridEmptyDef let-filtered="filtered">{{ filtered ? 'No flights match the search and filters' : 'No flights yet' }}</ng-template>
                    </p-data-grid-empty-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-status-bar-ui />
        </p-data-grid-root>
    \`,
    styles: \`
        .reading {
            display: block;
            padding: 0.125rem 0.5rem;
            border: 1px solid var(--p-content-border-color);
            border-radius: 6px;
            font-size: 0.75rem;
            font-weight: 500;
            line-height: 1rem;
            font-variant-numeric: tabular-nums;
            white-space: nowrap;
            color: var(--p-text-color);
            background: var(--p-content-background);
            pointer-events: none;
        }
        .spark {
            display: flex;
            align-items: center;
        }
        :host {
            font-variant-numeric: tabular-nums;
        }

        .clock {
            font-size: 0.875rem;
            font-variant-numeric: tabular-nums;
            font-weight: 500;
        }
        .rate {
            white-space: nowrap;
            font-size: 0.875rem;
            color: var(--p-data-grid-muted-text-color);
        }
        .views {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: flex-end;
            gap: 0.5rem;
            margin-inline-start: auto;
        }
        .rate b {
            font-variant-numeric: tabular-nums;
            font-weight: 500;
            color: var(--p-data-grid-text-color);
        }
        .flight {
            display: inline-flex;
            align-items: center;
            gap: 0.5rem;
            vertical-align: middle;
        }
        .flight b {
            font-weight: 500;
        }
        .tail {
            flex: none;
            width: 1.375rem;
            height: 1.375rem;
            fill: var(--livery);
        }
        .tail .fin,
        .tail .stripe {
            fill: var(--p-surface-0);
        }
        .tail .stripe {
            fill: var(--livery-accent);
        }
        .tail[data-airline='NV'] {
            --livery: var(--p-indigo-800);
            --livery-accent: var(--p-amber-400);
        }
        .tail[data-airline='SL'] {
            --livery: var(--p-teal-700);
            --livery-accent: var(--p-teal-200);
        }
        .tail[data-airline='AW'] {
            --livery: var(--p-sky-700);
            --livery-accent: var(--p-sky-300);
        }
        .tail[data-airline='HR'] {
            --livery: var(--p-red-700);
            --livery-accent: var(--p-red-200);
        }
        .tail[data-airline='ML'] {
            --livery: var(--p-orange-700);
            --livery-accent: var(--p-amber-200);
        }
        .plane {
            width: 0.75rem;
            height: 0.75rem;
            fill: currentColor;
        }
        p-tag[data-status='Departed'] .plane {
            transform: rotate(-22deg);
        }
        p-tag[data-status='Landed'] .plane {
            transform: rotate(18deg);
        }
        :host-context([dir='rtl']) .plane {
            scale: -1 1;
        }
        .advanced {
            display: inline-flex;
            align-items: center;
            gap: 0.375rem;
            margin-inline-start: auto;
            height: 1.75rem;
            padding: 0 0.625rem;
            font: inherit;
            font-size: 0.8125rem;
            color: var(--p-data-grid-text-color);
            cursor: pointer;
            background: transparent;
            border: 1px solid var(--p-data-grid-border-color);
            border-radius: 6px;
            transition:
                background-color 0.15s,
                border-color 0.15s;
        }
        .advanced:hover {
            background: color-mix(in srgb, var(--p-data-grid-text-color) 6%, transparent);
        }
        .advanced:focus-visible {
            outline: 2px solid var(--p-data-grid-focus-ring-color);
            outline-offset: 2px;
        }
        .advanced[aria-expanded='true'],
        .advanced[data-active] {
            border-color: light-dark(var(--p-surface-400), var(--p-surface-500));
            background: light-dark(var(--p-surface-100), var(--p-surface-800));
        }
        .advanced .n {
            min-width: 1.125rem;
            padding: 0 0.25rem;
            font-size: 0.75rem;
            font-variant-numeric: tabular-nums;
            line-height: 1.125rem;
            text-align: center;
            color: var(--p-data-grid-text-color);
            background: light-dark(var(--p-surface-200), var(--p-surface-700));
            border-radius: 4px;
        }
        .advanced .caret {
            width: 0.75rem;
            height: 0.75rem;
            transition: transform 0.15s;
        }
        .advanced[aria-expanded='true'] .caret {
            transform: rotate(180deg);
        }
        .summary {
            display: flex;
            justify-content: flex-start;
            gap: 0.5rem;
            align-items: baseline;
            width: 100%;
            padding: 0.5rem 0.75rem;
            font: inherit;
            font-size: 0.875rem;
            text-align: start;
            color: var(--p-data-grid-text-color);
            cursor: pointer;
            background: color-mix(in srgb, var(--p-data-grid-text-color) 3%, transparent);
            border: 0;
            border-block-end: 1px solid var(--p-data-grid-border-color);
        }
        .summary:focus-visible {
            outline: 2px solid var(--p-data-grid-focus-ring-color);
            outline-offset: -2px;
        }
        .summary-label {
            flex: none;
            color: var(--p-data-grid-muted-text-color);
        }
        .summary-text {
            font-weight: 500;
        }
        @media (prefers-reduced-motion: reduce) {
            .advanced,
            .advanced .caret {
                transition: none;
            }
        }
        .filters {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.5rem;
            padding: 0.5rem 0.75rem;
            border-block-end: 1px solid var(--p-data-grid-border-color);
        }
        .quick {
            display: flex;
            flex-wrap: wrap;
            gap: 0.375rem;
        }
        .quick-chip {
            display: inline-flex;
            align-items: center;
            gap: 0.375rem;
            height: 1.75rem;
            padding: 0 0.625rem;
            border-radius: 6px;
            border: 1px solid var(--p-data-grid-border-color);
            background: transparent;
            color: var(--p-data-grid-text-color);
            font: inherit;
            font-size: 0.8125rem;
            line-height: 1;
            cursor: pointer;
            transition:
                background-color 120ms,
                border-color 120ms;
        }
        .quick-chip:hover {
            background: color-mix(in srgb, var(--p-data-grid-text-color) 6%, transparent);
        }
        .quick-chip:focus-visible {
            outline: 2px solid var(--p-data-grid-focus-ring-color);
            outline-offset: 1px;
        }
        .quick-chip .dot {
            width: 0.5rem;
            height: 0.5rem;
            border-radius: 50%;
            background: var(--dot);
        }
        .quick-chip .n {
            color: var(--p-data-grid-muted-text-color);
            font-variant-numeric: tabular-nums;
        }
        .quick-chip[aria-pressed='true'] {
            border-color: light-dark(var(--p-surface-400), var(--p-surface-500));
            background: light-dark(var(--p-surface-100), var(--p-surface-800));
        }
        .quick-chip[aria-pressed='true'] .n {
            color: inherit;
        }
        .quick-chip[data-status='Delayed'] {
            --dot: var(--p-amber-500);
        }
        .quick-chip[data-status='Cancelled'] {
            --dot: var(--p-red-500);
        }
        .quick-chip[data-status='Boarding'] {
            --dot: var(--p-sky-500);
        }
        .quick-chip[data-status='En route'],
        .quick-chip[data-status='Departed'] {
            --dot: var(--p-blue-500);
        }
        .quick-chip[data-status='Landed'] {
            --dot: var(--p-green-500);
        }
        .quick-chip[data-status='Scheduled'] {
            --dot: light-dark(var(--p-surface-400), var(--p-surface-500));
        }
        @media (prefers-reduced-motion: reduce) {
            .quick-chip {
                transition: none;
            }
        }
        .load {
            display: inline-flex;
            align-items: center;
            gap: 0.5rem;
            width: 100%;
            vertical-align: middle;
        }
        .load b {
            flex: none;
            min-inline-size: 9ch;
            font-weight: 400;
            text-align: end;
            font-variant-numeric: tabular-nums;
        }
        .load .track {
            position: relative;
            flex: 1;
            height: 0.375rem;
            border-radius: 999px;
            background: light-dark(var(--p-surface-200), var(--p-surface-700));
            overflow: hidden;
        }
        .load i {
            position: absolute;
            inset: 0 auto 0 0;
            border-radius: inherit;
            background: var(--p-primary-color);
        }
        :host ::ng-deep .p-data-grid-toolbar {
            --p-button-padding-x: var(--p-button-sm-padding-x);
            --p-button-padding-y: var(--p-button-sm-padding-y);
            --p-button-font-size: var(--p-button-sm-font-size);
            --p-togglebutton-padding: var(--p-togglebutton-sm-padding);
            --p-togglebutton-font-size: var(--p-togglebutton-sm-font-size);
            --p-togglebutton-content-padding: var(--p-togglebutton-content-sm-padding);
            --p-inputtext-padding-x: var(--p-inputtext-sm-padding-x);
            --p-inputtext-padding-y: var(--p-inputtext-sm-padding-y);
            --p-inputtext-font-size: var(--p-inputtext-sm-font-size);
        }
        :host ::ng-deep .p-data-grid-tbody {
            box-shadow: 0 1px 0 var(--p-data-grid-border-color);
        }
        :host {
            --p-tag-font-weight: 500;
        }
        :host ::ng-deep :is(.p-data-grid-thead-cell, .p-data-grid-column-group-cell) {
            font-weight: 500;
            color: var(--p-data-grid-muted-text-color);
        }
        :host ::ng-deep :is(.p-data-grid-group-row, .p-data-grid-footer-row, .p-data-grid-group-footer, .p-data-grid-tfoot) {
            font-weight: 500;
        }
        :host ::ng-deep .cancelled [data-part='cell'] {
            color: var(--p-data-grid-muted-text-color);
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class AirlineOpsDemo {
    readonly plugins = [columnResizePlugin(), frozenPlugin(), liveDataPlugin(), flashPlugin(), exportPlugin()];
    readonly byIndex = byIndex;
    readonly byValue = byValue;

    private readonly grid = viewChild.required<DataGridRoot>('grid');
    private readonly current = new Map<number, Flight>();
    private timer: ReturnType<typeof setInterval> | null = null;

    readonly rows: Flight[] = createFlights(FLIGHTS).map((row) => ({ ...row, status: statusAt(DAY + 6 * 3_600_000, row) }));
    readonly filters = signal<DataGridFilterMeta>({});
    readonly statuses = STATUSES;
    readonly queryFields = QUERY_FIELDS;
    readonly queryOptions = QUERY_OPTIONS;
    readonly query = signal<DataGridFilterGroup | null>(null);
    readonly advancedOpen = signal(false);
    readonly counts = signal<Partial<Record<Status, number>>>({});
    readonly picked = computed(() => new Set(this.valuesOf('status') as Status[]));
    readonly conditionCount = computed(() => {
        const count = (group: DataGridFilterGroup): number => group.conditions.reduce((sum, item) => sum + ('conditions' in item ? count(item) : item.value === null || item.value === undefined || item.value === '' ? 0 : 1), 0);
        const query = this.query();

        return query ? count(query) : 0;
    });
    readonly pinnedShown = computed(() => {
        const statuses = this.picked();
        const query = this.query();

        return this.pinned().filter((row) => (statuses.size === 0 || statuses.has(row.status)) && (!query || matches(row, query)));
    });
    readonly summary = computed(() => {
        const query = this.query();

        return query ? describeGroup(query, true) : '';
    });
    readonly anyFilter = computed(() => this.picked().size > 0 || this.conditionCount() > 0);
    readonly running = signal(false);
    readonly clock = signal(DAY + 6 * 3_600_000);
    readonly airborne = signal(0);
    readonly delayed = signal(0);
    readonly cancelled = signal(0);
    readonly pinned = signal<Flight[]>([]);
    private readonly clockFormat = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' });
    readonly clockText = computed(() => this.clockFormat.format(new Date(this.clock())));
    readonly time = (value: unknown) => (value instanceof Date ? this.clockFormat.format(value) : '');
    readonly minutes = (value: unknown) => (value == null ? '' : Number(value) <= 0 ? 'on time' : \`+\${value} min\`);
    readonly statusTone: Record<Status, 'secondary' | 'info' | 'success' | 'warn' | 'danger'> = { Scheduled: 'secondary', Boarding: 'info', Departed: 'info', 'En route': 'info', Landed: 'success', Delayed: 'warn', Cancelled: 'danger' };
    readonly rowClass = (data: unknown) => {
        const status = (data as Flight).status;

        return status === 'Cancelled' ? 'cancelled' : undefined;
    };

    constructor() {
        for (const row of this.rows) this.current.set(row.id, row);

        this.summarize();
        inject(DestroyRef).onDestroy(() => this.stop());
    }

    toggleStatus(status: Status): void {
        this.toggleValue('status', status);
    }

    toggleValue(field: string, value: string): void {
        const values = new Set(this.valuesOf(field) as string[]);

        if (values.has(value)) values.delete(value);
        else values.add(value);

        this.setValues(field, [...values]);
    }

    clearAll(): void {
        this.filters.set({});
        this.query.set(null);
    }

    private valuesOf(field: string): readonly unknown[] {
        const meta = this.filters()[field] as { value?: unknown } | undefined;

        return Array.isArray(meta?.value) ? meta.value : [];
    }

    private setValues(field: string, values: readonly string[]): void {
        const { [field]: _dropped, ...rest } = this.filters();

        this.filters.set(values.length > 0 ? { ...rest, [field]: { value: values, matchMode: 'in' } } : rest);
    }

    toggle(): void {
        if (this.running()) this.stop();
        else this.start();
    }

    private summarize(): void {
        let airborne = 0;
        let delayed = 0;
        let cancelled = 0;
        const disrupted: Flight[] = [];
        const counts: Partial<Record<Status, number>> = {};

        for (const row of this.current.values()) {
            counts[row.status] = (counts[row.status] ?? 0) + 1;

            if (row.status === 'Departed' || row.status === 'En route') airborne++;

            if (row.status === 'Delayed') delayed++;

            if (row.status === 'Cancelled') cancelled++;

            if (row.status === 'Cancelled' || row.delay >= 60) disrupted.push(row);
        }

        disrupted.sort((a, b) => Number(b.status === 'Cancelled') - Number(a.status === 'Cancelled') || b.delay - a.delay);

        const cancelledFirst = disrupted.filter((row) => row.status === 'Cancelled').slice(0, 2);
        const delayedMost = disrupted.filter((row) => row.status !== 'Cancelled').slice(0, 5 - cancelledFirst.length);

        this.airborne.set(airborne);
        this.delayed.set(delayed);
        this.cancelled.set(cancelled);
        this.counts.set(counts);
        this.pinned.set([...cancelledFirst, ...delayedMost]);
    }

    private start(): void {
        this.running.set(true);
        this.timer = setInterval(() => {
            const now = this.clock() + 10 * 60_000;
            const update: Flight[] = [];

            this.clock.set(now);

            let flying = 0;

            for (const row of this.current.values()) {
                if (row.status === 'Cancelled' || row.status === 'Landed') continue;

                flying++;

                const status = statusAt(now, row);

                if (status === row.status) continue;

                const next = { ...row, status };

                this.current.set(row.id, next);
                update.push(next);
            }

            if (update.length > 0) {
                this.grid()
                    .applyTransactionAsync({ update })
                    .catch(() => undefined);
                this.summarize();
            }

            if (flying === 0) this.stop();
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
