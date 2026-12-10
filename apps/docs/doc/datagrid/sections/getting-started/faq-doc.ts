import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-getting-started-faq-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Short answers, each with the page that has the detail.</p>
            <h3 id="faq-how-many-rows-can-the-grid-show">How many rows can the grid show?</h3>
            <p>The grid draws only the rows in view, so a scroll costs the same at any row count. Memory and sort time grow with the rows.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Where the rows are</th>
                            <th>Use</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>In the browser, a few thousand to tens of thousands</td>
                            <td>An array of objects in <i>data</i>. The <a [routerLink]="'/datagrid/virtualization'" fragment="many-rows" class="doc-link">demo</a> scrolls 100,000.</td>
                        </tr>
                        <tr>
                            <td>In the browser, hundreds of thousands to ten million</td>
                            <td>A <a [routerLink]="'/datagrid/data-binding'" fragment="columnar-sources" class="doc-link">columnar source</a> and the worker plugin.</td>
                        </tr>
                        <tr>
                            <td>On a server</td>
                            <td>Server data. The grid holds <i>blockSize * maxBlocks</i> rows, 5,000 with the defaults.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>The measurements cover ten million rows. Columns are windowed too; the <a [routerLink]="'/datagrid/virtualization'" fragment="many-columns" class="doc-link">column demo</a> scrolls 16,384.</p>
            <h3 id="faq-should-the-data-be-on-the-client-or-on-the-server">Should the data be on the client or on the server?</h3>
            <p>Use client data when the browser can hold the rows. Sorting, filtering and grouping run in the browser, and in a worker from 200,000 rows with the worker plugin.</p>
            <p>
                Use server data when it cannot, or must not. Set the <i>dataMode</i> input to <i>server</i>, or <i>infinite</i> when the total is unknown, and give a <i>dataSource</i>. Both modes need <i>serverPlugin()</i>. Live data, frozen rows,
                search and flash do not work with server data; see Server-side limits.
            </p>
            <h3 id="faq-which-features-need-a-plugin">Which features need a plugin?</h3>
            <p>Sorting, filtering and selection come with every grid. Every other feature is a plugin in the root's <i>plugins</i> list.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Feature</th>
                            <th>Plugin</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Cell and row editing, validation, paste</td>
                            <td><i>editingPlugin()</i></td>
                        </tr>
                        <tr>
                            <td>Undo and redo</td>
                            <td><i>historyPlugin()</i></td>
                        </tr>
                        <tr>
                            <td>Row groups with aggregates</td>
                            <td><i>groupPlugin()</i></td>
                        </tr>
                        <tr>
                            <td>Tree data</td>
                            <td><i>treePlugin()</i></td>
                        </tr>
                        <tr>
                            <td>Pivot</td>
                            <td><i>pivotPlugin()</i></td>
                        </tr>
                        <tr>
                            <td>Master and detail rows</td>
                            <td><i>detailPlugin()</i></td>
                        </tr>
                        <tr>
                            <td>Pages</td>
                            <td><i>paginationPlugin()</i></td>
                        </tr>
                        <tr>
                            <td>Server and infinite data</td>
                            <td><i>serverPlugin()</i></td>
                        </tr>
                        <tr>
                            <td>Live updates and cell flashes</td>
                            <td><i>liveDataPlugin()</i>, <i>flashPlugin()</i></td>
                        </tr>
                        <tr>
                            <td>CSV, Excel and HTML export, print</td>
                            <td><i>exportPlugin()</i></td>
                        </tr>
                        <tr>
                            <td>Find and replace</td>
                            <td><i>searchPlugin()</i></td>
                        </tr>
                        <tr>
                            <td>State kept across visits</td>
                            <td><i>statePlugin()</i></td>
                        </tr>
                        <tr>
                            <td>Sort, filter and group in a worker</td>
                            <td><i>dataGridWorker()</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Keep the list in a field of the class. The root reads it once. An input used without its plugin does nothing and logs one <i>console.error</i> that names the plugin. See
                <a [routerLink]="'/datagrid/reference'" fragment="plugins" class="doc-link">Plugins</a>.
            </p>
            <h3 id="faq-how-large-is-the-bundle">How large is the bundle?</h3>
            <p>
                The budget is 161.3 KB min+gzip for <i>&#64;primeui/angular-datagrid</i>, which includes the core. The core alone is held to 44.3 KB. Code for a feature stays out of the bundle until its plugin is listed. See
                <a [routerLink]="'/datagrid/reference'" fragment="tree-shaking" class="doc-link">Tree shaking</a> for sizes.
            </p>
            <h3 id="faq-does-it-render-on-the-server">Does it render on the server?</h3>
            <p>
                The server renders the frame only: the <i>grid</i> role, header cells and container height. It renders no body rows by default, and they appear after the browser starts the application. Set <i>[initialRows]</i>, up to 500, to draw
                rows on the server. The license check runs in the browser. See <a [routerLink]="'/datagrid'" fragment="server-side-rendering" class="doc-link">SSR and lifecycle</a>.
            </p>
            <h3 id="faq-does-it-work-in-a-shadow-root-or-a-micro-frontend">Does it work in a shadow root or a micro frontend?</h3>
            <p>Cell editing, the context menu and the clipboard work in an open shadow root, which must carry the grid's two stylesheets.</p>
            <p>Grid classes start with <i>p-data-grid</i>, so give each of two grids on one page a <i>classPrefix</i>.</p>
            <h3 id="faq-can-tailwind-custom-classes-or-a-design-system-be-used">Can Tailwind, custom classes or a design system be used?</h3>
            <p>
                <i>unstyled</i> leaves every grid class off, <i>classes</i> adds classes by part name, and <i>pt</i> adds attributes, classes and styles to any part. State sits in <i>data-*</i> attributes such as <i>data-sorted</i>. See
                <a [routerLink]="'/datagrid/customization'" fragment="overview" class="doc-link">Customization</a>, <a [routerLink]="'/datagrid/customization'" fragment="unstyled" class="doc-link">Unstyled</a> and
                <a [routerLink]="'/datagrid/customization'" fragment="pass-through" class="doc-link">Pass through</a>.
            </p>
            <h3 id="faq-is-the-grid-accessible">Is the grid accessible?</h3>
            <p>It renders the <i>grid</i> role, or <i>treegrid</i> for grouped, pivoted, nested and detail rows. It takes one Tab stop, and the arrow keys move between cells.</p>
            <p>
                <a [routerLink]="'/datagrid/reference'" fragment="accessibility-support" class="doc-link">WCAG support</a> lists each criterion with a status and its test. It is a self assessment, and no screen reader was used. Check the target page
                with one.
            </p>
            <h3 id="faq-how-is-a-row-typed">How is a row typed?</h3>
            <p>
                <i>DataGridRoot</i> takes its row type from <i>data</i>. A misspelled <i>field</i> is caught at mount with an error that names the closest field. See <a [routerLink]="'/datagrid'" fragment="typed-rows" class="doc-link">Typed rows</a>.
            </p>
            <h3 id="faq-how-is-a-plugin-written">How is a plugin written?</h3>
            <p>A plugin is a call to <i>defineDataGridPlugin(name, install, definition)</i>. A stage takes the rows before it and returns a new row index. This one keeps the highest priced rows while it is on:</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Put <i>topRows</i> in <i>plugins</i>, then call <i>engine.use(topRows).show(2)</i>. The contract for writing a plugin is at version 0 and stays experimental through 1.x; see
                <a [routerLink]="'/datagrid/reference'" fragment="versioning" class="doc-link">Versioning</a>. See <a [routerLink]="'/datagrid/reference'" fragment="plugins" class="doc-link">Custom plugin</a>.
            </p>
            <h3 id="faq-what-happens-without-a-license-key">What happens without a license key?</h3>
            <p>The grid keeps working and shows a banner above the table. See <a [routerLink]="'/datagrid/reference'" fragment="licensing" class="doc-link">Licensing</a>.</p>
            <h3 id="faq-how-do-ai-tools-find-the-docs">How do AI tools find the docs?</h3>
            <p>
                Each page is published as Markdown. <i>/llms/datagrid.txt</i> maps the pages, <i>/llms/datagrid-full.txt</i> adds demo source, and <i>/raw/docs/&lt;path&gt;.md</i> returns one page. See
                <a [routerLink]="'/datagrid'" fragment="llms" class="doc-link">LLMs</a>.
            </p>
        </app-docsectiontext>
    `
})
export class DgGettingStartedFaqDoc {
    readonly code1: Code = {
        typescript: `import { Component } from '@angular/core';
import { DataGridParts, groupPlugin, paginationPlugin } from '@primeui/angular-datagrid';

@Component({
    imports: [DataGridParts],
    template: \`<p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Orders">...</p-data-grid-root>\`
})
export class Orders {
    readonly plugins = [groupPlugin(), paginationPlugin()];
    readonly rows: Array<{ id: number }> = [];
}`
    };
    readonly code2: Code = {
        typescript: `import { defineDataGridPlugin } from '@primeui/angular-datagrid';

export const topRows = defineDataGridPlugin('topRows', ({ defineState, defineStage }) => {
    const state = defineState({ on: false, count: 2 });

    defineStage('after', ({ input, source, rowIndex }) => {
        if (!state.on || input.length <= state.count) return input;

        const rows = Array.from(input.order.subarray(0, input.length));
        const value = (row: number) => Number(source.getValue(row, 'price')) || 0;

        rows.sort((a, b) => value(b) - value(a));

        return rowIndex(Uint32Array.from(rows.slice(0, state.count)), state.count);
    });

    return {
        show: (count: number) => {
            state.count = count;
            state.on = true;
        },
        hide: () => {
            state.on = false;
        }
    };
});`
    };
}
