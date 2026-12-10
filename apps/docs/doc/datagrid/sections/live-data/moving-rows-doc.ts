import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesLiveDataFeedDemo } from '../../demos-live/features-live-data-feed-demo';

@Component({
    selector: 'dg-live-data-moving-rows-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesLiveDataFeedDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>A sorted row whose value changes can jump under the pointer, and rows that arrive above the one being read push it down the screen. <i>liveSort</i> decides when a row moves, and <i>scrollAnchoring</i> keeps the reader in place.</p>
            <h3 id="moving-rows-usage">Usage</h3>
            <p>Scroll down to read an older event, then press Start the feed: the event stays where it is and a "new rows" button counts what arrived above. Change Scroll position to "stays where it is" to compare.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-feed-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="moving-rows-when-a-sorted-row-moves">When a sorted row moves</h3>
            <p><i>liveSort</i> chooses when a sorted row moves to its new place.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Mode</th>
                            <th>The row moves</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>immediate</i></td>
                            <td>At once. This is the default.</td>
                        </tr>
                        <tr>
                            <td><i>deferred</i></td>
                            <td>At most once per <i>liveSortInterval</i> milliseconds (1000). The cells show the new values meanwhile.</td>
                        </tr>
                        <tr>
                            <td><i>paused</i></td>
                            <td>When the pointer has left the grid and the focus is not inside it, a moment after the last of them (about 800 ms).</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Rows that were added appear in the order at once in every mode. <i>releaseLiveSort()</i> on the root places the held rows now.</p>
            <h4>While selecting, clicking or focusing</h4>
            <ul>
                <li>While a range is drawn, with <i>Shift</i> held or by dragging, no row moves until it ends.</li>
                <li>A press holds the rows until half a second after the button comes up.</li>
                <li>While a cell is edited, no row moves until the editor closes.</li>
                <li>A focused row that moves out of view hands focus to the grid in <i>immediate</i> and <i>deferred</i>; <i>paused</i> keeps focus where it is.</li>
            </ul>
            <h3 id="moving-rows-keeping-the-reader-in-place">Keeping the reader in place</h3>
            <p>When rows are added or removed above the row at the top of the view, or above the focused row, the scroll position follows that row so it stays where it is on screen. <i>scrollAnchoring="off"</i> turns this off.</p>
            <h4>A button for the rows above</h4>
            <p>
                <i>p-data-grid-new-rows</i> shows a button under the header with the number of rows that arrived above the view, such as "12 new rows". Put it in the table container, before the table. A click scrolls to the top, and the button is
                hidden while no row arrived above.
            </p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The text is the <i>newRows</i> label, a plural label; content inside the part replaces it. <i>pDataGridNewRows</i> on a custom element gives <i>count()</i>, <i>text()</i> and <i>show()</i> without the button.</p>
            <h3 id="moving-rows-details">Details</h3>
            <ul>
                <li>At the top of the grid nothing is anchored, so new rows there are seen.</li>
                <li>Grouped and tree views are not anchored, nor flat rows past about 222,500 at the default row height.</li>
                <li><i>releaseLiveSort()</i> during a range draw places the rows when the range is done.</li>
            </ul>
            <h3 id="moving-rows-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/virtualization'" fragment="variable-height" class="doc-link">Rows of their own heights</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgLiveDataMovingRowsDoc {
    readonly code1: Code = { html: `<p-data-grid-root [data]="quotes" dataKey="id" [plugins]="plugins" [liveSort]="'deferred'" [liveSortInterval]="1500" ariaLabel="Quotes">...</p-data-grid-root>` };
    readonly code2: Code = {
        html: `<p-data-grid-table-container [style.height.px]="420">
    <p-data-grid-new-rows />
    <p-data-grid-table>...</p-data-grid-table>
</p-data-grid-table-container>`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts, DataGridRoot, type DataGridScrollAnchoring, liveDataPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { createEvents, type FeedEvent } from '../data/blotter';

@Component({
    selector: 'data-grid-feed-demo',
    imports: [DataGridParts, FormsModule, ButtonDirective, Select],
    standalone: true,
    template: \`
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
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FeedDemo {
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
}`
    };
}
