import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesLiveDataBlotterDemo } from '../../demos-live/features-live-data-blotter-demo';

@Component({
    selector: 'dg-live-data-overview-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesLiveDataBlotterDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Live data is a grid whose rows change while someone looks at it: prices, order status, a feed of events. The application tells the grid what changed, and the grid updates only that.</p>
            <h3 id="overview-usage">Usage</h3>
            <p>Press Start the feed: updates arrive about a thousand times a second. Then change Rows move to "once a second" and the rows stop jumping.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-blotter-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Three calls cover it. Start with the first and move down the table as updates get more frequent.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>The data changes</th>
                            <th>Use</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Now and then, and the application already holds the whole array</td>
                            <td>Set a new array in which only the changed rows are new objects: <a [routerLink]="'/datagrid/data-binding'" fragment="updating-data" class="doc-link">Updating data</a>.</td>
                        </tr>
                        <tr>
                            <td>Rows are added, replaced or removed, a few at a time</td>
                            <td><i>applyTransaction</i> with <i>liveDataPlugin()</i>: <a [routerLink]="'/datagrid/live-data'" fragment="transactions" class="doc-link">Transactions</a>.</td>
                        </tr>
                        <tr>
                            <td>Many changes a second</td>
                            <td><i>applyTransactionAsync</i>, which applies a frame's worth at once: <a [routerLink]="'/datagrid/live-data'" fragment="streams" class="doc-link">Streaming updates</a>.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>Add the plugins once, in the root's <i>plugins</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="overview-while-the-data-moves">While the data moves</h3>
            <ul>
                <li><strong>A sorted row that changes its place.</strong> <i>liveSort</i> decides when it moves. See <a [routerLink]="'/datagrid/live-data'" fragment="moving-rows" class="doc-link">Live sort and scroll position</a>.</li>
                <li>
                    <strong>Rows added above the row being read.</strong> The scroll position follows that row, and a button counts the new rows. See
                    <a [routerLink]="'/datagrid/live-data'" fragment="moving-rows" class="doc-link">Keeping the reader in place</a>.
                </li>
                <li><strong>Not seeing what changed.</strong> <i>flashPlugin()</i> lights up changed cells. See <a [routerLink]="'/datagrid/live-data'" fragment="flash" class="doc-link">Flashing changed cells</a>.</li>
            </ul>
            <h3 id="overview-details">Details</h3>
            <ul>
                <li>Neither plugin is loaded until it is added.</li>
                <li>Live data is for client data. A server grid takes transactions without the plugin; see <a [routerLink]="'/datagrid/server-side'" fragment="transactions" class="doc-link">Changes from the server</a>.</li>
                <li>Selection is kept by row key, and an open edit stays open while its row changes.</li>
            </ul>
            <h3 id="overview-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/live-data'" fragment="transactions" class="doc-link">Transactions</a></li>
                <li><a [routerLink]="'/datagrid/live-data'" fragment="streams" class="doc-link">Streaming updates</a></li>
                <li><a [routerLink]="'/datagrid/live-data'" fragment="moving-rows" class="doc-link">Live sort and scroll position</a></li>
                <li><a [routerLink]="'/datagrid/live-data'" fragment="flash" class="doc-link">Flashing changed cells</a></li>
                <li><a [routerLink]="'/datagrid/live-data'" fragment="everything" class="doc-link">Live data with other features</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgLiveDataOverviewDoc {
    readonly code1: Code = { typescript: `readonly plugins = [liveDataPlugin(), flashPlugin()];` };
    readonly code2: Code = { html: `<p-data-grid-root [data]="quotes" dataKey="id" [plugins]="plugins" ariaLabel="Quotes">...</p-data-grid-root>` };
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
