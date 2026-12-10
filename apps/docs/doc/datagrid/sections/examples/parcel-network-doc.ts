import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgExamplesParcelParcelNetworkDemo } from '../../demos/examples-parcel-parcel-network-demo';

@Component({
    selector: 'dg-examples-parcel-network-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgExamplesParcelParcelNetworkDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-parcel-network-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="parcel-network-try-it">Try it</h3>
            <ol>
                <li>Press Start scans; the newest scans rise to the top and changed cells flash.</li>
                <li>Switch the queue to Exceptions, then reattempt a parcel or return it to sender.</li>
                <li>Group by hub, by service, or by hub and status.</li>
                <li>Narrow the network with the status and service lists beside the grid.</li>
            </ol>
            <h3 id="parcel-network-how-it-is-built">How it is built</h3>
            <ul>
                <li>Live data for the scans.</li>
                <li><a [routerLink]="'/datagrid/grouping'" fragment="overview" class="doc-link">Grouping</a> for hubs and services.</li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="set-filter" class="doc-link">Set filter</a> for the lists.</li>
                <li>Large data for the half million shipments.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExamplesParcelNetworkDoc {
    readonly demo0: Code = {
        typescript: `import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { applyColumnChanges, columnResizePlugin, type ColumnVector, createColumnarSource, type DataGridCellChange, type DataGridFilterMeta, DataGridGroupLabelUI, DataGridParts, DataGridRoot, DataGridSortIconsUI, DataGridUIModule, dataGridWorker, exportPlugin, flashPlugin, groupPlugin, liveDataPlugin, rowProxyPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { FrameMeter } from '../data/frame-meter';
import { seededRandom } from '../data/random';

const SHIPMENTS = 500_000;
const STATUSES = ['Picked up', 'In transit', 'At hub', 'Out for delivery', 'Delivered', 'Exception', 'Returning'] as const;
const [PICKED_UP, IN_TRANSIT, AT_HUB, OUT_FOR_DELIVERY, DELIVERED, EXCEPTION, RETURNING] = [0, 1, 2, 3, 4, 5, 6];
const SERVICES = ['Same day', 'Express', 'Standard', 'Economy', 'Freight'] as const;
const SLA_HOURS = [8, 24, 72, 120, 96];
const HUBS = ['Arden', 'Bramwell', 'Calder Vale', 'Dunmere', 'Eastholm', 'Fenmoor', 'Glenrock', 'Holloway Park', 'Iverton', 'Kestwick', 'Larkspur', 'Millbrook', 'Northmere', 'Oakridge', 'Pinecrest', 'Ravensby'];
const CUSTOMERS = ['Alder', 'Birch', 'Cobalt', 'Dunlin', 'Elmstead', 'Fable', 'Granite', 'Hollin', 'Iris', 'Juniper', 'Kite', 'Lumen'].flatMap((name) =>
    ['Outfitters', 'Pharma', 'Electronics', 'Books', 'Apparel', 'Home', 'Foods', 'Parts', 'Labs', 'Supply'].map((kind) => \`\${name} \${kind}\`)
);
const START = new Date(2026, 10, 4, 9, 0).getTime();
const HOUR = 3_600_000;
const TICK_MS = 400;
const SCANS_PER_TICK = 320;
const MINUTES_PER_TICK = 2;

type Shipments = ReturnType<typeof createShipments>;

function createShipments(count: number) {
    const random = seededRandom(47);
    const id = new Int32Array(count);
    const status = new Uint8Array(count);
    const service = new Uint8Array(count);
    const origin = new Uint8Array(count);
    const hub = new Uint8Array(count);
    const destination = new Uint8Array(count);
    const customer = new Uint8Array(count);
    const promised = new Float64Array(count);
    const lastScan = new Float64Array(count);
    const scans = new Uint8Array(count);
    const weight = new Float32Array(count);
    const pieces = new Uint8Array(count);
    const late = new Uint8Array(count);

    for (let i = 0; i < count; i++) {
        const kind = random() < 0.08 ? 0 : random() < 0.3 ? 1 : random() < 0.75 ? 2 : random() < 0.6 ? 3 : 4;
        const sla = SLA_HOURS[kind] * HOUR;
        const created = START - random() * sla * 1.05;
        const progress = (START - created) / sla + (random() - 0.5) * 0.2;
        const from = Math.floor(random() * HUBS.length);
        let to = Math.floor(random() * HUBS.length);

        if (to === from) to = (to + 1) % HUBS.length;

        const state = random() < 0.02 ? EXCEPTION : random() < 0.003 ? RETURNING : progress < 0.1 ? PICKED_UP : progress < 0.45 ? IN_TRANSIT : progress < 0.7 ? AT_HUB : progress < 0.9 ? OUT_FOR_DELIVERY : DELIVERED;

        id[i] = i + 1;
        status[i] = state;
        service[i] = kind;
        origin[i] = from;
        destination[i] = to;
        hub[i] = state === PICKED_UP ? from : state >= OUT_FOR_DELIVERY && state !== RETURNING ? to : Math.floor(random() * HUBS.length);
        customer[i] = Math.floor(random() * CUSTOMERS.length);
        promised[i] = created + sla;
        lastScan[i] = Math.min(START, created + Math.max(0, progress) * sla * (0.7 + random() * 0.3));
        scans[i] = 1 + Math.min(12, Math.round(Math.max(0, progress) * 8));
        weight[i] = kind === 4 ? Math.round(80 + random() * 900) : Math.round((0.2 + random() * random() * 30) * 10) / 10;
        pieces[i] = kind === 4 ? 1 + Math.floor(random() * 12) : random() < 0.85 ? 1 : 2 + Math.floor(random() * 4);
        late[i] = state === DELIVERED ? (random() < 0.04 ? 1 : 0) : promised[i] < START ? 1 : 0;
    }

    const columns: Record<string, ColumnVector> = {
        id: { type: 'number', values: id },
        status: { type: 'string', codes: status, dictionary: STATUSES },
        service: { type: 'string', codes: service, dictionary: SERVICES },
        origin: { type: 'string', codes: origin, dictionary: HUBS },
        hub: { type: 'string', codes: hub, dictionary: HUBS },
        destination: { type: 'string', codes: destination, dictionary: HUBS },
        customer: { type: 'string', codes: customer, dictionary: CUSTOMERS },
        promised: { type: 'date', values: promised },
        lastScan: { type: 'date', values: lastScan },
        scans: { type: 'number', values: scans },
        weight: { type: 'number', values: weight },
        pieces: { type: 'number', values: pieces },
        late: { type: 'number', values: late }
    };

    return createColumnarSource(count, columns, { validateCodes: false });
}

function codesOf(source: Shipments, field: string): Uint8Array {
    const vector = source.column(field)!;

    return (vector.type === 'string' ? vector.codes : (vector as { values: Uint8Array }).values) as Uint8Array;
}

function valuesOf(source: Shipments, field: string): Float64Array {
    return (source.column(field) as { values: Float64Array }).values;
}

@Component({
    selector: 'data-grid-parcel-network-demo',
    imports: [DataGridParts, DataGridUIModule, DataGridGroupLabelUI, FrameMeter, DecimalPipe, ButtonDirective, Select, SelectButton, FormsModule, DataGridSortIconsUI],
    standalone: true,
    template: \`
        <p-data-grid-root
            #grid="pDataGrid"
            [data]="source"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="Parcel network shipments"
            [(filters)]="filters"
            [sort]="[{ field: 'lastScan', order: -1 }]"
            liveSort="deferred"
            [liveSortInterval]="1500"
            [groupRowsBy]="grouping()"
            [stickyGroupRows]="true"
            [rowClassName]="rowClass"
            [resizableColumns]="true"
            density="compact"
        >
            <div class="network">
                <div class="figure">
                    <span class="label">Network clock</span>
                    <strong class="clock" role="timer">{{ clockText() }}</strong>
                </div>
                <div class="counts" role="status">
                    <span>
                        <b>{{ shipments | number }}</b> shipments</span
                    >
                    <span>
                        <b>{{ delivered() | number }}</b> delivered</span
                    >
                    <span class="late">
                        <b>{{ late() | number }}</b> late</span
                    >
                    <span class="exception">
                        <b>{{ exceptions() | number }}</b> exceptions</span
                    >
                </div>
                <data-grid-frame-meter [rate]="running() ? rate() : undefined" rateLabel="scans/s" [operation]="grid.computing() ? 'working in a worker' : undefined" />
            </div>
            <p-data-grid-toolbar-ui fileName="shipments">
                <button pButton type="button" class="feed" [severity]="running() ? 'secondary' : 'contrast'" [outlined]="running()" [attr.data-running]="running()" (click)="toggle()">
                    @if (running()) {
                        <i class="pi pi-pause" aria-hidden="true"></i>
                    } @else {
                        <i class="pi pi-play" aria-hidden="true"></i>
                    }
                    {{ running() ? 'Pause scans' : 'Start scans' }}
                </button>
                <span id="parcel-network-queue" class="sr-only">Queue</span>
                <p-selectbutton [options]="queues" [ngModel]="queue()" (ngModelChange)="setQueue($event)" [allowEmpty]="false" ariaLabelledBy="parcel-network-queue" />
                <span class="switch">
                    <span id="parcel-network-group-by">Group by</span>
                    <p-select [options]="groupings" optionLabel="label" optionValue="value" [ngModel]="grouping().join(',')" (ngModelChange)="setGrouping($event)" ariaLabelledBy="parcel-network-group-by" appendTo="body" />
                </span>
            </p-data-grid-toolbar-ui>
            <div class="desk">
                <p-data-grid-table-container [style.height]="'var(--demo-grid-height, 540px)'">
                    <p-data-grid-table>
                        <p-data-grid-thead>
                            <p-data-grid-thead-row>
                                <p-data-grid-column-group-cell [colSpan]="1">Shipment</p-data-grid-column-group-cell>
                                <p-data-grid-column-group-cell [colSpan]="4">Promise</p-data-grid-column-group-cell>
                                <p-data-grid-column-group-cell [colSpan]="3">Route</p-data-grid-column-group-cell>
                                <p-data-grid-column-group-cell [colSpan]="2">Last scan</p-data-grid-column-group-cell>
                                <p-data-grid-column-group-cell [colSpan]="3">Load</p-data-grid-column-group-cell>
                                <p-data-grid-column-group-cell [colSpan]="1">Queue</p-data-grid-column-group-cell>
                            </p-data-grid-thead-row>
                            <p-data-grid-thead-row>
                                <p-data-grid-thead-cell field="id" dataType="number" [width]="140" frozen="start" [valueFormatter]="tracking">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Tracking</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="status" [width]="140">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Status</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="service" [width]="134">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Service</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="promised" dataType="date" [width]="150" [valueFormatter]="dateTime">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>SLA</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="late" dataType="number" [width]="112" aggregate="sum">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Late</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="origin" [width]="120">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Origin</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="hub" [width]="166">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Current hub</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="destination" [width]="158">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Destination</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="lastScan" dataType="date" [width]="120" [valueFormatter]="dateTime">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>At</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="scans" dataType="number" [width]="70" align="end"><p-data-grid-thead-title>Scans</p-data-grid-thead-title></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="weight" dataType="number" [width]="100" align="end" aggregate="sum" [valueFormatter]="kilograms">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Weight</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="pieces" dataType="number" [width]="74" align="end" aggregate="sum"><p-data-grid-thead-title>Pieces</p-data-grid-thead-title></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="customer" [width]="170">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Customer</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="actions" [width]="96" frozen="end" [sortable]="false" [exportable]="false" [resizable]="false"><p-data-grid-thead-title>Action</p-data-grid-thead-title></p-data-grid-thead-cell>
                            </p-data-grid-thead-row>
                        </p-data-grid-thead>
                        <p-data-grid-tbody>
                            <p-data-grid-row *pDataGridRowDef="let row of source">
                                @for (field of grid.renderedColumns(); track $index) {
                                    @switch (field) {
                                        @case ('status') {
                                            <p-data-grid-cell [field]="field">
                                                <span class="chip" [attr.data-status]="$any(row).status">{{ $any(row).status }}</span>
                                            </p-data-grid-cell>
                                        }
                                        @case ('promised') {
                                            <p-data-grid-cell [field]="field">
                                                <span class="sla" [attr.data-sla]="slaLevel($any(row).promised, $any(row).status, $any(row).late)">{{ slaText($any(row).promised, $any(row).status, $any(row).late) }}</span>
                                            </p-data-grid-cell>
                                        }
                                        @case ('late') {
                                            <p-data-grid-cell [field]="field">
                                                @if ($any(row).late) {
                                                    <span class="flag">Late</span>
                                                }
                                            </p-data-grid-cell>
                                        }
                                        @case ('actions') {
                                            <p-data-grid-cell [field]="field">
                                                @if ($any(row).status === 'Exception') {
                                                    <button
                                                        pButton
                                                        type="button"
                                                        severity="secondary"
                                                        [text]="true"
                                                        size="small"
                                                        class="act"
                                                        tabindex="-1"
                                                        title="Reattempt delivery"
                                                        [attr.aria-label]="'Reattempt delivery of ' + tracking($any(row).id)"
                                                        (click)="resolve($any(row).id, 'reattempt')"
                                                    >
                                                        <i class="pi pi-replay" aria-hidden="true"></i>
                                                    </button>
                                                    <button
                                                        pButton
                                                        type="button"
                                                        severity="secondary"
                                                        [text]="true"
                                                        size="small"
                                                        class="act"
                                                        tabindex="-1"
                                                        title="Return to sender"
                                                        [attr.aria-label]="'Return ' + tracking($any(row).id) + ' to sender'"
                                                        (click)="resolve($any(row).id, 'return')"
                                                    >
                                                        <i class="pi pi-arrow-u-turn-up-left" aria-hidden="true"></i>
                                                    </button>
                                                } @else {
                                                    <span class="none" title="No action needed"><i class="pi pi-minus" aria-hidden="true"></i><span class="sr-only">No action needed</span></span>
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
                            <ng-template pDataGridEmptyDef let-filtered="filtered">{{ filtered ? 'No shipments match the search and filters' : 'No shipments yet' }}</ng-template>
                        </p-data-grid-empty-tbody>
                        <p-data-grid-footer-row>Network</p-data-grid-footer-row>
                    </p-data-grid-table>
                </p-data-grid-table-container>
                <aside class="side" aria-label="Status and service filters">
                    <section>
                        <h3>Status</h3>
                        <p-data-grid-set-filter-ui field="status" display="row" [scrollHeight]="230" />
                    </section>
                    <section>
                        <h3>Service</h3>
                        <p-data-grid-set-filter-ui field="service" display="row" [scrollHeight]="170" />
                    </section>
                </aside>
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
            container-type: inline-size;
        }
        .network {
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
            min-inline-size: 13ch;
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
        .counts .late b {
            color: light-dark(#b45309, #fbbf24);
        }
        .counts .exception b {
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
        .sr-only {
            position: absolute;
            inline-size: 1px;
            block-size: 1px;
            overflow: hidden;
            clip-path: inset(50%);
            white-space: nowrap;
        }
        .desk {
            display: grid;
            grid-template-columns: minmax(0, 1fr) 220px;
            gap: 1rem;
            align-items: start;
        }
        @container (max-width: 1100px) {
            .desk {
                grid-template-columns: minmax(0, 1fr);
            }
            .side {
                grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
                gap: 1rem;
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
        .side section {
            display: grid;
            gap: 0.5rem;
            align-content: start;
        }
        .side h3 {
            margin: 0;
            font-size: 0.8125rem;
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
        .chip[data-status='In transit'],
        .chip[data-status='At hub'] {
            background: light-dark(#dbeafe, #1e3a8a);
            color: light-dark(#1e40af, #bfdbfe);
        }
        .chip[data-status='Out for delivery'] {
            background: light-dark(#ede9fe, #4c1d95);
            color: light-dark(#5b21b6, #ddd6fe);
        }
        .chip[data-status='Delivered'] {
            background: light-dark(#dcfce7, #14532d);
            color: light-dark(#166534, #bbf7d0);
        }
        .chip[data-status='Exception'] {
            background: light-dark(#fee2e2, #7f1d1d);
            color: light-dark(#991b1b, #fecaca);
        }
        .chip[data-status='Returning'] {
            background: light-dark(#fef3c7, #713f12);
            color: light-dark(#92400e, #fde68a);
        }
        .sla {
            font-size: 0.8125rem;
        }
        .sla[data-sla='met'] {
            color: var(--p-data-grid-muted-text-color);
        }
        .sla[data-sla='tight'] {
            font-weight: 600;
            color: light-dark(#92400e, #fde68a);
        }
        .sla[data-sla='late'] {
            font-weight: 600;
            color: light-dark(#b91c1c, #fca5a5);
        }
        .flag {
            font-size: 0.75rem;
            font-weight: 700;
            color: light-dark(#b91c1c, #fca5a5);
        }
        .act {
            color: var(--p-data-grid-text-color);
        }
        .act + .act {
            margin-inline-start: 0.125rem;
        }
        .none {
            display: inline-block;
            vertical-align: middle;
            color: var(--p-text-muted-color);
        }
        :host ::ng-deep .exception [data-part='cell'] {
            background: light-dark(#fef2f2, #2a1212);
        }
        :host ::ng-deep .exception [data-part='cell'][data-field='id'] {
            box-shadow: inset 3px 0 0 light-dark(#dc2626, #f87171);
        }
        :host ::ng-deep .late [data-part='cell'][data-field='id'] {
            box-shadow: inset 3px 0 0 light-dark(#d97706, #fbbf24);
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ParcelNetworkDemo {
    readonly plugins = [columnResizePlugin(), groupPlugin({ defaultExpandedDepth: 0 }), liveDataPlugin(), flashPlugin(), exportPlugin(), dataGridWorker(), rowProxyPlugin({ capacity: 512 })];
    readonly shipments = SHIPMENTS;
    readonly source = createShipments(SHIPMENTS);
    private readonly grid = viewChild.required<DataGridRoot>('grid');
    private readonly random = seededRandom(3);
    private timer: ReturnType<typeof setInterval> | null = null;
    private counted = 0;
    private since = 0;

    readonly running = signal(false);
    readonly rate = signal(0);
    readonly now = signal(START);
    readonly delivered = signal(0);
    readonly late = signal(0);
    readonly exceptions = signal(0);
    readonly filters = signal<DataGridFilterMeta>({});
    readonly queue = signal('All');
    readonly queues = ['All', 'Late', 'Exceptions'];
    readonly grouping = signal<readonly string[]>([]);
    readonly groupings = [
        { label: 'Nothing', value: '' },
        { label: 'Current hub', value: 'hub' },
        { label: 'Service', value: 'service' },
        { label: 'Hub, status', value: 'hub,status' }
    ];
    private readonly clockFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' });
    private readonly dateFormat = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
    readonly clockText = computed(() => this.clockFormat.format(this.now()));
    readonly tracking = (value: unknown) => (value == null ? '' : \`PN\${String(value).padStart(9, '0')}\`);
    readonly dateTime = (value: unknown) => (value == null ? '' : this.dateFormat.format(value instanceof Date ? value : new Date(Number(value))));
    readonly kilograms = (value: unknown) => (value == null ? '' : \`\${Number(value).toLocaleString('en', { maximumFractionDigits: 1 })} kg\`);
    readonly rowClass = (data: unknown) => {
        const row = data as { status: string; late: number };

        return row.status === 'Exception' ? 'exception' : row.late ? 'late' : undefined;
    };

    constructor() {
        this.count();
        inject(DestroyRef).onDestroy(() => this.stop());
    }

    setGrouping(value: string): void {
        this.grouping.set(value ? value.split(',') : []);
    }

    setQueue(value: string): void {
        const { late: _late, status: _status, ...rest } = this.filters();

        this.queue.set(value);
        this.filters.set(value === 'Late' ? { ...rest, late: { value: 1, matchMode: 'equals' } } : value === 'Exceptions' ? { ...rest, status: { value: ['Exception'], matchMode: 'in' } } : rest);
    }

    slaLevel(promised: Date, status: string, late: number): string {
        if (status === 'Delivered') return late ? 'late' : 'met';

        const left = promised.getTime() - this.now();

        return left < 0 ? 'late' : left < 2 * HOUR ? 'tight' : 'open';
    }

    slaText(promised: Date, status: string, late: number): string {
        if (status === 'Delivered') return late ? 'Delivered late' : 'Met';

        const left = promised.getTime() - this.now();
        const minutes = Math.round(Math.abs(left) / 60_000);
        const span = minutes >= 1440 ? \`\${Math.floor(minutes / 1440)} d \${Math.floor((minutes % 1440) / 60)} h\` : \`\${Math.floor(minutes / 60)} h \${String(minutes % 60).padStart(2, '0')} m\`;

        return left < 0 ? \`Late \${span}\` : \`\${span} left\`;
    }

    resolve(id: number, action: 'reattempt' | 'return'): void {
        const row = id - 1;
        const changes: DataGridCellChange[] =
            action === 'reattempt'
                ? [
                      { key: id, field: 'status', oldValue: 'Exception', value: 'Out for delivery' },
                      { key: id, field: 'hub', oldValue: null, value: HUBS[codesOf(this.source, 'destination')[row]] },
                      { key: id, field: 'lastScan', oldValue: null, value: new Date(this.now()) }
                  ]
                : [
                      { key: id, field: 'status', oldValue: 'Exception', value: 'Returning' },
                      { key: id, field: 'lastScan', oldValue: null, value: new Date(this.now()) }
                  ];

        applyColumnChanges(this.source, changes, (key) => this.grid().engine.rowOfKey(key));
        this.exceptions.update((count) => count - 1);
    }

    toggle(): void {
        if (this.running()) this.stop();
        else this.start();
    }

    private count(): void {
        const status = codesOf(this.source, 'status');
        const late = codesOf(this.source, 'late');
        let delivered = 0;
        let lateCount = 0;
        let exceptions = 0;

        for (let i = 0; i < SHIPMENTS; i++) {
            if (status[i] === DELIVERED) delivered++;

            if (status[i] === EXCEPTION) exceptions++;

            lateCount += late[i];
        }

        this.delivered.set(delivered);
        this.late.set(lateCount);
        this.exceptions.set(exceptions);
    }

    private start(): void {
        this.running.set(true);
        this.since = performance.now();
        this.counted = 0;
        this.timer = setInterval(() => {
            const now = this.now() + MINUTES_PER_TICK * 60_000;
            const status = codesOf(this.source, 'status').slice();
            const hub = codesOf(this.source, 'hub').slice();
            const scans = codesOf(this.source, 'scans').slice();
            const late = codesOf(this.source, 'late').slice();
            const lastScan = valuesOf(this.source, 'lastScan').slice();
            const destination = codesOf(this.source, 'destination');
            const promised = valuesOf(this.source, 'promised');
            let delivered = this.delivered();
            let exceptions = this.exceptions();
            let lateCount = this.late();

            for (let k = 0; k < SCANS_PER_TICK; k++) {
                const i = Math.floor(this.random() * SHIPMENTS);
                const state = status[i];

                if (state === DELIVERED || state === EXCEPTION || state === RETURNING) continue;

                if (state === PICKED_UP) {
                    status[i] = IN_TRANSIT;
                } else if (state === IN_TRANSIT) {
                    status[i] = AT_HUB;
                    hub[i] = this.random() < 0.5 ? destination[i] : Math.floor(this.random() * HUBS.length);
                } else if (state === AT_HUB) {
                    status[i] = hub[i] === destination[i] ? OUT_FOR_DELIVERY : IN_TRANSIT;
                } else if (this.random() < 0.06) {
                    status[i] = EXCEPTION;
                    exceptions++;
                } else {
                    status[i] = DELIVERED;
                    delivered++;
                }

                lastScan[i] = now;
                scans[i] = Math.min(255, scans[i] + 1);
            }

            for (let i = 0; i < SHIPMENTS; i++) {
                if (late[i] === 0 && status[i] !== DELIVERED && promised[i] < now) {
                    late[i] = 1;
                    lateCount++;
                }
            }

            this.source.update('status', { type: 'string', codes: status, dictionary: STATUSES });
            this.source.update('hub', { type: 'string', codes: hub, dictionary: HUBS });
            this.source.update('scans', { type: 'number', values: scans });
            this.source.update('late', { type: 'number', values: late });
            this.source.update('lastScan', { type: 'date', values: lastScan });
            this.now.set(now);
            this.delivered.set(delivered);
            this.exceptions.set(exceptions);
            this.late.set(lateCount);
            this.counted += SCANS_PER_TICK;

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
