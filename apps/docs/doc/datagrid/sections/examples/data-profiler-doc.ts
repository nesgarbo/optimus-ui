import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgExamplesProfilerDataProfilerDemo } from '../../demos/examples-profiler-data-profiler-demo';

@Component({
    selector: 'dg-examples-data-profiler-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgExamplesProfilerDataProfilerDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-data-profiler-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="data-profiler-try-it">Try it</h3>
            <ol>
                <li>Press the tall bars at the right of Latency; the 3-D Secure card shows that nearly all slow payments are 3-D Secure.</li>
                <li>Press the same range again to clear it.</li>
                <li>Press Declined in Status and watch Risk score lean to the right.</li>
                <li>Press Load 10,000,000 rows to run the same filters over ten million rows.</li>
            </ol>
            <h3 id="data-profiler-how-it-is-built">How it is built</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="overview" class="doc-link">Filtering</a> for the filter each bar writes.</li>
                <li>Large data for the rows.</li>
                <li>Worker for filtering away from the page.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExamplesDataProfilerDoc {
    readonly demo0: Code = {
        typescript: `import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, afterNextRender, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { type ColumnarSource, createColumnarSource, type DataGridColumnDef, type DataGridFilterMeta, DataGridParts, DataGridRoot, DataGridSortIconsUI, dataGridWorker } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { ProgressBar } from '@openng/optimus-ui/progressbar';

const FIRST = 1_000_000;
const FULL = 10_000_000;
const DAY_MS = 86_400_000;
const YEAR_START = Date.UTC(2026, 0, 1);
const SLICE = 400_000;
const BUDGET_MS = 12;
const WHOLE = new Intl.NumberFormat('en-US');
const MONEY = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const SCORE = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const ROUGH = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const SHARE = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 1 });
const DATE = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

function generate() {
    const scope = self as unknown as { onmessage: ((event: { data: { rows: number } }) => void) | null; postMessage(message: unknown, transfer?: ArrayBuffer[]): void };

    scope.onmessage = ({ data: { rows } }) => {
        const unit = (i: number, salt: number) => {
            let h = Math.imul(i ^ Math.imul(salt, 0x9e3779b1), 0x2c1b3c6d);

            h ^= h >>> 12;
            h = Math.imul(h, 0x297a2d39);
            h ^= h >>> 15;

            return (h >>> 0) / 4294967296;
        };

        const bell = (i: number, salt: number) => unit(i, salt) + unit(i, salt + 1) + unit(i, salt + 2) + unit(i, salt + 3) - 2;
        const id = new Int32Array(rows);
        const day = new Float64Array(rows);
        const merchant = new Uint8Array(rows);
        const country = new Uint8Array(rows);
        const amount = new Float32Array(rows);
        const status = new Uint8Array(rows);
        const latency = new Uint16Array(rows);
        const risk = new Float32Array(rows);
        const riskNulls = new Uint32Array(Math.ceil(rows / 32));
        const secure = new Uint8Array(rows);
        const start = Date.UTC(2026, 0, 1);

        for (let i = 0; i < rows; i++) {
            const dayOfYear = Math.min(364, Math.floor(365 * Math.sqrt(unit(i, 1))));
            const kind = Math.min(11, Math.floor(12 * Math.pow(unit(i, 2), 1.7)));
            const place = Math.min(15, Math.floor(16 * Math.pow(unit(i, 3), 2.1)));
            const strong = unit(i, 4) < (place < 9 && place % 2 === 0 ? 0.62 : 0.18) ? 1 : 0;
            const score = Math.round(Math.pow(unit(i, 5), 3) * 1000) / 1000;
            const paid = Math.exp(3.3 + (kind % 4) * 0.42 + bell(i, 10) * 1.15);
            const wait = strong ? 690 + bell(i, 20) * 260 : 170 + bell(i, 30) * 110;
            const outcome = unit(i, 6);
            const refused = 0.05 + score * 0.3;

            id[i] = i + 1;
            day[i] = start + dayOfYear * 86400000;
            merchant[i] = kind;
            country[i] = place;
            secure[i] = strong;
            amount[i] = Math.min(9999.99, Math.max(0.5, Math.round(paid * 100) / 100));
            latency[i] = Math.min(1199, Math.max(20, Math.round(wait)));
            risk[i] = score;
            status[i] = outcome < refused ? 1 : outcome < refused + 0.024 ? 2 : outcome < refused + 0.03 ? 3 : 0;

            if (dayOfYear < 46 && unit(i, 7) < 0.85) riskNulls[i >>> 5] |= 1 << (i & 31);

            if ((i & 0x3ffff) === 0) scope.postMessage({ progress: i / rows });
        }

        scope.postMessage({ id, day, merchant, country, amount, status, latency, risk, riskNulls, secure }, [
            id.buffer,
            day.buffer,
            merchant.buffer,
            country.buffer,
            amount.buffer,
            status.buffer,
            latency.buffer,
            risk.buffer,
            riskNulls.buffer,
            secure.buffer
        ]);
    };
}

interface Generated {
    id: Int32Array;
    day: Float64Array;
    merchant: Uint8Array;
    country: Uint8Array;
    amount: Float32Array;
    status: Uint8Array;
    latency: Uint16Array;
    risk: Float32Array;
    riskNulls: Uint32Array;
    secure: Uint8Array;
}

type Field = 'day' | 'merchant' | 'country' | 'amount' | 'status' | 'latency' | 'risk' | 'secure';

interface Profiled {
    readonly field: Field;
    readonly title: string;
    readonly kind: 'category' | 'number' | 'date';
    readonly labels: readonly string[];
    readonly values?: readonly unknown[];
    readonly low?: number;
    readonly width?: number;
    readonly ratio?: number;
    readonly step?: number;
    readonly text?: (value: number) => string;
}

interface Tally {
    readonly bins: Uint32Array;
    count: number;
    empty: number;
    sum: number;
    min: number;
    max: number;
}

const MERCHANTS = ['Groceries', 'Restaurants', 'Fuel', 'Online retail', 'Travel', 'Pharmacy', 'Streaming', 'Electronics', 'Clothing', 'Hotels', 'Furniture', 'Jewellery'];
const COUNTRIES = ['Germany', 'United States', 'France', 'United Kingdom', 'Spain', 'Brazil', 'Italy', 'Japan', 'Netherlands', 'Canada', 'Poland', 'Australia', 'Sweden', 'Mexico', 'Turkey', 'India'];
const STATUSES = ['Approved', 'Declined', 'Refunded', 'Chargeback'];
const AMOUNT_BINS = 30;
const AMOUNT_RATIO = Math.pow(10000 / 0.5, 1 / AMOUNT_BINS);
const WEEKS = 53;

function ranges(count: number, edge: (index: number) => number, step: number, text: (value: number) => string): string[] {
    return Array.from({ length: count }, (_, index) => \`\${text(edge(index))} to \${text(edge(index + 1) - step)}\`);
}

const PROFILED: readonly Profiled[] = [
    {
        field: 'day',
        title: 'Day',
        kind: 'date',
        low: YEAR_START,
        width: 7 * DAY_MS,
        step: DAY_MS,
        text: (value) => DATE.format(value),
        labels: ranges(
            WEEKS,
            (index) => YEAR_START + Math.min(index * 7, 365) * DAY_MS,
            DAY_MS,
            (value) => DATE.format(value)
        )
    },
    { field: 'merchant', title: 'Merchant', kind: 'category', labels: MERCHANTS, values: MERCHANTS },
    { field: 'country', title: 'Country', kind: 'category', labels: COUNTRIES, values: COUNTRIES },
    {
        field: 'amount',
        title: 'Amount',
        kind: 'number',
        low: 0.5,
        ratio: AMOUNT_RATIO,
        step: 0.01,
        text: (value) => MONEY.format(value),
        labels: ranges(
            AMOUNT_BINS,
            (index) => Math.round(0.5 * Math.pow(AMOUNT_RATIO, index) * 100) / 100,
            0.01,
            (value) => MONEY.format(value)
        )
    },
    { field: 'status', title: 'Status', kind: 'category', labels: STATUSES, values: STATUSES },
    {
        field: 'latency',
        title: 'Latency, ms',
        kind: 'number',
        low: 0,
        width: 40,
        step: 1,
        text: (value) => WHOLE.format(value),
        labels: ranges(
            30,
            (index) => index * 40,
            1,
            (value) => WHOLE.format(value)
        )
    },
    {
        field: 'risk',
        title: 'Risk score',
        kind: 'number',
        low: 0,
        width: 0.04,
        step: 0.001,
        text: (value) => SCORE.format(value),
        labels: ranges(
            26,
            (index) => Math.round(index * 40) / 1000,
            0.001,
            (value) => value.toFixed(3)
        )
    },
    { field: 'secure', title: '3-D Secure', kind: 'category', labels: ['No', 'Yes'], values: [false, true] }
];

function edgeOf(column: Profiled, index: number): number {
    if (column.field === 'day') return YEAR_START + Math.min(index * 7, 365) * DAY_MS;

    if (column.ratio) return Math.round(column.low! * Math.pow(column.ratio, index) * 100) / 100;

    return Math.round((column.low! + index * column.width!) * 1000) / 1000;
}

function emptyTally(column: Profiled): Tally {
    return { bins: new Uint32Array(column.labels.length), count: 0, empty: 0, sum: 0, min: Infinity, max: -Infinity };
}

function tally(column: Profiled, data: Generated, order: Uint32Array | null, from: number, to: number, into: Tally): void {
    const bins = into.bins;

    if (column.kind === 'category') {
        const codes = data[column.field] as Uint8Array;

        if (order) for (let i = from; i < to; i++) bins[codes[order[i]]]++;
        else for (let i = from; i < to; i++) bins[codes[i]]++;

        into.count += to - from;

        return;
    }

    const values = data[column.field] as Float32Array | Float64Array | Uint16Array;
    const nulls = column.field === 'risk' ? data.riskNulls : null;
    const low = column.low!;
    const last = bins.length - 1;
    const scale = column.ratio ? 1 / Math.log(column.ratio) : 1 / column.width!;
    const curved = column.ratio !== undefined;
    let { count, empty, sum, min, max } = into;

    for (let i = from; i < to; i++) {
        const row = order ? order[i] : i;

        if (nulls && nulls[row >>> 5] & (1 << (row & 31))) {
            empty++;
            continue;
        }

        const value = values[row];
        const bin = curved ? Math.floor(Math.log(value / low) * scale + 1e-9) : Math.floor((value - low) * scale + 1e-9);

        bins[bin > last ? last : bin < 0 ? 0 : bin]++;
        count++;
        sum += value;

        if (value < min) min = value;

        if (value > max) max = value;
    }

    into.count = count;
    into.empty = empty;
    into.sum = sum;
    into.min = min;
    into.max = max;
}

function toSource(data: Generated): ColumnarSource {
    return createColumnarSource(
        data.id.length,
        {
            id: { type: 'number', values: data.id },
            day: { type: 'date', values: data.day },
            merchant: { type: 'string', codes: data.merchant, dictionary: MERCHANTS },
            country: { type: 'string', codes: data.country, dictionary: COUNTRIES },
            amount: { type: 'number', values: data.amount },
            status: { type: 'string', codes: data.status, dictionary: STATUSES },
            latency: { type: 'number', values: data.latency },
            risk: { type: 'number', values: data.risk, nulls: data.riskNulls },
            secure: { type: 'boolean', values: data.secure }
        },
        { validateCodes: false }
    );
}

function bytesOf(data: Generated): number {
    return Object.values(data).reduce((sum, values: ArrayBufferView) => sum + values.byteLength, 0);
}

@Component({
    selector: 'data-grid-data-profiler-demo',
    imports: [DataGridParts, DataGridSortIconsUI, ButtonDirective, ProgressBar, DecimalPipe],
    standalone: true,
    template: \`
        <div class="summary">
            <p class="headline" role="status">
                @if (source()) {
                    <strong>{{ shown() | number }}</strong> of {{ total() | number }} card payments
                } @else {
                    Making {{ pending() | number }} payments in a worker
                }
            </p>
            <p class="timing">
                @if (grid()?.computing()) {
                    <span>Filtering in a worker</span>
                } @else if (answered() !== null) {
                    <span>rows ready in {{ answered() | number }} ms</span>
                    <span>profiles redrawn in {{ redrawn() | number }} ms</span>
                } @else if (source()) {
                    <span>{{ megabytes() | number }} MB of typed arrays, no row objects</span>
                }
            </p>
            <span class="actions">
                @if (loading()) {
                    <p-progressbar [value]="progress() * 100" [showValue]="false" aria-hidden="true" />
                }
                <button pButton type="button" severity="secondary" [outlined]="true" size="small" [disabled]="!active()" (click)="clear()">
                    <i class="pi pi-filter-slash" aria-hidden="true"></i>Clear {{ active() ? active() + (active() === 1 ? ' filter' : ' filters') : 'filters' }}
                </button>
                <button pButton severity="contrast" type="button" size="small" [disabled]="loading() || total() === full" (click)="load(full)"><i class="pi pi-bolt" aria-hidden="true"></i>Load {{ full | number }} rows</button>
            </span>
        </div>
        <div class="cards" [class.stale]="grid()?.computing() || profiling()">
            @for (card of cards(); track card.field) {
                <section class="card" [class.filtered]="card.picked">
                    <p class="card-title" [id]="'dp-' + card.field">
                        {{ card.title }}
                    </p>
                    <div class="bars" role="toolbar" [attr.aria-labelledby]="'dp-' + card.field" (keydown)="move($event)">
                        @for (bin of card.bins; track $index) {
                            <button
                                type="button"
                                class="bin"
                                [class.on]="bin.on"
                                [attr.tabindex]="$index === 0 ? 0 : -1"
                                [attr.aria-pressed]="bin.on"
                                [attr.aria-label]="bin.label + ': ' + (bin.count | number) + ' rows'"
                                [attr.title]="bin.label + ': ' + (bin.count | number)"
                                (click)="pick(card.field, $index)"
                            >
                                <span class="all" [style.block-size.%]="bin.all"></span><span class="now" [style.block-size.%]="bin.now"></span>
                            </button>
                        }
                    </div>
                    <p class="card-note" [class.card-picked]="card.picked">{{ card.picked || card.note }}</p>
                </section>
            }
        </div>
        @if (source(); as data) {
            <p-data-grid-root [data]="data" dataKey="id" [plugins]="plugins" [filters]="filters()" ariaLabel="Card payments" [rowHover]="true" #table="pDataGrid">
                <p-data-grid-table-container>
                    <p-data-grid-table>
                        <p-data-grid-thead>
                            <p-data-grid-thead-row>
                                @for (column of columns; track column.field) {
                                    <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [width]="column.width" [format]="column.format">
                                        <p-data-grid-sort>
                                            <p-data-grid-thead-title>{{ headers[column.field] }}</p-data-grid-thead-title>
                                            <p-data-grid-sort-icons-ui />
                                        </p-data-grid-sort>
                                    </p-data-grid-thead-cell>
                                }
                            </p-data-grid-thead-row>
                        </p-data-grid-thead>
                        <p-data-grid-tbody>
                            <p-data-grid-row *pDataGridRowDef="let row of data">
                                @for (field of table.renderedColumns(); track field) {
                                    <p-data-grid-cell [field]="field" />
                                }
                            </p-data-grid-row>
                        </p-data-grid-tbody>
                        <p-data-grid-empty-tbody>No payment passes every filter.</p-data-grid-empty-tbody>
                    </p-data-grid-table>
                </p-data-grid-table-container>
            </p-data-grid-root>
        }
    \`,
    styles: \`
        :host {
            display: grid;
            gap: 0.75rem;
        }
        p-data-grid-table-container {
            block-size: 400px;
        }
        .summary {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.5rem 1.25rem;
        }
        .headline {
            margin: 0;
            font-size: 1.0625rem;
            font-variant-numeric: tabular-nums;
        }
        .headline strong {
            font-size: 1.375rem;
            font-weight: 700;
            letter-spacing: -0.01em;
        }
        .timing {
            display: flex;
            flex: 1 1 0;
            gap: 1rem;
            min-inline-size: 0;
            margin: 0;
            min-block-size: 1lh;
            overflow: hidden;
            font-size: 0.875rem;
            color: var(--p-text-muted-color);
            font-variant-numeric: tabular-nums;
            white-space: nowrap;
        }
        .timing span {
            overflow: hidden;
            text-overflow: ellipsis;
        }
        .actions {
            position: relative;
            display: inline-flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.5rem;
            margin-inline-start: auto;
        }
        .actions button:first-of-type {
            min-inline-size: 9.75rem;
        }
        .actions p-progressbar {
            position: absolute;
            inset-inline: 0;
            inset-block-end: -0.625rem;
            --p-progressbar-height: 0.25rem;
        }
        .cards {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(10.25rem, 1fr));
            gap: 0.5rem;
        }
        .card {
            display: grid;
            gap: 0.375rem;
            min-inline-size: 0;
            padding: 0.625rem 0.75rem 0.5rem;
            border: 1px solid var(--p-content-border-color);
            border-radius: var(--p-content-border-radius);
            background: var(--p-content-background);
        }
        .card.filtered {
            border-color: var(--p-primary-color);
        }
        .card-title {
            margin: 0;
            overflow: hidden;
            font-size: 0.875rem;
            font-weight: 600;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
        .bars {
            display: flex;
            align-items: stretch;
            gap: 1px;
            block-size: 3.5rem;
        }
        .bin {
            position: relative;
            flex: 1 1 0;
            min-inline-size: 0;
            padding: 0;
            border: 0;
            border-radius: 2px 2px 0 0;
            background: transparent;
            cursor: pointer;
        }
        .bin:hover,
        .bin.on {
            background: var(--p-highlight-background);
        }
        .bin:focus-visible {
            outline: 2px solid var(--p-primary-color);
            outline-offset: 1px;
            z-index: 1;
        }
        .all,
        .now {
            position: absolute;
            inset-inline: 0;
            inset-block-end: 0;
            min-block-size: 1px;
            border-radius: 2px 2px 0 0;
        }
        .all {
            background: color-mix(in srgb, var(--p-text-muted-color) 30%, transparent);
        }
        .now {
            background: var(--p-primary-color);
            transition: block-size 160ms ease-out;
        }
        .cards.stale .now {
            opacity: 0.55;
        }
        .card-note {
            margin: 0;
            overflow: hidden;
            font-size: 0.75rem;
            color: var(--p-text-muted-color);
            text-overflow: ellipsis;
            white-space: nowrap;
            font-variant-numeric: tabular-nums;
        }
        .card-note.card-picked {
            color: var(--p-primary-color);
            font-weight: 600;
        }
        @media (max-width: 40rem) {
            .cards {
                grid-template-columns: none;
                grid-auto-flow: column;
                grid-auto-columns: 11.5rem;
                overflow-x: auto;
                padding-block-end: 0.375rem;
                scroll-snap-type: x proximity;
            }
            .card {
                scroll-snap-align: start;
            }
            .actions {
                margin-inline-start: 0;
            }
        }
        @media (prefers-reduced-motion: reduce) {
            .now {
                transition: none;
            }
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DataProfilerDemo {
    readonly plugins = [dataGridWorker()];
    readonly full = FULL;
    readonly grid = viewChild(DataGridRoot);
    readonly source = signal<ColumnarSource | null>(null);
    readonly total = signal(0);
    readonly shown = signal(0);
    readonly pending = signal(FIRST);
    readonly loading = signal(true);
    readonly progress = signal(0);
    readonly megabytes = signal(0);
    readonly answered = signal<number | null>(null);
    readonly redrawn = signal(0);
    readonly profiling = signal(false);
    readonly picked = signal<Partial<Record<Field, readonly number[]>>>({});
    readonly active = computed(() => Object.values(this.picked()).filter((bins) => bins?.length).length);
    readonly headers: Record<string, string> = { id: 'Payment', day: 'Day', merchant: 'Merchant', country: 'Country', amount: 'Amount', status: 'Status', latency: 'Latency, ms', risk: 'Risk score', secure: '3-D Secure' };
    readonly columns: DataGridColumnDef[] = [
        { field: 'id', dataType: 'number', width: 120 },
        { field: 'day', dataType: 'date', width: 130, format: { dateStyle: 'medium', timeZone: 'UTC' } },
        { field: 'merchant', width: 150 },
        { field: 'country', width: 160 },
        { field: 'amount', dataType: 'number', width: 120, format: { minimumFractionDigits: 2, maximumFractionDigits: 2 } },
        { field: 'status', width: 130 },
        { field: 'latency', dataType: 'number', width: 145 },
        { field: 'risk', dataType: 'number', width: 130, format: { minimumFractionDigits: 3, maximumFractionDigits: 3 } },
        { field: 'secure', dataType: 'boolean', width: 140 }
    ];
    readonly filters = computed<DataGridFilterMeta>(() => {
        const meta: Record<string, unknown> = {};

        for (const column of PROFILED) {
            const bins = this.picked()[column.field];

            if (!bins?.length) continue;

            if (column.kind === 'category') {
                if (bins.length < column.labels.length) meta[column.field] = bins.length === 1 ? { value: column.values![bins[0]], matchMode: 'equals' } : { value: bins.map((bin) => column.values![bin]), matchMode: 'in' };
            } else {
                meta[column.field] = { value: [edgeOf(column, bins[0]), edgeOf(column, bins[bins.length - 1] + 1) - column.step!], matchMode: 'between' };
            }
        }

        return meta;
    });
    readonly cards = computed(() => {
        const all = this.totals();
        const now = this.current() ?? all;

        if (!all || !now) return [];

        return PROFILED.map((column, at) => {
            const peak = Math.max(1, ...all[at].bins);
            const bins = this.picked()[column.field] ?? [];
            const height = (count: number) => (count ? Math.max(3, (count / peak) * 100) : 0);

            return {
                field: column.field,
                title: column.title,
                picked: bins.length
                    ? column.kind === 'category'
                        ? bins.length === 1
                            ? column.labels[bins[0]]
                            : \`\${bins.length} values\`
                        : \`\${column.text!(edgeOf(column, bins[0]))} to \${column.text!(edgeOf(column, bins[bins.length - 1] + 1) - column.step!)}\`
                    : '',
                note: this.noteOf(column, now[at]),
                bins: column.labels.map((label, index) => ({ label, on: bins.includes(index), count: now[at].bins[index], all: height(all[at].bins[index]), now: height(now[at].bins[index]) }))
            };
        });
    });
    private readonly totals = signal<Tally[] | null>(null);
    private readonly current = signal<Tally[] | null>(null);
    private readonly channel = new MessageChannel();
    private data: Generated | null = null;
    private worker: Worker | null = null;
    private run = 0;
    private asked = 0;
    private profiledKey = '';
    private timer: ReturnType<typeof setTimeout> | undefined;

    constructor() {
        inject(DestroyRef).onDestroy(() => {
            this.worker?.terminate();
            this.channel.port1.close();
            clearTimeout(this.timer);
            this.run++;
        });
        afterNextRender(() => this.load(FIRST));
        effect(() => {
            const key = JSON.stringify(this.filters());
            const busy = this.grid()?.computing() ?? true;

            if (!this.source() || busy) return;

            clearTimeout(this.timer);
            this.timer = setTimeout(() => untracked(() => void this.profile(key)));
        });
    }

    load(rows: number): void {
        this.loading.set(true);
        this.progress.set(0);
        this.pending.set(rows);

        const url = URL.createObjectURL(new Blob([\`(\${generate.toString()})()\`], { type: 'text/javascript' }));
        const worker = (this.worker = new Worker(url));

        worker.onmessage = (event: MessageEvent<Generated | { progress: number }>) => {
            if ('progress' in event.data) {
                this.progress.set(event.data.progress);

                return;
            }

            const data = event.data;
            const totals = PROFILED.map(emptyTally);

            PROFILED.forEach((column, at) => tally(column, data, null, 0, rows, totals[at]));
            this.run++;
            this.data = data;
            this.profiledKey = '';
            this.picked.set({});
            this.totals.set(totals);
            this.current.set(null);
            this.answered.set(null);
            this.megabytes.set(Math.round(bytesOf(data) / 1048576));
            this.total.set(rows);
            this.shown.set(rows);
            this.source.set(toSource(data));
            this.loading.set(false);
            worker.terminate();
            URL.revokeObjectURL(url);
        };

        worker.postMessage({ rows });
    }

    pick(field: Field, bin: number): void {
        const column = PROFILED.find((item) => item.field === field)!;
        const bins = this.picked()[field] ?? [];
        let next: number[];

        if (column.kind === 'category') next = bins.includes(bin) ? bins.filter((item) => item !== bin) : [...bins, bin].sort((a, b) => a - b);
        else if (!bins.length) next = [bin];
        else if (bin >= bins[0] && bin <= bins[bins.length - 1]) next = [];
        else next = Array.from({ length: Math.max(bin, bins[bins.length - 1]) - Math.min(bin, bins[0]) + 1 }, (_, index) => Math.min(bin, bins[0]) + index);

        this.asked = performance.now();
        this.picked.update((picked) => ({ ...picked, [field]: next }));
    }

    clear(): void {
        this.asked = performance.now();
        this.picked.set({});
    }

    move(event: KeyboardEvent): void {
        const bin = event.target as HTMLElement;
        const bars = event.currentTarget as HTMLElement;
        const to = event.key === 'ArrowRight' ? bin.nextElementSibling : event.key === 'ArrowLeft' ? bin.previousElementSibling : event.key === 'Home' ? bars.firstElementChild : event.key === 'End' ? bars.lastElementChild : null;

        if (!to) return;

        event.preventDefault();
        (to as HTMLElement).focus();
    }

    private async profile(key: string): Promise<void> {
        const grid = this.grid();
        const data = this.data;
        const totals = this.totals();

        if (!grid || !data || !totals || grid.computing()) return;

        const index = grid.engine.getRowIndex();
        const length = index.length;

        if (key === this.profiledKey && length === this.shown()) return;

        const run = ++this.run;
        const ready = performance.now();
        const answered = this.asked ? Math.round(ready - this.asked) : null;
        let tallies = totals;

        if (key !== '{}') {
            let since = ready;

            tallies = PROFILED.map(emptyTally);
            this.profiling.set(true);

            for (let at = 0; at < PROFILED.length; at++) {
                for (let from = 0; from < length; from += SLICE) {
                    tally(PROFILED[at], data, index.order, from, Math.min(length, from + SLICE), tallies[at]);

                    if (performance.now() - since < BUDGET_MS) continue;

                    await this.breathe();

                    if (run !== this.run) return;

                    since = performance.now();
                }
            }

            if (grid.engine.getRowIndex().version !== index.version) {
                this.profiling.set(false);
                this.timer = setTimeout(() => void this.profile(key));

                return;
            }
        }

        this.asked = 0;
        this.profiledKey = key;
        this.current.set(tallies);
        this.shown.set(length);
        this.profiling.set(false);

        if (answered !== null) {
            this.answered.set(answered);
            this.redrawn.set(Math.round(performance.now() - ready));
        }
    }

    private breathe(): Promise<void> {
        return new Promise((resolve) => {
            this.channel.port1.onmessage = () => resolve();
            this.channel.port2.postMessage(0);
        });
    }

    private noteOf(column: Profiled, tally: Tally): string {
        if (column.field === 'secure') return tally.count ? \`\${SHARE.format(tally.bins[1] / tally.count)} yes\` : 'no rows';

        if (column.kind === 'category') return \`\${tally.bins.reduce((seen, count) => seen + (count ? 1 : 0), 0)} of \${column.labels.length} values\`;

        if (!tally.count) return tally.empty ? 'every cell is empty' : 'no rows';

        const empty = tally.empty ? \`, \${SHARE.format(tally.empty / (tally.count + tally.empty))} empty\` : '';

        if (column.kind === 'date') return \`\${column.text!(tally.min)} to \${column.text!(tally.max)}\`;

        return \`mean \${column.field === 'latency' ? ROUGH.format(tally.sum / tally.count) : column.text!(tally.sum / tally.count)}\${empty}\`;
    }
}`
    };
}
