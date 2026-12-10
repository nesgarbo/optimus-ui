import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesExportPresetExportDemo } from '../../demos/features-export-preset-export-demo';
import { DgFeaturesExportExportDemo } from '../../demos/features-export-export-demo';

@Component({
    selector: 'dg-export-overview-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesExportPresetExportDemo, DgFeaturesExportExportDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The file follows what the user sees: the sort, the filters, the groups and the visible columns.</p>
            <h3 id="overview-export-from-the-grid">Export from the grid</h3>
            <p>Press Export CSV or Export Excel above the grid.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-preset-export-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Add <i>exportPlugin()</i> to the root's <i>plugins</i> and put <i>p-data-grid-export-ui</i> in the grid; <i>fileName</i> names the file. <i>p-data-grid-export-ui</i> is one of the UI parts copied into the project; see
                <a [routerLink]="'/datagrid'" fragment="data-grid-ui" class="doc-link">Copy the parts</a>.
            </p>
            <h3 id="overview-custom-export-buttons">Custom export buttons</h3>
            <p>Press Export CSV and open the file, then select two rows and press Export selected rows. Preview the CSV shows the first lines in the page and downloads nothing.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-export-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="overview-the-smallest-export">The smallest export</h3>
            <p>Add <i>exportPlugin()</i> to the root's <i>plugins</i>, then put a <i>p-data-grid-export</i> button in the grid. Its content is the label.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>A press saves <i>products.xlsx</i>.</p>
            <h3 id="overview-from-code">From code</h3>
            <p>The same exports are methods on the root. Take the root with a template reference (<i>#grid="pDataGrid"</i>), or inject it with <i>injectDataGrid()</i> from a custom part.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                <i>exportCSV(options)</i>, <i>exportXLSX(options)</i> and <i>exportHTML(options)</i> resolve with <i>&#123; blob, fileName, rows, format &#125;</i> and save nothing themselves. Save the result with
                <i>downloadDataGridExport(result)</i>, upload it or show a preview. An empty scope resolves with <i>null</i>.
            </p>
            <h3 id="overview-what-the-grid-does-without-being-asked">What the grid does without being asked</h3>
            <ul>
                <li>The export button is a real <i>button</i>. While a file is being written it carries <i>aria-busy</i> and <i>aria-disabled</i>, and a second press is ignored.</li>
                <li>When a file is ready, the live region announces "products.csv is ready, 2,000 rows" with the <i>exportReady</i> label, which follows the locale.</li>
                <li>Large exports do not freeze the page.</li>
                <li>Text that a spreadsheet would run as a formula is neutralized in CSV and XLSX; see <a [routerLink]="'/datagrid/export'" fragment="csv" class="doc-link">CSV</a>.</li>
                <li>Past <i>exportLimit</i> (1,000,000 rows) the grid builds nothing and emits <i>exportRequest</i>, so the application can export from a server or a worker.</li>
            </ul>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="overview-details">Details</h3>
            <ul>
                <li>Without <i>exportPlugin()</i> the button and the root methods do nothing and write a message to the console that names the missing plugin.</li>
                <li>The <i>fileName</i> of a result carries the extension.</li>
                <li>The <i>exportRequest</i> event carries <i>format</i>, <i>scope</i>, <i>rows</i>, <i>limit</i> and the <i>options</i> the export was asked with, so a server can repeat it.</li>
                <li>Export lives in a plugin, so a grid that never exports carries none of its code.</li>
                <li>
                    Which columns are exported, grouped and tree rows, and server data follow <a [routerLink]="'/datagrid/columns'" fragment="overview" class="doc-link">Columns</a>,
                    <a [routerLink]="'/datagrid/grouping'" fragment="overview" class="doc-link">Grouping</a>, <a [routerLink]="'/datagrid/tree'" fragment="overview" class="doc-link">Tree</a> and Server-side.
                </li>
            </ul>
            <h3 id="overview-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/export'" fragment="export-part" class="doc-link">The export button</a></li>
                <li><a [routerLink]="'/datagrid/export'" fragment="options" class="doc-link">Scope and columns</a></li>
                <li><a [routerLink]="'/datagrid/export'" fragment="csv" class="doc-link">CSV</a></li>
                <li><a [routerLink]="'/datagrid/export'" fragment="excel" class="doc-link">Excel export</a></li>
                <li><a [routerLink]="'/datagrid/export'" fragment="import" class="doc-link">Excel import</a></li>
                <li><a [routerLink]="'/datagrid/export'" fragment="html-pdf" class="doc-link">HTML and PDF</a></li>
                <li><a [routerLink]="'/datagrid/export'" fragment="print" class="doc-link">Print</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExportOverviewDoc {
    readonly code1: Code = {
        typescript: `import { DataGridParts, exportPlugin } from '@primeui/angular-datagrid';

@Component({
    imports: [DataGridParts],
    template: \`
        <p-data-grid-root [data]="products" dataKey="id" [plugins]="plugins" ariaLabel="Products">
            <p-data-grid-toolbar ariaLabel="Export">
                <p-data-grid-export format="xlsx" fileName="products">Export to Excel</p-data-grid-export>
            </p-data-grid-toolbar>
            ...
        </p-data-grid-root>
    \`
})
export class Products {
    readonly plugins = [exportPlugin()];
    readonly products: { id: number; name: string; price: number }[] = [];
}`
    };
    readonly code2: Code = {
        typescript: `const result = await grid.exportCSV({ fileName: 'products' });

if (result) downloadDataGridExport(result);`
    };
    readonly code3: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" [exportLimit]="500000" (exportRequest)="toServer($event)"> ... </p-data-grid-root>` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridExportUI, DataGridParts, exportPlugin } from '@openng/optimus-ui/datagrid';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-preset-export-demo',
    imports: [DataGridParts, DataGridExportUI],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Products to export">
            <p-data-grid-toolbar ariaLabel="Export">
                <p-data-grid-export-ui fileName="products" />
            </p-data-grid-toolbar>
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="160">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="120">
                                <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [format]="money" [width]="120">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="quantity" dataType="number" [width]="110">
                                <p-data-grid-thead-title>Quantity</p-data-grid-thead-title>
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
export class PresetExportDemo {
    readonly plugins = [exportPlugin()];
    readonly rows = createProducts(50);
    readonly money = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } as const;
}`
    };
    readonly demo1: Code = {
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
