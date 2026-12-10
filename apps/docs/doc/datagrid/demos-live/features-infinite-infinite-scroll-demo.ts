import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts, serverPlugin } from '@openng/optimus-ui/datagrid';
import { createEvents, type FeedEvent } from '../data/blotter';
import { createMockServer } from '../data/server';

@Component({
    selector: 'data-grid-infinite-scroll-demo',
    imports: [DataGridParts],
    standalone: true,
    template: `
        <p class="text-sm text-muted-color mb-3" role="status">{{ stats().answered }} {{ stats().answered === 1 ? 'block' : 'blocks' }} loaded, {{ stats().cancelled }} cancelled; last asked for {{ stats().last }}.</p>
        <p-data-grid-root dataMode="infinite" [dataSource]="server.dataSource" dataKey="id" [plugins]="plugins" ariaLabel="An event log that loads on scroll" [blockSize]="100">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="id" dataType="number" [width]="100"><p-data-grid-thead-title>Event</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="time" dataType="date" [width]="200" [valueFormatter]="time"><p-data-grid-thead-title>Time</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="source" [width]="140"><p-data-grid-thead-title>Source</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="level" [width]="120"><p-data-grid-thead-title>Level</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="message" [flex]="1" [minWidth]="240"><p-data-grid-thead-title>Message</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesInfiniteInfiniteScrollDemo {
    readonly plugins = [serverPlugin()];
    readonly server = createMockServer<FeedEvent>(createEvents(2350), { latency: [200, 500], countRows: false });
    readonly stats = this.server.stats;
    readonly time = (value: unknown) => new Date(value as number).toISOString().slice(0, 19).replace('T', ' ');
}
