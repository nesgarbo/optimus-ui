import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-large-data-overview-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Where the rows live, and whether their count is known, decides how to show a large number of them.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Case</th>
                            <th>Use</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>The rows are in the browser, a few thousand to tens of thousands</td>
                            <td>Nothing special. Set <i>[data]</i>; the grid already draws only the rows in view.</td>
                        </tr>
                        <tr>
                            <td>The rows are in the browser, hundreds of thousands to ten million</td>
                            <td>A columnar source and the worker plugin, below.</td>
                        </tr>
                        <tr>
                            <td>The rows are on a server, and users scroll through them</td>
                            <td><a [routerLink]="'/datagrid/server-side'" fragment="overview" class="doc-link">Server-side data</a>: the grid asks for blocks as they scroll into view.</td>
                        </tr>
                        <tr>
                            <td>The rows are on a server, and users move between numbered pages</td>
                            <td><a [routerLink]="'/datagrid/pagination'" fragment="server" class="doc-link">Server pages</a>: one block per page, the paginator sized by the row count.</td>
                        </tr>
                        <tr>
                            <td>The rows are on a server and the total is unknown or slow to count (a log)</td>
                            <td><a [routerLink]="'/datagrid/more'" fragment="infinite" class="doc-link">Infinite scroll</a>: the grid asks for the next block until the server says stop.</td>
                        </tr>
                        <tr>
                            <td>Rows arrive or change while the user looks</td>
                            <td><a [routerLink]="'/datagrid/live-data'" fragment="overview" class="doc-link">Live data</a>, on top of client data.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="overview-scrolling-is-not-loading">Scrolling is not loading</h3>
            <p>
                The grid draws only the rows in view, for every data source, so scrolling is cheap. Loading is the separate choice, made with the table above. The one thing scrolling needs is a height; see
                <a [routerLink]="'/datagrid/virtualization'" fragment="overview" class="doc-link">Giving the grid a height</a>.
            </p>
            <h3 id="overview-ten-million-rows-in-the-browser">Ten million rows in the browser</h3>
            <p>
                A <a [routerLink]="'/datagrid/data-binding'" fragment="columnar-sources" class="doc-link">columnar source</a> holds one typed array per column, so the grid makes no row objects. The
                <a [routerLink]="'/datagrid/large-data'" fragment="worker" class="doc-link">worker plugin</a> sorts and filters off the main thread, so the page keeps responding.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The demo on <a [routerLink]="'/datagrid/data-binding'" fragment="columnar-sources" class="doc-link">Columnar sources</a> makes ten million rows that can be sorted and searched, with a jump to the last row. For timings see
                <a [routerLink]="'/datagrid/large-data'" fragment="measurements" class="doc-link">Measurements</a>.
            </p>
            <h3 id="overview-details">Details</h3>
            <ul>
                <li>Server modes sort, filter and group on the server; client data does it in the browser.</li>
                <li>Live data, flash, search and frozen rows refuse server data; see <a [routerLink]="'/datagrid/server-side'" fragment="limits" class="doc-link">Server-side limits</a>.</li>
                <li>Server and infinite data take transactions for loaded rows; see <a [routerLink]="'/datagrid/server-side'" fragment="transactions" class="doc-link">Changes from the server</a>.</li>
                <li><i>dataMode="server"</i> calls the <i>dataSource</i> and needs <i>serverPlugin()</i>.</li>
            </ul>
            <h3 id="overview-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/large-data'" fragment="worker" class="doc-link">Worker</a></li>
                <li><a [routerLink]="'/datagrid/large-data'" fragment="finding-rows" class="doc-link">Row lookup by key</a></li>
                <li><a [routerLink]="'/datagrid/large-data'" fragment="measurements" class="doc-link">Measurements</a></li>
                <li><a [routerLink]="'/datagrid/large-data'" fragment="arrow" class="doc-link">Arrow</a></li>
                <li><a [routerLink]="'/datagrid/live-data'" fragment="overview" class="doc-link">Live data</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgLargeDataOverviewDoc {
    readonly code1: Code = {
        typescript: `import { createColumnarSource, dataGridWorker } from '@primeui/angular-datagrid';

export class Products {
    readonly plugins = [dataGridWorker()];
    readonly source = createColumnarSource(ids.length, {
        id: { type: 'number', values: ids },
        name: { type: 'string', codes: nameCodes, dictionary: names },
        price: { type: 'number', values: prices }
    });
}`
    };
    readonly code2: Code = { html: `<p-data-grid-root [data]="source" dataKey="id" [plugins]="plugins" ariaLabel="Products">...</p-data-grid-root>` };
}
