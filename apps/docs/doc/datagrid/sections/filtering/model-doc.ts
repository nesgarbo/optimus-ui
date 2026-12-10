import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesFilteringFilterModelDemo } from '../../demos/features-filtering-filter-model-demo';
import { DgFeaturesFilteringRowFilterDemo } from '../../demos/features-filtering-row-filter-demo';

@Component({
    selector: 'dg-filtering-model-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesFilteringFilterModelDemo, DgFeaturesFilteringRowFilterDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Filter parts write the column filters as the user works. Bind <i>[(filters)]</i> to a signal to hold the same state in the application: show the active filters elsewhere, save them as a view, or write them from a preset button, a
                dashboard tile or a link.
            </p>
            <h3 id="model-usage">Usage</h3>
            <p>Click Large accounts or New customers in Spain: the model above the grid changes and the rows follow.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-filter-model-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Setting the model filters the grid, and the filter parts write it. An empty object, <i>&#123;&#125;</i>, removes every column filter.</p>
            <h3 id="model-the-shape-of-a-rule">The shape of a rule</h3>
            <p>The model has one entry per field, in one of these forms:</p>
            <ul>
                <li>One constraint: <i>&#123; name: &#123; value: 'blue', matchMode: 'contains' &#125; &#125;</i>.</li>
                <li>
                    Several constraints joined by an operator: <i>&#123; name: &#123; operator: 'or', constraints: [&#123; value: 'blue', matchMode: 'startsWith' &#125;, &#123; value: 'band', matchMode: 'endsWith' &#125;] &#125; &#125;</i>.
                    <i>operator</i> is <i>and</i> when left out.
                </li>
                <li>A bare value, <i>&#123; name: 'blue' &#125;</i>, which is read as <i>contains</i>.</li>
            </ul>
            <p>
                Filters on different columns combine with AND, and a field with a dot, <i>representative.name</i>, reads through the path. See <a [routerLink]="'/datagrid/filtering'" fragment="match-modes" class="doc-link">Match modes</a> for what
                counts as a value.
            </p>
            <p>
                The model holds column filters only. The <a [routerLink]="'/datagrid/filtering'" fragment="global-filter" class="doc-link">global filter</a> is its own input, and the
                <a [routerLink]="'/datagrid/filtering'" fragment="query" class="doc-link">filter query</a> is its own model, <i>[(filterQuery)]</i>.
            </p>
            <h3 id="model-clearing-every-filter">Clearing every filter</h3>
            <p><i>clearFilters()</i> on the root removes the column filters, the filter query and the global filter at once, and writes the empty state to <i>filters</i> and <i>filterQuery</i>. A "Clear filters" button is one line:</p>
        </app-docsectiontext>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>When <i>[globalFilter]</i> binds the search text, clear the application's signal as well, because the input keeps the value passed to it.</p>
            <h3 id="model-a-test-of-the-whole-row">A test of the whole row</h3>
            <p>
                For a test that needs the whole row, such as price times quantity above 1,000, give the root a <i>rowFilter</i> function. It is called with each row and keeps the rows it returns <i>true</i> for. It needs <i>rowFilterPlugin()</i> in
                the root's <i>plugins</i>.
            </p>
            <p>Pick a test in the demo. No column filter can ask either of them.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-row-filter-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code5" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Pass a function that is the same between change detection runs, a class property or the value of a <i>computed</i>. A new function makes the grid run it over every row again.</p>
            <h3 id="model-reacting-to-the-user">Reacting to the user</h3>
            <p><i>(filter)</i> reports every change the user makes, with <i>&#123; originalEvent, filters &#125;</i>, and <i>filterQuery</i> as well while a query is set.</p>
        </app-docsectiontext>
        <app-code [code]="code6" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code7" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="model-details">Details</h3>
            <ul>
                <li><i>rowFilter</i> applies together with the column filters, the global filter and the query. Without <i>rowFilterPlugin()</i> the grid logs one message and shows every row.</li>
                <li>It works for client data; a grid whose rows come from a server filters on the server.</li>
                <li>For a <i>ColumnarSource</i> the row is a reused object that reads the arrays, so read the fields inside the function and do not keep it.</li>
                <li>When the function reads something outside the row and that changes while the function stays the same, call <i>refresh()</i> on the plugin: <i>this.grid().engine.use('rowFilter')?.refresh()</i>.</li>
            </ul>
            <h3 id="model-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="match-modes" class="doc-link">Match modes</a></li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="global-filter" class="doc-link">Global filter</a></li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="query" class="doc-link">Filter query and builder</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgFilteringModelDoc {
    readonly code1: Code = { typescript: `readonly filters = signal<DataGridFilterMeta>({});` };
    readonly code2: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Customers" [(filters)]="filters"> </p-data-grid-root>` };
    readonly code3: Code = {
        typescript: `export class CustomersPage {
    readonly filters = signal<DataGridFilterMeta>({});

    showLargeAccounts() {
        this.filters.set({ balance: { value: 900, matchMode: 'gte' } });
    }
}`
    };
    readonly code4: Code = { html: `<p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" ariaLabel="Orders" [(filters)]="filters"> </p-data-grid-root> <button type="button" (click)="grid.clearFilters()">Clear filters</button>` };
    readonly code5: Code = {
        typescript: `@Component({
    imports: [DataGridModule],
    template: \`<p-data-grid-root [data]="orders" dataKey="id" ariaLabel="Orders" [plugins]="plugins" [rowFilter]="bigOrder()">...</p-data-grid-root>\`
})
export class Orders {
    readonly orders: Order[] = [];
    readonly plugins = [rowFilterPlugin()];
    readonly minimum = signal(1000);
    readonly bigOrder = computed(() => {
        const minimum = this.minimum();

        return (order: Order) => order.price * order.quantity >= minimum;
    });
}`
    };
    readonly code6: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Customers" (filter)="onFilter($event)"> </p-data-grid-root>` };
    readonly code7: Code = {
        typescript: `export class CustomersPage {
    onFilter(event: DataGridFilterEvent) {
        console.log(Object.keys(event.filters));
    }
}`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { type DataGridFilterMeta, DataGridParts } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createCustomers } from '../data/customers';

@Component({
    selector: 'data-grid-filter-model-demo',
    imports: [DataGridParts, ButtonDirective],
    standalone: true,
    template: \`
        <div class="flex items-center gap-3 mb-3">
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="filters.set({ balance: { value: 900, matchMode: 'gte' } })">Large accounts</button>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="filters.set(newInSpain)">New customers in Spain</button>
            <button pButton type="button" severity="secondary" [outlined]="true" [disabled]="!hasFilters()" (click)="filters.set({})">Clear filters</button>
        </div>
        <p class="mb-3">
            Filter model: <code>{{ json() }}</code>
        </p>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Customers filtered by a model" [filters]="filters()" (filter)="filters.set($event.filters)">
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="180">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="country.name" [flex]="1" [minWidth]="140">
                                <p-data-grid-thead-title>Country</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="status" [flex]="1" [minWidth]="140">
                                <p-data-grid-thead-title>Status</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="balance" dataType="number" [flex]="1" [minWidth]="130">
                                <p-data-grid-thead-title>Balance</p-data-grid-thead-title>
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
export class FilterModelDemo {
    readonly rows = createCustomers(500);
    readonly filters = signal<DataGridFilterMeta>({});
    readonly newInSpain: DataGridFilterMeta = {
        'country.name': { value: 'Spain', matchMode: 'equals' },
        status: { value: 'new', matchMode: 'equals' }
    };
    readonly hasFilters = computed(() => Object.keys(this.filters()).length > 0);
    readonly json = computed(() => (this.hasFilters() ? JSON.stringify(this.filters()) : '{}'));
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { DataGridParts, rowFilterPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';

interface Order {
    id: number;
    customer: string;
    price: number;
    quantity: number;
    owner: string | null;
}

const OWNERS = ['Maria', null, 'Jon', 'Maria', null, 'Lena'];
const ORDERS: Order[] = Array.from({ length: 40 }, (_, index) => ({
    id: index + 1,
    customer: ['Harbor Trading', 'Maple Retail', 'Larch Foods', 'Cedar Toys'][index % 4],
    price: 20 + ((index * 37) % 180),
    quantity: 1 + ((index * 7) % 15),
    owner: OWNERS[index % OWNERS.length]
}));
const TESTS = {
    all: undefined,
    large: (order: Order) => order.price * order.quantity > 1000,
    mine: (order: Order) => order.owner === 'Maria' || order.owner === null
};

@Component({
    selector: 'data-grid-row-filter-demo',
    imports: [DataGridParts, ButtonDirective],
    standalone: true,
    template: \`
        <div class="flex items-center gap-3 mb-3">
            <button pButton type="button" severity="secondary" [outlined]="kind() !== 'all'" (click)="kind.set('all')">All orders</button>
            <button pButton type="button" severity="secondary" [outlined]="kind() !== 'large'" (click)="kind.set('large')">Price times quantity above 1,000</button>
            <button pButton type="button" severity="secondary" [outlined]="kind() !== 'mine'" (click)="kind.set('mine')">Maria's or nobody's</button>
        </div>
        <p-data-grid-root [data]="orders" dataKey="id" ariaLabel="Orders filtered by a test of the whole row" [plugins]="plugins" [rowFilter]="test()">
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="id" dataType="number" [width]="80">
                                <p-data-grid-thead-title>Order</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="customer" [flex]="1" [minWidth]="160">
                                <p-data-grid-thead-title>Customer</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [width]="100">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="quantity" dataType="number" [width]="110">
                                <p-data-grid-thead-title>Quantity</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="owner" [width]="110">
                                <p-data-grid-thead-title>Owner</p-data-grid-thead-title>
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
export class RowFilterDemo {
    readonly orders = ORDERS;
    readonly plugins = [rowFilterPlugin()];
    readonly kind = signal<keyof typeof TESTS>('all');
    readonly test = computed(() => TESTS[this.kind()]);
}`
    };
}
