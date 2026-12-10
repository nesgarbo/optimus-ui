import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesLiveDataLiveDeskDemo } from '../../demos-live/features-live-data-live-desk-demo';

@Component({
    selector: 'dg-live-data-everything-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesLiveDataLiveDeskDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>A trading desk: grouping, filtering, selection and editing on one grid while prices stream in.</p>
            <h3 id="everything-usage">Usage</h3>
            <p>Press Start the feed: 2,000 quotes get 2,000 updates a second. Then try each in turn.</p>
            <ul>
                <li>Tick Group by sector: groups keep their sums while they update.</li>
                <li>Type a symbol in Search: the filter follows the feed.</li>
                <li>Tick a few rows: the count above the grid follows them while they move.</li>
                <li>Click a Target cell and type a number: the edit stays open while the price in that row changes.</li>
            </ul>
        </app-docsectiontext>
        <div class="card">
            <data-grid-live-desk-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="everything-rules-for-live-rows">Rules for live rows</h3>
            <p>
                <strong>One latest version of each row.</strong> The feed and the edits both reach the grid as whole-row updates. Keep the latest version of each row in one map and build every update from it, so a tick never turns back a target the
                user typed and an edit never turns back a price.
            </p>
            <p><strong>Selection by key.</strong> The grid keeps the selection by <i>dataKey</i>, so a selected quote stays selected however far it moves. Do not keep a selection by row position.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The feed side does the same with <i>&#123; ...current.get(quote.id), ...quote &#125;</i> before it queues the update with <i>applyTransactionAsync</i>.</p>
            <p>The desk uses <i>editingPlugin()</i>, <i>groupPlugin()</i>, <i>liveDataPlugin()</i>, <i>flashPlugin()</i> and <i>historyPlugin()</i>.</p>
            <h3 id="everything-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/live-data'" fragment="transactions" class="doc-link">Transactions</a></li>
                <li><a [routerLink]="'/datagrid/live-data'" fragment="streams" class="doc-link">Streaming updates</a></li>
                <li><a [routerLink]="'/datagrid/live-data'" fragment="moving-rows" class="doc-link">Live sort and scroll position</a></li>
                <li><a [routerLink]="'/datagrid/live-data'" fragment="flash" class="doc-link">Flashing changed cells</a></li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="overview" class="doc-link">Editing</a></li>
                <li><a [routerLink]="'/datagrid/grouping'" fragment="overview" class="doc-link">Grouping</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgLiveDataEverythingDoc {
    readonly code1: Code = {
        typescript: `@Component({ selector: 'app-desk' })
export class DeskPage {
    private readonly grid = viewChild.required<DataGridRoot>('grid');
    private readonly current = new Map<DataGridKey, Quote>();

    onCellEdit(event: DataGridCellEditEvent): void {
        const update = event.changes.map((change) => {
            const next = { ...this.current.get(change.key)!, [change.field]: change.value };

            this.current.set(next.id, next);

            return next;
        });

        this.grid().applyTransaction({ update });
    }
}`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { type DataGridCellEditEvent, DataGridGroupLabelUI, type DataGridLiveSortMode, DataGridParts, DataGridRoot, type DataGridSelection, DataGridSelectionCheckboxUI, DataGridSortIconsUI, editingPlugin, EMPTY_SELECTION, flashPlugin, groupPlugin, historyPlugin, liveDataPlugin, selectedCount } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { createMarket, type Quote } from '../data/blotter';

const SYMBOLS = 2000;
const TICK_MS = 50;
const TICK_SIZE = 100;

type Position = Quote & { sector: string; target: number | null };

@Component({
    selector: 'data-grid-live-desk-demo',
    imports: [DataGridGroupLabelUI, DataGridSelectionCheckboxUI, DataGridSortIconsUI, DataGridParts, FormsModule, ButtonDirective, Checkbox, InputText, Select],
    standalone: true,
    template: \`
        <div class="flex flex-wrap items-center gap-3 mb-3">
            <button pButton severity="contrast" type="button" (click)="toggle()">{{ running() ? 'Stop the feed' : 'Start the feed' }}</button>
            <label class="flex items-center gap-2"><p-checkbox [binary]="true" [ngModel]="grouped()" (ngModelChange)="grouped.set($event)" /> Group by sector</label>
            <label class="flex items-center gap-2">
                Search
                <input pInputText type="search" placeholder="Symbol or name" [ngModel]="query()" (ngModelChange)="query.set($event)" />
            </label>
            <label class="flex items-center gap-2">
                Rows move
                <p-select ariaLabel="Rows move" [options]="liveSortOptions" optionLabel="label" optionValue="value" [ngModel]="liveSort()" (ngModelChange)="liveSort.set($event)" />
            </label>
            <span class="stats" role="status">{{ selectedCount() }} selected, {{ updates() }} updates</span>
        </div>
        <p-data-grid-root
            #grid="pDataGrid"
            [data]="rows"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="A live trading desk"
            [prepareKeys]="true"
            [liveSort]="liveSort()"
            [sort]="[{ field: 'change', order: -1 }]"
            [groupRowsBy]="grouped() ? ['sector'] : []"
            [globalFilter]="query()"
            [globalFilterFields]="['symbol', 'name']"
            selectionMode="multiple"
            [(selection)]="selection"
            editMode="cell"
            [validate]="validate"
            (cellEdit)="onCellEdit($event)"
            [rowHover]="true"
        >
            <p-data-grid-table-container [style.height.px]="440">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="select" [width]="48" frozen="start"><p-data-grid-selection-checkbox-ui /></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="symbol" [width]="110" frozen="start">
                                <p-data-grid-sort><p-data-grid-thead-title>Symbol</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="1" [minWidth]="180">
                                <p-data-grid-sort><p-data-grid-thead-title>Name</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="sector" [width]="120"><p-data-grid-thead-title>Sector</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="last" dataType="number" [width]="100" [valueFormatter]="price">
                                <p-data-grid-sort><p-data-grid-thead-title>Last</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="change" dataType="number" [width]="110" [valueFormatter]="percent">
                                <p-data-grid-sort><p-data-grid-thead-title>Change</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="volume" dataType="number" [width]="120" aggregate="sum" [valueFormatter]="count">
                                <p-data-grid-sort><p-data-grid-thead-title>Volume</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="target" dataType="number" [width]="110" [editable]="true" [valueFormatter]="price"><p-data-grid-thead-title>Target</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            <p-data-grid-cell field="select"><p-data-grid-selection-checkbox-ui /></p-data-grid-cell>
                            <p-data-grid-cell field="symbol" />
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="sector" />
                            <p-data-grid-cell field="last" />
                            <p-data-grid-cell field="change" />
                            <p-data-grid-cell field="volume" />
                            <p-data-grid-cell field="target"><p-data-grid-cell-editor /></p-data-grid-cell>
                        </p-data-grid-row>
                        <ng-template pDataGridGroupRowDef>
                            <p-data-grid-group-row><p-data-grid-group-label-ui /></p-data-grid-group-row>
                        </ng-template>
                    </p-data-grid-tbody>
                    <p-data-grid-footer-row>Total</p-data-grid-footer-row>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class LiveDeskDemo {
    readonly plugins = [editingPlugin(), groupPlugin({ aggregations: { volume: 'sum' }, defaultExpandedDepth: 1 }), liveDataPlugin({ pauseButton: true }), flashPlugin(), historyPlugin()];
    private readonly market = createMarket(SYMBOLS, 11);
    private readonly grid = viewChild.required<DataGridRoot>('grid');
    private timer: ReturnType<typeof setInterval> | null = null;
    private readonly current = new Map<number, Position>(this.market.rows.map((quote) => [quote.id, { ...quote, sector: sectorOf(quote), target: null }]));

    readonly rows: Position[] = inTurn([...this.current.values()]);
    readonly running = signal(false);
    readonly updates = signal(0);
    readonly grouped = signal(false);
    readonly query = signal('');
    readonly liveSort = signal<DataGridLiveSortMode>('deferred');
    readonly liveSortOptions: { label: string; value: DataGridLiveSortMode }[] = [
        { label: 'once a second', value: 'deferred' },
        { label: 'at once', value: 'immediate' },
        { label: 'when the pointer leaves', value: 'paused' }
    ];
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly selectedCount = () => selectedCount(this.selection(), this.rows.length);
    readonly price = (value: number | null) => (value == null ? '' : value.toFixed(2));
    readonly percent = (value: number) => \`\${value >= 0 ? '+' : ''}\${value.toFixed(2)}%\`;
    private readonly counter = new Intl.NumberFormat('en');
    readonly count = (value: number) => this.counter.format(value);
    readonly validate = (value: unknown, _row: unknown, field: string): string | null => (field === 'target' && value != null && (value as number) <= 0 ? 'A target is above zero' : null);

    constructor() {
        inject(DestroyRef).onDestroy(() => this.stop());
    }

    toggle(): void {
        if (this.running()) this.stop();
        else this.start();
    }

    onCellEdit(event: DataGridCellEditEvent): void {
        const update: Position[] = [];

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
        this.running.set(true);
        this.timer = setInterval(() => {
            const update = this.market.tick(TICK_SIZE).map((quote) => {
                const next = { ...this.current.get(quote.id)!, ...quote };

                this.current.set(quote.id, next);

                return next;
            });

            this.grid()
                .applyTransactionAsync({ update })
                .catch(() => undefined);
            this.updates.update((total) => total + update.length);
        }, TICK_MS);
    }

    private stop(): void {
        if (this.timer !== null) clearInterval(this.timer);

        this.timer = null;
        this.running.set(false);
    }
}

function sectorOf(quote: Quote): string {
    return quote.name.slice(quote.name.lastIndexOf(' ') + 1);
}

function inTurn(positions: Position[]): Position[] {
    const lanes = new Map<string, Position[]>();

    for (const position of positions) {
        const lane = lanes.get(position.sector) ?? [];

        lane.push(position);
        lanes.set(position.sector, lane);
    }

    const lists = [...lanes.values()];
    const out: Position[] = [];

    for (let i = 0; out.length < positions.length; i++) for (const list of lists) if (i < list.length) out.push(list[i]);

    return out;
}`
    };
}
