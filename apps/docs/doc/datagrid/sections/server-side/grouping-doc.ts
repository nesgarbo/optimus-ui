import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesServerSideServerGroupsDemo } from '../../demos-live/features-server-side-server-groups-demo';

@Component({
    selector: 'dg-server-side-grouping-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesServerSideServerGroupsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Grouping needs every row, so the server does it. The grid asks for the groups first and for a group's rows only when the user opens it.</p>
            <p>Open a category, then a brand inside it. Each header shows the row count and the sum of Price, computed by the server. This demo's server calls the count <i>items</i>, so the root sets <i>groupCountField="items"</i>.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-server-groups-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="grouping-add-the-group-plugin-next-to-the-server-plugin">Add the group plugin next to the server plugin</h3>
            <p>Add <i>groupPlugin()</i> next to <i>serverPlugin()</i> and set <i>groupRowsBy</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="grouping-what-the-server-receives">What the server receives</h3>
            <p>
                The first request asks for the top level: <i>groupBy</i> holds the grouped fields, outermost first, and <i>groupKeys</i> is empty. Each row of the answer is a group header with the grouped value, the number of rows under <i>count</i>,
                and the aggregates by field name.
            </p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Opening a group asks for what is below it, with <i>groupKeys</i> holding the path, such as <i>['Audio']</i>. Open groups stay open when the sort or filters change, and <i>[(expandedGroups)]</i> holds their keys.</p>
            <h3 id="grouping-what-does-not-work">What does not work</h3>
            <p><i>expandAllRows()</i> throws, and footer totals show nothing, because both need every row. Detail rows do not work with groups. See <a [routerLink]="'/datagrid/server-side'" fragment="limits" class="doc-link">Limits</a>.</p>
            <h3 id="grouping-details">Details</h3>
            <ul>
                <li>Set <i>groupCountField</i> when the server names a header's row count something other than <i>count</i>.</li>
                <li>Exporting the <i>view</i> scope of a grouped server grid throws. The <i>all</i> scope writes the rows flat.</li>
                <li>With <i>dataMode="infinite"</i> the server answers <i>hasMore</i> for each list. See <a [routerLink]="'/datagrid/more'" fragment="infinite" class="doc-link">Infinite scroll</a>.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgServerSideGroupingDoc {
    readonly code1: Code = { html: `<p-data-grid-root dataMode="server" [dataSource]="source" dataKey="id" [plugins]="plugins" [groupRowsBy]="['category', 'brand']" ariaLabel="Products by category">...</p-data-grid-root>` };
    readonly code2: Code = { typescript: `readonly plugins = [serverPlugin(), groupPlugin()];` };
    readonly code3: Code = { typescript: `const header = { category: 'Audio', count: 250, price: 18450.5 };` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type DataGridDataSource, DataGridGroupLabelUI, DataGridParts, groupPlugin, serverPlugin } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';
import { createMockServer } from '../data/server';

@Component({
    selector: 'data-grid-server-groups-demo',
    imports: [DataGridGroupLabelUI, DataGridParts],
    standalone: true,
    template: \`
        <p class="stats mt-0 mb-3" role="status">
            {{ stats().received }} {{ stats().received === 1 ? 'request' : 'requests' }}, {{ stats().answered }} answered, {{ stats().cancelled }} cancelled; last asked for {{ stats().last }}. Open groups: {{ expanded().length }}.
        </p>
        <p-data-grid-root dataMode="server" [dataSource]="source" dataKey="id" [plugins]="plugins" ariaLabel="Products grouped on a server" [groupRowsBy]="['category', 'brand']" groupCountField="items" [(expandedGroups)]="expanded" [blockSize]="100">
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="category" [width]="260"><p-data-grid-thead-title>Category</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="220"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="brand" [width]="140"><p-data-grid-thead-title>Brand</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="140" aggregate="sum" [valueFormatter]="money"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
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
                            <p-data-grid-group-row><p-data-grid-group-label-ui /></p-data-grid-group-row>
                        </ng-template>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ServerGroupsDemo {
    readonly plugins = [serverPlugin(), groupPlugin()];
    readonly server = createMockServer<Product>(createProducts(50_000), { sum: ['price'] });
    readonly stats = this.server.stats;
    readonly expanded = signal<readonly string[]>([]);
    readonly money = (value: unknown) => Number(value).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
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
