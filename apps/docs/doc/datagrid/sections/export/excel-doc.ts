import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesExportExportDemo } from '../../demos/features-export-export-demo';

@Component({
    selector: 'dg-export-excel-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesExportExportDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Export a workbook where numbers stay numbers and dates stay dates, with no extra library.</p>
            <p>Press Export Excel and open the file.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-export-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Use <i>exportXLSX(options)</i> on the root, or <i>&lt;p-data-grid-export format="xlsx"&gt;</i>. Rows and columns follow <a [routerLink]="'/datagrid/export'" fragment="options" class="doc-link">Scope and columns</a>.</p>
            <h3 id="excel-what-the-workbook-holds">What the workbook holds</h3>
            <ul>
                <li>Typed cells: numbers, dates and booleans keep their type, and text stays text.</li>
                <li>A bold, frozen header row, with column widths that follow the grid.</li>
                <li>A totals row with <i>totals: true</i>.</li>
                <li>An outline for groups and trees, so Excel can fold them.</li>
                <li>A second sheet, <i>Products (2)</i>, when rows pass the worksheet limit.</li>
            </ul>
            <h3 id="excel-totals-and-groups">Totals and groups</h3>
            <p>Totals, group rows and tree parents are <i>SUBTOTAL</i> formulas, so a recalculation in Excel gives the values the grid shows. The formula follows the group plugin's <i>aggregations</i>, or else the column's <i>aggregate</i>.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Aggregate</th>
                            <th>Written as</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>sum</i>, <i>avg</i>, <i>count</i>, <i>min</i>, <i>max</i></td>
                            <td><i>SUBTOTAL</i> 9, 1, 3, 5, 4</td>
                        </tr>
                        <tr>
                            <td><i>first</i>, <i>last</i>, a custom reducer</td>
                            <td>The value, with no formula</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="excel-number-formats">Number formats</h3>
            <p><i>exportFormat</i> on a header cell gives the cells of its column an Excel number format, colors included. The numbers stay numbers and read as the grid shows them:</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Without <i>exportFormat</i>, a column with a number <i>format</i> gets the matching Excel format. It stays a number even with <i>formatted: true</i>.</p>
            <h3 id="excel-several-grids-in-one-workbook">Several grids in one workbook</h3>
            <p><i>xlsxSheet(options)</i> on the root returns the sheet <i>exportXLSX</i> would write, and <i>writeXlsxWorkbook</i> puts several in one file. A sheet name used twice becomes <i>Name (2)</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="excel-a-workbook-from-custom-data">A workbook from custom data</h3>
            <p><i>writeXlsx(input)</i> writes a workbook from data that is not in a grid. It comes from <i>&#64;primeui/angular-datagrid/io</i>, with <i>writeXlsxWorkbook</i>, <i>writeZip</i> and <i>crc32</i>.</p>
            <h3 id="excel-a-custom-writer">A custom writer</h3>
            <p>To build the file with another library, pass <i>writer</i>. It receives the sheet as an <i>XlsxSheetInput</i> from <i>&#64;primeui/angular-datagrid/io</i>, and the grid saves the bytes it returns.</p>
        </app-docsectiontext>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="excel-details">Details</h3>
            <ul>
                <li>Dates use the browser's local time. Set <i>timeZone: 'UTC'</i> on the column <i>format</i> or on the export for UTC.</li>
                <li>A cell template that formats a date is not seen by the export; give the column a <i>format</i>.</li>
                <li>Text is never read as a formula in Excel, so it keeps no leading quote.</li>
                <li>Large exports do not freeze the page.</li>
                <li>Totals in collapsed groups, trees, pivots and paged exports follow the <a [routerLink]="'/datagrid/reference'" fragment="export" class="doc-link">Excel writer details</a>.</li>
            </ul>
            <h3 id="excel-api">API</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Where</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>exportXLSX(options)</i></td>
                            <td>Root</td>
                            <td>Writes the workbook and resolves with the result</td>
                        </tr>
                        <tr>
                            <td><i>xlsxSheet(options)</i></td>
                            <td>Root</td>
                            <td>The sheet <i>exportXLSX</i> would write; <i>null</i> without <i>exportPlugin()</i></td>
                        </tr>
                        <tr>
                            <td><i>sheetName</i></td>
                            <td>Option</td>
                            <td>The name of the sheet</td>
                        </tr>
                        <tr>
                            <td><i>totals</i></td>
                            <td>Option</td>
                            <td>Adds a totals row; a column with no aggregation is not totalled</td>
                        </tr>
                        <tr>
                            <td><i>totalLabel</i></td>
                            <td>Option</td>
                            <td>The text of the totals row; defaults to the locale's <i>total</i> label</td>
                        </tr>
                        <tr>
                            <td><i>writer</i></td>
                            <td>Option</td>
                            <td><i>(sheet: XlsxSheetInput) =&gt; Promise&lt;Uint8Array&gt;</i>, for another library</td>
                        </tr>
                        <tr>
                            <td><i>exportFormat</i></td>
                            <td>Header cell input</td>
                            <td>An Excel number format for the column</td>
                        </tr>
                        <tr>
                            <td><i>writeXlsx</i>, <i>writeXlsxWorkbook</i></td>
                            <td><i>/io</i> entry</td>
                            <td>Write workbooks from any data; they can run in a worker</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="excel-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/export'" fragment="options" class="doc-link">Scope and columns</a></li>
                <li><a [routerLink]="'/datagrid/export'" fragment="import" class="doc-link">Excel import</a></li>
                <li><a [routerLink]="'/datagrid/reference'" fragment="export" class="doc-link">Export details</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExportExcelDoc {
    readonly code1: Code = { html: `<p-data-grid-export format="xlsx" fileName="products" sheetName="Products" [totals]="true">Export Excel</p-data-grid-export>` };
    readonly code2: Code = {
        html: `<p-data-grid-thead-cell field="price" dataType="number" exportFormat="#,##0.00"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
<p-data-grid-thead-cell field="change" dataType="number" exportFormat="[Red][<0]#,##0.00;[Blue]#,##0.00"><p-data-grid-thead-title>Change</p-data-grid-thead-title></p-data-grid-thead-cell>`
    };
    readonly code3: Code = {
        typescript: `import { type DataGridRoot } from '@primeui/angular-datagrid';
import { writeXlsxWorkbook } from '@primeui/angular-datagrid/io';

async function workbook(orders: DataGridRoot, customers: DataGridRoot): Promise<Blob> {
    const bytes = await writeXlsxWorkbook([orders.xlsxSheet({ sheetName: 'Orders', totals: true })!, customers.xlsxSheet({ sheetName: 'Customers' })!]);

    return new Blob([bytes as BlobPart], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}`
    };
    readonly code4: Code = {
        typescript: `import { type DataGridRoot } from '@primeui/angular-datagrid';
import { type XlsxSheetInput } from '@primeui/angular-datagrid/io';

declare function myWorkbook(sheet: XlsxSheetInput): Promise<Uint8Array>;

export function saveOrders(grid: DataGridRoot) {
    return grid.exportXLSX({ fileName: 'orders', writer: myWorkbook });
}`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type DataGridExportResult, DataGridGroupLabelUI, DataGridParts, type DataGridRoot, type DataGridSelection, DataGridSelectionCheckboxUI, DataGridSortIconsUI, downloadDataGridExport, EMPTY_SELECTION, exportPlugin, groupPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-export-demo',
    imports: [DataGridGroupLabelUI, DataGridSelectionCheckboxUI, DataGridSortIconsUI, DataGridParts, ButtonDirective],
    standalone: true,
    template: \`
        <p-data-grid-root
            #grid="pDataGrid"
            [data]="rows"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="Products to export"
            [exportLimit]="50000"
            (exportRequest)="limit.set('Too many rows to export here: ' + $event.rows + '.')"
            selectionMode="multiple"
            [(selection)]="selection"
            [groupRowsBy]="['category']"
        >
            <p-data-grid-toolbar ariaLabel="Export">
                <p-data-grid-export format="csv" fileName="products">
                    <span pButton severity="secondary" [outlined]="true">Export CSV</span>
                </p-data-grid-export>
                <p-data-grid-export format="xlsx" fileName="products" sheetName="Products" [totals]="true">
                    <span pButton severity="secondary" [outlined]="true">Export Excel</span>
                </p-data-grid-export>
                <p-data-grid-export format="csv" fileName="selected-products" [selectionOnly]="true">
                    <span pButton severity="secondary" [outlined]="true">Export selected rows</span>
                </p-data-grid-export>
                <p-data-grid-export format="csv" fileName="all-products-as-shown" scope="all" [formatted]="true">
                    <span pButton severity="secondary" [outlined]="true">Export every row as shown</span>
                </p-data-grid-export>
                <p-data-grid-export format="csv" fileName="prices" [fields]="['name', 'price']" [headers]="{ name: 'Product', price: 'Price (USD)' }" separator=";">
                    <span pButton severity="secondary" [outlined]="true">Export two columns</span>
                </p-data-grid-export>
                <p-data-grid-export format="csv" fileName="products-by-field" headerText="field">
                    <span pButton severity="secondary" [outlined]="true">Export with field names</span>
                </p-data-grid-export>
                <button pButton type="button" severity="secondary" [outlined]="true" (click)="html(grid)">Export HTML</button>
                <p-data-grid-export format="csv" fileName="preview" [fields]="['name', 'price', 'quantity']" [download]="false" (exported)="preview($event)">
                    <span pButton severity="secondary" [text]="true">Preview the CSV</span>
                </p-data-grid-export>
            </p-data-grid-toolbar>
            <p-data-grid-table-container [style.height.px]="400">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="select" [width]="48"><p-data-grid-selection-checkbox-ui /></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="130">
                                <p-data-grid-sort><p-data-grid-thead-title>Name</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="135" aggregate="sum" [valueFormatter]="money" exportFormat="$#,##0.00">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="quantity" dataType="number" [flex]="1" [minWidth]="96" aggregate="sum"><p-data-grid-thead-title>Quantity</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="created" dataType="date" [flex]="1" [minWidth]="130" exportHeader="Created on" [format]="dayFormat"><p-data-grid-thead-title>Created</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="active" dataType="boolean" [width]="100" [exportable]="false"><p-data-grid-thead-title>Active</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="select"><p-data-grid-selection-checkbox-ui /></p-data-grid-cell>
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="price" />
                            <p-data-grid-cell field="quantity" />
                            <p-data-grid-cell field="created" />
                            <p-data-grid-cell field="active" />
                        </p-data-grid-row>
                        <ng-template pDataGridGroupRowDef>
                            <p-data-grid-group-row><p-data-grid-group-label-ui /></p-data-grid-group-row>
                        </ng-template>
                    </p-data-grid-tbody>
                    <p-data-grid-footer-row />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
        <p role="status" class="mt-3 mb-0 text-sm">{{ limit() }}</p>
        @if (lines(); as preview) {
            <pre class="mt-3 mb-0 text-sm overflow-x-auto" aria-label="The first lines of the CSV">{{ preview }}</pre>
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ExportDemo {
    readonly plugins = [exportPlugin(), groupPlugin({ defaultExpandedDepth: 1 })];
    readonly rows: Product[] = createProducts(2000);
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly lines = signal('');
    readonly limit = signal('');
    private readonly dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' });
    readonly money = (value: unknown) => this.dollars.format(value as number);
    readonly dayFormat: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' };

    async preview(result: DataGridExportResult): Promise<void> {
        const text = await result.blob.text();

        this.lines.set(
            text
                .replace(/^\\uFEFF/, '')
                .split('\\n')
                .slice(0, 6)
                .join('\\n')
        );
    }

    async html(grid: DataGridRoot<Product>): Promise<void> {
        const result = await grid.exportHTML({
            title: 'Products',
            fileName: 'products',
            cell: ({ field, value }) => (field === 'price' && (value as number) > 500 ? { class: 'high', note: 'Above 500' } : field === 'name' ? { href: \`https://example.com/products/\${encodeURIComponent(String(value))}\` } : null)
        });

        if (result) downloadDataGridExport(result);
    }
}`
    };
}
