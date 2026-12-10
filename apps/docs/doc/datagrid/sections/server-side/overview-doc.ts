import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesServerSideServerRowsDemo } from '../../demos-live/features-server-side-server-rows-demo';
import { DgGettingStartedOneTagServerDataDemo } from '../../demos-live/getting-started-one-tag-server-data-demo';

@Component({
    selector: 'dg-server-side-overview-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesServerSideServerRowsDemo, DgGettingStartedOneTagServerDataDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Use server-side data when the table is too big to send to the browser, or must stay on the server. The grid knows the total, so the scroll bar is the right size from the start, and it requests only the blocks the user scrolls to. The
                server sorts and filters too.
            </p>
            <h3 id="overview-from-parts">From parts</h3>
            <p>Scroll fast down the list, sort by Price, type in Name contains, and tick Make requests fail.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-server-rows-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="overview-ready-made-grid">Ready-made grid</h3>
            <p>This grid pages and filters a thousand products on a simulated server.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-server-data-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                <i>dataSource</i> loads the rows through <i>getRows(request)</i>; <a [routerLink]="'/datagrid'" fragment="data-grid-ui" class="doc-link">Server data</a> has the source. <i>p-data-grid-ui</i> is one of the UI parts copied into the
                project; see <a [routerLink]="'/datagrid'" fragment="data-grid-ui" class="doc-link">Copy the parts</a>.
            </p>
            <h3 id="overview-the-smallest-server-grid">The smallest server grid</h3>
            <p>Set <i>dataMode="server"</i> and give the root a <i>dataSource</i> with one method, <i>getRows</i>, that returns a block of rows and the total. Add <i>serverPlugin()</i> to the plugins.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                <i>toQuery</i> stands for a custom function that builds a query string. The row template receives <i>loading</i> for rows that have not arrived; see
                <a [routerLink]="'/datagrid/server-side'" fragment="loading" class="doc-link">Loading rows and errors</a>.
            </p>
            <h3 id="overview-the-request">The request</h3>
            <p>
                A request carries the block bounds, the <i>sort</i> and <i>filters</i> as the grid holds them, the <i>selection</i> and an <i>AbortSignal</i>. The grid does not sort or filter itself in this mode, so what the sort and filter parts set
                goes to the server.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Request field</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>start</i>, <i>end</i></td>
                            <td>The rows of the block, <i>end</i> exclusive.</td>
                        </tr>
                        <tr>
                            <td><i>sort</i></td>
                            <td><i>&#123; field, order &#125;</i> per sorted column, <i>1</i> ascending and <i>-1</i> descending.</td>
                        </tr>
                        <tr>
                            <td><i>filters</i></td>
                            <td>The filter model, a rule per field: a meta or a bare value read as <i>contains</i>.</td>
                        </tr>
                        <tr>
                            <td><i>globalFilter</i></td>
                            <td>Present while there is a global filter: <i>&#123; value, matchMode, fields &#125;</i> with the fields named.</td>
                        </tr>
                        <tr>
                            <td><i>filterQuery</i></td>
                            <td>Present while there is a filter query across columns. It joins <i>filters</i> and <i>globalFilter</i> with AND.</td>
                        </tr>
                        <tr>
                            <td><i>groupBy</i>, <i>groupKeys</i></td>
                            <td>Present while the grid is grouped, see <a [routerLink]="'/datagrid/server-side'" fragment="grouping" class="doc-link">grouping on the server</a>.</td>
                        </tr>
                        <tr>
                            <td><i>selection</i></td>
                            <td><i>&#123; all, keys, ranges &#125;</i>. With select all it is <i>&#123; all: true &#125;</i> and <i>keys</i> holds the rows that were deselected.</td>
                        </tr>
                        <tr>
                            <td><i>locale</i></td>
                            <td>The grid's <i>locale</i>, when it has one, so the server folds and compares text as the grid does (German <i>ß</i>, accents).</td>
                        </tr>
                        <tr>
                            <td><i>signal</i></td>
                            <td>Aborted when the block is not wanted any more. Pass it to <i>fetch</i>.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The response is <i>&#123; rows, rowCount &#125;</i>, where <i>rowCount</i> is the total under the request. After a filter it is the filtered count. The grid decides when to call <i>getRows</i>; see
                <a [routerLink]="'/datagrid/server-side'" fragment="caching" class="doc-link">Blocks, cancellation and caching</a>.
            </p>
            <h3 id="overview-details">Details</h3>
            <ul>
                <li>Without <i>rowCount</i>, the data ends at the first block with fewer rows than <i>blockSize</i>.</li>
                <li>With a paginator, a new sort or filter goes back to the first page before the request goes out.</li>
            </ul>
            <h3 id="overview-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/server-side'" fragment="loading" class="doc-link">Loading rows and errors</a></li>
                <li><a [routerLink]="'/datagrid/pagination'" fragment="server" class="doc-link">Server pages</a></li>
                <li><a [routerLink]="'/datagrid/server-side'" fragment="with-features" class="doc-link">Selection, editing and export</a></li>
                <li><a [routerLink]="'/datagrid/server-side'" fragment="grouping" class="doc-link">Grouping on the server</a></li>
                <li><a [routerLink]="'/datagrid/server-side'" fragment="odata" class="doc-link">OData</a></li>
                <li><a [routerLink]="'/datagrid/server-side'" fragment="limits" class="doc-link">Limits</a></li>
                <li><a [routerLink]="'/datagrid/more'" fragment="infinite" class="doc-link">Infinite scroll</a></li>
                <li><a [routerLink]="'/datagrid/large-data'" fragment="overview" class="doc-link">Large data</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgServerSideOverviewDoc {
    readonly code1: Code = { html: `<p-data-grid-ui [dataSource]="source" dataKey="id" [columns]="columns" ariaLabel="Products" />` };
    readonly code2: Code = {
        typescript: `@Component({
    imports: [DataGridParts],
    template: \` <p-data-grid-root dataMode="server" [dataSource]="orders" dataKey="id" [plugins]="plugins" ariaLabel="Orders"> </p-data-grid-root> \`
})
export class Orders {
    readonly plugins = [serverPlugin()];
    readonly orders: DataGridDataSource<Order> = {
        async getRows({ start, end, sort, filters, signal }) {
            const response = await fetch(\`/api/orders?\${toQuery({ start, end, sort, filters })}\`, { signal });
            const { rows, total } = await response.json();

            return { rows, rowCount: total };
        }
    };
}`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { type DataGridDataSource, DataGridParts, DataGridSortIconsUI, serverPlugin } from '@openng/optimus-ui/datagrid';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputText } from '@openng/optimus-ui/inputtext';
import { createProducts, type Product } from '../data/products';
import { createMockServer } from '../data/server';

@Component({
    selector: 'data-grid-server-rows-demo',
    imports: [DataGridParts, FormsModule, Button, Checkbox, InputText, DataGridSortIconsUI],
    standalone: true,
    template: \`
        <p-data-grid-root
            dataMode="server"
            [dataSource]="source"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="One hundred thousand products on a server"
            [blockSize]="100"
            [maxBlocks]="20"
            [requestDelay]="100"
            (requestError)="failed.set(failed() + 1)"
        >
            <p-data-grid-toolbar ariaLabel="Requests">
                <label class="flex items-center gap-2"><p-checkbox [binary]="true" [ngModel]="failing()" (ngModelChange)="failing.set($event)" /> Make requests fail</label>
                <p-data-grid-filter field="name">
                    <ng-template pDataGridFilterDef let-value="value" let-set="set">
                        <label class="flex items-center gap-2">
                            Name contains
                            <input pInputText type="search" [ngModel]="value" (ngModelChange)="set($event)" />
                        </label>
                    </ng-template>
                </p-data-grid-filter>
                <span class="stats" role="status"
                    >{{ stats().received }} {{ stats().received === 1 ? 'request' : 'requests' }}, {{ stats().answered }} answered, {{ stats().cancelled }} cancelled, {{ failed() }} failed; last asked for {{ stats().last }}</span
                >
            </p-data-grid-toolbar>
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                    </p-data-grid-sort>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                    <p-data-grid-empty-tbody />
                </p-data-grid-table>
                <p-data-grid-error>
                    <ng-template pDataGridErrorDef let-error="error" let-retry="retry">
                        <strong>{{ messageOf(error) }}</strong>
                        <span>Clear "Make requests fail", then ask again.</span>
                        <p-button label="Try again" size="small" severity="secondary" (onClick)="retry()" />
                    </ng-template>
                </p-data-grid-error>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ServerRowsDemo {
    readonly plugins = [serverPlugin()];
    readonly server = createMockServer<Product>(createProducts(100_000));
    readonly stats = this.server.stats;
    readonly failing = signal(false);
    readonly failed = signal(0);
    readonly source: DataGridDataSource<Product> = {
        getRows: (request) => (this.failing() ? Promise.reject(new Error('The server could not be reached')) : this.server.dataSource.getRows(request))
    };
    readonly columns = [
        { field: 'id', title: 'Id', dataType: 'number' as const },
        { field: 'name', title: 'Name', dataType: undefined },
        { field: 'category', title: 'Category', dataType: undefined },
        { field: 'brand', title: 'Brand', dataType: undefined },
        { field: 'price', title: 'Price', dataType: 'number' as const },
        { field: 'quantity', title: 'Quantity', dataType: 'number' as const }
    ];

    messageOf(error: unknown): string {
        return error instanceof Error ? error.message : String(error);
    }
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import type { DataGridDataSource } from '@openng/optimus-ui/datagrid';
import { DataGridUI, type DataGridUIColumn } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';
import { createMockServer } from '../data/server';

@Component({
    selector: 'data-grid-server-data-demo',
    imports: [DataGridUI],
    standalone: true,
    template: \`<p-data-grid-ui [dataSource]="source" dataKey="id" [columns]="columns" ariaLabel="Products loaded from a server" paginator [rows]="20" [rowsPerPageOptions]="[20, 50]" filterable />\`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ServerDataDemo {
    readonly source: DataGridDataSource<Product> = createMockServer<Product>(createProducts(1000)).dataSource;
    readonly columns: DataGridUIColumn<Product>[] = [
        'name',
        'category',
        { field: 'price', dataType: 'number', align: 'end', format: { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } },
        { field: 'quantity', dataType: 'number', align: 'end' }
    ];
}`
    };
}
