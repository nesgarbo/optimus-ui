import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesExportExportDemo } from '../../demos/features-export-export-demo';

@Component({
    selector: 'dg-export-csv-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesExportExportDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                CSV is for data that another program reads or that someone opens in a spreadsheet. Use <i>exportCSV(options)</i> on the root or <i>&lt;p-data-grid-export format="csv"&gt;</i>; rows and columns follow
                <a [routerLink]="'/datagrid/export'" fragment="options" class="doc-link">Scope and columns</a>.
            </p>
            <p>Press Export CSV and open the file, then Export with field names and compare the header rows.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-export-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="csv-what-the-file-looks-like">What the file looks like</h3>
            <p>A grid of two columns and two rows writes this, with <i> </i> between lines:</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <ul>
                <li><strong>Every cell is quoted</strong>, and a quote inside a cell is doubled.</li>
                <li><strong>A UTF-8 byte order mark starts the file</strong>, so Excel reads accented and non-Latin text. Pass <i>bom: false</i> to leave it out.</li>
                <li><strong>The separator is a comma.</strong> <i>separator: ';'</i> writes semicolons, which Excel expects where the comma is the decimal mark.</li>
                <li><strong>Values are raw by default.</strong> <i>formatted: true</i> writes the text the grid shows; see <a [routerLink]="'/datagrid/export'" fragment="options" class="doc-link">Scope and columns</a>.</li>
            </ul>
            <h3 id="csv-formula-guard">Formula guard</h3>
            <p>
                A cell that a spreadsheet would read as a formula can run code when someone opens the file (CSV injection). When a cell starts with <i>=</i>, <i>+</i>, <i>-</i> or <i>&#64;</i>, the grid puts a single quote in front of it, as
                <i>'=SUM(A1:A9)</i> above. The cell then opens as text.
            </p>
            <p>
                A signed plain number such as <i>-5</i> or <i>+3.5</i> is not a formula and is left as it is. Pass <i>formulaGuard: false</i> to write the text as it is, or a function <i>(text, field) =&gt; string</i> to write each cell in a custom
                way. Turn the guard off only for a file no spreadsheet opens.
            </p>
            <h3 id="csv-reading-a-csv-back">Reading a CSV back</h3>
            <p><i>parseCsv(text, separatorOrOptions?)</i> reads CSV as the writer makes it and returns an array of rows of text.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Pass <i>&#123; separator, unguard: true &#125;</i> to take off the quote the formula guard added, so <i>'=1</i> comes back as <i>=1</i>. For a spreadsheet file, see
                <a [routerLink]="'/datagrid/export'" fragment="import" class="doc-link">Excel import</a>.
            </p>
            <h3 id="csv-details">Details</h3>
            <ul>
                <li><i>encoding: 'utf-16le'</i> saves UTF-16 for a tool that does not read UTF-8, the default.</li>
                <li>Totals the grid computes are rounded to 15 significant digits, so 0.1 plus 0.2 is written as <i>0.3</i>.</li>
                <li>The clipboard uses the same formula guard.</li>
                <li><i>parseCsv</i> and <i>csvLines</i> come from <i>&#64;primeui/angular-datagrid/io</i>.</li>
                <li>Quoting, guard edge cases and the reader are under <a [routerLink]="'/datagrid/reference'" fragment="export" class="doc-link">CSV details</a>.</li>
            </ul>
            <h3 id="csv-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/export'" fragment="options" class="doc-link">Scope and columns</a></li>
                <li><a [routerLink]="'/datagrid/export'" fragment="import" class="doc-link">Excel import</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExportCsvDoc {
    readonly code1: Code = {
        typescript: `"name","note"
"Bamboo ""Pro"" Watch","'=SUM(A1:A9)"
"Blue Band","-5"`
    };
    readonly code2: Code = {
        typescript: `import { parseCsv } from '@primeui/angular-datagrid/io';

const [header, ...rows] = parseCsv(await result.blob.text());`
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
