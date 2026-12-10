import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgExamplesBankPaymentsDeskDemo } from '../../demos/examples-bank-payments-desk-demo';

@Component({
    selector: 'dg-examples-payments-desk-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgExamplesBankPaymentsDeskDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-payments-desk-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="payments-desk-try-it">Try it</h3>
            <ol>
                <li>Watch the arrivals land at the top; changed cells flash.</li>
                <li>Press Pause, then approve or reject a pending payment from its row.</li>
                <li>Group by channel to read the subtotals in dollars.</li>
                <li>Type a note into a row; Enter commits it and it survives the next arrival.</li>
            </ol>
            <h3 id="payments-desk-how-it-is-built">How it is built</h3>
            <ul>
                <li>Live data and transactions for arrivals and decisions.</li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="set-filter" class="doc-link">Set filter</a> for the status and channel lists.</li>
                <li><a [routerLink]="'/datagrid/grouping'" fragment="overview" class="doc-link">Grouping</a> for the subtotals.</li>
                <li><a [routerLink]="'/datagrid/export'" fragment="overview" class="doc-link">Export</a> for the sheet.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExamplesPaymentsDeskDoc {
    readonly demo0: Code = {
        typescript: `import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { columnReorderPlugin, columnResizePlugin, type DataGridCellEditEvent, DataGridParts, DataGridRoot, DataGridRowToggleIconsUI, type DataGridSelection, DataGridSortIconsUI, DataGridUIModule, dataGridWorker, editingPlugin, EMPTY_SELECTION, exportPlugin, flashPlugin, groupPlugin, historyPlugin, liveDataPlugin } from '@openng/optimus-ui/datagrid';
import { ChartAccessibility, ChartLine, ChartSvg, ChartTooltip, ChartTooltipDef, ChartYAxis } from '@openng/optimus-ui/charts';
import { byIndex, byValue, SeriesLabelPipe, SeriesPipe } from '../data/series';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Tag } from '@openng/optimus-ui/tag';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { BANKS, COMPANIES, COUNTRIES, personName, pick } from '../data/people';
import { seededRandom } from '../data/random';

type Channel = 'Wire' | 'ACH' | 'Card' | 'Instant';
type Status = 'Pending' | 'Review' | 'Cleared' | 'Rejected';
type Currency = 'USD' | 'EUR' | 'GBP';

interface Payment {
    id: number;
    reference: string;
    at: Date;
    payer: string;
    payee: string;
    bank: string;
    country: string;
    channel: Channel;
    amount: number;
    currency: Currency;
    usd: number;
    status: Status;
    risk: number;
    riskTrend: Int8Array;
    notes: string;
}

const PAYMENTS = 200_000;
const TICK_MS = 100;
const ARRIVALS = 12;
const CHANGES = 40;
const CHANNELS: readonly Channel[] = ['Wire', 'ACH', 'Card', 'Instant'];
const CURRENCIES: readonly Currency[] = ['USD', 'EUR', 'GBP'];
const RATES: Record<Currency, number> = { USD: 1, EUR: 1.08, GBP: 1.27 };
const ARRIVALS_CAP = 20_000;
const START = new Date(2026, 9, 31, 6, 0, 0).getTime();

function referenceOf(id: number): string {
    return \`PAY-\${String(id).padStart(7, '0')}\`;
}

function payment(id: number, at: number, random: () => number): Payment {
    const payer = random() < 0.6 ? personName(random) : pick(random, COMPANIES);
    const risk = Math.round(random() < 0.08 ? 70 + random() * 30 : random() * 60);
    const trend = new Int8Array(12);

    for (let k = 0; k < 12; k++) trend[k] = Math.max(0, Math.min(100, Math.round(risk + (random() - 0.5) * 30)));

    const channel = pick(random, CHANNELS);
    const amount = Math.round((channel === 'Card' ? 5 + random() * 900 : channel === 'Instant' ? 10 + random() * 4_000 : 100 + random() * 250_000) * 100) / 100;
    const currency = pick(random, CURRENCIES);

    return {
        id,
        reference: referenceOf(id),
        at: new Date(at),
        payer,
        payee: random() < 0.5 ? pick(random, COMPANIES) : personName(random),
        bank: pick(random, BANKS),
        country: pick(random, COUNTRIES),
        channel,
        amount,
        currency,
        usd: Math.round(amount * RATES[currency] * 100) / 100,
        status: risk >= 70 ? 'Review' : random() < 0.15 ? 'Pending' : random() < 0.97 ? 'Cleared' : 'Rejected',
        risk,
        riskTrend: trend,
        notes: ''
    };
}

function createPayments(count: number): Payment[] {
    const random = seededRandom(23);
    const rows = new Array<Payment>(count);

    for (let i = 0; i < count; i++) rows[i] = payment(i + 1, START - (count - i) * 300, random);

    return rows;
}

@Component({
    selector: 'data-grid-payments-desk-demo',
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
        DataGridParts,
        DataGridUIModule,
        ButtonDirective,
        Tag,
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
            ariaLabel="Payments operations desk"
            [prepareKeys]="true"
            liveSort="deferred"
            [liveSortInterval]="2000"
            [sort]="[{ field: 'at', order: -1 }]"
            selectionMode="multiple"
            selectionUnit="range"
            [(selection)]="selection"
            [groupRowsBy]="grouped() ? ['channel'] : []"
            [stickyGroupRows]="true"
            editMode="cell"
            [rowClassName]="rowClass"
            [resizableColumns]="true"
            [reorderableColumns]="true"
            density="compact"
            (cellEdit)="onCellEdit($event)"
        >
            <p-data-grid-toolbar-ui fileName="payments">
                <button pButton type="button" size="small" class="feed" [severity]="running() ? 'secondary' : 'contrast'" [outlined]="running()" [attr.data-running]="running()" (click)="toggle()">
                    @if (running()) {
                        <i class="pi pi-pause" aria-hidden="true"></i>
                    } @else {
                        <i class="pi pi-play" aria-hidden="true"></i>
                    }
                    {{ running() ? 'Pause arrivals' : 'Start arrivals' }}
                </button>
                <label class="switch" for="payments-grouped"><p-toggleswitch inputId="payments-grouped" [ngModel]="grouped()" (ngModelChange)="grouped.set($event)" /> Group by channel</label>
                <span class="rate" role="status">
                    <b>{{ arrived() }}</b> arrived, <b>{{ decided() }}</b> decided</span
                >
            </p-data-grid-toolbar-ui>
            <div class="desk">
                <p-data-grid-table-container class="feed-grid">
                    <p-data-grid-new-rows />
                    <p-data-grid-table>
                        <p-data-grid-thead>
                            <p-data-grid-thead-row>
                                <p-data-grid-thead-cell field="reference" [width]="160" frozen="start">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Reference</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="at" dataType="date" [width]="144" [valueFormatter]="time">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Received</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="status" [width]="132">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Status</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="risk" dataType="number" [width]="120" aggregate="avg" [valueFormatter]="whole">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Risk</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="riskTrend" [width]="108" [sortable]="false" [exportable]="false"><p-data-grid-thead-title>Payer trend</p-data-grid-thead-title></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="amount" dataType="number" [width]="148" [valueFormatter]="money" align="end">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Amount</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="currency" [width]="64"><p-data-grid-thead-title>Ccy</p-data-grid-thead-title></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="usd" dataType="number" [width]="160" aggregate="sum" [valueFormatter]="money" align="end">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>In USD</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="channel" [width]="136">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Channel</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="payer" [width]="170">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Payer</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="payee" [width]="170">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Payee</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="bank" [width]="150">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Bank</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="country" [width]="140">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Country</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="notes" [width]="200" [editable]="true"><p-data-grid-thead-title>Reviewer notes</p-data-grid-thead-title></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="actions" [width]="96" frozen="end" [sortable]="false" [exportable]="false" [resizable]="false" [reorderable]="false">
                                    <p-data-grid-thead-title>Decision</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            </p-data-grid-thead-row>
                        </p-data-grid-thead>
                        <p-data-grid-tbody>
                            <p-data-grid-row *pDataGridRowDef="let row of rows">
                                @for (field of grid.renderedColumns(); track $index) {
                                    @switch (field) {
                                        @case ('status') {
                                            <p-data-grid-cell [field]="field">
                                                <p-tag [value]="row.status" [severity]="statusTone[row.status]" />
                                            </p-data-grid-cell>
                                        }
                                        @case ('risk') {
                                            <p-data-grid-cell [field]="field">
                                                <span class="risk" [attr.data-level]="row.risk >= 70 ? 'high' : row.risk >= 40 ? 'mid' : 'low'">
                                                    <b>{{ row.risk }}</b>
                                                    <span class="track" aria-hidden="true"><i [style.width.%]="row.risk"></i></span>
                                                </span>
                                            </p-data-grid-cell>
                                        }
                                        @case ('riskTrend') {
                                            <p-data-grid-cell [field]="field">
                                                <p-chart-svg class="spark" role="img" [attr.aria-label]="row.riskTrend | seriesLabel: 'Payer risk, last twelve payments'" [height]="28" [animation]="false">
                                                    <p-chart-accessibility [enabled]="false" />
                                                    <p-chart-y-axis [visible]="false" [min]="0" [max]="100" />
                                                    <p-chart-line [data]="row.riskTrend | series" [categoryXField]="byIndex" [valueYField]="byValue" [lineStrokeWidth]="1.5" />
                                                    <p-chart-tooltip [offsetY]="-6">
                                                        <ng-template pChartTooltipDef let-ctx>
                                                            <span class="reading">Risk {{ ctx.value | number: '1.0-0' }}</span>
                                                        </ng-template>
                                                    </p-chart-tooltip>
                                                </p-chart-svg>
                                            </p-data-grid-cell>
                                        }
                                        @case ('notes') {
                                            <p-data-grid-cell [field]="field"><p-data-grid-cell-editor field="notes" /></p-data-grid-cell>
                                        }
                                        @case ('actions') {
                                            <p-data-grid-cell [field]="field">
                                                @if (row.status === 'Pending' || row.status === 'Review') {
                                                    <button
                                                        pButton
                                                        type="button"
                                                        severity="success"
                                                        [text]="true"
                                                        size="small"
                                                        class="decide approve"
                                                        tabindex="-1"
                                                        [attr.aria-label]="'Approve ' + row.reference"
                                                        title="Approve"
                                                        (click)="decide(row, 'Cleared')"
                                                    >
                                                        <i class="pi pi-check" aria-hidden="true"></i>
                                                    </button>
                                                    <button
                                                        pButton
                                                        type="button"
                                                        severity="danger"
                                                        [text]="true"
                                                        size="small"
                                                        class="decide reject"
                                                        tabindex="-1"
                                                        [attr.aria-label]="'Reject ' + row.reference"
                                                        title="Reject"
                                                        (click)="decide(row, 'Rejected')"
                                                    >
                                                        <i class="pi pi-times" aria-hidden="true"></i>
                                                    </button>
                                                } @else {
                                                    <span class="done">{{ row.status === 'Cleared' ? 'Approved' : 'Rejected' }}</span>
                                                }
                                            </p-data-grid-cell>
                                        }
                                        @default {
                                            <p-data-grid-cell [field]="field" />
                                        }
                                    }
                                }
                            </p-data-grid-row>
                            <ng-template pDataGridGroupRowDef let-valueText="valueText" let-count="count">
                                <p-data-grid-group-row>
                                    <span class="group">
                                        <p-data-grid-row-toggle><p-data-grid-row-toggle-icons-ui /></p-data-grid-row-toggle>
                                        <span class="group-value">{{ valueText }}</span>
                                        <span class="group-count">{{ count | number }}</span>
                                    </span>
                                </p-data-grid-group-row>
                            </ng-template>
                        </p-data-grid-tbody>
                        <p-data-grid-empty-tbody #empty="pDataGridEmptyTbody">
                            <p-data-grid-empty-cell>{{ empty.filtered() ? 'No payments match the search and filters' : 'No payments yet' }}</p-data-grid-empty-cell>
                        </p-data-grid-empty-tbody>
                        <p-data-grid-footer-row>All payments</p-data-grid-footer-row>
                    </p-data-grid-table>
                </p-data-grid-table-container>
                <aside class="side" aria-label="Status and channel filters">
                    <section>
                        <h3>Status</h3>
                        <p-data-grid-set-filter-ui field="status" display="row" [scrollHeight]="160" />
                    </section>
                    <section>
                        <h3>Channel</h3>
                        <p-data-grid-set-filter-ui field="channel" display="row" [scrollHeight]="160" />
                    </section>
                </aside>
            </div>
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
            display: block;
            container-type: inline-size;
        }
        .desk {
            display: grid;
            grid-template-columns: minmax(0, 1fr) 17rem;
            gap: 0;
            align-items: start;
        }
        .feed-grid {
            align-self: stretch;
            min-height: 520px;
            contain: size;
            border-inline-end: 1px solid var(--p-data-grid-border-color);
        }
        @container (max-width: 1100px) {
            .desk {
                grid-template-columns: minmax(0, 1fr);
            }
            .feed-grid {
                border-inline-end: 0;
                border-block-end: 1px solid var(--p-data-grid-border-color);
            }
            .side {
                grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
            }
        }
        .side {
            display: grid;
            margin: 0.75rem;
            gap: 0.75rem;
        }
        .side section {
            display: grid;
            gap: 0.5rem;
            align-content: start;
            padding: 0.75rem;
            border: 1px solid var(--p-data-grid-border-color);
            border-radius: var(--p-data-grid-border-radius, 6px);
        }
        .side h3 {
            margin: 0;
            font-size: 0.8125rem;
            font-weight: 500;
            color: var(--p-data-grid-text-color);
        }
        :host ::ng-deep :is(.p-data-grid-toolbar, .side) {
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
        .switch {
            display: inline-flex;
            align-items: center;
            gap: 0.5rem;
            font-size: 0.875rem;
        }
        .rate {
            flex: 1 1 12rem;
            min-inline-size: 0;
            font-size: 0.875rem;
            color: var(--p-data-grid-muted-text-color);
            text-align: end;
        }
        .rate b {
            font-variant-numeric: tabular-nums;
            font-weight: 500;
            color: var(--p-data-grid-text-color);
        }
        .risk {
            display: inline-flex;
            align-items: center;
            gap: 0.5rem;
            width: 100%;
            vertical-align: middle;
        }
        .risk b {
            min-inline-size: 2ch;
            font-weight: 400;
            text-align: end;
            font-variant-numeric: tabular-nums;
        }
        .risk .track {
            position: relative;
            flex: 1;
            height: 0.375rem;
            border-radius: 999px;
            background: light-dark(var(--p-surface-200), var(--p-surface-700));
            overflow: hidden;
        }
        .risk i {
            position: absolute;
            inset: 0 auto 0 0;
            border-radius: inherit;
            background: light-dark(var(--p-surface-400), var(--p-surface-500));
        }
        .risk[data-level='mid'] i {
            background: var(--p-amber-500);
        }
        .risk[data-level='high'] i {
            background: var(--p-red-500);
        }
        .risk[data-level='high'] b {
            color: light-dark(var(--p-red-700), var(--p-red-400));
        }
        .decide + .decide {
            margin-inline-start: 0.125rem;
        }
        .decide.approve {
            color: light-dark(var(--p-green-700), var(--p-green-400));
        }
        .decide.reject {
            color: light-dark(var(--p-red-700), var(--p-red-400));
        }
        :host ::ng-deep .pending .decide {
            opacity: 0;
            transition: opacity 120ms;
        }
        :host ::ng-deep .pending:hover .decide,
        :host ::ng-deep .pending:focus-within .decide,
        :host ::ng-deep .pending .decide:focus-visible {
            opacity: 1;
        }
        button[aria-disabled='true'] {
            opacity: 0.5;
            cursor: default;
        }
        @media (hover: none) {
            :host ::ng-deep .pending .decide {
                opacity: 1;
            }
        }
        .done {
            color: var(--p-data-grid-muted-text-color);
            font-size: 0.75rem;
        }
        .group {
            display: inline-flex;
            align-items: center;
            gap: 0.5rem;
            min-inline-size: 0;
        }
        .group-value {
            font-weight: 500;
        }
        .group-count {
            font-size: 0.8125rem;
            font-weight: 400;
            font-variant-numeric: tabular-nums;
            color: var(--p-text-muted-color);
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
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PaymentsDeskDemo {
    readonly plugins = [dataGridWorker(), columnResizePlugin(), editingPlugin(), columnReorderPlugin(), groupPlugin({ defaultExpandedDepth: 1 }), liveDataPlugin({ pauseButton: true }), flashPlugin(), historyPlugin(), exportPlugin()];
    readonly byIndex = byIndex;
    readonly byValue = byValue;

    private readonly grid = viewChild.required<DataGridRoot>('grid');
    private readonly random = seededRandom(99);
    private readonly current = new Map<number, Payment>();
    private timer: ReturnType<typeof setInterval> | null = null;
    private paused = false;
    private nextId = PAYMENTS + 1;
    private clock = START;

    readonly rows: Payment[] = createPayments(PAYMENTS);
    readonly statusTone: Record<Status, 'secondary' | 'warn' | 'success' | 'danger'> = { Pending: 'secondary', Review: 'warn', Cleared: 'success', Rejected: 'danger' };
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly running = signal(false);
    readonly grouped = signal(false);
    readonly arrived = signal(0);
    readonly decided = signal(0);

    private readonly dollars = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    private readonly clockFormat = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    readonly whole = (value: unknown) => (value == null ? '' : Number(value).toFixed(0));
    readonly money = (value: unknown) => (value == null ? '' : this.dollars.format(Number(value)));
    readonly time = (value: unknown) => (value instanceof Date ? this.clockFormat.format(value) : '');
    readonly rowClass = (data: unknown) => {
        const payment = data as Payment;

        return payment.risk >= 70 ? 'high-risk' : payment.status === 'Pending' ? 'pending' : undefined;
    };

    constructor() {
        for (const row of this.rows) this.current.set(row.id, row);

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

    decide(item: Payment, status: Status): void {
        const next = { ...this.current.get(item.id)!, status };

        this.current.set(next.id, next);
        this.grid().applyTransaction({ update: [next] });
        this.decided.update((count) => count + 1);
        void this.grid().focusCell(next.id, 'actions');
    }

    onCellEdit(event: DataGridCellEditEvent): void {
        const update: Payment[] = [];

        for (const change of event.changes) {
            const row = this.current.get(change.key as number);

            if (!row) continue;

            const next = { ...row, [change.field]: change.value };

            this.current.set(next.id, next);
            update.push(next);
        }

        this.grid().applyTransaction({ update });
    }

    private start(): void {
        if (this.timer !== null) return;

        this.running.set(true);
        this.timer = setInterval(() => {
            const add: Payment[] = [];
            const update: Payment[] = [];

            for (let k = 0; k < ARRIVALS; k++) {
                this.clock += 7;

                const row = payment(this.nextId++, this.clock, this.random);

                this.current.set(row.id, row);
                add.push(row);
            }

            for (let k = 0; k < CHANGES; k++) {
                const id = 1 + Math.floor(this.random() * (this.nextId - 1));
                const row = this.current.get(id);

                if (!row || row.status === 'Rejected') continue;

                const risk = Math.max(0, Math.min(100, row.risk + Math.round((this.random() - 0.5) * 20)));
                const trend = new Int8Array(12);

                trend.set(row.riskTrend.subarray(1));
                trend[11] = risk;

                const status: Status = row.status === 'Pending' && this.random() < 0.5 ? (risk >= 70 ? 'Review' : 'Cleared') : row.status;
                const next = { ...row, risk, riskTrend: trend, status };

                this.current.set(id, next);
                update.push(next);
            }

            this.grid()
                .applyTransactionAsync({ add, update })
                .catch(() => undefined);
            this.arrived.update((count) => count + add.length);

            if (this.arrived() >= ARRIVALS_CAP) this.stop();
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
