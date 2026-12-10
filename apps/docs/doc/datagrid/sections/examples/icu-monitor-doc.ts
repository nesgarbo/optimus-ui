import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgExamplesHealthIcuMonitorDemo } from '../../demos/examples-health-icu-monitor-demo';

@Component({
    selector: 'dg-examples-icu-monitor-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgExamplesHealthIcuMonitorDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-icu-monitor-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="icu-monitor-try-it">Try it</h3>
            <ol>
                <li>Watch the vitals move; a patient who crosses into the critical range turns red and raises an alarm.</li>
                <li>Acknowledge an alarm from its row.</li>
                <li>Collapse a hospital or a ward to focus on another.</li>
                <li>Open a patient's panel for allergies, medication and the attending nurse.</li>
            </ol>
            <h3 id="icu-monitor-how-it-is-built">How it is built</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/tree'" fragment="overview" class="doc-link">Tree</a> for hospitals, wards and beds.</li>
                <li><a [routerLink]="'/datagrid/row-detail'" fragment="overview" class="doc-link">Row detail</a> for the patient panel.</li>
                <li>Live data for the readings.</li>
                <li><a [routerLink]="'/datagrid/more'" fragment="charts" class="doc-link">Charts</a> for the vitals beside the numbers.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExamplesIcuMonitorDoc {
    readonly demo0: Code = {
        typescript: `import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { columnResizePlugin, type DataGridKey, DataGridParts, DataGridRoot, DataGridRowToggleIconsUI, DataGridSortIconsUI, detailPlugin, liveDataPlugin, treePlugin } from '@openng/optimus-ui/datagrid';
import { ChartAccessibility, ChartLine, ChartSvg, ChartTooltip, ChartTooltipDef, ChartYAxis } from '@openng/optimus-ui/charts';
import { byIndex, byValue, SeriesLabelPipe, SeriesPipe } from '../data/series';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Tag } from '@openng/optimus-ui/tag';
import { personName, pick } from '../data/people';
import { seededRandom } from '../data/random';

type Level = 'Stable' | 'Watch' | 'Critical';

interface Bed {
    id: number;
    parent: number | null;
    kind: 'hospital' | 'ward' | 'patient';
    name: string;
    bed: string;
    age: number | null;
    condition: string;
    nurse: string;
    admitted: Date | null;
    hr: number | null;
    spo2: number | null;
    bpSys: number | null;
    bpDia: number | null;
    temp: number | null;
    rr: number | null;
    hrTrend: Float32Array | null;
    spo2Trend: Float32Array | null;
    level: Level | null;
    severity: number;
    alarm: boolean;
    allergies: string;
    medication: string;
}

const HOSPITALS = ['Northgate General', 'Westmarch Medical Centre', 'Hollowbrook University Hospital'];
const WARDS = ['Cardiac ICU', 'Neuro ICU', 'Surgical ICU', 'Medical ICU', 'Trauma Unit', 'Respiratory Care'];
const CONDITIONS = ['Post-operative care', 'Sepsis', 'Pneumonia', 'Myocardial infarction', 'Stroke recovery', 'Trauma', 'Respiratory failure', 'Diabetic ketoacidosis', 'Kidney injury', 'Heart failure'];
const ALLERGIES = ['None known', 'Penicillin', 'Latex', 'Sulfa drugs', 'Contrast dye', 'Aspirin'];
const MEDICATIONS = ['Norepinephrine 0.1 mcg/kg/min', 'Heparin infusion', 'Propofol 20 mcg/kg/min', 'Ceftriaxone 2 g daily', 'Insulin infusion', 'Furosemide 40 mg', 'Amiodarone 1 mg/min'];
const BEDS_PER_WARD = 10;
const TICK_MS = 500;
const POINTS = 60;

const SEVERITY: Record<Level, number> = { Critical: 2, Watch: 1, Stable: 0 };

function levelOf(row: Pick<Bed, 'hr' | 'spo2' | 'bpSys' | 'temp' | 'rr'>): Level {
    const hr = row.hr!;
    const spo2 = row.spo2!;
    const sys = row.bpSys!;
    const temp = row.temp!;
    const rr = row.rr!;

    if (hr > 140 || hr < 40 || spo2 < 88 || sys < 80 || sys > 190 || temp > 40 || rr > 35) return 'Critical';

    if (hr > 115 || hr < 50 || spo2 < 93 || sys < 95 || sys > 165 || temp > 38.5 || rr > 26) return 'Watch';

    return 'Stable';
}

function trend(random: () => number, base: number, spread: number, points = POINTS): Float32Array {
    const out = new Float32Array(points);
    let level = base;

    for (let k = 0; k < points; k++) {
        level += (random() - 0.5) * spread;
        out[k] = Math.round(level * 10) / 10;
    }

    return out;
}

function createBeds(): Bed[] {
    const random = seededRandom(31);
    const rows: Bed[] = [];
    let id = 0;
    const empty = { bed: '', age: null, condition: '', nurse: '', admitted: null, hr: null, spo2: null, bpSys: null, bpDia: null, temp: null, rr: null, hrTrend: null, spo2Trend: null, level: null, alarm: false, allergies: '', medication: '' };

    for (const hospital of HOSPITALS) {
        const hospitalId = ++id;

        rows.push({ id: hospitalId, parent: null, kind: 'hospital', severity: 0, name: hospital, ...empty });

        for (const ward of WARDS) {
            const wardId = ++id;

            rows.push({ id: wardId, parent: hospitalId, kind: 'ward', severity: 0, name: ward, ...empty });

            for (let b = 1; b <= BEDS_PER_WARD; b++) {
                const sick = random() < 0.12;
                const hrTrend = trend(random, sick ? 125 : 60 + random() * 40, 6);
                const spo2Trend = trend(random, sick ? 91 : 95 + random() * 4, 1.2);
                const vitals = {
                    hr: Math.round(hrTrend[POINTS - 1]),
                    spo2: Math.round(spo2Trend[POINTS - 1]),
                    bpSys: Math.round(sick ? 85 + random() * 30 : 100 + random() * 50),
                    bpDia: Math.round(55 + random() * 35),
                    temp: Math.round((36.2 + random() * (sick ? 3.5 : 1.5)) * 10) / 10,
                    rr: Math.round(sick ? 24 + random() * 14 : 12 + random() * 10)
                };

                rows.push({
                    id: ++id,
                    parent: wardId,
                    kind: 'patient',
                    name: personName(random),
                    bed: \`\${ward.slice(0, 1)}\${String(b).padStart(2, '0')}\`,
                    age: 22 + Math.floor(random() * 65),
                    condition: pick(random, CONDITIONS),
                    nurse: personName(random),
                    admitted: new Date(2026, 9, 20 + Math.floor(random() * 11), 6 + Math.floor(random() * 14)),
                    ...vitals,
                    hrTrend,
                    spo2Trend,
                    level: levelOf(vitals),
                    severity: SEVERITY[levelOf(vitals)],
                    alarm: false,
                    allergies: pick(random, ALLERGIES),
                    medication: \`\${pick(random, MEDICATIONS)}; \${pick(random, MEDICATIONS)}\`
                });
            }
        }
    }

    return rows;
}

@Component({
    selector: 'data-grid-icu-monitor-demo',
    imports: [
        DecimalPipe,
        ChartAccessibility,
        ChartLine,
        ChartSvg,
        ChartTooltip,
        ChartTooltipDef,
        ChartYAxis,
        SeriesLabelPipe,
        SeriesPipe,
        DataGridRowToggleIconsUI,
        DataGridSortIconsUI,
        DataGridParts,
        ButtonDirective,
        Tag
    ],
    standalone: true,
    template: \`
        <div class="controls">
            <button pButton type="button" size="small" [severity]="running() ? 'secondary' : 'contrast'" [outlined]="running()" (click)="toggle()">
                @if (running()) {
                    <i class="pi pi-pause" aria-hidden="true"></i>
                } @else {
                    <i class="pi pi-play" aria-hidden="true"></i>
                }
                {{ running() ? 'Pause monitors' : 'Start monitors' }}
            </button>
            <button pButton type="button" size="small" severity="secondary" [outlined]="true" (click)="grid.expandAllRows()"><i class="pi pi-angle-double-down" aria-hidden="true"></i> Expand all</button>
            <button pButton type="button" size="small" severity="secondary" [outlined]="true" (click)="grid.collapseAllRows()"><i class="pi pi-angle-double-up" aria-hidden="true"></i> Collapse all</button>
            <span class="legend" aria-hidden="true"><i class="critical"></i> Critical <i class="watch"></i> Watch <i class="stable"></i> Stable</span>
            <span class="counts">{{ critical() }} critical, {{ watching() }} on watch, {{ alarms() }} alarms open</span>
        </div>
        <p-data-grid-root
            #grid="pDataGrid"
            [data]="rows"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="Intensive care monitor"
            [rowClassName]="rowClass"
            [sort]="[{ field: 'severity', order: -1 }]"
            liveSort="deferred"
            [detailHeight]="120"
            [(expandedRows)]="open"
            [resizableColumns]="true"
            density="compact"
        >
            <p-data-grid-table-container [style.height]="'var(--demo-grid-height, 520px)'">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-column-group-cell [colSpan]="1">Patient</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="4">Admission</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="8">Vitals, live</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="2">Care</p-data-grid-column-group-cell>
                        </p-data-grid-thead-row>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [width]="240" frozen="start">
                                <p-data-grid-sort><p-data-grid-thead-title>Hospital, ward, patient</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="bed" [width]="70"><p-data-grid-thead-title>Bed</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="level" [width]="100" [comparator]="bySeverity">
                                <p-data-grid-sort><p-data-grid-thead-title>Status</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="age" dataType="number" [width]="60"><p-data-grid-thead-title>Age</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="condition" [width]="180"><p-data-grid-thead-title>Condition</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="hr" dataType="number" [width]="70">
                                <p-data-grid-sort><p-data-grid-thead-title>HR</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="hrTrend" [width]="180" [sortable]="false" [exportable]="false"><p-data-grid-thead-title>HR, last thirty seconds</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="spo2" dataType="number" [width]="80" [valueFormatter]="percent">
                                <p-data-grid-sort><p-data-grid-thead-title>SpO₂</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="spo2Trend" [width]="200" [sortable]="false" [exportable]="false"><p-data-grid-thead-title>SpO₂, last thirty seconds</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="bpSys" dataType="number" [width]="90" [valueFormatter]="pressure">
                                <p-data-grid-sort><p-data-grid-thead-title>BP</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="temp" dataType="number" [width]="80" [valueFormatter]="celsius">
                                <p-data-grid-sort><p-data-grid-thead-title>Temp</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="rr" dataType="number" [width]="60">
                                <p-data-grid-sort><p-data-grid-thead-title>RR</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="alarm" [width]="120" [sortable]="false" [exportable]="false"><p-data-grid-thead-title>Alarm</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="nurse" [width]="160"><p-data-grid-thead-title>Nurse</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="admitted" dataType="date" [width]="120">
                                <p-data-grid-sort><p-data-grid-thead-title>Admitted</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
                            @for (field of grid.renderedColumns(); track $index) {
                                @switch (field) {
                                    @case ('name') {
                                        <p-data-grid-cell [field]="field">
                                            <p-data-grid-row-toggle [target]="item.kind === 'patient' ? 'detail' : 'node'"><p-data-grid-row-toggle-icons-ui /></p-data-grid-row-toggle>
                                            <span class="label" [attr.data-kind]="item.kind">{{ item.name }}</span>
                                        </p-data-grid-cell>
                                    }
                                    @case ('level') {
                                        <p-data-grid-cell [field]="field">
                                            @if (item.level) {
                                                <p-tag [value]="item.level" [severity]="levelTone[item.level]" />
                                            }
                                        </p-data-grid-cell>
                                    }
                                    @case ('hrTrend') {
                                        <p-data-grid-cell [field]="field">
                                            @if (item.hrTrend) {
                                                <p-chart-svg class="spark hr" role="img" [attr.aria-label]="item.hrTrend | seriesLabel: 'Heart rate, last thirty seconds'" [height]="28" [animation]="false">
                                                    <p-chart-accessibility [enabled]="false" />
                                                    <p-chart-y-axis [visible]="false" [min]="30" [max]="170" />
                                                    <p-chart-line [data]="item.hrTrend | series" [categoryXField]="byIndex" [valueYField]="byValue" color="var(--chart-color)" [lineStrokeWidth]="1.5" />
                                                    <p-chart-tooltip [offsetY]="-6">
                                                        <ng-template pChartTooltipDef let-ctx>
                                                            <span class="reading">{{ ctx.value | number: '1.0-0' }} bpm</span>
                                                        </ng-template>
                                                    </p-chart-tooltip>
                                                </p-chart-svg>
                                            }
                                        </p-data-grid-cell>
                                    }
                                    @case ('spo2Trend') {
                                        <p-data-grid-cell [field]="field">
                                            @if (item.spo2Trend) {
                                                <p-chart-svg class="spark spo2" role="img" [attr.aria-label]="item.spo2Trend | seriesLabel: 'Oxygen saturation, last thirty seconds'" [height]="28" [animation]="false">
                                                    <p-chart-accessibility [enabled]="false" />
                                                    <p-chart-y-axis [visible]="false" [min]="80" [max]="100" />
                                                    <p-chart-line [data]="item.spo2Trend | series" [categoryXField]="byIndex" [valueYField]="byValue" color="var(--chart-color)" [fillOpacity]="0.25" [lineStrokeWidth]="1.5" />
                                                    <p-chart-tooltip [offsetY]="-6">
                                                        <ng-template pChartTooltipDef let-ctx>
                                                            <span class="reading">{{ ctx.value | number: '1.0-0' }}%</span>
                                                        </ng-template>
                                                    </p-chart-tooltip>
                                                </p-chart-svg>
                                            }
                                        </p-data-grid-cell>
                                    }
                                    @case ('alarm') {
                                        <p-data-grid-cell [field]="field">
                                            @if (item.alarm) {
                                                <button pButton type="button" severity="danger" [outlined]="true" size="small" tabindex="-1" [attr.aria-label]="'Acknowledge the alarm of ' + item.name" (click)="acknowledge(item)">
                                                    <i class="pi pi-bell" aria-hidden="true"></i> Acknowledge
                                                </button>
                                            } @else if (item.kind === 'patient') {
                                                <span class="quiet">Quiet</span>
                                            }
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
                                    <dt>Allergies</dt>
                                    <dd>{{ item.allergies }}</dd>
                                    <dt>Medication</dt>
                                    <dd>{{ item.medication }}</dd>
                                    <dt>Attending nurse</dt>
                                    <dd>{{ item.nurse }}</dd>
                                </dl>
                                <button pButton type="button" severity="secondary" [text]="true" size="small" tabindex="-1" (click)="panel.collapse()"><i class="pi pi-times" aria-hidden="true"></i> Close</button>
                            </div>
                        </ng-template>
                    </p-data-grid-tbody>
                    <p-data-grid-empty-tbody>
                        <ng-template pDataGridEmptyDef let-filtered="filtered">{{ filtered ? 'No patients match the search and filters' : 'No patients yet' }}</ng-template>
                    </p-data-grid-empty-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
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

        .controls {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.5rem 1rem;
            margin-bottom: 0.5rem;
        }
        .controls > button:first-child {
            min-inline-size: 11.5rem;
        }
        .counts {
            flex: 0 0 100%;
            min-block-size: 1.5em;
            font-size: 0.875rem;
            color: var(--p-data-grid-muted-text-color);
            font-variant-numeric: tabular-nums;
        }
        .legend {
            display: inline-flex;
            align-items: center;
            gap: 0.35rem;
            font-size: 0.8125rem;
            color: var(--p-data-grid-muted-text-color);
        }
        .legend i {
            width: 0.5rem;
            height: 0.5rem;
            border-radius: 50%;
            margin-inline-start: 0.25rem;
        }
        .legend .critical {
            background: var(--p-red-500);
        }
        .legend .watch {
            background: var(--p-amber-500);
        }
        .legend .stable {
            background: light-dark(var(--p-surface-400), var(--p-surface-500));
        }
        :host ::ng-deep .critical [data-part='cell'] {
            background: color-mix(in srgb, var(--p-red-500) 6%, var(--p-content-background));
        }
        :host ::ng-deep .watch [data-part='cell'] {
            background: color-mix(in srgb, var(--p-amber-500) 6%, var(--p-content-background));
        }
        .label[data-kind='hospital'],
        .label[data-kind='ward'] {
            font-weight: 500;
        }
        :host ::ng-deep .hr {
            --chart-color: light-dark(var(--p-violet-600), var(--p-violet-400));
        }
        :host ::ng-deep .spo2 {
            --chart-color: light-dark(var(--p-blue-600), var(--p-blue-400));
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
        .quiet {
            color: var(--p-data-grid-muted-text-color);
            font-size: 0.75rem;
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
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class IcuMonitorDemo {
    readonly plugins = [columnResizePlugin(), treePlugin({ parentKey: 'parent', defaultExpandedDepth: -1 }), detailPlugin(), liveDataPlugin({ pauseButton: true })];
    readonly byIndex = byIndex;
    readonly byValue = byValue;

    private readonly grid = viewChild.required<DataGridRoot>('grid');
    private readonly random = seededRandom(77);
    private readonly current = new Map<number, Bed>();
    private timer: ReturnType<typeof setInterval> | null = null;
    private paused = false;

    readonly rows: Bed[] = createBeds();
    readonly open = signal<readonly DataGridKey[]>([]);
    readonly running = signal(false);
    readonly critical = signal(0);
    readonly watching = signal(0);
    readonly alarms = signal(0);
    readonly bySeverity = (a: unknown, b: unknown) => (SEVERITY[a as Level] ?? -1) - (SEVERITY[b as Level] ?? -1);
    readonly levelTone: Record<Level, 'danger' | 'warn' | 'secondary'> = { Critical: 'danger', Watch: 'warn', Stable: 'secondary' };
    readonly rowClass = (data: unknown) => {
        const level = (data as Bed).level;

        return level === 'Critical' ? 'critical' : level === 'Watch' ? 'watch' : undefined;
    };
    readonly percent = (value: unknown) => (value == null ? '' : \`\${value}%\`);
    readonly celsius = (value: unknown) => (value == null ? '' : \`\${Number(value).toFixed(1)}°\`);
    readonly pressure = (value: unknown, row?: unknown) => (value == null ? '' : \`\${value}/\${(row as Bed | undefined)?.bpDia ?? ''}\`);

    constructor() {
        for (const row of this.rows) this.current.set(row.id, row);

        this.count();
        const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
        const destroyed = inject(DestroyRef);

        destroyed.onDestroy(() => this.stop());
        if (typeof IntersectionObserver !== 'function') return;

        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting && !this.paused) this.start();
            else if (!entry.isIntersecting) this.stop();
        });

        observer.observe(host);
        destroyed.onDestroy(() => observer.disconnect());
    }

    toggle(): void {
        this.paused = this.running();

        if (this.running()) this.stop();
        else this.start();
    }

    acknowledge(item: Bed): void {
        const next = { ...this.current.get(item.id)!, alarm: false };

        this.current.set(next.id, next);
        this.grid().applyTransaction({ update: [next] });
        this.count();
        void this.grid().focusCell(next.id, 'alarm');
    }

    private count(): void {
        let critical = 0;
        let watching = 0;
        let alarms = 0;

        for (const row of this.current.values()) {
            if (row.level === 'Critical') critical++;
            else if (row.level === 'Watch') watching++;

            if (row.alarm) alarms++;
        }

        this.critical.set(critical);
        this.watching.set(watching);
        this.alarms.set(alarms);
    }

    private start(): void {
        if (this.timer !== null) return;

        this.running.set(true);
        this.timer = setInterval(() => {
            const update: Bed[] = [];

            for (const row of this.current.values()) {
                if (row.kind !== 'patient') continue;

                const hrTrend = new Float32Array(POINTS);
                const spo2Trend = new Float32Array(POINTS);

                hrTrend.set(row.hrTrend!.subarray(1));
                spo2Trend.set(row.spo2Trend!.subarray(1));

                const hr = Math.max(30, Math.min(170, row.hr! + (this.random() - 0.5) * 8 + (row.level === 'Critical' ? 0 : (80 - row.hr!) * 0.02)));
                const spo2 = Math.max(80, Math.min(100, row.spo2! + (this.random() - 0.5) * 1.6 + (96 - row.spo2!) * 0.03));

                hrTrend[POINTS - 1] = Math.round(hr);
                spo2Trend[POINTS - 1] = Math.round(spo2 * 10) / 10;

                const vitals = {
                    hr: Math.round(hr),
                    spo2: Math.round(spo2),
                    bpSys: Math.max(70, Math.min(200, Math.round(row.bpSys! + (this.random() - 0.5) * 6 + (120 - row.bpSys!) * 0.02))),
                    bpDia: Math.max(40, Math.min(120, Math.round(row.bpDia! + (this.random() - 0.5) * 4 + (75 - row.bpDia!) * 0.02))),
                    temp: Math.round((row.temp! + (this.random() - 0.5) * 0.2 + (37 - row.temp!) * 0.02) * 10) / 10,
                    rr: Math.max(8, Math.min(40, Math.round(row.rr! + (this.random() - 0.5) * 3 + (16 - row.rr!) * 0.03)))
                };
                const level = levelOf(vitals);
                const alarm = row.alarm || (level === 'Critical' && row.level !== 'Critical');

                const next: Bed = { ...row, ...vitals, hrTrend, spo2Trend, level, severity: SEVERITY[level], alarm };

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
