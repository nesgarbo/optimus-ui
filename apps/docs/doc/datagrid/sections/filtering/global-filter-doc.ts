import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesFilteringGlobalFilterDemo } from '../../demos/features-filtering-global-filter-demo';

@Component({
    selector: 'dg-filtering-global-filter-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesFilteringGlobalFilterDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                A global filter is the search box above a table: the grid keeps the rows where any searched column contains the text. The grid has no search input of its own. The input is written in the application, and its text is passed to the
                root.
            </p>
            <h3 id="global-filter-usage">Usage</h3>
            <p>Type <i>ele</i> in the demo: the rows that contain it in Name, Category, Brand or Country stay.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-global-filter-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>globalFilter</i> is matched against the columns named in <i>globalFilterFields</i>, or every visible column without that input. An empty text removes the filter.</p>
            <h3 id="global-filter-how-the-text-is-matched">How the text is matched</h3>
            <ul>
                <li>Case and accents are ignored, in the <i>locale</i> of the root.</li>
                <li>Each column is searched in the text its cells show, so a formatted price matches <i>$1,250.50</i>, <i>1,250</i> or <i>1250</i>.</li>
                <li>The global filter combines with the column filters, the set filters and the query: a row stays only when all of them keep it.</li>
            </ul>
            <h3 id="global-filter-prepare-the-first-search">Prepare the first search</h3>
            <p>The first filter on a large table reads every row of the columns it searches. A search box outside the grid can start that read early with <i>prepareFilter(fields?)</i> on the root, for example on its <i>focus</i> event.</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="global-filter-details">Details</h3>
            <ul>
                <li>Without <i>globalFilter</i>, call <i>setGlobalFilter(text)</i> on the root to set the same filter from code.</li>
                <li>The global filter is not part of the <i>filters</i> model or of <i>(filter)</i>. A server request carries it as <i>globalFilter</i>.</li>
            </ul>
            <h3 id="global-filter-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="filter-row" class="doc-link">Filter row</a></li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="filter-menu" class="doc-link">Filter menu</a></li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="model" class="doc-link">Filters as a model</a></li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="find-replace" class="doc-link">Find and replace</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgFilteringGlobalFilterDoc {
    readonly code1: Code = { typescript: `readonly query = signal('');` };
    readonly code2: Code = {
        html: `<input type="search" aria-label="Search products" [value]="query()" (input)="query.set($any($event.target).value)" />

<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products" [globalFilter]="query()" [globalFilterFields]="['name', 'category', 'brand', 'country']"> </p-data-grid-root>`
    };
    readonly code3: Code = {
        html: `<p-data-grid-root #grid [data]="rows" dataKey="id" ariaLabel="Orders" [globalFilter]="query()"> </p-data-grid-root> <input type="search" aria-label="Search orders" (focus)="grid.prepareFilter()" (input)="query.set($any($event.target).value)" />`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { InputText } from '@openng/optimus-ui/inputtext';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-global-filter-demo',
    imports: [DataGridParts, InputText],
    standalone: true,
    template: \`
        <label class="flex items-center gap-2 mb-3">
            Search
            <input #queryInput pInputText type="search" placeholder="Name, category, brand or country" [value]="query()" (input)="query.set(queryInput.value)" />
        </label>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products with one search box" [globalFilter]="query()" [globalFilterFields]="['name', 'category', 'brand', 'country']">
            <p-data-grid-table-container [style.height.px]="360">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [flex]="column.flex" [minWidth]="column.minWidth">
                                    <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                    <p-data-grid-empty-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class GlobalFilterDemo {
    readonly rows = createProducts(5000);
    readonly query = signal('');
    readonly columns = [
        { field: 'name', title: 'Name', flex: 2, minWidth: 140 },
        { field: 'category', title: 'Category', flex: 1, minWidth: 100 },
        { field: 'brand', title: 'Brand', flex: 1, minWidth: 90 },
        { field: 'country', title: 'Country', flex: 1, minWidth: 100 }
    ];
}`
    };
}
