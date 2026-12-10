import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgExamplesAutomotiveProductionLineDemo } from '../../demos/examples-automotive-production-line-demo';

@Component({
    selector: 'dg-examples-production-line-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgExamplesAutomotiveProductionLineDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-production-line-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="production-line-try-it">Try it</h3>
            <ol>
                <li>Press Run the line; changed cells flash as vehicles move.</li>
                <li>Double click a Hold cell, pick a reason and type a note.</li>
                <li>Release a vehicle that still has an open defect; the grid refuses with the reason.</li>
                <li>Press Undo to take back a hold or a release while the line keeps moving.</li>
            </ol>
            <h3 id="production-line-how-it-is-built">How it is built</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/editing'" fragment="cell" class="doc-link">Editing</a> with <a [routerLink]="'/datagrid/editing'" fragment="validation" class="doc-link">validation</a> for the holds.</li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="undo-redo" class="doc-link">Undo and redo</a> for the history.</li>
                <li>Live data for the line.</li>
                <li><a [routerLink]="'/datagrid/grouping'" fragment="overview" class="doc-link">Grouping</a> by line and station.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExamplesProductionLineDoc {
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { columnResizePlugin, type DataGridCellEditEvent, type DataGridFilterMeta, DataGridGroupLabelUI, DataGridParts, DataGridRoot, DataGridSortIconsUI, DataGridUIModule, editingPlugin, exportPlugin, flashPlugin, groupPlugin, historyPlugin, liveDataPlugin } from '@openng/optimus-ui/datagrid';
import { ChartAccessibility, ChartBar, ChartSvg, ChartYAxis } from '@openng/optimus-ui/charts';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { ProgressBar } from '@openng/optimus-ui/progressbar';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { FrameMeter } from '../data/frame-meter';
import { pick } from '../data/people';
import { seededRandom } from '../data/random';
import { byIndex, byValue, SeriesLabelPipe, SeriesPipe } from '../data/series';

type Hold = 'Released' | 'Quality hold' | 'Parts shortage' | 'Paint rework' | 'Engineering hold';

interface Vehicle {
    id: number;
    vin: string;
    line: string;
    shift: string;
    sequence: number;
    model: string;
    trim: string;
    color: string;
    paint: string;
    options: string;
    station: string;
    progress: number;
    takt: number;
    cycle: number | null;
    cycles: Float32Array;
    defects: number;
    openDefects: number;
    hold: Hold;
    holdNote: string;
}

const STATIONS = ['Sequenced', 'Body', 'Paint', 'Trim', 'Chassis', 'Final', 'Test', 'Audit', 'Shipped'];
const WORK_STATIONS = STATIONS.slice(1, -1);
const SHIPPED = STATIONS.length - 1;
const AUDIT = SHIPPED - 1;
const LINES = [
    {
        name: 'Line 1',
        takt: 58,
        models: [
            { name: 'Arden SUV', code: 'A' },
            { name: 'Kestra Crossover', code: 'K' }
        ]
    },
    {
        name: 'Line 2',
        takt: 64,
        models: [
            { name: 'Vireo Sedan', code: 'V' },
            { name: 'Lumo EV', code: 'L' }
        ]
    }
];
const TRIMS = ['Base', 'Sport', 'Touring', 'Limited'];
const COLORS = [
    { name: 'Glacier White', hex: '#f4f5f2' },
    { name: 'Obsidian Black', hex: '#16181b' },
    { name: 'Harbor Blue', hex: '#1f4e79' },
    { name: 'Ember Red', hex: '#a3242b' },
    { name: 'Graphite Grey', hex: '#5a5f66' },
    { name: 'Moss Green', hex: '#4b5d3a' }
];
const OPTIONS = ['Panoramic roof', 'Tow package', 'Heat pump', 'Premium audio', 'Driver assist', 'Winter package', '20 inch wheels'];
const HOLDS: readonly Hold[] = ['Released', 'Quality hold', 'Parts shortage', 'Paint rework', 'Engineering hold'];
const VIN_CHARS = 'ABCDEFGHJKLMNPRSTUVWXYZ0123456789';
const ORDERS_PER_LINE = 600;
const WARMUP_TICKS = 70;
const TICK_MS = 700;
const TICK_SECONDS = 58;
const SHIFT_START = new Date(2026, 10, 4, 6, 0).getTime();

function vinOf(random: () => number, model: string, trim: number, serial: number): string {
    let body = '';

    for (let k = 0; k < 4; k++) body += VIN_CHARS[Math.floor(random() * VIN_CHARS.length)];

    return \`PX1\${model}\${trim + 1}\${body}TR\${String(serial).padStart(6, '0')}\`;
}

function createOrders(): Vehicle[] {
    const random = seededRandom(37);
    const rows: Vehicle[] = [];

    for (const line of LINES) {
        for (let n = 0; n < ORDERS_PER_LINE; n++) {
            const model = pick(random, line.models);
            const trim = Math.floor(random() * TRIMS.length);
            const color = pick(random, COLORS);
            const options = OPTIONS.filter(() => random() < 0.22);

            rows.push({
                id: rows.length + 1,
                vin: vinOf(random, model.code, trim, 410_000 + rows.length + 1),
                line: line.name,
                shift: n < ORDERS_PER_LINE / 2 ? 'Shift A' : 'Shift B',
                sequence: n + 1,
                model: model.name,
                trim: TRIMS[trim],
                color: color.name,
                paint: color.hex,
                options: options.length ? options.join(', ') : 'None',
                station: STATIONS[0],
                progress: 0,
                takt: line.takt,
                cycle: null,
                cycles: new Float32Array(WORK_STATIONS.length),
                defects: 0,
                openDefects: 0,
                hold: 'Released',
                holdNote: ''
            });
        }
    }

    return rows;
}

const ADVANCE_RATE = 0.2;
const REWORK_RATE = 0.2;

function step(current: Map<number, Vehicle>, random: () => number): Vehicle[] {
    const changed: Vehicle[] = [];
    const admitted = new Map<string, number>();

    for (const row of current.values()) {
        const index = STATIONS.indexOf(row.station);

        if (index === SHIPPED) continue;

        let next: Vehicle | null = null;

        if (row.hold !== 'Released') {
            if (row.openDefects > 0 && random() < 0.12) next = { ...row, openDefects: row.openDefects - 1 };
        } else if (index === 0) {
            const count = admitted.get(row.line) ?? 0;

            if (count < 2 && isNextInLine(current, row)) {
                admitted.set(row.line, count + 1);
                next = { ...row, station: STATIONS[1], progress: Math.round((1 / SHIPPED) * 100) };
            }
        } else if (index === AUDIT && row.openDefects > 0) {
            next = { ...row, hold: 'Quality hold', holdNote: 'Audit found open defects' };
        } else if (random() < ADVANCE_RATE) {
            const cycles = new Float32Array(row.cycles);
            const cycle = Math.round(row.takt * (random() < 0.07 ? 1.25 + random() * 0.4 : 0.82 + random() * 0.3));
            const found = index >= 2 && random() < 0.025 ? 1 : 0;
            const station = index + 1;

            cycles[index - 1] = cycle;
            next = {
                ...row,
                station: STATIONS[station],
                progress: Math.round((station / SHIPPED) * 100),
                cycle,
                cycles,
                defects: row.defects + found,
                openDefects: row.openDefects + found
            };
        } else if (row.openDefects > 0 && random() < REWORK_RATE) {
            next = { ...row, openDefects: row.openDefects - 1 };
        }

        if (next) {
            current.set(next.id, next);
            changed.push(next);
        }
    }

    return changed;
}

function isNextInLine(current: Map<number, Vehicle>, row: Vehicle): boolean {
    const before = current.get(row.id - 1);

    return !before || before.line !== row.line || before.station !== STATIONS[0];
}

function createPlant(): { rows: Vehicle[]; current: Map<number, Vehicle> } {
    const current = new Map<number, Vehicle>();
    const random = seededRandom(53);

    for (const row of createOrders()) current.set(row.id, row);

    for (let k = 0; k < WARMUP_TICKS; k++) step(current, random);

    return { rows: [...current.values()], current };
}

@Component({
    selector: 'data-grid-production-line-demo',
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
        Select,
        SelectButton,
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
            ariaLabel="Assembly plant build orders"
            [prepareKeys]="true"
            [(filters)]="filters"
            [sort]="[{ field: 'progress', order: -1 }]"
            liveSort="deferred"
            [liveSortInterval]="2000"
            [groupRowsBy]="grouping()"
            [stickyGroupRows]="true"
            editMode="cell"
            editTrigger="dblclick"
            [validate]="validate"
            [rowClassName]="rowClass"
            [resizableColumns]="true"
            density="compact"
            (cellEdit)="onCellEdit($event)"
        >
            <div class="plant">
                <div class="figure">
                    <span class="label">Plant clock</span>
                    <strong class="clock" role="timer">{{ clockText() }}</strong>
                </div>
                <div class="counts" role="status">
                    <span>
                        <b>{{ shipped() }}</b> built</span
                    >
                    <span>
                        <b>{{ inBuild() }}</b> in build</span
                    >
                    <span class="held">
                        <b>{{ held() }}</b> on hold</span
                    >
                    <span class="defects">
                        <b>{{ openDefects() }}</b> open defects</span
                    >
                </div>
                <data-grid-frame-meter [rate]="running() ? moves() : undefined" rateLabel="moves/s" />
            </div>
            <p-data-grid-toolbar-ui fileName="build-orders">
                <button pButton type="button" class="feed" [severity]="running() ? 'secondary' : 'contrast'" [outlined]="running()" [attr.data-running]="running()" (click)="toggle()">
                    @if (running()) {
                        <i class="pi pi-pause" aria-hidden="true"></i>
                    } @else {
                        <i class="pi pi-play" aria-hidden="true"></i>
                    }
                    {{ running() ? 'Stop the line' : 'Run the line' }}
                </button>
                <span id="production-line-scope" class="sr-only">Orders</span>
                <p-selectbutton [options]="scopes" [ngModel]="scope()" (ngModelChange)="setScope($event)" [allowEmpty]="false" ariaLabelledBy="production-line-scope" />
                <span class="switch">
                    <span id="production-line-group-by">Group by</span>
                    <p-select [options]="groupings" optionLabel="label" optionValue="value" [ngModel]="grouping().join(',')" (ngModelChange)="setGrouping($event)" ariaLabelledBy="production-line-group-by" appendTo="body" />
                </span>
                <button pButton type="button" severity="secondary" [outlined]="true" [attr.aria-disabled]="!grid.canUndo()" (click)="grid.canUndo() && grid.undo()"><i class="pi pi-undo" aria-hidden="true"></i> Undo</button>
                <button pButton type="button" severity="secondary" [outlined]="true" [attr.aria-disabled]="!grid.canRedo()" (click)="grid.canRedo() && grid.redo()"><i class="pi pi-refresh" aria-hidden="true"></i> Redo</button>
            </p-data-grid-toolbar-ui>
            <p class="hint" role="status">{{ log() }}</p>
            <p-data-grid-table-container [style.height]="'var(--demo-grid-height, 540px)'">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-column-group-cell [colSpan]="1">Build order</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="2">Control</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="2">Progress</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="3">Takt</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="2">Quality</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="6">Vehicle</p-data-grid-column-group-cell>
                        </p-data-grid-thead-row>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="vin" [width]="196" frozen="start">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>VIN</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="hold" [width]="170" [editable]="true">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Hold</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="holdNote" [width]="220" [editable]="true"><p-data-grid-thead-title>Note</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="station" [width]="134" [comparator]="byStation">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Station</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="progress" dataType="number" [width]="150" aggregate="avg" [valueFormatter]="percent">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Built</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="takt" dataType="number" [width]="70" align="end" [valueFormatter]="seconds"><p-data-grid-thead-title>Takt</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="cycle" dataType="number" [width]="124" align="end" aggregate="avg" [valueFormatter]="seconds">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Actual</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="cycles" [width]="150" [sortable]="false" [exportable]="false"><p-data-grid-thead-title>By station</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="defects" dataType="number" [width]="90" align="end" aggregate="sum">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Found</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="openDefects" dataType="number" [width]="90" align="end" aggregate="sum">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Open</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="model" [width]="150">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Model</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="trim" [width]="96">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Trim</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="color" [width]="150">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Color</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="options" [width]="240"><p-data-grid-thead-title>Options</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="line" [width]="90">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Line</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="shift" [width]="96">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Shift</p-data-grid-thead-title>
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
                                    @case ('vin') {
                                        <p-data-grid-cell [field]="field">
                                            <span class="vin">{{ row.vin }}</span>
                                        </p-data-grid-cell>
                                    }
                                    @case ('hold') {
                                        <p-data-grid-cell [field]="field">
                                            <p-data-grid-cell-editor field="hold">
                                                <p-data-grid-cell-editor-display #holdView="pDataGridCellEditorDisplay">
                                                    <span class="hold" [attr.data-hold]="holdView.value()">{{ holdView.value() }}</span>
                                                </p-data-grid-cell-editor-display>
                                                <p-data-grid-cell-editor-content #holdEdit="pDataGridCellEditorContent">
                                                    <p-select class="editor" [options]="holds" [ngModel]="holdEdit.value()" (ngModelChange)="holdEdit.set($event)" appendTo="body" size="small" fluid ariaLabel="Hold" />
                                                </p-data-grid-cell-editor-content>
                                            </p-data-grid-cell-editor>
                                        </p-data-grid-cell>
                                    }
                                    @case ('holdNote') {
                                        <p-data-grid-cell [field]="field"><p-data-grid-cell-editor field="holdNote" /></p-data-grid-cell>
                                    }
                                    @case ('station') {
                                        <p-data-grid-cell [field]="field">
                                            <span class="chip" [attr.data-station]="row.station">{{ row.station }}</span>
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
                                    @case ('cycle') {
                                        <p-data-grid-cell [field]="field">
                                            @if (row.cycle !== null) {
                                                <span class="cycle" [attr.data-level]="row.cycle > row.takt * 1.1 ? 'over' : row.cycle > row.takt ? 'near' : 'ok'">{{ row.cycle }} s</span>
                                            }
                                        </p-data-grid-cell>
                                    }
                                    @case ('cycles') {
                                        <p-data-grid-cell [field]="field">
                                            <p-chart-svg class="spark" role="img" [attr.aria-label]="row.cycles | seriesLabel: 'Seconds at each station, takt ' + row.takt" [height]="28" [animation]="false">
                                                <p-chart-accessibility [enabled]="false" />
                                                <p-chart-y-axis [visible]="false" [min]="0" [max]="row.takt * 1.7" />
                                                <p-chart-bar [data]="row.cycles | series" [categoryXField]="byIndex" [valueYField]="byValue" color="var(--chart-color)" [categoryGap]="0.2" />
                                            </p-chart-svg>
                                        </p-data-grid-cell>
                                    }
                                    @case ('openDefects') {
                                        <p-data-grid-cell [field]="field">
                                            @if (row.openDefects > 0) {
                                                <span class="open">{{ row.openDefects }} open</span>
                                            }
                                        </p-data-grid-cell>
                                    }
                                    @case ('color') {
                                        <p-data-grid-cell [field]="field"><span class="swatch" [style.background]="row.paint" aria-hidden="true"></span>{{ row.color }}</p-data-grid-cell>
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
                        <ng-template pDataGridEmptyDef let-filtered="filtered">{{ filtered ? 'No build orders match the search and filters' : 'No build orders yet' }}</ng-template>
                    </p-data-grid-empty-tbody>
                    <p-data-grid-footer-row>Plant</p-data-grid-footer-row>
                </p-data-grid-table>
            </p-data-grid-table-container>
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
        }
        .plant {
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
            min-inline-size: 6ch;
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
        .counts .held b {
            color: light-dark(#92400e, #fde68a);
        }
        .counts .defects b {
            color: light-dark(#b91c1c, #fca5a5);
        }
        data-grid-frame-meter {
            margin-inline-start: auto;
        }
        .switch {
            display: inline-flex;
            align-items: center;
            gap: 0.4rem;
        }
        button[aria-disabled='true'] {
            opacity: 0.5;
            cursor: default;
        }
        .hint {
            min-block-size: calc(2lh + 1rem);
            margin: 0;
            padding: 0.5rem 0.75rem;
            font-size: 0.8125rem;
            color: var(--p-data-grid-muted-text-color);
            border-bottom: 1px solid var(--p-data-grid-border-color);
        }
        .sr-only {
            position: absolute;
            inline-size: 1px;
            block-size: 1px;
            overflow: hidden;
            clip-path: inset(50%);
            white-space: nowrap;
        }
        .editor {
            line-height: normal;
        }
        .vin {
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
            background: light-dark(#dbeafe, #1e3a8a);
            color: light-dark(#1e40af, #bfdbfe);
        }
        .chip[data-station='Sequenced'] {
            background: color-mix(in srgb, var(--p-data-grid-text-color) 10%, transparent);
            color: inherit;
        }
        .chip[data-station='Test'],
        .chip[data-station='Audit'] {
            background: light-dark(#ede9fe, #4c1d95);
            color: light-dark(#5b21b6, #ddd6fe);
        }
        .chip[data-station='Shipped'] {
            background: light-dark(#dcfce7, #14532d);
            color: light-dark(#166534, #bbf7d0);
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
        .cycle[data-level='ok'] {
            color: light-dark(#166534, #86efac);
        }
        .cycle[data-level='near'] {
            font-weight: 600;
            color: light-dark(#92400e, #fde68a);
        }
        .cycle[data-level='over'] {
            font-weight: 600;
            color: light-dark(#b91c1c, #fca5a5);
        }
        .spark {
            display: flex;
            align-items: center;
            --chart-color: light-dark(#4f46e5, #a5b4fc);
        }
        .hold {
            font-size: 0.8125rem;
            color: var(--p-data-grid-muted-text-color);
        }
        .hold:not([data-hold='Released']) {
            display: inline-flex;
            align-items: center;
            height: 1.375rem;
            padding: 0 0.625rem;
            border-radius: 999px;
            font-size: 0.75rem;
            font-weight: 600;
            background: light-dark(#fef3c7, #713f12);
            color: light-dark(#92400e, #fde68a);
        }
        .open {
            font-size: 0.75rem;
            font-weight: 700;
            color: light-dark(#b91c1c, #fca5a5);
        }
        .swatch {
            display: inline-block;
            width: 0.75rem;
            height: 0.75rem;
            margin-inline-end: 0.45rem;
            border-radius: 50%;
            vertical-align: -0.1rem;
            box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--p-data-grid-text-color) 35%, transparent);
        }
        :host ::ng-deep .held [data-part='cell'] {
            background: light-dark(#fffbeb, #26200c);
        }
        :host ::ng-deep .held [data-part='cell'][data-field='vin'] {
            box-shadow: inset 3px 0 0 light-dark(#d97706, #fbbf24);
        }
        :host ::ng-deep .defective [data-part='cell'][data-field='vin'] {
            box-shadow: inset 3px 0 0 light-dark(#dc2626, #f87171);
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProductionLineDemo {
    readonly plugins = [columnResizePlugin(), editingPlugin(), groupPlugin({ defaultExpandedDepth: -1 }), liveDataPlugin({ pauseButton: true }), flashPlugin(), historyPlugin(), exportPlugin()];
    readonly byIndex = byIndex;
    readonly byValue = byValue;

    private readonly grid = viewChild.required<DataGridRoot>('grid');
    private readonly random = seededRandom(11);
    private readonly plant = createPlant();
    private readonly current = this.plant.current;
    private timer: ReturnType<typeof setInterval> | null = null;

    readonly rows: Vehicle[] = this.plant.rows;
    readonly holds: Hold[] = [...HOLDS];
    readonly running = signal(false);
    readonly moves = signal(0);
    readonly shipped = signal(0);
    readonly inBuild = signal(0);
    readonly held = signal(0);
    readonly openDefects = signal(0);
    readonly clock = signal(SHIFT_START + WARMUP_TICKS * TICK_SECONDS * 1000);
    private readonly clockFormat = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' });
    readonly clockText = computed(() => this.clockFormat.format(this.clock()));
    readonly log = signal('Double click a Hold or Note cell, or press Enter on it, to put a vehicle on hold or release it. A quality hold is released only once its open defects are repaired.');
    readonly scope = signal('In build');
    readonly scopes = ['In build', 'All orders'];
    readonly filters = signal<DataGridFilterMeta>({ station: { value: WORK_STATIONS, matchMode: 'in' } });
    readonly grouping = signal<readonly string[]>(['line', 'shift']);
    readonly groupings = [
        { label: 'Line, shift', value: 'line,shift' },
        { label: 'Line, station', value: 'line,station' },
        { label: 'Model', value: 'model' },
        { label: 'Nothing', value: '' }
    ];
    readonly seconds = (value: unknown) => (value == null ? '' : \`\${Math.round(Number(value) * 10) / 10} s\`);
    readonly percent = (value: unknown) => (value == null ? '' : \`\${Math.round(Number(value))}%\`);
    readonly byStation = (a: unknown, b: unknown) => STATIONS.indexOf(a as string) - STATIONS.indexOf(b as string);
    readonly rowClass = (data: unknown) => {
        const row = data as Vehicle;

        return row.hold !== 'Released' ? 'held' : row.openDefects > 0 ? 'defective' : undefined;
    };
    readonly validate = (value: unknown, data: unknown, field: string): string | null => {
        const row = data as Vehicle;

        if (field === 'hold' && value !== 'Released' && row.station === 'Shipped') return 'A shipped vehicle cannot be put on hold';

        if (field === 'hold' && value === 'Released' && row.hold === 'Quality hold' && row.openDefects > 0) return \`Repair the \${row.openDefects} open \${row.openDefects === 1 ? 'defect' : 'defects'} before release\`;

        if (field === 'holdNote' && row.hold !== 'Released' && String(value ?? '').trim().length < 4) return 'A vehicle on hold needs a note';

        return null;
    };

    constructor() {
        this.summarize();
        inject(DestroyRef).onDestroy(() => this.stop());
    }

    setGrouping(value: string): void {
        this.grouping.set(value ? value.split(',') : []);
    }

    setScope(value: string): void {
        const { station: _station, ...rest } = this.filters();

        this.scope.set(value);
        this.filters.set(value === 'In build' ? { ...rest, station: { value: WORK_STATIONS, matchMode: 'in' } } : rest);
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

            const next = { ...row, [change.field]: change.value } as Vehicle;

            this.current.set(next.id, next);
            update.push(next);
            this.log.set(
                change.field === 'hold'
                    ? \`\${next.vin}: \${change.value === 'Released' ? 'released to the line' : String(change.value).toLowerCase()}\${event.origin === 'undo' ? ', undone' : ''}\`
                    : \`\${next.vin}: note \${event.origin === 'undo' ? 'restored' : 'saved'}\`
            );
        }

        this.grid().applyTransaction({ update });
        this.summarize();
    }

    private summarize(): void {
        let shipped = 0;
        let inBuild = 0;
        let held = 0;
        let open = 0;

        for (const row of this.current.values()) {
            if (row.station === 'Shipped') shipped++;
            else if (row.station !== 'Sequenced') inBuild++;

            if (row.hold !== 'Released') held++;

            open += row.openDefects;
        }

        this.shipped.set(shipped);
        this.inBuild.set(inBuild);
        this.held.set(held);
        this.openDefects.set(open);
    }

    private start(): void {
        this.running.set(true);
        this.timer = setInterval(() => {
            const update = step(this.current, this.random);

            this.clock.update((time) => time + TICK_SECONDS * 1000);

            if (update.length > 0) {
                this.grid()
                    .applyTransactionAsync({ update })
                    .catch(() => undefined);
                this.summarize();
            }

            this.moves.set(Math.round((update.length * 1000) / TICK_MS));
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
