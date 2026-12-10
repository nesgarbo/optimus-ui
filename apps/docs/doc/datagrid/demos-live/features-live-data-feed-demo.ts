import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts, DataGridRoot, type DataGridScrollAnchoring, liveDataPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { createEvents, type FeedEvent } from '../data/blotter';

@Component({
    selector: 'data-grid-feed-demo',
    imports: [DataGridParts, FormsModule, ButtonDirective, Select],
    standalone: true,
    template: `
        <div class="flex flex-wrap items-center gap-3 mb-3">
            <button pButton severity="contrast" type="button" (click)="toggle()">{{ running() ? 'Pause the feed' : 'Start the feed' }}</button>
            <label class="flex items-center gap-2">
                Scroll position
                <p-select ariaLabel="Scroll position" [options]="anchoringOptions" optionLabel="label" optionValue="value" [ngModel]="anchoring()" (ngModelChange)="anchoring.set($event)" />
            </label>
            <span class="stats" role="status">{{ count() }} events</span>
        </div>
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="A feed with the newest events on top" [rowHover]="true" [scrollAnchoring]="anchoring()" [sort]="[{ field: 'time', order: -1 }]">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-new-rows />
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="time" dataType="date" [width]="200" [valueFormatter]="time">
                                <p-data-grid-thead-title>Time</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="level" [width]="120">
                                <p-data-grid-thead-title>Level</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="message" [flex]="1" [minWidth]="240">
                                <p-data-grid-thead-title>Message</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesLiveDataFeedDemo {
    readonly plugins = [liveDataPlugin({ pauseButton: true })];
    private readonly grid = viewChild.required<DataGridRoot>('grid');
    private timer: ReturnType<typeof setInterval> | null = null;
    private next = 501;

    readonly rows: FeedEvent[] = createEvents(500);
    readonly running = signal(false);
    readonly count = signal(500);
    readonly anchoring = signal<DataGridScrollAnchoring>('auto');
    readonly anchoringOptions: { label: string; value: DataGridScrollAnchoring }[] = [
        { label: 'stays on the row in view', value: 'auto' },
        { label: 'stays where it is', value: 'off' }
    ];
    readonly time = (value: unknown) => new Date(value as number).toISOString().slice(0, 19).replace('T', ' ');

    constructor() {
        inject(DestroyRef).onDestroy(() => this.stop());
    }

    toggle(): void {
        if (this.running()) this.stop();
        else this.start();
    }

    private start(): void {
        this.running.set(true);
        this.timer = setInterval(() => {
            const events = createEvents(2, this.next);

            this.next += 2;
            this.grid()
                .applyTransactionAsync({ add: events })
                .catch(() => undefined);
            this.count.update((total) => total + 2);
        }, 200);
    }

    private stop(): void {
        if (this.timer !== null) clearInterval(this.timer);

        this.timer = null;
        this.running.set(false);
    }
}
