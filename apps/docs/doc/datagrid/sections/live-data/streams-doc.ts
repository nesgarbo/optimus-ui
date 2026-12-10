import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesLiveDataBlotterDemo } from '../../demos-live/features-live-data-blotter-demo';

@Component({
    selector: 'dg-live-data-streams-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesLiveDataBlotterDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>A market feed can send a thousand updates a second. <i>applyTransactionAsync</i> queues them and applies everything queued in the next frame, in one pass through the sort and the filters.</p>
            <h3 id="streams-usage">Usage</h3>
            <p>Press Start the feed: 5,000 quotes update about a thousand times a second and the grid keeps up.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-blotter-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The call takes the same argument as <i>applyTransaction</i> and needs the same <i>liveDataPlugin()</i>. The promise it returns settles with the result of that pass.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Each update is a whole row object, as in <a [routerLink]="'/datagrid/live-data'" fragment="transactions" class="doc-link">Transactions</a>.</p>
            <h3 id="streams-flushing-and-the-first-transaction">Flushing and the first transaction</h3>
            <p><i>flushTransactions()</i> on the root applies the queue at once, for when the next line of code needs the result. On a large grid set <i>[prepareKeys]="true"</i> so the first transaction does not pay for building the key index.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="streams-pausing-the-feed">Pausing the feed</h3>
            <p>
                <i>pause()</i> on the live data plugin holds the updates that arrive through <i>applyTransactionAsync</i>, <i>resume()</i> applies them in one pass, and <i>isPaused()</i> says whether the feed is paused. A polite live region announces
                "Live updates are paused" and "Live updates resumed" (<i>livePaused</i> and <i>liveResumed</i> in the locale text). Updates released by <i>resume()</i> do not flash.
            </p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>liveDataPlugin(&#123; pauseButton: true &#125;)</i> adds a Pause updates toggle button to the toolbar of a preset. It is off by default, and its label is the <i>livePause</i> key of the locale text.</p>
            <h3 id="streams-details">Details</h3>
            <ul>
                <li>While paused, updates fold to one per key and the last write wins.</li>
                <li>A write while paused (a transaction, cell edit, paste, fill, undo, redo or new <i>data</i>) applies at once and drops the held updates of the rows it touches.</li>
                <li><i>flushTransactions()</i> applies nothing while paused and returns <i>null</i>.</li>
            </ul>
            <h3 id="streams-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/live-data'" fragment="moving-rows" class="doc-link">Live sort and scroll position</a></li>
                <li><a [routerLink]="'/datagrid/live-data'" fragment="flash" class="doc-link">Flashing changed cells</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgLiveDataStreamsDoc {
    readonly code1: Code = {
        typescript: `@Component({
    imports: [DataGridParts],
    template: \`<p-data-grid-root [data]="quotes" dataKey="id" [plugins]="plugins" ariaLabel="Quotes">...</p-data-grid-root>\`
})
export class Blotter {
    readonly plugins = [liveDataPlugin()];
    readonly quotes: Array<Record<string, unknown>> = [];
    private readonly grid = viewChild.required(DataGridRoot);
    private timer: ReturnType<typeof setInterval> | undefined;

    start(market: { tick(count: number): Array<Record<string, unknown>> }): void {
        this.timer = setInterval(() => void this.grid().applyTransactionAsync({ update: market.tick(50) }), 50);
    }
}`
    };
    readonly code2: Code = { html: `<p-data-grid-root [data]="quotes" dataKey="id" [plugins]="plugins" [prepareKeys]="true" ariaLabel="Quotes">...</p-data-grid-root>` };
    readonly code3: Code = {
        typescript: `const live = grid.engine.use('live');

live?.pause();
live?.resume();`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { type DataGridLiveSortMode, DataGridParts, DataGridRoot, DataGridSortIconsUI, flashPlugin, liveDataPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { createMarket, type Quote } from '../data/blotter';

const TICK_MS = 50;
const TICK_SIZE = 50;
const price = (value: unknown) => (value as number).toFixed(2);

@Component({
    selector: 'data-grid-blotter-demo',
    imports: [DataGridParts, FormsModule, ButtonDirective, Select, DataGridSortIconsUI],
    standalone: true,
    template: \`
        <div class="flex flex-wrap items-center gap-4 mb-3">
            <button pButton severity="contrast" type="button" (click)="running() ? stop() : start()">{{ running() ? 'Stop the feed' : 'Start the feed' }}</button>
            <label class="flex items-center gap-2">
                Rows move
                <p-select ariaLabel="Rows move" [options]="liveSortOptions" optionLabel="label" optionValue="value" [ngModel]="liveSort()" (ngModelChange)="liveSort.set($event)" />
            </label>
            <span class="stats" role="status">{{ updates() }} updates sent, {{ rate() }} a second{{ running() || updates() === 0 ? '' : ' on average' }}</span>
        </div>
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="A blotter of five thousand quotes" [liveSort]="liveSort()" [prepareKeys]="true" [sort]="[{ field: 'change', order: -1 }]">
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [valueFormatter]="column.format">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                    </p-data-grid-sort>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class BlotterDemo {
    readonly plugins = [liveDataPlugin({ pauseButton: true }), flashPlugin()];
    private readonly market = createMarket(5000);
    private readonly grid = viewChild.required<DataGridRoot>('grid');
    private timer: ReturnType<typeof setInterval> | null = null;
    private counted = 0;
    private started = 0;

    readonly rows = this.market.rows;
    readonly running = signal(false);
    readonly updates = signal(0);
    readonly rate = signal(0);
    readonly liveSort = signal<DataGridLiveSortMode>('immediate');
    readonly liveSortOptions: { label: string; value: DataGridLiveSortMode }[] = [
        { label: 'at once', value: 'immediate' },
        { label: 'once a second', value: 'deferred' },
        { label: 'when the pointer leaves', value: 'paused' }
    ];
    readonly columns: { field: keyof Quote; title: string; dataType?: 'number'; format?: (value: unknown) => string }[] = [
        { field: 'symbol', title: 'Symbol' },
        { field: 'name', title: 'Name' },
        { field: 'last', title: 'Last', dataType: 'number', format: price },
        { field: 'change', title: 'Change %', dataType: 'number', format: (value) => \`\${(value as number).toFixed(2)}%\` },
        { field: 'bid', title: 'Bid', dataType: 'number', format: price },
        { field: 'ask', title: 'Ask', dataType: 'number', format: price },
        { field: 'volume', title: 'Volume', dataType: 'number', format: (value) => (value as number).toLocaleString('en') }
    ];

    constructor() {
        inject(DestroyRef).onDestroy(() => this.stop());
    }

    start(): void {
        this.running.set(true);
        this.counted = 0;
        this.started = performance.now();

        this.timer = setInterval(() => {
            const elapsed = performance.now() - this.started;
            const due = Math.min(Math.floor((elapsed / TICK_MS) * TICK_SIZE) - this.counted, TICK_SIZE * 4);

            if (due <= 0) return;

            this.grid()
                .applyTransactionAsync({ update: this.market.tick(due) })
                .catch(() => undefined);
            this.counted += due;
            this.updates.update((total) => total + due);
            this.rate.set(Math.round((this.counted / elapsed) * 1000));
        }, TICK_MS);
    }

    stop(): void {
        if (this.timer !== null) clearInterval(this.timer);

        this.timer = null;
        this.running.set(false);
    }
}`
    };
}
