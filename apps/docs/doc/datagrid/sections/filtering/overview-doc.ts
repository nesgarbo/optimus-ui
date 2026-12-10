import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesFilteringFilterOverviewDemo } from '../../demos/features-filtering-filter-overview-demo';
import { DgFeaturesFilteringReadyMadeFilterDemo } from '../../demos/features-filtering-ready-made-filter-demo';

@Component({
    selector: 'dg-filtering-overview-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesFilteringFilterOverviewDemo, DgFeaturesFilteringReadyMadeFilterDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Filtering hides the rows that do not match, so the user works with what is left. The data passed in is not changed, and the rows come back when the filter is removed.</p>
            <h3 id="overview-from-parts">From parts</h3>
            <p>Type in the search box, then open the filter button of Status or Balance.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-filter-overview-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The filter buttons in the demo are <i>p-data-grid-filter-menu-ui</i>. To build a custom filter control, see <a [routerLink]="'/datagrid/filtering'" fragment="column-filter" class="doc-link">Column filter</a>.</p>
            <h3 id="overview-ready-made-grid">Ready-made grid</h3>
            <p>Open the filter button in a header and add a rule.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-ready-made-filter-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                <i>filterable</i> puts a filter button in every header, with the match modes of the column's type. <i>p-data-grid-ui</i> is one of the UI parts copied into the project; see
                <a [routerLink]="'/datagrid'" fragment="data-grid-ui" class="doc-link">Copy the parts</a>.
            </p>
            <h3 id="overview-which-filter-to-use">Which filter to use</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>The user wants to</th>
                            <th>Use</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Type a word and see every row that contains it, in any column</td>
                            <td><a [routerLink]="'/datagrid/filtering'" fragment="global-filter" class="doc-link">Global filter</a>: one input, <i>globalFilter</i> on the root</td>
                        </tr>
                        <tr>
                            <td>Filter one column by typing into a field in its header</td>
                            <td><a [routerLink]="'/datagrid/filtering'" fragment="filter-row" class="doc-link">Filter row</a>: a filter part in every header cell</td>
                        </tr>
                        <tr>
                            <td>Combine several rules on a column, such as above 100 and below 500</td>
                            <td><a [routerLink]="'/datagrid/filtering'" fragment="filter-menu" class="doc-link">Filter menu</a>: a button in the header that opens a popover of rules</td>
                        </tr>
                        <tr>
                            <td>Pick values from a checklist, as in a spreadsheet</td>
                            <td><a [routerLink]="'/datagrid/filtering'" fragment="set-filter" class="doc-link">Set filter</a>: the distinct values of a column with counts</td>
                        </tr>
                        <tr>
                            <td>Express "A, or B and C" across columns</td>
                            <td><a [routerLink]="'/datagrid/filtering'" fragment="query" class="doc-link">Filter query and builder</a>: groups joined by AND and OR</td>
                        </tr>
                        <tr>
                            <td>Set filters from custom buttons, links or saved views</td>
                            <td><a [routerLink]="'/datagrid/filtering'" fragment="model" class="doc-link">Filters as a model</a>: <i>[(filters)]</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>The global filter, the column filters and the query apply together: a row stays only when every one of them keeps it.</p>
            <h3 id="overview-the-smallest-filter">The smallest filter</h3>
            <p>One input and one root input are enough:</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>globalFilter</i> is a text matched against every visible column, ignoring case and accents.</p>
            <h3 id="overview-details">Details</h3>
            <ul>
                <li>Matching ignores case and accents in the <i>locale</i> of the root, so "elodie" finds "Élodie".</li>
                <li>With <i>stateKey</i>, the column filters are saved and restored with the rest of the grid state. The global filter is saved only if <i>globalFilter</i> is in <i>stateSections</i>.</li>
                <li>With server data the grid sends the filters with each request; see Server-side Data.</li>
                <li>The lists of a set filter show only the values of the rows the other filters keep, unless <i>otherFilters</i> is <i>false</i>.</li>
            </ul>
            <h3 id="overview-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="global-filter" class="doc-link">Global filter</a></li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="filter-row" class="doc-link">Filter row</a></li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="filter-menu" class="doc-link">Filter menu</a></li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="set-filter" class="doc-link">Set filter</a></li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="query" class="doc-link">Filter query and builder</a></li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="model" class="doc-link">Filters as a model</a></li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="match-modes" class="doc-link">Match modes</a></li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="empty" class="doc-link">Empty state</a></li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="find-replace" class="doc-link">Find and replace</a></li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="accessibility" class="doc-link">Accessibility</a></li>
                <li><a [routerLink]="'/datagrid/reference'" fragment="filtering" class="doc-link">Filtering details</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgFilteringOverviewDoc {
    readonly code1: Code = { html: `<p-data-grid-ui [data]="rows" dataKey="id" [columns]="columns" ariaLabel="Products" filterable />` };
    readonly code2: Code = {
        html: `<input type="search" aria-label="Search orders" (input)="query.set($any($event.target).value)" />

<p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Orders" [globalFilter]="query()"> </p-data-grid-root>`
    };
    readonly code3: Code = { typescript: `readonly query = signal('');` };
    readonly demo0: Code = {
        typescript: `import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridFilterMenuUI, DataGridParts, DataGridSortIconsUI, DataGridStatusBarUI } from '@openng/optimus-ui/datagrid';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Tag } from '@openng/optimus-ui/tag';
import { createCustomers, type Customer, customerStatuses } from '../data/customers';

@Component({
    selector: 'data-grid-filter-overview-demo',
    imports: [DataGridParts, DataGridFilterMenuUI, DataGridSortIconsUI, DataGridStatusBarUI, CurrencyPipe, Tag, IconField, InputIcon, InputText],
    standalone: true,
    template: \`
        <div class="mb-3 search">
            <label>
                Search customers
                <p-iconfield>
                    <p-inputicon><i class="pi pi-search" aria-hidden="true"></i></p-inputicon>
                    <input #queryInput pInputText type="search" placeholder="Name, country or agent" [value]="query()" (input)="query.set(queryInput.value)" />
                </p-iconfield>
            </label>
        </div>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Customers with a search box and column filters" [globalFilter]="query()" [globalFilterFields]="['name', 'country.name', 'representative.name']" [rowHeight]="44" [rowHover]="true">
            <p-data-grid-table-container [style.height.px]="360">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="140">
                                <p-data-grid-sort><p-data-grid-thead-title>Name</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="country.name" [flex]="1" [minWidth]="110">
                                <p-data-grid-sort><p-data-grid-thead-title>Country</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="status" [flex]="1" [minWidth]="140">
                                <p-data-grid-sort><p-data-grid-thead-title>Status</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                <p-data-grid-filter-menu-ui [options]="statuses" [matchModeOptions]="pickModes" />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="balance" dataType="number" align="end" [flex]="1" [minWidth]="150">
                                <p-data-grid-sort><p-data-grid-thead-title>Balance</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                <p-data-grid-filter-menu-ui />
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="country.name" />
                            <p-data-grid-cell field="status"><p-tag [value]="item.status" severity="secondary" /></p-data-grid-cell>
                            <p-data-grid-cell field="balance">{{ item.balance | currency: 'USD' : 'symbol' : '1.0-0' }}</p-data-grid-cell>
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                    <p-data-grid-empty-tbody>No customer matches the filters.</p-data-grid-empty-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-status-bar-ui />
        </p-data-grid-root>
    \`,
    styles: \`
        .search {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
        }
        label {
            display: inline-flex;
            align-items: center;
            gap: 0.5rem;
            max-width: 100%;
            font-weight: 500;
        }
        p-iconfield {
            flex: 1;
            min-width: 0;
        }
        input {
            width: 18rem;
            max-width: 100%;
            min-width: 0;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FilterOverviewDemo {
    readonly rows: Customer[] = createCustomers(500);
    readonly query = signal('');
    readonly statuses = customerStatuses.map((status) => ({ label: status, value: status }));
    readonly pickModes = [
        { label: 'Is', value: 'equals' as const },
        { label: 'Is not', value: 'notEquals' as const }
    ];
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridUI, type DataGridUIColumn } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-ready-made-filter-demo',
    imports: [DataGridUI],
    standalone: true,
    template: \`<p-data-grid-ui [data]="rows" dataKey="id" [columns]="columns" ariaLabel="Products with a filter in every header" filterable />\`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ReadyMadeFilterDemo {
    readonly rows: Product[] = createProducts(1000);
    readonly columns: DataGridUIColumn<Product>[] = [
        'name',
        'category',
        { field: 'price', dataType: 'number', align: 'end', format: { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } },
        { field: 'quantity', dataType: 'number', align: 'end' }
    ];
}`
    };
}
