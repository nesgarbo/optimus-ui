import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesExportExportDemo } from '../../demos/features-export-export-demo';

@Component({
    selector: 'dg-export-options-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesExportExportDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Choose which rows and columns go into a file, and how they are written. Pass the options to a root method such as <i>exportCSV(&#123; scope: 'selection' &#125;)</i>, or as inputs of <i>p-data-grid-export</i>.</p>
            <p>Press Export two columns, then Export every row as shown, and compare the files.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-export-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="options-which-rows">Which rows</h3>
            <p><i>scope</i> picks the rows:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th><i>scope</i></th>
                            <th>Rows</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>view</i></td>
                            <td>The default. The sorted and filtered rows, every page.</td>
                        </tr>
                        <tr>
                            <td><i>page</i></td>
                            <td>The rows of the page on screen, closed groups included.</td>
                        </tr>
                        <tr>
                            <td><i>selection</i></td>
                            <td>The selected rows. <i>selectionOnly: true</i> is the same thing.</td>
                        </tr>
                        <tr>
                            <td><i>all</i></td>
                            <td>Every row the grid holds, before the filters.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>An empty scope resolves with <i>null</i> and downloads nothing.</p>
            <h3 id="options-which-columns">Which columns</h3>
            <p>By default the export writes the visible columns that hold data. A column opts out with <i>[exportable]="false"</i>, and <i>fields</i> gives an explicit list in order:</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="options-headers">Headers</h3>
            <p>A column is headed by its <i>exportHeader</i> input, else by the text of its <i>p-data-grid-thead-title</i>, else by its field name.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>headerText: 'field'</i> writes the field names instead, for a file another program reads by name. <i>headers</i> maps fields to text and wins over every other source:</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="options-raw-values-or-shown-text">Raw values or shown text</h3>
            <p>By default a cell holds its raw value, with dates as ISO text, so the file does not depend on a locale. <i>formatted: true</i> writes the text the grid shows, for a file people read.</p>
            <h3 id="options-all-options">All options</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Option</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>scope</i></td>
                            <td><i>view</i> (default), <i>page</i>, <i>selection</i> or <i>all</i></td>
                        </tr>
                        <tr>
                            <td><i>selectionOnly</i></td>
                            <td>the same as <i>scope: 'selection'</i></td>
                        </tr>
                        <tr>
                            <td><i>fields</i></td>
                            <td>the fields to export, in order</td>
                        </tr>
                        <tr>
                            <td><i>headers</i></td>
                            <td>header text by field; wins over every other header source</td>
                        </tr>
                        <tr>
                            <td><i>headerText</i></td>
                            <td><i>title</i> (default) heads a column with its title, <i>field</i> with its field name</td>
                        </tr>
                        <tr>
                            <td><i>formatted</i></td>
                            <td><i>true</i> writes the text the grid shows instead of the raw value</td>
                        </tr>
                        <tr>
                            <td><i>fileName</i></td>
                            <td>without an extension; <i>download</i> when absent</td>
                        </tr>
                        <tr>
                            <td><i>separator</i></td>
                            <td>between CSV cells, a comma by default</td>
                        </tr>
                        <tr>
                            <td><i>bom</i></td>
                            <td><i>false</i> leaves out the byte order mark that starts a CSV</td>
                        </tr>
                        <tr>
                            <td><i>exportFunction</i></td>
                            <td>called with <i>&#123; data, fields &#125;</i> (the row objects of the scope) instead of building a file; the export then resolves with <i>null</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p><i>sheetName</i> and <i>totals</i> belong to XLSX, and <i>title</i>, <i>cell</i> and <i>landscape</i> to HTML and print; their pages list them.</p>
            <h3 id="options-a-custom-writer">A custom writer</h3>
            <p><i>exportFunction</i> hands over the rows and the fields and builds nothing, for a custom format or a direct upload:</p>
        </app-docsectiontext>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="options-selection">Selection</h3>
            <p>
                <i>selection</i> writes the selected data rows in the order the expanded view shows them, even inside a closed group or on another page. Rows a filter hides and pinned rows are left out. A range selection writes the cells a copy would
                write.
            </p>
            <h3 id="options-groups-and-trees">Groups and trees</h3>
            <p>
                <i>view</i> writes every row under a group or tree node, open or closed, in the order the grid shows. Group headers and footers come out as rows with their label and aggregates, and each row carries its level, which becomes the XLSX
                outline.
            </p>
            <h3 id="options-server-data">Server data</h3>
            <p>
                With <i>dataMode="server"</i> or <i>"infinite"</i>, <i>view</i> and <i>all</i> fetch their rows from the data source in requests of 5,000, with the grid's sort and filters. A failed request rejects the export. Past
                <i>exportLimit</i> rows the export emits <i>exportRequest</i> instead; see <a [routerLink]="'/datagrid/export'" fragment="overview" class="doc-link">the overview</a>. A limit that is not a number of zero or more, such as a bare
                attribute, keeps the default of 1,000,000.
            </p>
            <h3 id="options-details">Details</h3>
            <ul>
                <li>Row control columns, such as the checkbox column, stay out of every export.</li>
                <li>Open detail rows are not data, so exports and print leave them out.</li>
                <li>With server data, <i>page</i> and <i>selection</i> write the rows the grid holds.</li>
                <li>Pivots, range selections, trees and footer rows follow the <a [routerLink]="'/datagrid/reference'" fragment="export" class="doc-link">scope details</a>.</li>
            </ul>
            <h3 id="options-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/export'" fragment="csv" class="doc-link">CSV</a></li>
                <li><a [routerLink]="'/datagrid/export'" fragment="excel" class="doc-link">Excel export</a></li>
                <li><a [routerLink]="'/datagrid/export'" fragment="export-part" class="doc-link">The export button</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExportOptionsDoc {
    readonly code1: Code = { typescript: `grid.exportCSV({ fields: ['name', 'price'], fileName: 'prices' });` };
    readonly code2: Code = {
        html: `<p-data-grid-thead-cell field="price" exportHeader="Price (USD)">
    <p-data-grid-thead-title>Price</p-data-grid-thead-title>
</p-data-grid-thead-cell>`
    };
    readonly code3: Code = { typescript: `grid.exportCSV({ headers: { name: 'Product', price: 'Price (USD)' } });` };
    readonly code4: Code = {
        typescript: `async function uploadSelection(grid: DataGridRoot, upload: (rows: readonly unknown[], fields: readonly string[]) => void): Promise<void> {
    await grid.exportCSV({ scope: 'selection', exportFunction: ({ data, fields }) => upload(data, fields) });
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
