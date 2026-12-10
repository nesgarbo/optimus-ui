import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, viewChild } from '@angular/core';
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
    template: `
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
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesLiveDataBlotterDemo {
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
        { field: 'change', title: 'Change %', dataType: 'number', format: (value) => `${(value as number).toFixed(2)}%` },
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
}
