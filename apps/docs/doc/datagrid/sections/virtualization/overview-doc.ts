import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgGettingStartedLargeLargeDataDemo } from '../../demos/getting-started-large-large-data-demo';
import { DgFeaturesVirtualizationReadyMadeVirtualizationDemo } from '../../demos/features-virtualization-ready-made-virtualization-demo';

@Component({
    selector: 'dg-virtualization-overview-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgGettingStartedLargeLargeDataDemo, DgFeaturesVirtualizationReadyMadeVirtualizationDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The grid draws only the rows and columns in view, so a long list scrolls as fast as a short one. It is on for every grid and every data source; the one thing it needs is a height.</p>
            <h3 id="overview-from-parts">From parts</h3>
            <p>Press <i>Tab</i> to enter the grid, then <i>Ctrl</i> or <i>Cmd</i> with <i>End</i>: it lands on row 100,000 at once. Only the rows near the visible area are in the DOM.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-large-data-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The code is the same as for ten rows. The row template runs for the rows in view, not for every row.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="overview-ready-made-grid">Ready-made grid</h3>
            <p>The ready-made grid scrolls 100,000 rows the same way. <i>height</i> sets the height, <i>24rem</i> when it is left out, or the height of the page with <i>paginator</i>.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-ready-made-virtualization-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>p-data-grid-ui</i> is one of the UI parts copied into the project; see <a [routerLink]="'/datagrid'" fragment="data-grid-ui" class="doc-link">Copy the parts</a>.</p>
            <h3 id="overview-giving-the-grid-a-height">Giving the grid a height</h3>
            <p>The table container needs a height that does not come from its rows: <i>style="height: 400px"</i>, a class, or the rest of a page or a dialog. To fill what is left of a flex column, let the root grow.</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>p-data-grid-root</i> has no box of its own, so the grid inside it takes the <i>flex</i>, <i>height</i>, <i>min-height</i> and <i>max-height</i> set on the element. In a dialog, give the dialog's content the same flex column.</p>
            <p>
                A container with no height grows with its rows and cannot scroll, and the grid renders only the first 20,000 pixels of rows. A grid that stops partway down the data has this cause. A short grid that should be as tall as all its rows,
                such as one in a form, sets <i>autoHeight</i> on the container instead; see <a [routerLink]="'/datagrid/columns'" fragment="overview" class="doc-link">Columns</a>.
            </p>
            <h3 id="overview-row-height">Row height</h3>
            <p>
                Every row is the height of the <i>rowHeight</i> input on the root, 40 pixels by default. A <i>rowHeight</i> bound to <i>undefined</i> or <i>null</i> counts as not set, so the row height follows <i>size</i>: 32 pixels for <i>small</i>,
                48 for <i>large</i>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Rows of different heights are covered on <a [routerLink]="'/datagrid/virtualization'" fragment="variable-height" class="doc-link">Rows of their own heights</a>.</p>
            <h3 id="overview-very-tall-lists">Very tall lists</h3>
            <p>
                Browsers cap the height of an element. Above the cap the grid scales the scroll range, so the scroll bar still spans every row and <i>scrollToRow</i> still lands on the exact row. See
                <a [routerLink]="'/datagrid/virtualization'" fragment="many-rows" class="doc-link">Many rows</a>.
            </p>
            <h3 id="overview-details">Details</h3>
            <ul>
                <li>State attached to a row by hand, such as a listener or a template variable, lives only while the row is in view; keep state that must survive scrolling in the data.</li>
                <li>Rows outside the view do not exist for a test driver either; see <a [routerLink]="'/datagrid/virtualization'" fragment="testing" class="doc-link">Testing</a>.</li>
                <li>Rows have <i>aria-rowindex</i> and the table <i>aria-rowcount</i>, so a screen reader announces the position in the whole list. The header counts as row 1.</li>
            </ul>
            <h3 id="overview-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/virtualization'" fragment="many-rows" class="doc-link">Many rows</a></li>
                <li><a [routerLink]="'/datagrid/virtualization'" fragment="many-columns" class="doc-link">Many columns</a></li>
                <li><a [routerLink]="'/datagrid/virtualization'" fragment="variable-height" class="doc-link">Rows of their own heights</a></li>
                <li><a [routerLink]="'/datagrid/virtualization'" fragment="testing" class="doc-link">Testing</a></li>
                <li>Large data</li>
                <li>Flex scroll demo</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgVirtualizationOverviewDoc {
    readonly code1: Code = {
        html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products">
    <p-data-grid-table-container [style.height.px]="400">
        <p-data-grid-table>...</p-data-grid-table>
    </p-data-grid-table-container>
</p-data-grid-root>`
    };
    readonly code2: Code = { html: `<p-data-grid-ui [data]="rows" dataKey="id" [columns]="columns" ariaLabel="Products" height="400px" />` };
    readonly code3: Code = {
        scss: `.page {
    display: flex;
    flex-direction: column;
    height: 100vh;
}

.page p-data-grid-root {
    flex: 1 1 auto;
    min-height: 0;
}`
    };
    readonly code4: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" [rowHeight]="32" ariaLabel="Compact products">...</p-data-grid-root>` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

interface ColumnSpec {
    field: keyof Product;
    title: string;
    width: number;
    dataType?: 'number' | 'date' | 'boolean';
}

@Component({
    selector: 'data-grid-large-data-demo',
    imports: [DataGridParts],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="100,000 products">
            <p-data-grid-table-container [style.height.px]="520">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="id" dataType="number" [width]="100" frozen="start"><p-data-grid-thead-title>Id</p-data-grid-thead-title></p-data-grid-thead-cell>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [width]="column.width">
                                    <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            <p-data-grid-cell field="id" />
                            @for (column of columns; track column.field) {
                                <p-data-grid-cell [field]="column.field" />
                            }
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class LargeDataDemo {
    readonly rows: Product[] = createProducts(100_000);

    readonly columns: ColumnSpec[] = [
        { field: 'code', title: 'Code', width: 130 },
        { field: 'name', title: 'Name', width: 190 },
        { field: 'category', title: 'Category', width: 130 },
        { field: 'brand', title: 'Brand', width: 120 },
        { field: 'price', title: 'Price', width: 110, dataType: 'number' },
        { field: 'cost', title: 'Cost', width: 110, dataType: 'number' },
        { field: 'quantity', title: 'Quantity', width: 110, dataType: 'number' },
        { field: 'rating', title: 'Rating', width: 100, dataType: 'number' },
        { field: 'status', title: 'Status', width: 130 },
        { field: 'warehouse', title: 'Warehouse', width: 120 },
        { field: 'country', title: 'Country', width: 140 },
        { field: 'city', title: 'City', width: 130 },
        { field: 'weight', title: 'Weight', width: 100, dataType: 'number' },
        { field: 'created', title: 'Created', width: 130, dataType: 'date' },
        { field: 'updated', title: 'Updated', width: 130, dataType: 'date' },
        { field: 'discount', title: 'Discount', width: 110, dataType: 'number' },
        { field: 'supplier', title: 'Supplier', width: 150 },
        { field: 'sku', title: 'SKU', width: 150 },
        { field: 'active', title: 'Active', width: 100, dataType: 'boolean' }
    ];
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridUI, type DataGridUIColumn } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-ready-made-virtualization-demo',
    imports: [DataGridUI],
    standalone: true,
    template: \`<p-data-grid-ui [data]="rows" dataKey="id" [columns]="columns" ariaLabel="One hundred thousand products" height="400px" />\`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ReadyMadeVirtualizationDemo {
    readonly rows: Product[] = createProducts(100_000);
    readonly columns: DataGridUIColumn<Product>[] = ['code', 'name', 'category', { field: 'price', dataType: 'number' }];
}`
    };
}
