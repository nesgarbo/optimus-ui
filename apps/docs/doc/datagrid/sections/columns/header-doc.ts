import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesColumnsColumnTooltipsDemo } from '../../demos/features-columns-column-tooltips-demo';
import { DgFeaturesColumnsCardsDemo } from '../../demos/features-columns-cards-demo';

@Component({
    selector: 'dg-columns-header-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesColumnsColumnTooltipsDemo, DgFeaturesColumnsCardsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The inputs of a header cell describe its column: what it shows, how it aligns and which features apply to it.</p>
            <h3 id="header-header-cell-options">Header cell options</h3>
            <p>They are plain inputs, so the metadata page binds them from objects.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Input</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>hidden</i></td>
                            <td>Starts the column hidden. See <a [routerLink]="'/datagrid/columns'" fragment="toggle" class="doc-link">Show and Hide</a>.</td>
                        </tr>
                        <tr>
                            <td><i>comparator</i></td>
                            <td><i>(a, b) =&gt; number</i> that sorts the column. It runs on the main thread, in slices; see Large Data.</td>
                        </tr>
                        <tr>
                            <td><i>align</i></td>
                            <td><i>start</i>, <i>center</i> or <i>end</i> for the header, body and footer cells of the column. A column with <i>dataType="number"</i> is <i>end</i> unless set.</td>
                        </tr>
                        <tr>
                            <td><i>alignHeader</i></td>
                            <td><i>start</i>, <i>center</i> or <i>end</i> for the header cell alone.</td>
                        </tr>
                        <tr>
                            <td><i>filterable</i></td>
                            <td><i>false</i> hides the filter parts of the column. The global filter still searches it.</td>
                        </tr>
                        <tr>
                            <td><i>valueParser</i></td>
                            <td><i>(text, row) =&gt; value</i> that turns typed or pasted text into a value. Returning <i>undefined</i> refuses the text.</td>
                        </tr>
                        <tr>
                            <td><i>exportable</i></td>
                            <td><i>false</i> leaves the column out of an export. <i>exportHeader</i> and <i>exportFormat</i> set the header text and the Excel number format.</td>
                        </tr>
                        <tr>
                            <td><i>aggregate</i></td>
                            <td>What a group row and the footer row show in this column; see <a [routerLink]="'/datagrid/grouping'" fragment="aggregates" class="doc-link">Aggregates</a>.</td>
                        </tr>
                        <tr>
                            <td>
                                <i>sortable</i>, <i>editable</i>, <i>resizable</i>, <i>reorderable</i>, <i>width</i>, <i>minWidth</i>, <i>maxWidth</i>, <i>flex</i>, <i>hideBelow</i>, <i>frozen</i>, <i>dataType</i>, <i>valueGetter</i>,
                                <i>valueFormatter</i>, <i>format</i>
                            </td>
                            <td>
                                On the pages of the features they turn on: <a [routerLink]="'/datagrid/columns'" fragment="sizing" class="doc-link">Sizing</a>,
                                <a [routerLink]="'/datagrid/columns'" fragment="formatting" class="doc-link">Formatting</a>, <a [routerLink]="'/datagrid/columns'" fragment="frozen" class="doc-link">Frozen Columns</a>,
                                <a [routerLink]="'/datagrid/columns'" fragment="resize" class="doc-link">Resize</a> and <a [routerLink]="'/datagrid/columns'" fragment="reorder" class="doc-link">Reorder</a>.
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="header-header-cells-in-custom-components">Header cells in custom components</h3>
            <p>A header cell can sit inside a custom component, to group the cells of a feature or to give every price column the same inputs. Use that component in the header row.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>To build the columns from data instead, pass the list to the root's <i>columns</i> input; see <a [routerLink]="'/datagrid/columns'" fragment="columns-as-data" class="doc-link">Columns as Data</a>.</p>
            <h3 id="header-description-and-tooltips">Description and tooltips</h3>
            <p>
                <i>description</i> is a sentence about the column. It shows as a tooltip on hover or focus, and a screen reader reads it after the title. <i>tooltip</i> is a function <i>(row, value) =&gt; string</i> that gives a cell its own tooltip
                on hover and focus. Both need <i>tooltipPlugin()</i>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code5" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code6" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <div class="card">
            <data-grid-column-tooltips-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h4>Columns of row controls</h4>
            <p>
                A column whose cells hold only row controls (<i>p-data-grid-selection</i>, <i>p-data-grid-row-toggle</i>, <i>p-data-grid-row-reorder</i>, <i>p-data-grid-row-number</i>) shows no data. The grid leaves it out of an export, the global
                filter and the column chooser. Its <i>field</i> is only a name.
            </p>
            <h3 id="header-header-row-height">Header row height</h3>
            <p>
                <i>headerRowHeight</i> on the root sets the height of every header row: a number of pixels, or <i>auto</i> to fit the content. With <i>auto</i>, a long title wraps onto a second line, and a filter or a note can sit under it. Unset, a
                header row is as tall as a body row.
            </p>
        </app-docsectiontext>
        <app-code [code]="code7" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The <a [routerLink]="'/datagrid/columns'" fragment="groups" class="doc-link">column groups</a> demo with filters uses <i>auto</i>.</p>
            <h3 id="header-a-grid-without-a-visible-head">A grid without a visible head</h3>
            <p>
                A grid always has a <i>p-data-grid-thead</i>, because its columns come from the header cells. To hide it for a list of cards, set <i>[visuallyHidden]="true"</i> on <i>p-data-grid-thead</i>. Sorting, filtering and
                <i>aria-colindex</i> keep working, and screen readers still find the column names.
            </p>
        </app-docsectiontext>
        <app-code [code]="code8" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The grid below shows one card per row, with the hidden header naming the columns. It is sorted by name through <i>sort</i>, which needs no visible sort button.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-cards-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Do not hide the head with <i>display: none</i> or <i>hidden</i>, which removes it from the accessibility tree too.</p>
            <h3 id="header-details">Details</h3>
            <ul>
                <li><i>hidden</i> is applied when it changes, so a user's own show or hide survives a change to another input of the header cell.</li>
                <li>Escape closes a tooltip. It stays while the pointer is on it.</li>
                <li>A tooltip does not replace <i>revealTruncated</i>; use both when a cell needs both.</li>
                <li>With <i>headerRowHeight="auto"</i>, give a header cell with <i>rowSpan</i> a number instead.</li>
                <li>The rest is in <a [routerLink]="'/datagrid/reference'" fragment="columns" class="doc-link">Header details</a>.</li>
            </ul>
            <h3 id="header-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/columns'" fragment="metadata" class="doc-link">Columns from Metadata</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="groups" class="doc-link">Column Groups</a></li>
                <li><a [routerLink]="'/datagrid/rows'" fragment="styling" class="doc-link">Gridlines and Stripes</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgColumnsHeaderDoc {
    readonly code1: Code = {
        html: `<p-data-grid-thead-cell field="stock" dataType="number" align="center" alignHeader="start" [comparator]="byStockLevel" [filterable]="false" [hidden]="true">
    <p-data-grid-thead-title>Stock</p-data-grid-thead-title>
</p-data-grid-thead-cell>`
    };
    readonly code2: Code = {
        typescript: `@Component({
    selector: 'app-price-column',
    imports: [DataGridParts],
    template: \`
        <p-data-grid-thead-cell field="price" dataType="number" [width]="120">
            <p-data-grid-thead-title>{{ title() }}</p-data-grid-thead-title>
        </p-data-grid-thead-cell>
    \`
})
export class PriceColumn {
    readonly title = input.required<string>();
}`
    };
    readonly code3: Code = {
        html: `<p-data-grid-thead-row>
    <p-data-grid-thead-cell field="name">...</p-data-grid-thead-cell>
    @if (showPrice()) {
    <app-price-column title="Price" />
    }
</p-data-grid-thead-row>`
    };
    readonly code4: Code = { typescript: `provideDataGridPlugins(() => [tooltipPlugin()]);` };
    readonly code5: Code = {
        html: `<p-data-grid-thead-cell field="price" dataType="number" description="Price in US dollars, before tax" [tooltip]="priceTip">
    <p-data-grid-thead-title>Price</p-data-grid-thead-title>
</p-data-grid-thead-cell>`
    };
    readonly code6: Code = { typescript: `readonly priceTip = (row: Product, value: unknown) => \`\${row.name}: \${formatMoney(value as number)}\`;` };
    readonly code7: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Sales" headerRowHeight="auto">...</p-data-grid-root>` };
    readonly code8: Code = { html: `<p-data-grid-thead [visuallyHidden]="true">...</p-data-grid-thead>` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts, tooltipPlugin } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-column-tooltips-demo',
    imports: [DataGridParts],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Products with column descriptions and cell tooltips">
            <p-data-grid-table-container [style.height.px]="300">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="180">
                                <p-data-grid-thead-title>Product</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="130" description="The department the product is filed under.">
                                <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [width]="140" align="end" alignHeader="start" [format]="money" description="The list price in US dollars, before tax." [tooltip]="stock">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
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
export class ColumnTooltipsDemo {
    readonly plugins = [tooltipPlugin()];
    readonly rows: Product[] = createProducts(200);
    readonly money = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } as const;
    readonly stock = (row: Product) => (row.quantity === 0 ? 'Out of stock' : \`\${row.quantity} in stock\`);
}`
    };
    readonly demo1: Code = {
        typescript: `import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { Avatar } from '@openng/optimus-ui/avatar';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Tag } from '@openng/optimus-ui/tag';
import { CATEGORY_ICON, createProducts, STOCK_SEVERITY, type Product } from '../data/products';

@Component({
    selector: 'data-grid-cards-demo',
    imports: [DataGridParts, CurrencyPipe, Avatar, Tag, IconField, InputIcon, InputText],
    standalone: true,
    template: \`
        <label class="flex items-center gap-2 mb-3">
            Search
            <p-iconfield>
                <p-inputicon><i class="pi pi-search" aria-hidden="true"></i></p-inputicon>
                <input #queryInput pInputText type="search" (input)="query = queryInput.value" />
            </p-iconfield>
        </label>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products as cards" [rowHeight]="88" [globalFilter]="query" [globalFilterFields]="['name', 'category', 'brand']" [sort]="[{ field: 'name', order: 1 }]">
            <p-data-grid-table-container [style.height.px]="360">
                <p-data-grid-table>
                    <p-data-grid-thead [visuallyHidden]="true">
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="140">
                                <p-data-grid-thead-title>Product</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="60">
                                <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="90">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
                            <p-data-grid-cell field="name" [colSpan]="3">
                                <span class="card flex h-full items-center gap-4">
                                    <p-avatar [label]="categoryIcon[item.category]" shape="square" size="large" aria-hidden="true" />
                                    <span class="flex flex-col flex-1">
                                        <strong>{{ item.name }}</strong>
                                        <span class="text-sm text-muted-color">{{ item.category }} by {{ item.brand }}</span>
                                    </span>
                                    <span class="flex flex-col items-end gap-1">
                                        <span class="font-semibold">{{ item.price | currency: 'USD' }}</span>
                                        <p-tag [value]="item.status" [severity]="severity[item.status]" />
                                    </span>
                                </span>
                            </p-data-grid-cell>
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                    <p-data-grid-empty-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class CardsDemo {
    readonly rows: Product[] = createProducts(3000);
    readonly categoryIcon = CATEGORY_ICON;
    readonly severity = STOCK_SEVERITY;
    query = '';
}`
    };
}
