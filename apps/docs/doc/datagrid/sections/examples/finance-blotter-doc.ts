import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgExamplesFinanceFinanceBlotterDemo } from '../../demos/examples-finance-finance-blotter-demo';

@Component({
    selector: 'dg-examples-finance-blotter-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgExamplesFinanceFinanceBlotterDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-finance-blotter-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="finance-blotter-try-it">Try it</h3>
            <ol>
                <li>Watch the changed cells flash; the rows sorted by change move once a second, so the list stays readable.</li>
                <li>Drag over price and volume cells; the status bar sums and averages the range.</li>
                <li>Open a column menu to re-sort or freeze a column while the feed runs, or export the view.</li>
            </ol>
            <h3 id="finance-blotter-how-it-is-built">How it is built</h3>
            <ul>
                <li>Live data for the feed.</li>
                <li>Moving rows for the deferred sort.</li>
                <li><a [routerLink]="'/datagrid/more'" fragment="status-bar" class="doc-link">Status bar</a> for the range statistics.</li>
                <li><a [routerLink]="'/datagrid/export'" fragment="overview" class="doc-link">Export</a> for the file.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExamplesFinanceBlotterDoc {
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { DataGridParts, DataGridRoot, type DataGridSelection, DataGridSortIconsUI, DataGridUIModule, EMPTY_SELECTION, exportPlugin, flashPlugin, liveDataPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createMarket } from '../data/blotter';

const SYMBOLS = 20_000;
const TICK_MS = 50;
const TICK_SIZE = 100;

const VOLUME = new Intl.NumberFormat('en');

@Component({
    selector: 'data-grid-finance-blotter-demo',
    imports: [DataGridParts, DataGridUIModule, ButtonDirective, DataGridSortIconsUI],
    standalone: true,
    template: \`
        <p-data-grid-root
            #grid="pDataGrid"
            [data]="rows"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="A trading blotter of twenty thousand quotes"
            selectionMode="multiple"
            selectionUnit="range"
            [(selection)]="selection"
            [prepareKeys]="true"
            liveSort="deferred"
            [liveSortInterval]="1000"
            [sort]="[{ field: 'change', order: -1 }]"
            density="compact"
        >
            <p-data-grid-toolbar-ui fileName="blotter">
                <button pButton type="button" class="feed" [severity]="running() ? 'secondary' : 'contrast'" [outlined]="running()" [attr.data-running]="running()" (click)="toggle()">
                    @if (running()) {
                        <i class="pi pi-pause" aria-hidden="true"></i>
                    } @else {
                        <i class="pi pi-play" aria-hidden="true"></i>
                    }
                    {{ running() ? 'Stop the feed' : 'Start the feed' }}
                </button>
                <span class="rate">
                    @if (running()) {
                        <b>{{ rate() }}</b> updates a second
                    } @else {
                        Feed stopped: start it to send 2,000 price updates a second
                    }
                </span>
            </p-data-grid-toolbar-ui>
            <p-data-grid-table-container [style.height]="'var(--demo-grid-height, 480px)'">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [width]="column.width" [frozen]="column.frozen" [valueFormatter]="column.format" [align]="column.dataType === 'number' ? 'end' : 'start'">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            @for (field of grid.renderedColumns(); track $index) {
                                @switch (field) {
                                    @case ('change') {
                                        <p-data-grid-cell [field]="field">
                                            <span class="change" [attr.data-sign]="row.change > 0 ? 'up' : row.change < 0 ? 'down' : null">{{ row.change >= 0 ? '+' : '' }}{{ row.change.toFixed(2) }}%</span>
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
                        <ng-template pDataGridEmptyDef let-filtered="filtered">{{ filtered ? 'No quotes match the search and filters' : 'No quotes yet' }}</ng-template>
                    </p-data-grid-empty-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-status-bar-ui />
        </p-data-grid-root>
    \`,
    styles: \`
        :host {
            font-variant-numeric: tabular-nums;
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
        .change[data-sign='up'] {
            color: light-dark(#15803d, #4ade80);
        }
        .change[data-sign='down'] {
            color: light-dark(#b91c1c, #f87171);
        }
        .change {
            font-variant-numeric: tabular-nums;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FinanceBlotterDemo {
    readonly plugins = [liveDataPlugin({ pauseButton: true }), flashPlugin(), exportPlugin()];
    private readonly market = createMarket(SYMBOLS);
    private readonly grid = viewChild.required<DataGridRoot>('grid');
    private timer: ReturnType<typeof setInterval> | null = null;
    private counted = 0;
    private started = 0;

    readonly rows = this.market.rows;
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    private paused = false;
    readonly running = signal(false);
    readonly rate = signal(0);
    readonly columns = [
        { field: 'symbol', title: 'Symbol', width: 140, dataType: undefined, frozen: 'start' as const, format: undefined },
        { field: 'name', title: 'Name', width: 190, dataType: undefined, frozen: undefined, format: undefined },
        { field: 'last', title: 'Last', width: 110, dataType: 'number' as const, frozen: undefined, format: (value: unknown) => (value as number).toFixed(2) },
        { field: 'change', title: 'Change %', width: 160, dataType: 'number' as const, frozen: undefined, format: (value: unknown) => \`\${(value as number) >= 0 ? '+' : ''}\${(value as number).toFixed(2)}%\` },
        { field: 'bid', title: 'Bid', width: 100, dataType: 'number' as const, frozen: undefined, format: (value: unknown) => (value as number).toFixed(2) },
        { field: 'ask', title: 'Ask', width: 110, dataType: 'number' as const, frozen: undefined, format: (value: unknown) => (value as number).toFixed(2) },
        { field: 'volume', title: 'Volume', width: 140, dataType: 'number' as const, frozen: undefined, format: (value: unknown) => VOLUME.format(value as number) }
    ];

    constructor() {
        const destroy = inject(DestroyRef);
        const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

        queueMicrotask(() => {
            if (typeof IntersectionObserver !== 'function') return;

            const observer = new IntersectionObserver(([entry]) => {
                if (entry.isIntersecting && !this.paused) {
                    if (!this.running()) this.start();
                } else if (this.running()) this.stop();
            });

            observer.observe(host);
            destroy.onDestroy(() => observer.disconnect());
        });
        destroy.onDestroy(() => this.stop());
    }

    toggle(): void {
        this.paused = this.running();

        if (this.running()) this.stop();
        else this.start();
    }

    private start(): void {
        if (this.timer !== null) return;

        this.running.set(true);
        this.counted = 0;
        this.started = performance.now();
        this.timer = setInterval(() => {
            this.grid()
                .applyTransactionAsync({ update: this.market.tick(TICK_SIZE) })
                .catch(() => undefined);
            this.counted += TICK_SIZE;
            this.rate.set(Math.round((this.counted / (performance.now() - this.started)) * 1000));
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
