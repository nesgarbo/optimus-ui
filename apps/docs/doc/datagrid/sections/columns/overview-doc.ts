import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesColumnsColumnsDemo } from '../../demos/features-columns-columns-demo';
import { DgFeaturesColumnsReadyMadeColumnsDemo } from '../../demos/features-columns-ready-made-columns-demo';

@Component({
    selector: 'dg-columns-overview-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesColumnsColumnsDemo, DgFeaturesColumnsReadyMadeColumnsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Each <i>p-data-grid-thead-cell</i> in the header row declares one column. Its <i>field</i> names the property of the row that the column shows.</p>
            <h3 id="overview-from-parts">From parts</h3>
            <p>
                Most columns need three or four inputs: <i>dataType</i> so the column sorts and filters by value, <i>width</i> or <i>flex</i> for the size, and <i>format</i> for the text. Put the title in a <i>p-data-grid-thead-title</i>, inside a
                <i>p-data-grid-sort</i> if the header should sort.
            </p>
            <p>Click Price to sort. Name and Category share the free room two to one, and Price and Created are formatted by the <i>format</i> of their header cells.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-columns-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The body cell with the same <i>field</i> shows the value. A cell with no content writes plain text. For thousands of columns, see <a [routerLink]="'/datagrid/columns'" fragment="columns-as-data" class="doc-link">Columns as Data</a>.
            </p>
            <h3 id="overview-ready-made-grid">Ready-made grid</h3>
            <p>Name stays at the start while the other columns scroll. Each column of <i>[columns]</i> takes the same settings as a header cell.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-ready-made-columns-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                A column given only as a field name gets a title from the name and a type from the first rows. <i>p-data-grid-ui</i> is one of the UI parts copied into the project; see
                <a [routerLink]="'/datagrid'" fragment="data-grid-ui" class="doc-link">Copy the parts</a>.
            </p>
            <h3 id="overview-keyboard-and-screen-readers">Keyboard and screen readers</h3>
            <p>
                Arrow keys move between header cells as they do between body cells, and Enter on a sortable header sorts. A header cell is named by its title, and every cell carries <i>aria-colindex</i>. See
                <a [routerLink]="'/datagrid/keyboard'" fragment="overview" class="doc-link">Keyboard</a>.
            </p>
            <h3 id="overview-details">Details</h3>
            <ul>
                <li>A body cell whose <i>field</i> no header cell declares is not shown.</li>
                <li>Any string works as a <i>field</i>, such as <i>'価格'</i>. A name with a dot reads the property of exactly that name when the row has one, and the nested path otherwise.</li>
            </ul>
            <h3 id="overview-api">API</h3>
            <p>The inputs of a header cell are in <a [routerLink]="'/datagrid/columns'" fragment="header" class="doc-link">Header Options</a>.</p>
            <h3 id="overview-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/columns'" fragment="metadata" class="doc-link">Columns from Metadata</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="sizing" class="doc-link">Sizing</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="header" class="doc-link">Header Options</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="formatting" class="doc-link">Formatting</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="toggle" class="doc-link">Show and Hide</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="frozen" class="doc-link">Frozen Columns</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="reorder" class="doc-link">Reorder</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="resize" class="doc-link">Resize</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="groups" class="doc-link">Column Groups</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="tree" class="doc-link">Column Tree</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="group-move" class="doc-link">Move and Resize Groups</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="saving-layout" class="doc-link">Column Layout</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="api-performance" class="doc-link">API and Performance</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgColumnsOverviewDoc {
    readonly code1: Code = {
        html: `<p-data-grid-root [data]="products" dataKey="id" ariaLabel="Products">
    <p-data-grid-table-container [style.height.px]="340">
        <p-data-grid-table>
            <p-data-grid-thead>
                <p-data-grid-thead-row>
                    <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="180">
                        <p-data-grid-sort><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-sort>
                    </p-data-grid-thead-cell>
                    <p-data-grid-thead-cell field="price" dataType="number" [format]="money" [width]="130">
                        <p-data-grid-sort><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-sort>
                    </p-data-grid-thead-cell>
                </p-data-grid-thead-row>
            </p-data-grid-thead>
            <p-data-grid-tbody>
                <p-data-grid-row *pDataGridRowDef>
                    <p-data-grid-cell field="name" />
                    <p-data-grid-cell field="price" />
                </p-data-grid-row>
            </p-data-grid-tbody>
        </p-data-grid-table>
    </p-data-grid-table-container>
</p-data-grid-root>`
    };
    readonly code2: Code = {
        typescript: `readonly columns = [
    { field: 'name', width: 200, frozen: 'start' },
    { field: 'category', flex: 1, minWidth: 140 },
    { field: 'price', width: 130, format: { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } },
    { field: 'created', width: 150, format: { dateStyle: 'medium' } }
];`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts, DataGridSortIconsUI } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-columns-demo',
    imports: [DataGridParts, DataGridSortIconsUI],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products with five kinds of column">
            <p-data-grid-table-container [style.height.px]="340">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="code" [width]="96">
                                <p-data-grid-sort><p-data-grid-thead-title>Code</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="110">
                                <p-data-grid-sort><p-data-grid-thead-title>Name</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="130">
                                <p-data-grid-sort><p-data-grid-thead-title>Category</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [format]="money" [width]="100">
                                <p-data-grid-sort><p-data-grid-thead-title>Price</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="created" dataType="date" [format]="shortDate" [width]="116">
                                <p-data-grid-sort><p-data-grid-thead-title>Created</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="code" />
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price" />
                            <p-data-grid-cell field="created" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ColumnsDemo {
    readonly rows: Product[] = createProducts(5_000);
    readonly money = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } as const;
    readonly shortDate = { dateStyle: 'medium' } as const;
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridUI, type DataGridUIColumn } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-ready-made-columns-demo',
    imports: [DataGridUI],
    standalone: true,
    template: \`<p-data-grid-ui [data]="rows" dataKey="id" [columns]="columns" ariaLabel="Products with sized, frozen and formatted columns" />\`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ReadyMadeColumnsDemo {
    readonly rows: Product[] = createProducts(1000);
    readonly columns: DataGridUIColumn<Product>[] = [
        { field: 'name', width: 200, frozen: 'start' },
        { field: 'category', flex: 1, minWidth: 140 },
        { field: 'price', width: 130, format: { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } },
        { field: 'created', width: 150, format: { dateStyle: 'medium' } }
    ];
}`
    };
}
