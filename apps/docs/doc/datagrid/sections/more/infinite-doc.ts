import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesInfiniteInfiniteScrollDemo } from '../../demos-live/features-infinite-infinite-scroll-demo';
import { DgFeaturesInfiniteInfiniteGroupsDemo } from '../../demos-live/features-infinite-infinite-groups-demo';

@Component({
    selector: 'dg-more-infinite-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesInfiniteInfiniteScrollDemo, DgFeaturesInfiniteInfiniteGroupsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Use infinite scroll for a list with no known end: a log, a feed, or a query that cannot count its result cheaply. The grid asks for the next block as the user scrolls and shows a loading row while more may come.</p>
            <h3 id="infinite-usage">Usage</h3>
            <p>The demo is an event log behind a simulated server. Scroll down: a block loads when the scroll nears its end, and a block that is scrolled past is cancelled. At the end the loading row goes away.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-infinite-scroll-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="infinite-setting-it-up">Setting it up</h3>
            <p>Use <i>dataMode="infinite"</i> with the same data source and <i>serverPlugin()</i> as <i>dataMode="server"</i>. The answer says whether more rows follow instead of how many there are.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The request has the same fields as on <a [routerLink]="'/datagrid/server-side'" fragment="overview" class="doc-link">Server-side data</a>: <i>start</i>, <i>end</i>, <i>sort</i>, <i>filters</i>, <i>signal</i> and the rest.</p>
            <h3 id="infinite-how-the-grid-knows-the-end">How the grid knows the end</h3>
            <p>
                An answer with <i>hasMore: false</i> ends the list, and so does a block shorter than expected. A source that cannot tell can return only <i>rows</i>. An answer may carry <i>rowCount</i>, and the grid then behaves like a server grid
                until the sort or the filters change.
            </p>
            <h3 id="infinite-how-requests-flow">How requests flow</h3>
            <p>
                The next block is asked for ahead of the scroll, and a block scrolled past is cancelled through its <i>signal</i>. A sort or filter change starts over. Block size, delay and cache limit are the same inputs as in
                <a [routerLink]="'/datagrid/server-side'" fragment="caching" class="doc-link">Blocks, cancellation and caching</a>; loading rows and the error overlay work as in
                <a [routerLink]="'/datagrid/server-side'" fragment="loading" class="doc-link">Loading rows and errors</a>.
            </p>
            <h3 id="infinite-accessibility">Accessibility</h3>
            <p>
                While more rows may exist <i>aria-rowcount</i> is <i>-1</i>, which is how ARIA says the total is unknown; it becomes the real count at the end. Selection works as on server data; see
                <a [routerLink]="'/datagrid/server-side'" fragment="with-features" class="doc-link">Selection, editing and export</a>.
            </p>
            <h3 id="infinite-groups-trees-and-pivots">Groups, trees and pivots</h3>
            <p>
                Grouped rows, a tree and a pivot work as with <i>dataMode="server"</i>. Groups load block by block like rows, an opened group asks for its own rows as the scroll moves inside it, and the server answers with <i>hasMore</i> for each
                list, at every level.
            </p>
            <p>The first demo groups 50,000 products by category and brand. Open a category, then a brand, and scroll.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-infinite-groups-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>A tree and a pivot follow the same rule: tree roots, and the top-level groups of a pivot, load in blocks as the view reaches the end, and an opened folder or group lists its own entries until it ends.</p>
            <h3 id="infinite-what-does-not-work">What does not work</h3>
            <p>Plugins that need all rows in the browser are refused, as for server data; see <a [routerLink]="'/datagrid/server-side'" fragment="limits" class="doc-link">Limits</a>.</p>
            <h3 id="infinite-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/server-side'" fragment="overview" class="doc-link">Server-side data</a></li>
                <li><a [routerLink]="'/datagrid/large-data'" fragment="overview" class="doc-link">Large data</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgMoreInfiniteDoc {
    readonly code1: Code = {
        typescript: `@Component({
    imports: [DataGridParts],
    template: \` <p-data-grid-root dataMode="infinite" [dataSource]="events" dataKey="id" [plugins]="plugins" ariaLabel="Events"> </p-data-grid-root> \`
})
export class Events {
    readonly plugins = [serverPlugin()];
    readonly events: DataGridDataSource<EventRow> = {
        async getRows({ start, end, signal }) {
            const response = await fetch(\`/api/events?from=\${start}&to=\${end}\`, { signal });
            const { rows, more } = await response.json();

            return { rows, hasMore: more };
        }
    };
}`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts, serverPlugin } from '@openng/optimus-ui/datagrid';
import { createEvents, type FeedEvent } from '../data/blotter';
import { createMockServer } from '../data/server';

@Component({
    selector: 'data-grid-infinite-scroll-demo',
    imports: [DataGridParts],
    standalone: true,
    template: \`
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
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class InfiniteScrollDemo {
    readonly plugins = [serverPlugin()];
    readonly server = createMockServer<FeedEvent>(createEvents(2350), { latency: [200, 500], countRows: false });
    readonly stats = this.server.stats;
    readonly time = (value: unknown) => new Date(value as number).toISOString().slice(0, 19).replace('T', ' ');
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type DataGridDataSource, DataGridGroupLabelUI, DataGridParts, groupPlugin, serverPlugin } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';
import { createMockServer } from '../data/server';

const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 });

@Component({
    selector: 'data-grid-infinite-groups-demo',
    imports: [DataGridGroupLabelUI, DataGridParts],
    standalone: true,
    template: \`
        <p-data-grid-root dataMode="infinite" [dataSource]="source" dataKey="id" [plugins]="plugins" ariaLabel="Products grouped on a server that does not count them" [groupRowsBy]="['category', 'brand']" groupCountField="items" [blockSize]="100">
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="category" [width]="260">
                                <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="220">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="brand" [width]="140">
                                <p-data-grid-thead-title>Brand</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="140" aggregate="sum" [valueFormatter]="money">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of source">
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="brand" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                        <ng-template pDataGridGroupRowDef>
                            <p-data-grid-group-row>
                                <p-data-grid-group-label-ui />
                            </p-data-grid-group-row>
                        </ng-template>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class InfiniteGroupsDemo {
    readonly plugins = [serverPlugin(), groupPlugin()];
    readonly money = (value: unknown) => dollars.format(Number(value));
    private readonly server = createMockServer<Product>(createProducts(50_000), { sum: ['price'], countRows: false });
    readonly source: DataGridDataSource<Product> = {
        getRows: async (request) => {
            const answer = await this.server.dataSource.getRows(request);
            const grouped = (request.groupBy?.length ?? 0) > (request.groupKeys?.length ?? 0);

            if (!grouped) return answer;

            return {
                ...answer,
                rows: answer.rows.map((row) => {
                    const { count, ...rest } = row as unknown as Record<string, unknown>;

                    return { ...rest, items: count } as unknown as Product;
                })
            };
        }
    };
}`
    };
}
