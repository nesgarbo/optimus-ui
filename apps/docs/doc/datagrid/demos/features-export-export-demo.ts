import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
    type DataGridExportResult,
    DataGridGroupLabelUI,
    DataGridParts,
    type DataGridRoot,
    type DataGridSelection,
    DataGridSelectionCheckboxUI,
    DataGridSortIconsUI,
    downloadDataGridExport,
    EMPTY_SELECTION,
    exportPlugin,
    groupPlugin
} from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-export-demo',
    imports: [DataGridGroupLabelUI, DataGridSelectionCheckboxUI, DataGridSortIconsUI, DataGridParts, ButtonDirective],
    standalone: true,
    template: `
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
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesExportExportDemo {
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
                .replace(/^\uFEFF/, '')
                .split('\n')
                .slice(0, 6)
                .join('\n')
        );
    }

    async html(grid: DataGridRoot<Product>): Promise<void> {
        const result = await grid.exportHTML({
            title: 'Products',
            fileName: 'products',
            cell: ({ field, value }) => (field === 'price' && (value as number) > 500 ? { class: 'high', note: 'Above 500' } : field === 'name' ? { href: `https://example.com/products/${encodeURIComponent(String(value))}` } : null)
        });

        if (result) downloadDataGridExport(result);
    }
}
