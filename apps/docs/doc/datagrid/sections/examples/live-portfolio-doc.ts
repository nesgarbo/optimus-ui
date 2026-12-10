import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgExamplesPortfolioLivePortfolioDemo } from '../../demos/examples-portfolio-live-portfolio-demo';

@Component({
    selector: 'dg-examples-live-portfolio-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgExamplesPortfolioLivePortfolioDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-live-portfolio-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="live-portfolio-try-it">Try it</h3>
            <ol>
                <li>Scroll the grid into view; prices flash and the rows re-sort by P&amp;L every second or so.</li>
                <li>Press Pause, then Resume.</li>
                <li>Narrow the list by asset class, or search by ticker and name.</li>
            </ol>
            <h3 id="live-portfolio-how-it-is-built">How it is built</h3>
            <ul>
                <li>Live data and flash for the prices.</li>
                <li>Moving rows for the deferred sort.</li>
                <li><a [routerLink]="'/datagrid/more'" fragment="charts" class="doc-link">Charts</a> for the trend column.</li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="overview" class="doc-link">Filtering</a> for the asset class and the search.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExamplesLivePortfolioDoc {
    readonly demo0: Code = {
        typescript: `import { CurrencyPipe, DecimalPipe, PercentPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { columnReorderPlugin, columnResizePlugin, DataGridColumnMenuUI, DataGridParts, DataGridRoot, DataGridSortIconsUI, flashPlugin, liveDataPlugin } from '@openng/optimus-ui/datagrid';
import { ChartAccessibility, ChartLine, ChartSvg, ChartTooltip, ChartTooltipDef } from '@openng/optimus-ui/charts';
import { Avatar } from '@openng/optimus-ui/avatar';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { ProgressBar } from '@openng/optimus-ui/progressbar';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Tag } from '@openng/optimus-ui/tag';
import { FrameMeter } from '../data/frame-meter';
import { createPortfolio } from '../data/portfolio';
import { byIndex, byValue, SeriesLabelPipe, SeriesPipe } from '../data/series';

const TICK_MS = 120;
const TICK_SIZE = 14;

@Component({
    selector: 'data-grid-live-portfolio-demo',
    imports: [
        ChartSvg,
        ChartLine,
        ChartAccessibility,
        ChartTooltip,
        ChartTooltipDef,
        SeriesPipe,
        SeriesLabelPipe,
        DataGridParts,
        DataGridColumnMenuUI,
        DataGridSortIconsUI,
        FormsModule,
        CurrencyPipe,
        DecimalPipe,
        PercentPipe,
        Avatar,
        ButtonDirective,
        IconField,
        InputIcon,
        InputText,
        ProgressBar,
        SelectButton,
        Tag,
        FrameMeter
    ],
    standalone: true,
    template: \`
        <div class="portfolio" #host>
            <header class="bar">
                <div class="title">
                    <h3>Global Macro Portfolio</h3>
                    <span class="sub">{{ rows.length }} positions across five asset classes</span>
                </div>
                <div class="figures">
                    <div class="figure">
                        <span class="label">Value</span>
                        <strong>{{ totals().value | currency: 'USD' : 'symbol' : '1.0-0' }}</strong>
                    </div>
                    <div class="figure">
                        <span class="label">Day P&amp;L</span>
                        <strong [class.up]="totals().pnl >= 0" [class.down]="totals().pnl < 0">{{ totals().pnl >= 0 ? '+' : '' }}{{ totals().pnl | currency: 'USD' : 'symbol' : '1.0-0' }}</strong>
                    </div>
                    <button pButton type="button" size="small" [severity]="running() ? 'secondary' : 'contrast'" [outlined]="running()" (click)="toggle()">
                        @if (running()) {
                            <i class="pi pi-pause" aria-hidden="true"></i>
                        } @else {
                            <i class="pi pi-play" aria-hidden="true"></i>
                        }
                        {{ running() ? 'Pause' : 'Resume' }}
                    </button>
                </div>
            </header>
            <div class="tools">
                <p-selectbutton size="small" [options]="classes" [ngModel]="assetClass()" (ngModelChange)="setClass($event)" [allowEmpty]="false" ariaLabelledBy="portfolio-class" />
                <span id="portfolio-class" class="sr-only">Asset class</span>
                <p-iconfield>
                    <p-inputicon><i class="pi pi-search" aria-hidden="true"></i></p-inputicon>
                    <input pInputText pSize="small" type="search" placeholder="Search positions" aria-label="Search positions" [ngModel]="search()" (ngModelChange)="search.set($event)" />
                </p-iconfield>
                <span class="spacer"></span>
                <data-grid-frame-meter [rate]="running() ? rate() : undefined" rateLabel="updates/s" />
            </div>
            <p-data-grid-root
                #grid="pDataGrid"
                [data]="rows"
                dataKey="id"
                [plugins]="plugins"
                ariaLabel="Global macro portfolio, live prices"
                [filters]="filters()"
                [globalFilter]="search()"
                [globalFilterFields]="['ticker', 'name', 'assetClass']"
                liveSort="deferred"
                [liveSortInterval]="1500"
                [sort]="[{ field: 'pnl', order: -1 }]"
                [rowHeight]="48"
                [rowHover]="true"
                [columnHover]="true"
            >
                <p-data-grid-table-container [style.height]="'var(--demo-grid-height, 520px)'">
                    <p-data-grid-table>
                        <p-data-grid-thead>
                            <p-data-grid-thead-row>
                                <p-data-grid-thead-cell field="ticker" [flex]="2" [minWidth]="180" frozen="start">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Instrument</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="trend" [width]="112">
                                    <p-data-grid-thead-title>Trend</p-data-grid-thead-title>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="assetClass" [width]="132">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Class</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="128">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="change" dataType="number" [flex]="1" [minWidth]="148">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Change</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="pnl" dataType="number" [flex]="1" [minWidth]="120">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>P&amp;L</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="value" dataType="number" [flex]="1" [minWidth]="132">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Value</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="weight" dataType="number" [width]="142">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Weight</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                            </p-data-grid-thead-row>
                        </p-data-grid-thead>
                        <p-data-grid-tbody>
                            <p-data-grid-row *pDataGridRowDef="let item of rows">
                                <p-data-grid-cell field="ticker">
                                    <span class="instrument">
                                        <p-avatar [label]="item.ticker.slice(0, 2)" shape="circle" class="avatar" />
                                        <span class="names">
                                            <b>{{ item.ticker }}</b>
                                            <span>{{ item.name }}</span>
                                        </span>
                                    </span>
                                </p-data-grid-cell>
                                <p-data-grid-cell field="trend">
                                    <p-chart-svg class="trend" role="img" [attr.aria-label]="item.trend | seriesLabel: item.name + ' price'" [height]="28" [animation]="false">
                                        <p-chart-accessibility [enabled]="false" />
                                        <p-chart-line
                                            [data]="item.trend | series"
                                            [categoryXField]="byIndex"
                                            [valueYField]="byValue"
                                            [color]="item.change >= 0 ? 'var(--p-green-500)' : 'var(--p-red-500)'"
                                            [fillOpacity]="0.12"
                                            [lineStrokeWidth]="1.5"
                                        />
                                        <p-chart-tooltip [offsetY]="-6">
                                            <ng-template pChartTooltipDef let-ctx>
                                                <span class="reading">{{ tipPrice.format(ctx.value) }}</span>
                                            </ng-template>
                                        </p-chart-tooltip>
                                    </p-chart-svg>
                                </p-data-grid-cell>
                                <p-data-grid-cell field="assetClass"><p-tag [value]="item.assetClass" severity="secondary" /></p-data-grid-cell>
                                <p-data-grid-cell field="price">
                                    <span class="num">{{ item.price | number: (item.price > 1000 ? '1.0-0' : '1.2-2') }}</span>
                                </p-data-grid-cell>
                                <p-data-grid-cell field="change">
                                    <span class="num move" [class.up]="item.change >= 0" [class.down]="item.change < 0">
                                        @if (item.change >= 0) {
                                            <i class="pi pi-arrow-up" aria-hidden="true"></i>
                                        } @else {
                                            <i class="pi pi-arrow-down" aria-hidden="true"></i>
                                        }
                                        {{ item.change / 100 | percent: '1.2-2' }}
                                    </span>
                                </p-data-grid-cell>
                                <p-data-grid-cell field="pnl">
                                    <span class="num" [class.up]="item.pnl >= 0" [class.down]="item.pnl < 0">{{ item.pnl >= 0 ? '+' : '' }}{{ item.pnl | currency: 'USD' : 'symbol' : '1.0-0' }}</span>
                                </p-data-grid-cell>
                                <p-data-grid-cell field="value">
                                    <span class="num">{{ item.value | currency: 'USD' : 'symbol' : '1.0-0' }}</span>
                                </p-data-grid-cell>
                                <p-data-grid-cell field="weight">
                                    <span class="weight">
                                        <p-progressbar [value]="min(item.weight * 8, 100)" [showValue]="false" aria-hidden="true" />
                                        <span class="num">{{ item.weight | number: '1.1-1' }}%</span>
                                    </span>
                                </p-data-grid-cell>
                            </p-data-grid-row>
                        </p-data-grid-tbody>
                    </p-data-grid-table>
                </p-data-grid-table-container>
            </p-data-grid-root>
        </div>
    \`,
    styles: \`
        :host {
            font-variant-numeric: tabular-nums;
        }

        .portfolio {
            display: flex;
            flex-direction: column;
            gap: 0.5rem;
        }
        .bar {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 1rem;
        }
        .title h3 {
            margin: 0;
            font-size: 1rem;
            font-weight: 500;
            color: var(--p-text-color);
        }
        .sub,
        .label {
            font-size: 0.8125rem;
            color: var(--p-text-muted-color);
        }
        .figures {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 1rem 1.5rem;
            min-width: 0;
        }
        .figure {
            display: flex;
            flex-direction: column;
            align-items: flex-end;
            font-variant-numeric: tabular-nums;
        }
        .figure strong {
            display: block;
            min-inline-size: 14ch;
            text-align: end;
            font-size: 1rem;
            font-weight: 500;
            color: var(--p-text-color);
        }
        .figures button {
            min-inline-size: 6.5rem;
        }
        .tools {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.5rem;
        }
        .tools > * {
            max-width: 100%;
        }
        .tools p-selectbutton {
            flex-wrap: wrap;
        }
        .spacer {
            flex: 1;
        }
        .tools input {
            inline-size: 10rem;
        }
        .instrument {
            display: inline-flex;
            align-items: center;
            gap: 0.75rem;
            min-inline-size: 0;
        }
        .names {
            display: flex;
            flex-direction: column;
            min-inline-size: 0;
            line-height: 1.25;
        }
        .names span {
            overflow: hidden;
            text-overflow: ellipsis;
            font-size: 0.8125rem;
            color: var(--p-text-muted-color);
        }
        .avatar {
            flex: none;
            font-size: 0.75rem;
            font-weight: 500;
        }
        .names b {
            font-weight: 500;
        }
        .num {
            font-variant-numeric: tabular-nums;
        }
        .move {
            display: inline-flex;
            align-items: center;
            gap: 0.25rem;
        }
        .move svg {
            inline-size: 0.75rem;
            block-size: 0.75rem;
        }
        .up {
            color: light-dark(var(--p-green-700), var(--p-green-400));
        }
        .down {
            color: light-dark(var(--p-red-700), var(--p-red-400));
        }
        .weight {
            display: inline-flex;
            align-items: center;
            gap: 0.5rem;
            inline-size: 100%;
        }
        .weight p-progressbar {
            flex: 1;
            --p-progressbar-height: 0.375rem;
        }
        .sr-only {
            position: absolute;
            inline-size: 1px;
            block-size: 1px;
            overflow: hidden;
            clip-path: inset(50%);
            white-space: nowrap;
        }
        :host ::ng-deep p-data-grid-root {
            --p-data-grid-flash-duration: 900ms;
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
        :host ::ng-deep .p-data-grid-cell[data-flash]:not([data-field='price'])::after {
            display: none;
        }
        :host ::ng-deep .p-data-grid-cell[data-flash='up']::after {
            background: color-mix(in srgb, var(--p-green-500) 6%, transparent);
        }
        :host ::ng-deep .p-data-grid-cell[data-flash='down']::after {
            background: color-mix(in srgb, var(--p-red-500) 6%, transparent);
        }
        .reading {
            display: block;
            padding: 0.125rem 0.5rem;
            border: 1px solid var(--p-content-border-color);
            border-radius: 6px;
            font-size: 0.75rem;
            font-weight: 500;
            line-height: 1rem;
            font-variant-numeric: tabular-nums;
            color: var(--p-text-color);
            background: var(--p-content-background);
            pointer-events: none;
        }
        .trend {
            display: flex;
            align-items: center;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class LivePortfolioDemo {
    readonly plugins = [liveDataPlugin({ pauseButton: true }), flashPlugin(), columnResizePlugin(), columnReorderPlugin()];
    readonly byIndex = byIndex;
    readonly byValue = byValue;
    readonly tipPrice = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

    private readonly portfolio = createPortfolio();
    private readonly grid = viewChild.required<DataGridRoot>('grid');
    private readonly host = viewChild.required<ElementRef<HTMLElement>>('host');
    private timer: ReturnType<typeof setInterval> | null = null;
    private applied: Array<[number, number]> = [];
    private startedAt = 0;
    private paused = false;

    readonly rows = this.portfolio.rows;
    readonly min = Math.min;
    readonly classes = ['All', 'Equity', 'Bond', 'ETF', 'Crypto', 'Commodity'];
    readonly assetClass = signal('All');
    readonly search = signal('');
    readonly running = signal(false);
    readonly rate = signal(0);
    readonly totals = signal(this.portfolio.totals());
    readonly filters = computed(() => (this.assetClass() === 'All' ? {} : { assetClass: { value: this.assetClass(), matchMode: 'equals' } }));

    constructor() {
        const destroy = inject(DestroyRef);

        queueMicrotask(() => {
            if (typeof IntersectionObserver !== 'function') return;

            const observer = new IntersectionObserver(([entry]) => {
                if (entry.isIntersecting && !this.paused) this.start();
                else this.stop();
            });

            observer.observe(this.host().nativeElement);
            destroy.onDestroy(() => observer.disconnect());
        });
        destroy.onDestroy(() => this.stop());
    }

    setClass(value: string | null): void {
        this.assetClass.set(value ?? 'All');
    }

    toggle(): void {
        this.paused = this.running();

        if (this.running()) this.stop();
        else this.start();
    }

    private start(): void {
        if (this.timer !== null) return;

        this.running.set(true);
        this.applied = [];
        this.startedAt = performance.now();
        this.timer = setInterval(() => {
            this.grid()
                .applyTransactionAsync({ update: this.portfolio.tick(TICK_SIZE) })
                .then(() => this.applied.push([performance.now(), TICK_SIZE]))
                .catch(() => undefined);

            const now = performance.now();

            while (this.applied.length > 0 && this.applied[0][0] < now - 2000) this.applied.shift();

            this.rate.set(Math.round(this.applied.reduce((sum, [, count]) => sum + count, 0) / Math.max(0.5, Math.min(2, (now - this.startedAt) / 1000))));
            this.totals.set(this.portfolio.totals());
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
