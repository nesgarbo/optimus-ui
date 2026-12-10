import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesServerSideODataSourceDemo } from '../../demos-live/features-server-side-o-data-source-demo';

@Component({
    selector: 'dg-server-side-odata-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesServerSideODataSourceDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The grid knows no protocol. A data source turns a request into a query, sends it and returns <i>&#123; rows, rowCount &#125;</i>, so an adapter for OData, GraphQL or REST is a few lines.</p>
            <p>Sort by Price, then type in Name contains. Each change sends one request with <i>$orderby</i> and <i>$filter</i>, and scrolling sends a growing <i>$skip</i>.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-o-data-source-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="odata-the-adapter">The adapter</h3>
            <p>The demo's <i>odataSource(endpoint, fields, send)</i> maps the request like this:</p>
            <ul>
                <li><i>start</i> and <i>end</i> become <i>$skip</i> and <i>$top</i>.</li>
                <li>The sort becomes <i>$orderby</i>.</li>
                <li>The column filters become <i>$filter</i>: <i>tolower</i> functions for text, <i>eq</i>, <i>ne</i>, <i>lt</i>, <i>le</i>, <i>gt</i> and <i>ge</i> for comparisons, <i>in</i> for a set.</li>
                <li><i>$count=true</i> returns the total in <i>&#64;odata.count</i>.</li>
            </ul>
            <p><i>send</i> is application code: <i>fetch</i> or an existing HTTP client, with the request's <i>signal</i>. Without the filters, the adapter is this:</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Bind it like any server source.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>A GraphQL or REST service takes the same shape. See <a [routerLink]="'/datagrid/server-side'" fragment="overview" class="doc-link">the request</a> for the fields.</p>
            <h3 id="odata-details">Details</h3>
            <ul>
                <li><i>fields</i> lists the fields the service may be asked about. Other fields in a sort or filter are left out.</li>
                <li>The adapter reads <i>sort</i> and <i>filters</i> only. Global search and grouping need <i>globalFilter</i>, <i>filterQuery</i> and <i>groupBy</i> translated too.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgServerSideOdataDoc {
    readonly code1: Code = {
        typescript: `import type { DataGridDataSource } from '@primeui/angular-datagrid';

export function odataSource<T>(endpoint: string, fields: readonly string[]): DataGridDataSource<T> {
    return {
        async getRows({ start, end, sort, signal }) {
            const known = sort.filter(({ field }) => fields.includes(field));
            const order = known.map(({ field, order }) => \`\${field} \${order === 1 ? 'asc' : 'desc'}\`).join(',');
            const url = \`\${endpoint}?$skip=\${start}&$top=\${end - start}&$count=true\${order ? \`&$orderby=\${encodeURIComponent(order)}\` : ''}\`;
            const page = await fetch(url, { signal: signal as AbortSignal }).then((response) => response.json());

            return { rows: page.value, rowCount: page['@odata.count'] };
        }
    };
}`
    };
    readonly code2: Code = { html: `<p-data-grid-root dataMode="server" [dataSource]="products" dataKey="id" [plugins]="plugins" ariaLabel="Products">...</p-data-grid-root>` };
    readonly code3: Code = {
        typescript: `readonly plugins = [serverPlugin()];
readonly products: DataGridDataSource<Product> = odataSource('/odata/Products', ['id', 'name', 'category', 'price', 'quantity']);`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { type DataGridFilterMeta, DataGridParts, DataGridSortIconsUI, serverPlugin } from '@openng/optimus-ui/datagrid';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { createProducts, type Product } from '../data/products';
import { type ODataPage, odataSource } from './odataSource';

const CONTAINS = /^contains\\(tolower\\((\\w+)\\),'(.*)'\\)$/;
const AT_LEAST = /^(\\w+) ge ([\\d.]+)$/;

function productService(rows: readonly Product[]) {
    return (url: string): Promise<ODataPage<Product>> => {
        const query = new URLSearchParams(url.slice(url.indexOf('?') + 1));
        let found = [...rows];

        for (const part of (query.get('$filter') ?? '').split(' and ').filter(Boolean)) {
            const [, field, value] = CONTAINS.exec(part) ?? [];
            const [, least, bound] = AT_LEAST.exec(part) ?? [];

            if (least) found = found.filter((row) => Number(row[least as keyof Product]) >= Number(bound));

            if (field)
                found = found.filter((row) =>
                    String(row[field as keyof Product])
                        .toLowerCase()
                        .includes(value)
                );
        }

        for (const order of (query.get('$orderby') ?? '').split(',').filter(Boolean).reverse()) {
            const [field, direction] = order.split(' ') as [keyof Product, string];
            const sign = direction === 'desc' ? -1 : 1;

            found.sort((a, b) => (a[field] < b[field] ? -sign : a[field] > b[field] ? sign : 0));
        }

        const skip = Number(query.get('$skip'));
        const page = { value: found.slice(skip, skip + Number(query.get('$top'))), '@odata.count': found.length };

        return new Promise((resolve) => setTimeout(() => resolve(page), 120));
    };
}

@Component({
    selector: 'data-grid-o-data-source-demo',
    imports: [DataGridSortIconsUI, DataGridParts, FormsModule, InputNumber, InputText],
    standalone: true,
    template: \`
        <div class="flex flex-wrap items-center gap-3 mb-3">
            <label class="flex flex-wrap items-center gap-2">Name contains <input pInputText type="search" [ngModel]="name()" (ngModelChange)="name.set($event)" /></label>
            <label class="flex flex-wrap items-center gap-2">Price from <p-inputnumber [ngModel]="price()" (ngModelChange)="price.set($event)" [min]="0" inputId="odata-price" /></label>
        </div>
        <p class="request mt-0 mb-3 break-all" role="status">Last request: {{ request() }}</p>
        <p-data-grid-root dataMode="server" [dataSource]="source" dataKey="id" [plugins]="plugins" ariaLabel="Products from an OData service" [filters]="filters()" [blockSize]="50">
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="140">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="110">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of source">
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
export class ODataSourceDemo {
    readonly plugins = [serverPlugin()];
    readonly name = signal('');
    readonly price = signal<number | null>(null);
    readonly request = signal('none yet');
    readonly filters = computed<DataGridFilterMeta>(() => ({ name: { value: this.name(), matchMode: 'contains' }, price: { value: this.price(), matchMode: 'gte' } }));
    private readonly service = productService(createProducts(20_000));
    readonly source = odataSource<Product>('/odata/Products', ['name', 'category', 'price'], (url) => {
        this.request.set(decodeURIComponent(url));

        return this.service(url);
    });
}`
    };
}
