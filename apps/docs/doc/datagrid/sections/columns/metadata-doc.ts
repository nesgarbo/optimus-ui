import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesColumnsMetadataColumnsDemo } from '../../demos/features-columns-metadata-columns-demo';

@Component({
    selector: 'dg-columns-metadata-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesColumnsMetadataColumnsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>A column is a header cell, so this is an <i>&#64;for</i> over an array of column objects.</p>
            <h3 id="metadata-usage">Usage</h3>
            <p>Pick another layout in the demo. Name stays frozen and Price keeps its sort, because a column that stays in the list keeps its header cell.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-metadata-columns-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Defaults that every column shares are whatever the loop writes when an object leaves a property out, as <i>width ?? 160</i> does here. For thousands of columns, see
                <a [routerLink]="'/datagrid/columns'" fragment="columns-as-data" class="doc-link">Columns as Data</a>.
            </p>
            <h3 id="metadata-the-body-row-follows-the-columns">The body row follows the columns</h3>
            <p>Loop over <i>grid.renderedColumns()</i> in the body row. It holds the fields of the columns drawn now, in order, so a hidden or moved column needs no change. A cell with no content shows its text.</p>
            <p>A cell that needs more than text gets a template. Switch on the field and write a body cell only for the columns that need one:</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="metadata-changing-the-list">Changing the list</h3>
            <p>A new array adds, removes and reorders columns. Keep <i>track column.field</i> so a column that stays in the list keeps its header cell, its sort and its filter, even when it moves.</p>
            <p>When the list comes from a server, start with an empty array and set the signal when the response arrives.</p>
            <h3 id="metadata-per-column-behavior">Per-column behavior</h3>
            <p>
                Anything a header cell takes can come from the object: <i>[align]</i>, <i>[hidden]</i>, <i>[comparator]</i>, <i>[valueFormatter]</i> and the rest listed in
                <a [routerLink]="'/datagrid/columns'" fragment="header" class="doc-link">Header Options</a>. A function is not JSON, so let the server send a name and map it to the function in code:
            </p>
        </app-docsectiontext>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code5" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Use <i>format</i> instead when <i>Intl</i> options are enough, since they are plain data.</p>
            <h3 id="metadata-thousands-of-columns">Thousands of columns</h3>
            <p>A header cell per column is fine for a few thousand. Loop over the definitions in the header row and pass each one to its header cell: <i>header</i> is the title, and the rest are inputs of the cell.</p>
        </app-docsectiontext>
        <app-code [code]="code6" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code7" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="metadata-typed-fields">Typed fields</h3>
            <p>
                The row type comes from <i>data</i>. A <i>field</i> the rows do not have is reported when the grid mounts, with the closest real field, so <i>'nmae'</i> points to <i>'name'</i>. A column with a <i>valueGetter</i> may name any field,
                because the getter decides the value.
            </p>
            <p>
                A <i>valueFormatter</i> receives <i>null</i> for an empty cell, so type it by hand when the value is needed, as in <i>valueFormatter: (value: number | null) =&gt; ...</i>. For a row type <i>Order</i>,
                <i>DataGridFieldPath&lt;Order&gt;</i> is the union of its fields and dotted paths, and the sort, filter and selection types take it as an optional type parameter. See
                <a [routerLink]="'/datagrid'" fragment="typed-rows" class="doc-link">Strict typing</a>.
            </p>
            <h3 id="metadata-details">Details</h3>
            <ul>
                <li><i>DataGridFilterGroup</i>, <i>DataGridFilterCondition</i>, <i>DataGridGlobalFilter</i>, <i>DataGridCellRange</i> and <i>DataGridSelection</i> take the same type parameter. Without it they accept any field.</li>
                <li>A column with a <i>valueGetter</i> names a field the row does not have, so add it to the union by hand: <i>DataGridFieldPath&lt;Order&gt; | 'lineCount'</i>.</li>
            </ul>
            <h3 id="metadata-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/columns'" fragment="columns-as-data" class="doc-link">Columns as Data</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="header" class="doc-link">Header Options</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="saving-layout" class="doc-link">Column Layout</a></li>
                <li>Market Watch</li>
                <li>Log Viewer</li>
                <li><a [routerLink]="'/datagrid/virtualization'" fragment="many-columns" class="doc-link">Scrolling Thousands of Columns</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgColumnsMetadataDoc {
    readonly code1: Code = {
        typescript: `interface ColumnMeta {
    field: string;
    title: string;
    type?: 'number' | 'date';
    width?: number;
    frozen?: boolean;
    format?: Intl.NumberFormatOptions;
}

export class ProductsPage {
    readonly columns = signal<ColumnMeta[]>([]);
}`
    };
    readonly code2: Code = {
        html: `<p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" ariaLabel="Products">
    <p-data-grid-table-container [style.height.px]="480">
        <p-data-grid-table>
            <p-data-grid-thead>
                <p-data-grid-thead-row>
                    @for (column of columns(); track column.field) {
                    <p-data-grid-thead-cell [field]="column.field" [dataType]="column.type" [width]="column.width ?? 160" [frozen]="column.frozen ?? false" [format]="column.format">
                        <p-data-grid-sort><p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title></p-data-grid-sort>
                    </p-data-grid-thead-cell>
                    }
                </p-data-grid-thead-row>
            </p-data-grid-thead>
            <p-data-grid-tbody>
                <p-data-grid-row *pDataGridRowDef="let row of rows">
                    @for (field of grid.renderedColumns(); track $index) {
                    <p-data-grid-cell [field]="field" />
                    }
                </p-data-grid-row>
            </p-data-grid-tbody>
        </p-data-grid-table>
    </p-data-grid-table-container>
</p-data-grid-root>`
    };
    readonly code3: Code = {
        html: `@for (field of grid.renderedColumns(); track $index) { @switch (field) { @case ('status') {
<p-data-grid-cell [field]="field"><span class="badge">{{ row.status }}</span></p-data-grid-cell>
} @default {
<p-data-grid-cell [field]="field" />
} } }`
    };
    readonly code4: Code = {
        typescript: `const FORMATTERS: Record<string, (value: unknown) => string> = {
    money: (value) => (value == null ? '' : \`$\${(value as number).toFixed(2)}\`)
};`
    };
    readonly code5: Code = { html: `<p-data-grid-thead-cell [field]="column.field" [valueFormatter]="column.formatter ? formatters[column.formatter] : undefined" />` };
    readonly code6: Code = {
        typescript: `import type { DataGridColumnDef } from '@primeui/angular-datagrid';

export class WidePage {
    readonly columns: DataGridColumnDef<Reading>[] = Array.from({ length: 5000 }, (_, i) => ({ field: \`c\${i}\`, header: \`Channel \${i + 1}\`, dataType: 'number', width: 110 }));
}`
    };
    readonly code7: Code = {
        html: `<p-data-grid-root #grid="pDataGrid" [data]="readings" dataKey="id" ariaLabel="Readings">
    <p-data-grid-table-container>
        <p-data-grid-table>
            <p-data-grid-thead>
                <p-data-grid-thead-row>
                    @for (column of columns; track column.field) {
                    <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [width]="column.width">
                        <p-data-grid-thead-title>{{ column.header }}</p-data-grid-thead-title>
                    </p-data-grid-thead-cell>
                    }
                </p-data-grid-thead-row>
            </p-data-grid-thead>
            <p-data-grid-tbody>
                <p-data-grid-row *pDataGridRowDef="let row of readings">
                    @for (field of grid.renderedColumns(); track $index) {
                    <p-data-grid-cell [field]="field" />
                    }
                </p-data-grid-row>
            </p-data-grid-tbody>
        </p-data-grid-table>
    </p-data-grid-table-container>
</p-data-grid-root>`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts, DataGridSortIconsUI } from '@openng/optimus-ui/datagrid';
import { Select } from '@openng/optimus-ui/select';
import { Tag } from '@openng/optimus-ui/tag';
import { createProducts, STOCK_SEVERITY, type Product } from '../data/products';

interface ColumnMeta {
    field: string;
    title: string;
    type?: 'number' | 'date';
    width?: number;
    frozen?: 'start' | 'end';
    format?: Intl.NumberFormatOptions;
}

const MONEY: Intl.NumberFormatOptions = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' };

const LAYOUTS: Record<string, ColumnMeta[]> = {
    catalog: [
        { field: 'name', title: 'Name', width: 220, frozen: 'start' },
        { field: 'category', title: 'Category' },
        { field: 'price', title: 'Price', type: 'number', format: MONEY },
        { field: 'rating', title: 'Rating', type: 'number' }
    ],
    warehouse: [
        { field: 'name', title: 'Name', width: 220, frozen: 'start' },
        { field: 'price', title: 'Price', type: 'number', format: MONEY },
        { field: 'warehouse', title: 'Warehouse' },
        { field: 'quantity', title: 'Quantity', type: 'number' },
        { field: 'status', title: 'Status', width: 140 }
    ]
};

@Component({
    selector: 'data-grid-metadata-columns-demo',
    imports: [DataGridParts, DataGridSortIconsUI, FormsModule, Select, Tag],
    standalone: true,
    template: \`
        <label class="flex items-center gap-3 mb-3">
            Column layout
            <p-select ariaLabel="Column layout" [options]="options" optionLabel="label" optionValue="value" [ngModel]="layout()" (ngModelChange)="layout.set($event)" />
        </label>
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" ariaLabel="Products with columns built from metadata">
            <p-data-grid-table-container [style.height.px]="340">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns(); track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.type" [width]="column.width ?? 160" [frozen]="column.frozen ?? false" [format]="column.format">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                    </p-data-grid-sort>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            @for (field of grid.renderedColumns(); track $index) {
                                @if (field === 'status') {
                                    <p-data-grid-cell [field]="field"><p-tag [value]="row.status" [severity]="severity[row.status]" /></p-data-grid-cell>
                                } @else {
                                    <p-data-grid-cell [field]="field" />
                                }
                            }
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class MetadataColumnsDemo {
    readonly rows: Product[] = createProducts(5_000);
    readonly severity = STOCK_SEVERITY;
    readonly options = [
        { label: 'Catalog', value: 'catalog' },
        { label: 'Warehouse', value: 'warehouse' }
    ];
    readonly layout = signal('catalog');
    readonly columns = computed(() => LAYOUTS[this.layout()]);
}`
    };
}
