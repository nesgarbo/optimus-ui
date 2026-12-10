import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgExamplesFleetFleetTelematicsDemo } from '../../demos/examples-fleet-fleet-telematics-demo';

@Component({
    selector: 'dg-examples-fleet-telematics-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgExamplesFleetFleetTelematicsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-fleet-telematics-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="fleet-telematics-try-it">Try it</h3>
            <ol>
                <li>Press Start telemetry, then change a driver name; the edit stays while readings keep arriving.</li>
                <li>Set a service date in the past; it is refused below the field.</li>
                <li>Group by depot and sort by battery inside the groups.</li>
                <li>Select vans with the checkboxes and export only them.</li>
            </ol>
            <h3 id="fleet-telematics-how-it-is-built">How it is built</h3>
            <ul>
                <li>Live data for the readings.</li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="cell" class="doc-link">Editing</a> with <a [routerLink]="'/datagrid/editing'" fragment="validation" class="doc-link">validation</a> for the dispatcher's changes.</li>
                <li><a [routerLink]="'/datagrid/grouping'" fragment="overview" class="doc-link">Grouping</a> for the depots.</li>
                <li><a [routerLink]="'/datagrid/export'" fragment="overview" class="doc-link">Export</a> for the selection.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExamplesFleetTelematicsDoc {
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { columnReorderPlugin, columnResizePlugin, type DataGridCellEditEvent, DataGridGroupLabelUI, DataGridParts, DataGridRoot, type DataGridSelection, DataGridSelectionCheckboxUI, DataGridSortIconsUI, DataGridUIModule, editingPlugin, EMPTY_SELECTION, exportPlugin, flashPlugin, groupPlugin, historyPlugin, liveDataPlugin } from '@openng/optimus-ui/datagrid';
import { ChartAccessibility, ChartBar, ChartLine, ChartSvg, ChartXAxis, ChartYAxis } from '@openng/optimus-ui/charts';
import { byIndex, byValue, SeriesLabelPipe, SeriesPipe } from '../data/series';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { CITIES, personName, pick } from '../data/people';
import { seededRandom } from '../data/random';

type State = 'Driving' | 'Idle' | 'Charging' | 'Service';

interface Vehicle {
    id: number;
    plate: string;
    model: string;
    depot: string;
    driver: string;
    state: State;
    battery: number;
    range: number;
    speed: number;
    speedTrend: Float32Array;
    odometer: number;
    efficiency: Float32Array;
    tirePressure: Int16Array;
    nextService: Date;
    city: string;
    lat: number;
    lng: number;
    note: string;
}

const VEHICLES = 5_000;
const MODELS = ['Volta Cargo L2', 'Volta Cargo L3', 'Aurin Van 60', 'Aurin Van 80', 'Keel Shuttle', 'Meridian Box 7'];
const DEPOTS = ['North Depot', 'Harbor Depot', 'Airport Depot', 'East Yard', 'Central Hub'];
const TICK_MS = 200;
const TICK_SIZE = 250;
const POINTS = 30;
const LETTERS = 'ABCDEFGHJKLMNPRSTUVWXYZ';

function plateOf(random: () => number, index: number): string {
    const letters = \`\${LETTERS[Math.floor(random() * LETTERS.length)]}\${LETTERS[Math.floor(random() * LETTERS.length)]}\${LETTERS[Math.floor(random() * LETTERS.length)]}\`;

    return \`\${letters}-\${String(100 + (index % 900)).padStart(3, '0')}\`;
}

function createVehicles(count: number): Vehicle[] {
    const random = seededRandom(41);
    const rows = new Array<Vehicle>(count);

    for (let i = 0; i < count; i++) {
        const model = pick(random, MODELS);
        const state = random() < 0.55 ? 'Driving' : random() < 0.5 ? 'Idle' : random() < 0.7 ? 'Charging' : 'Service';
        const battery = Math.round(state === 'Charging' ? 20 + random() * 50 : 15 + random() * 85);
        const speedTrend = new Float32Array(POINTS);
        const efficiency = new Float32Array(10);
        const tirePressure = new Int16Array(4);
        let speed = state === 'Driving' ? 30 + random() * 60 : 0;

        for (let k = 0; k < POINTS; k++) {
            speed = state === 'Driving' ? Math.max(0, Math.min(110, speed + (random() - 0.5) * 20)) : 0;
            speedTrend[k] = Math.round(speed);
        }

        for (let k = 0; k < 10; k++) efficiency[k] = Math.round((18 + random() * 10) * 10) / 10;

        for (let k = 0; k < 4; k++) tirePressure[k] = Math.round(230 + random() * 30 - (random() < 0.04 ? 60 : 0));

        rows[i] = {
            id: i + 1,
            plate: plateOf(random, i),
            model,
            depot: pick(random, DEPOTS),
            driver: state === 'Service' ? '' : personName(random),
            state,
            battery,
            range: Math.round(battery * (model.includes('L3') || model.includes('80') ? 3.4 : 2.6)),
            speed: speedTrend[POINTS - 1],
            speedTrend,
            odometer: Math.round(5_000 + random() * 180_000),
            efficiency,
            tirePressure,
            nextService: new Date(2026, 10 + Math.floor(random() * 3), 1 + Math.floor(random() * 28)),
            city: pick(random, CITIES),
            lat: Math.round((45 + random() * 10) * 10_000) / 10_000,
            lng: Math.round((5 + random() * 10) * 10_000) / 10_000,
            note: ''
        };
    }

    return rows;
}

@Component({
    selector: 'data-grid-fleet-telematics-demo',
    imports: [
        ChartAccessibility,
        ChartBar,
        ChartLine,
        ChartSvg,
        ChartXAxis,
        ChartYAxis,
        SeriesLabelPipe,
        SeriesPipe,
        DataGridGroupLabelUI,
        DataGridSelectionCheckboxUI,
        DataGridSortIconsUI,
        DataGridParts,
        DataGridUIModule,
        ButtonDirective,
        ToggleSwitch,
        FormsModule
    ],
    standalone: true,
    template: \`
        <p-data-grid-root
            #grid="pDataGrid"
            [data]="rows"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="Electric delivery fleet"
            [prepareKeys]="true"
            liveSort="deferred"
            selectionMode="multiple"
            [(selection)]="selection"
            [groupRowsBy]="grouped() ? ['depot'] : []"
            [stickyGroupRows]="true"
            editMode="cell"
            [validate]="validate"
            [rowClassName]="rowClass"
            [resizableColumns]="true"
            [reorderableColumns]="true"
            (cellEdit)="onCellEdit($event)"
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
                <label class="switch" for="fleet-telematics-grouped"><p-toggleswitch inputId="fleet-telematics-grouped" [ngModel]="grouped()" (ngModelChange)="grouped.set($event)" /> Group by depot</label>
                <button pButton type="button" severity="secondary" [outlined]="true" (click)="grid.undo()"><i class="pi pi-undo" aria-hidden="true"></i> Undo</button>
                <button pButton type="button" severity="secondary" [outlined]="true" (click)="grid.redo()"><i class="pi pi-refresh" aria-hidden="true"></i> Redo</button>
                <span class="rate" role="status">
                    <b>{{ low() }}</b> vans under 20%</span
                >
            </p-data-grid-toolbar-ui>
            <p-data-grid-table-container [style.height]="'var(--demo-grid-height, 520px)'">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="select" [width]="56" frozen="start" [resizable]="false" [reorderable]="false"><p-data-grid-selection-checkbox-ui /></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="plate" [width]="130" frozen="start">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Plate</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="state" [width]="130">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>State</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="battery" dataType="number" [width]="150" aggregate="avg" [valueFormatter]="percent">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Battery</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="range" dataType="number" [width]="140" [valueFormatter]="km">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Range</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="speed" dataType="number" [width]="95" [valueFormatter]="kmh">
                                <p-data-grid-sort><p-data-grid-thead-title>Speed</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="speedTrend" [width]="130" [sortable]="false" [exportable]="false"><p-data-grid-thead-title>Speed, 2 min</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="driver" [width]="170" [editable]="true">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Driver</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="depot" [width]="138">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Depot</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="model" [width]="140">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Model</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="city" [width]="110">
                                <p-data-grid-sort><p-data-grid-thead-title>Near</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="efficiency" [width]="120" [sortable]="false" [exportable]="false"><p-data-grid-thead-title>kWh/100 km, trips</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="tirePressure" [width]="110" [sortable]="false" [exportable]="false"><p-data-grid-thead-title>Tires, kPa</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="odometer" dataType="number" [width]="110" [valueFormatter]="km">
                                <p-data-grid-sort><p-data-grid-thead-title>Odometer</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="nextService" dataType="date" [width]="130" [editable]="true">
                                <p-data-grid-sort><p-data-grid-thead-title>Next service</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="note" [width]="200" [editable]="true"><p-data-grid-thead-title>Dispatch note</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            @for (field of grid.renderedColumns(); track $index) {
                                @switch (field) {
                                    @case ('select') {
                                        <p-data-grid-cell [field]="field"><p-data-grid-selection-checkbox-ui /></p-data-grid-cell>
                                    }
                                    @case ('state') {
                                        <p-data-grid-cell [field]="field">
                                            <span class="chip" [attr.data-state]="row.state">{{ row.state }}</span>
                                        </p-data-grid-cell>
                                    }
                                    @case ('battery') {
                                        <p-data-grid-cell [field]="field">
                                            <span class="battery" [attr.data-level]="row.battery < 20 ? 'low' : row.battery < 50 ? 'mid' : 'full'">
                                                <i [style.width.%]="row.battery"></i>
                                                <b>{{ row.battery }}%</b>
                                            </span>
                                        </p-data-grid-cell>
                                    }
                                    @case ('speedTrend') {
                                        <p-data-grid-cell [field]="field">
                                            <p-chart-svg class="spark" role="img" [attr.aria-label]="row.speedTrend | seriesLabel: 'Speed, last two minutes'" [height]="28" [animation]="false">
                                                <p-chart-accessibility [enabled]="false" />
                                                <p-chart-y-axis [visible]="false" [min]="0" [max]="110" />
                                                <p-chart-line [data]="row.speedTrend | series" [categoryXField]="byIndex" [valueYField]="byValue" [fillOpacity]="0.25" [lineStrokeWidth]="1.5" />
                                            </p-chart-svg>
                                        </p-data-grid-cell>
                                    }
                                    @case ('efficiency') {
                                        <p-data-grid-cell [field]="field">
                                            <p-chart-svg class="spark energy" role="img" [attr.aria-label]="row.efficiency | seriesLabel: 'Energy per hundred kilometers, last ten trips'" [height]="28" [animation]="false">
                                                <p-chart-accessibility [enabled]="false" />
                                                <p-chart-y-axis [visible]="false" [min]="0" [max]="35" />
                                                <p-chart-bar [data]="row.efficiency | series" [categoryXField]="byIndex" [valueYField]="byValue" color="var(--chart-color)" [categoryGap]="0.2" />
                                            </p-chart-svg>
                                        </p-data-grid-cell>
                                    }
                                    @case ('tirePressure') {
                                        <p-data-grid-cell [field]="field">
                                            <p-chart-svg class="spark tires" role="img" [attr.aria-label]="row.tirePressure | seriesLabel: 'Tire pressure, four tires'" [height]="28" [animation]="false">
                                                <p-chart-accessibility [enabled]="false" />
                                                <p-chart-x-axis [visible]="false" [min]="150" [max]="280" />
                                                <p-chart-bar [data]="row.tirePressure | series" [categoryYField]="byIndex" [valueXField]="byValue" color="var(--chart-color)" [categoryGap]="0.2" />
                                            </p-chart-svg>
                                        </p-data-grid-cell>
                                    }
                                    @case ('driver') {
                                        <p-data-grid-cell [field]="field"><p-data-grid-cell-editor field="driver" /></p-data-grid-cell>
                                    }
                                    @case ('nextService') {
                                        <p-data-grid-cell [field]="field"><p-data-grid-cell-editor field="nextService" /></p-data-grid-cell>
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
                        <ng-template pDataGridGroupRowDef>
                            <p-data-grid-group-row><p-data-grid-group-label-ui /></p-data-grid-group-row>
                        </ng-template>
                    </p-data-grid-tbody>
                    <p-data-grid-empty-tbody>
                        <ng-template pDataGridEmptyDef let-filtered="filtered">{{ filtered ? 'No vehicles match the search and filters' : 'No vehicles yet' }}</ng-template>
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
        .chip[data-state='Driving'] {
            background: light-dark(#dbeafe, #1e3a8a);
            color: light-dark(#1e40af, #bfdbfe);
        }
        .chip[data-state='Charging'] {
            background: light-dark(#dcfce7, #14532d);
            color: light-dark(#166534, #bbf7d0);
        }
        .chip[data-state='Service'] {
            background: light-dark(#fef3c7, #713f12);
            color: light-dark(#92400e, #fde68a);
        }
        .battery {
            position: relative;
            display: inline-flex;
            vertical-align: middle;
            align-items: center;
            width: 100%;
            height: 1.25rem;
            border-radius: 3px;
            border: 1px solid var(--p-data-grid-border-color);
            overflow: hidden;
        }
        .battery i {
            position: absolute;
            inset: 0 auto 0 0;
            background: light-dark(#86efac, #166534);
        }
        .battery[data-level='mid'] i {
            background: light-dark(#fde68a, #92400e);
        }
        .battery[data-level='low'] i {
            background: light-dark(#fca5a5, #991b1b);
        }
        .battery b {
            position: relative;
            padding-inline-start: 0.35rem;
            font-size: 0.75rem;
            font-variant-numeric: tabular-nums;
        }
        :host ::ng-deep .energy {
            --chart-color: light-dark(#0f766e, #5eead4);
        }
        :host ::ng-deep .tires {
            --chart-color: light-dark(#475569, #cbd5e1);
        }
        :host ::ng-deep .low-battery [data-part='cell'][data-field='plate'] {
            box-shadow: inset 3px 0 0 light-dark(#dc2626, #f87171);
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FleetTelematicsDemo {
    readonly plugins = [columnResizePlugin(), editingPlugin(), columnReorderPlugin(), groupPlugin({ aggregations: { battery: 'avg' }, defaultExpandedDepth: 1 }), liveDataPlugin({ pauseButton: true }), flashPlugin(), historyPlugin(), exportPlugin()];
    readonly byIndex = byIndex;
    readonly byValue = byValue;

    private readonly grid = viewChild.required<DataGridRoot>('grid');
    private readonly random = seededRandom(7);
    private readonly current = new Map<number, Vehicle>();
    private timer: ReturnType<typeof setInterval> | null = null;

    readonly rows: Vehicle[] = createVehicles(VEHICLES);
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly running = signal(false);
    readonly grouped = signal(false);
    readonly low = signal(0);
    readonly rowClass = (data: unknown) => ((data as Vehicle).battery < 20 ? 'low-battery' : undefined);
    private readonly whole = new Intl.NumberFormat('en', { maximumFractionDigits: 0 });
    readonly percent = (value: unknown) => (value == null ? '' : \`\${Number(value).toFixed(0)}%\`);
    readonly km = (value: unknown) => (value == null ? '' : \`\${this.whole.format(Number(value))} km\`);
    readonly kmh = (value: unknown) => (value == null ? '' : \`\${this.whole.format(Number(value))} km/h\`);
    readonly validate = (value: unknown, _row: unknown, field: string): string | null => {
        if (field === 'nextService' && value instanceof Date && value.getTime() < Date.now()) return 'Enter a date after today';

        if (field === 'driver' && typeof value === 'string' && value.trim() !== '' && !value.includes(' ')) return 'A driver has a first and a last name';

        return null;
    };

    constructor() {
        for (const row of this.rows) this.current.set(row.id, row);

        this.countLow();
        inject(DestroyRef).onDestroy(() => this.stop());
    }

    toggle(): void {
        if (this.running()) this.stop();
        else this.start();
    }

    onCellEdit(event: DataGridCellEditEvent): void {
        const update: Vehicle[] = [];

        for (const change of event.changes) {
            const row = this.current.get(change.key as number);

            if (!row) continue;

            const next = { ...row, [change.field]: change.value };

            this.current.set(next.id, next);
            update.push(next);
        }

        this.grid().applyTransaction({ update });
    }

    private countLow(): void {
        let low = 0;

        for (const row of this.current.values()) if (row.battery < 20) low++;

        this.low.set(low);
    }

    private start(): void {
        this.running.set(true);
        this.timer = setInterval(() => {
            const update: Vehicle[] = [];

            for (let k = 0; k < TICK_SIZE; k++) {
                const id = 1 + Math.floor(this.random() * VEHICLES);
                const row = this.current.get(id)!;

                if (row.state === 'Service') continue;

                const speedTrend = new Float32Array(POINTS);

                speedTrend.set(row.speedTrend.subarray(1));

                const driving = row.state === 'Driving';
                const speed = driving ? Math.max(0, Math.min(110, Math.round(row.speed + (this.random() - 0.5) * 24))) : 0;
                const battery = Math.max(0, Math.min(100, Math.round(row.battery + (row.state === 'Charging' ? 1 : driving ? -(this.random() < 0.3 ? 1 : 0) : 0))));
                const state: State = row.state === 'Charging' && battery >= 100 ? 'Idle' : driving && battery <= 5 ? 'Charging' : row.state === 'Idle' && battery > 30 && this.random() < 0.05 ? 'Driving' : row.state;

                speedTrend[POINTS - 1] = speed;

                const next: Vehicle = { ...row, speed, speedTrend, battery, state, range: Math.round(battery * (row.model.includes('L3') || row.model.includes('80') ? 3.4 : 2.6)), odometer: row.odometer + (driving ? 1 : 0) };

                this.current.set(id, next);
                update.push(next);
            }

            this.grid()
                .applyTransactionAsync({ update })
                .catch(() => undefined);
            this.countLow();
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
