import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgGettingStartedSsrInitialRowsDemo } from '../../demos/getting-started-ssr-initial-rows-demo';

@Component({
    selector: 'dg-getting-started-server-side-rendering-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgGettingStartedSsrInitialRowsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="server-side-rendering-what-the-server-renders">What the server renders</h3>
            <p>The server renders the grid's frame and the browser fills in the rows. The first paint has the table container, the header and its state, and the rows appear once the browser starts the application.</p>
            <p>
                The frame holds the <i>grid</i> role (<i>treegrid</i> for grouped, pivoted, tree or detail grids) with its label and its row and column counts, the header cells with <i>aria-sort</i>, the header content, the footer row and the
                container height. It renders no body rows unless <i>initialRows</i> is set, because the server has no layout to tell how many rows fit.
            </p>
            <h3 id="server-side-rendering-first-rows-on-the-server">First rows on the server</h3>
            <p><i>[initialRows]</i> sets how many rows the server draws, at most 500. Pick the number: rows of 40px in a container of 420px need about 10.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The demo sets <i>[initialRows]="10"</i>. In the browser it looks like any other grid. The setting changes only what the server sends before scripts run, and with <i>provideClientHydration()</i> the grid reuses those row elements.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-initial-rows-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <ul>
                <li>Set <i>locale</i>. Without it, numbers and dates formatted on the server may differ from the browser's.</li>
                <li>Set <i>[timeZone]</i> when a date shows times, for example <i>timeZone="Europe/Berlin"</i>. A <i>timeZone</i> in a column's <i>format</i> wins for that column.</li>
                <li>
                    A state the server should draw goes in <i>[initialState]</i>, a snapshot of what <i>getState</i> returns. A model given a starting value, such as <i>[(sort)]</i> or <i>[(page)]</i>, sets that one value on the client;
                    <i>[initialState]</i> restores a saved snapshot, works on the server and needs <i>statePlugin()</i>.
                </li>
            </ul>
            <p>If search engines must read more than the first screen, render that data as a table outside the grid.</p>
            <h3 id="server-side-rendering-content-security-policy">Content Security Policy</h3>
            <p>
                A <i>style-src</i> without <i>'unsafe-inline'</i> makes the browser ignore the server markup's <i>style</i> attributes, and the first paint loses the grid's layout. Give the page's nonce to the root's <i>nonce</i> input, or provide
                <i>CSP_NONCE</i>, and the server markup carries the layout in a <i>&lt;style&gt;</i> element with that nonce. When the grid mounts, it moves the layout into the element's style object and removes the <i>&lt;style&gt;</i> element.
                Without a nonce, the grid uses rows of 40px until it mounts.
            </p>
            <h3 id="server-side-rendering-what-does-not-run-on-the-server">What does not run on the server</h3>
            <p>
                License verification runs in the browser only, so a missing key shows its banner after the browser starts the application, as the first row in the root, and the header and rows move down by its height. Register the key in
                <i>main.ts</i>, not only in <i>main.server.ts</i>, as <a [routerLink]="'/datagrid'" fragment="setup" class="doc-link">Setup</a> shows.
            </p>
            <p>Sorting with the worker plugin also happens in the browser. The server still renders the frame with <i>aria-rowcount</i> and <i>aria-sort</i>.</p>
            <h3 id="server-side-rendering-a-grid-in-an-ssr-application">A grid in an SSR application</h3>
            <p>
                Write the grid as in <a [routerLink]="'/datagrid'" fragment="setup" class="doc-link">Setup</a>, with the same <i>plugins</i> and <i>provideDataGridPlugins</i>, and let the Angular CLI's server entry render the page. Only custom code
                that reads <i>window</i> or <i>document</i> needs a guard; call <i>scrollToRow</i> and <i>focusCell</i> in the browser, for example from <i>afterNextRender</i>.
            </p>
            <h3 id="server-side-rendering-details">Details</h3>
            <ul>
                <li><i>[initialRows]</i> applies to client-side data: flat, grouped or tree, with pages. A grid with a <i>dataSource</i>, a <i>lazy</i> grid or a frozen plugin draws no rows on the server. Leave it unset for a pivot grid.</li>
                <li><i>columnState</i> applies on the server. A hidden column is left out of <i>aria-colcount</i> and its body cells are drawn empty.</li>
                <li>A <i>stateStorage</i> with a synchronous <i>get</i> is read on the server, and <i>[initialState]</i> wins over it. <i>'local'</i> and <i>'session'</i> storage are read in the browser only.</li>
            </ul>
            <h3 id="server-side-rendering-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid'" fragment="browser-support" class="doc-link">Browser support</a></li>
                <li><a [routerLink]="'/datagrid'" fragment="testing" class="doc-link">Testing</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgGettingStartedServerSideRenderingDoc {
    readonly code1: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products" locale="en-US" [initialRows]="20"></p-data-grid-root>` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-initial-rows-demo',
    imports: [DataGridParts],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products drawn on the server" locale="en-US" [initialRows]="10" [rowHeight]="40">
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="code" [width]="110"><p-data-grid-thead-title>Code</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="160"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [width]="140"><p-data-grid-thead-title>Category</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="100" [format]="{ style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' }">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
                            <p-data-grid-cell field="code" />
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class InitialRowsDemo {
    readonly rows: Product[] = createProducts(1000);
}`
    };
}
