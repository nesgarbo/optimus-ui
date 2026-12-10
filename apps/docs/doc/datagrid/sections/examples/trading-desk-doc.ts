import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgExamplesTradingTradingDeskDemo } from '../../demos/examples-trading-trading-desk-demo';

@Component({
    selector: 'dg-examples-trading-desk-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgExamplesTradingTradingDeskDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-trading-desk-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="trading-desk-try-it">Try it</h3>
            <ol>
                <li>Drag a symbol by its handle from the watchlist onto the order book.</li>
                <li>Select several symbols with Ctrl or Shift and press Buy or Sell.</li>
                <li>Leave the market running; an order fills when the price reaches its limit.</li>
                <li>Press Cancel on a working order, or press Stop the market to pause the quotes.</li>
            </ol>
            <h3 id="trading-desk-how-it-is-built">How it is built</h3>
            <ul>
                <li>Live data for the watchlist.</li>
                <li><a [routerLink]="'/datagrid/row-reorder'" fragment="between-grids" class="doc-link">Between grids</a> for the drag onto the order book.</li>
                <li><a [routerLink]="'/datagrid/selection'" fragment="overview" class="doc-link">Selection</a> for the orders that can be cancelled.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExamplesTradingDeskDoc {
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { DataGridParts, DataGridRoot, type DataGridRowDropEvent, type DataGridSelection, DataGridSortIconsUI, EMPTY_SELECTION, flashPlugin, liveDataPlugin, rowDropPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Tag } from '@openng/optimus-ui/tag';
import { createMarket, type Quote } from '../data/blotter';

const SYMBOLS = 5_000;
const TICK_MS = 100;
const TICK_SIZE = 150;

type Side = 'Buy' | 'Sell';
type State = 'working' | 'filled' | 'cancelled';

interface Order {
    id: number;
    quoteId: number;
    symbol: string;
    side: Side;
    quantity: number;
    limit: number;
    last: number;
    state: State;
    open: boolean;
}

const STATE_LABEL: Record<State, string> = { working: 'Working', filled: 'Filled', cancelled: 'Cancelled' };
const PRICE = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const WHOLE = new Intl.NumberFormat('en-US');

@Component({
    selector: 'data-grid-trading-desk-demo',
    imports: [DataGridParts, ButtonDirective, Tag, DataGridSortIconsUI],
    standalone: true,
    template: \`
        <div class="bar">
            <button pButton type="button" [severity]="running() ? 'secondary' : 'contrast'" [outlined]="running()" (click)="toggle()">
                @if (running()) {
                    <i class="pi pi-pause" aria-hidden="true"></i>
                } @else {
                    <i class="pi pi-play" aria-hidden="true"></i>
                }
                {{ running() ? 'Stop the market' : 'Start the market' }}
            </button>
            <button pButton type="button" severity="secondary" [outlined]="true" [attr.aria-disabled]="picked().length === 0 ? 'true' : null" (click)="send('Buy')">Buy {{ picked().length || '' }}</button>
            <button pButton type="button" severity="secondary" [outlined]="true" [attr.aria-disabled]="picked().length === 0 ? 'true' : null" (click)="send('Sell')">Sell {{ picked().length || '' }}</button>
            <button pButton type="button" severity="secondary" [outlined]="true" [attr.aria-disabled]="pickedOrders().length === 0 ? 'true' : null" (click)="cancel(pickedOrders())">Cancel {{ pickedOrders().length || '' }} selected</button>
            <span class="totals">
                <span>
                    <b>{{ working() }}</b> working</span
                >
                <span>
                    <b>{{ filled() }}</b> filled</span
                >
                <span [attr.data-sign]="pnl() > 0 ? 'up' : pnl() < 0 ? 'down' : null"
                    >P&amp;L <b>{{ money(pnl()) }}</b>
                </span>
            </span>
            <p #statusLine class="status" role="status" tabindex="-1">{{ last() }}</p>
        </div>
        <div class="desk">
            <section class="side" aria-label="Watchlist">
                <h3>Watchlist <span>5,000 symbols</span></h3>
                <p-data-grid-root #watch="pDataGrid" [data]="quotes" dataKey="id" [plugins]="watchPlugins" ariaLabel="Watchlist of five thousand symbols" selectionMode="multiple" [(selection)]="selection" density="compact" [rowHover]="true">
                    <p-data-grid-table-container [style.height]="'var(--demo-grid-height, 440px)'">
                        <p-data-grid-table>
                            <p-data-grid-thead>
                                <p-data-grid-thead-row>
                                    <p-data-grid-thead-cell field="grip" [width]="40">
                                        <p-data-grid-thead-title><span class="sr-only">Drag handle; select rows, then press Buy or Sell</span></p-data-grid-thead-title>
                                    </p-data-grid-thead-cell>
                                    <p-data-grid-thead-cell field="symbol" [flex]="1" [minWidth]="80">
                                        <p-data-grid-sort>
                                            <p-data-grid-thead-title>Symbol</p-data-grid-thead-title>
                                            <p-data-grid-sort-icons-ui />
                                            <p-data-grid-sort-priority />
                                        </p-data-grid-sort>
                                    </p-data-grid-thead-cell>
                                    <p-data-grid-thead-cell field="bid" dataType="number" align="end" [flex]="1" [minWidth]="72" [valueFormatter]="price"><p-data-grid-thead-title>Bid</p-data-grid-thead-title></p-data-grid-thead-cell>
                                    <p-data-grid-thead-cell field="ask" dataType="number" align="end" [flex]="1" [minWidth]="72" [valueFormatter]="price"><p-data-grid-thead-title>Ask</p-data-grid-thead-title></p-data-grid-thead-cell>
                                    <p-data-grid-thead-cell field="change" dataType="number" align="end" [flex]="1" [minWidth]="80">
                                        <p-data-grid-sort>
                                            <p-data-grid-thead-title>Change</p-data-grid-thead-title>
                                            <p-data-grid-sort-icons-ui />
                                            <p-data-grid-sort-priority />
                                        </p-data-grid-sort>
                                    </p-data-grid-thead-cell>
                                </p-data-grid-thead-row>
                            </p-data-grid-thead>
                            <p-data-grid-tbody>
                                <p-data-grid-row *pDataGridRowDef="let row of quotes">
                                    <p-data-grid-cell field="grip"><p-data-grid-row-drag-source /></p-data-grid-cell>
                                    <p-data-grid-cell field="symbol" />
                                    <p-data-grid-cell field="bid" />
                                    <p-data-grid-cell field="ask" />
                                    <p-data-grid-cell field="change">
                                        <span class="change" [attr.data-sign]="row.change > 0 ? 'up' : row.change < 0 ? 'down' : null">{{ row.change >= 0 ? '+' : '' }}{{ row.change.toFixed(2) }}%</span>
                                    </p-data-grid-cell>
                                </p-data-grid-row>
                            </p-data-grid-tbody>
                        </p-data-grid-table>
                    </p-data-grid-table-container>
                </p-data-grid-root>
            </section>
            <section class="side" aria-label="Order book">
                <h3>
                    Order book <span>{{ orders().length }} orders</span>
                </h3>
                <p-data-grid-root
                    #book="pDataGrid"
                    [data]="orders()"
                    dataKey="id"
                    [plugins]="bookPlugins"
                    ariaLabel="Order book"
                    [acceptDrop]="true"
                    (rowDrop)="dropped($event)"
                    selectionMode="multiple"
                    [(selection)]="picks"
                    [rowSelectable]="stillOpen"
                    [rowClassName]="stateClass"
                    density="compact"
                    [sort]="[{ field: 'id', order: -1 }]"
                >
                    <p-data-grid-table-container [style.height]="'var(--demo-grid-height, 440px)'">
                        <p-data-grid-table>
                            <p-data-grid-thead>
                                <p-data-grid-thead-row>
                                    <p-data-grid-thead-cell field="id" dataType="number" [flex]="1" [minWidth]="56"><p-data-grid-thead-title>Order</p-data-grid-thead-title></p-data-grid-thead-cell>
                                    <p-data-grid-thead-cell field="side" [flex]="1" [minWidth]="52"><p-data-grid-thead-title>Side</p-data-grid-thead-title></p-data-grid-thead-cell>
                                    <p-data-grid-thead-cell field="symbol" [flex]="1" [minWidth]="80"><p-data-grid-thead-title>Symbol</p-data-grid-thead-title></p-data-grid-thead-cell>
                                    <p-data-grid-thead-cell field="quantity" dataType="number" align="end" [flex]="1" [minWidth]="60" [valueFormatter]="whole"><p-data-grid-thead-title>Qty</p-data-grid-thead-title></p-data-grid-thead-cell>
                                    <p-data-grid-thead-cell field="limit" dataType="number" align="end" [flex]="1" [minWidth]="72" [valueFormatter]="price"><p-data-grid-thead-title>Limit</p-data-grid-thead-title></p-data-grid-thead-cell>
                                    <p-data-grid-thead-cell field="last" dataType="number" align="end" [flex]="1" [minWidth]="72" [valueFormatter]="price"><p-data-grid-thead-title>Last</p-data-grid-thead-title></p-data-grid-thead-cell>
                                    <p-data-grid-thead-cell field="state" [width]="120"><p-data-grid-thead-title>State</p-data-grid-thead-title></p-data-grid-thead-cell>
                                    <p-data-grid-thead-cell field="cancel" [width]="88">
                                        <p-data-grid-thead-title><span class="sr-only">Cancel</span></p-data-grid-thead-title>
                                    </p-data-grid-thead-cell>
                                </p-data-grid-thead-row>
                            </p-data-grid-thead>
                            <p-data-grid-tbody>
                                <p-data-grid-row *pDataGridRowDef="let order of orders()">
                                    <p-data-grid-cell field="id" />
                                    <p-data-grid-cell field="side">
                                        <span class="side-tag" [attr.data-side]="order.side">{{ order.side }}</span>
                                    </p-data-grid-cell>
                                    <p-data-grid-cell field="symbol" />
                                    <p-data-grid-cell field="quantity" />
                                    <p-data-grid-cell field="limit" />
                                    <p-data-grid-cell field="last" />
                                    <p-data-grid-cell field="state"><p-tag [value]="stateLabel[order.state]" [severity]="order.state === 'filled' ? 'success' : order.state === 'working' ? 'info' : 'secondary'" /></p-data-grid-cell>
                                    <p-data-grid-cell field="cancel">
                                        @if (order.open) {
                                            <button pButton type="button" severity="secondary" [text]="true" size="small" tabindex="-1" [attr.aria-label]="'Cancel order ' + order.id" (click)="cancel([order.id])">Cancel</button>
                                        }
                                    </p-data-grid-cell>
                                </p-data-grid-row>
                            </p-data-grid-tbody>
                        </p-data-grid-table>
                    </p-data-grid-table-container>
                </p-data-grid-root>
            </section>
        </div>
    \`,
    styles: \`
        :host {
            display: block;
            container-type: inline-size;
            font-variant-numeric: tabular-nums;
        }
        .bar {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.75rem;
            margin-block-end: 0.75rem;
        }
        .bar > button:nth-child(1) {
            min-inline-size: 11rem;
        }
        .bar > button:nth-child(2),
        .bar > button:nth-child(3) {
            min-inline-size: 6.5rem;
        }
        .bar > button:nth-child(4) {
            min-inline-size: 11rem;
        }
        .totals b {
            display: inline-block;
            min-inline-size: 4ch;
            text-align: end;
            color: var(--p-text-color);
        }
        .totals span:last-child b {
            min-inline-size: 9ch;
        }
        .totals {
            display: inline-flex;
            gap: 1rem;
            color: var(--p-text-muted-color);
            font-size: 0.875rem;
        }
        .totals [data-sign='up'] b,
        .change[data-sign='up'] {
            color: light-dark(#15803d, #4ade80);
        }
        .totals [data-sign='down'] b,
        .change[data-sign='down'] {
            color: light-dark(#b91c1c, #f87171);
        }
        .status {
            flex: 1 0 100%;
            min-block-size: 2lh;
            margin: 0;
            color: var(--p-text-muted-color);
            font-size: 0.875rem;
        }
        .desk {
            display: grid;
            grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
            align-items: start;
            gap: 1rem;
        }
        @container (max-width: 1040px) {
            .desk {
                grid-template-columns: minmax(0, 1fr);
            }
        }
        .side {
            min-width: 0;
        }
        h3 {
            display: flex;
            align-items: baseline;
            gap: 0.5rem;
            margin: 0 0 0.5rem;
            font-size: 1rem;
        }
        h3 span {
            color: var(--p-text-muted-color);
            font-size: 0.8125rem;
            font-weight: 400;
        }
        .change,
        .side-tag {
            vertical-align: baseline;
        }
        .side-tag {
            font-weight: 600;
        }
        p-data-grid-row.cancelled {
            color: var(--p-text-muted-color);
        }
        p-data-grid-row.cancelled .side-tag {
            color: inherit;
        }
        .side-tag[data-side='Buy'] {
            color: light-dark(#15803d, #4ade80);
        }
        .side-tag[data-side='Sell'] {
            color: light-dark(#b91c1c, #f87171);
        }
        .sr-only {
            position: absolute;
            width: 1px;
            height: 1px;
            overflow: hidden;
            clip-path: inset(50%);
            white-space: nowrap;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class TradingDeskDemo {
    readonly watchPlugins = [liveDataPlugin({ pauseButton: true }), flashPlugin(), rowDropPlugin()];
    readonly bookPlugins = [rowDropPlugin(), liveDataPlugin({ pauseButton: true }), flashPlugin()];
    private readonly market = createMarket(SYMBOLS, 11);
    private readonly watch = viewChild.required<DataGridRoot>('watch');
    private readonly statusLine = viewChild.required<ElementRef<HTMLElement>>('statusLine');
    private readonly lastPrice = new Map<number, number>();
    private timer: ReturnType<typeof setInterval> | null = null;
    private nextId = 1;

    readonly quotes: Quote[] = this.market.rows;
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly orders = signal<Order[]>([]);
    private paused = false;
    readonly running = signal(false);
    readonly last = signal('Start the market, then drag a symbol to the order book: each order fills when the price reaches its limit.');
    readonly picked = computed(() => [...this.selection().keys]);
    readonly picks = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly stillOpen = ({ data }: { data: Order }) => data.open;
    readonly stateClass = (order: Order) => order.state;
    readonly pickedOrders = computed(() => [...this.picks().keys] as number[]);
    readonly stateLabel = STATE_LABEL;
    readonly working = computed(() => this.orders().filter((order) => order.state === 'working').length);
    readonly filled = computed(() => this.orders().filter((order) => order.state === 'filled').length);
    readonly pnl = computed(() => this.orders().reduce((sum, order) => (order.state === 'filled' ? sum + (order.side === 'Buy' ? 1 : -1) * (order.last - order.limit) * order.quantity : sum), 0));
    readonly price = (value: unknown) => (value == null ? '' : PRICE.format(value as number));
    readonly whole = (value: unknown) => (value == null ? '' : WHOLE.format(value as number));
    readonly money = (value: number) => \`\${value < 0 ? '-' : ''}$\${PRICE.format(Math.abs(value))}\`;

    constructor() {
        for (const quote of this.quotes) this.lastPrice.set(quote.id, quote.last);

        this.opening();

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

    send(side: Side): void {
        const keys = new Set(this.picked());
        const quotes = this.quotes.filter((quote) => keys.has(quote.id));

        this.place(quotes, side);
        this.selection.set(EMPTY_SELECTION);
    }

    dropped(event: DataGridRowDropEvent<Order>): void {
        if (event.source !== 'grid') return;

        this.place(event.rows as unknown as Quote[], 'Buy');
    }

    cancel(ids: readonly number[]): void {
        if (ids.length === 0) return;

        const fromRow = document.activeElement?.closest('[data-part="cell"]') != null;
        const wanted = new Set(ids);
        const done: number[] = [];

        this.orders.update((orders) =>
            orders.map((order) => {
                if (!wanted.has(order.id) || !order.open) return order;

                done.push(order.id);

                return { ...order, state: 'cancelled', open: false };
            })
        );
        this.picks.set(EMPTY_SELECTION);

        if (fromRow) setTimeout(() => this.statusLine().nativeElement.focus());

        this.last.set(done.length === 1 ? \`Order \${done[0]} cancelled.\` : \`\${done.length} orders cancelled: \${done.join(', ')}.\`);
    }

    private place(quotes: readonly Quote[], side: Side): void {
        if (quotes.length === 0) return;

        const made = quotes.map((quote): Order => {
            const now = this.lastPrice.get(quote.id) ?? quote.last;

            return {
                id: this.nextId++,
                quoteId: quote.id,
                symbol: quote.symbol,
                side,
                quantity: 100 * (1 + (quote.id % 5)),
                limit: Math.round((side === 'Buy' ? now * 0.999 : now * 1.001) * 100) / 100,
                last: now,
                state: 'working',
                open: true
            };
        });

        this.orders.update((orders) => [...made, ...orders]);
        this.last.set(\`\${made.length} \${side.toLowerCase()} order\${made.length === 1 ? '' : 's'} working: \${made.map((order) => order.symbol).join(', ')}.\`);
    }

    private opening(): void {
        const book: [number, Side, State][] = [
            [41, 'Buy', 'filled'],
            [87, 'Sell', 'filled'],
            [12, 'Buy', 'working'],
            [230, 'Sell', 'working'],
            [64, 'Buy', 'cancelled'],
            [158, 'Buy', 'working']
        ];

        this.orders.set(
            book
                .map(([index, side, state]): Order => {
                    const quote = this.quotes[index];
                    const limit = Math.round((side === 'Buy' ? quote.last * 0.999 : quote.last * 1.001) * 100) / 100;

                    return { id: this.nextId++, quoteId: quote.id, symbol: quote.symbol, side, quantity: 100 * (1 + (index % 5)), limit, last: quote.last, state, open: state === 'working' };
                })
                .reverse()
        );
    }

    private start(): void {
        this.running.set(true);
        this.timer = setInterval(() => {
            const moved = this.market.tick(TICK_SIZE);

            for (const quote of moved) this.lastPrice.set(quote.id, quote.last);

            this.watch()
                .applyTransactionAsync({ update: moved })
                .catch(() => undefined);
            this.follow();
        }, TICK_MS);
    }

    private follow(): void {
        const orders = this.orders();

        if (orders.length === 0) return;

        let changed = false;
        let fills = 0;
        const next = orders.map((order) => {
            const now = this.lastPrice.get(order.quoteId) ?? order.last;

            if (now === order.last && !order.open) return order;

            const crossed = order.open && (order.side === 'Buy' ? now <= order.limit : now >= order.limit);

            if (now === order.last && !crossed) return order;

            changed = true;

            if (crossed) fills++;

            return crossed ? { ...order, last: now, state: 'filled' as const, open: false } : { ...order, last: now };
        });

        if (!changed) return;

        this.orders.set(next);

        if (fills > 0) this.last.set(\`\${fills} order\${fills === 1 ? '' : 's'} filled.\`);
    }

    private stop(): void {
        if (this.timer !== null) clearInterval(this.timer);

        this.timer = null;
        this.running.set(false);
    }
}`
    };
}
