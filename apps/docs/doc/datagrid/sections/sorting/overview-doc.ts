import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesSortingSingleSortDemo } from '../../demos/features-sorting-single-sort-demo';
import { DgGettingStartedOneTagOneTagDemo } from '../../demos/getting-started-one-tag-one-tag-demo';

@Component({
    selector: 'dg-sorting-overview-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesSortingSingleSortDemo, DgGettingStartedOneTagOneTagDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Click a header to sort by that column: once for ascending, again for descending. The data is not reordered, so clearing the sort brings back the original order.</p>
            <h3 id="overview-from-parts">From parts</h3>
            <p>Put a <i>p-data-grid-sort</i> in the header cell of each column that should sort.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-single-sort-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The sort button draws nothing of its own. Put <i>p-data-grid-sort-indicator</i> inside it for the arrow, and <i>p-data-grid-sort-priority</i> for the order of a multi sort, or use <i>p-data-grid-sort-icons-ui</i> from the
                <a [routerLink]="'/datagrid/customization'" fragment="ui-parts" class="doc-link">UI parts</a>. See <a [routerLink]="'/datagrid/sorting'" fragment="indicators" class="doc-link">Custom indicators</a>.
            </p>
            <p>The demo sets <i>sortMode="single"</i>, so a click replaces the previous sort. The default is <i>multiple</i>; see <a [routerLink]="'/datagrid/sorting'" fragment="multiple" class="doc-link">Multiple columns</a>.</p>
            <h3 id="overview-ready-made-grid">Ready-made grid</h3>
            <p>Sorting is on in the ready-made grid.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-one-tag-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>p-data-grid-ui</i> is one of the UI parts copied into the project; see <a [routerLink]="'/datagrid'" fragment="data-grid-ui" class="doc-link">Copy the parts</a>.</p>
            <h3 id="overview-how-values-compare">How values compare</h3>
            <p>
                Numbers sort by value, dates by time and text by the rules of the locale. Empty values go last. Set <i>dataType="string"</i> on a column of numbers that should sort as text, such as postal codes. For any other order, write a
                <a [routerLink]="'/datagrid/sorting'" fragment="comparator" class="doc-link">comparator</a>.
            </p>
            <h3 id="overview-keyboard-and-screen-readers">Keyboard and screen readers</h3>
            <p>Enter or Space on a focused header sorts the column. The header cell carries <i>aria-sort</i>, and each change is announced. See <a [routerLink]="'/datagrid/sorting'" fragment="accessibility" class="doc-link">Accessibility</a>.</p>
            <h3 id="overview-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/sorting'" fragment="multiple" class="doc-link">Multiple columns</a></li>
                <li><a [routerLink]="'/datagrid/sorting'" fragment="removable" class="doc-link">Removable sort</a></li>
                <li><a [routerLink]="'/datagrid/sorting'" fragment="indicators" class="doc-link">Custom indicators</a></li>
                <li><a [routerLink]="'/datagrid/sorting'" fragment="comparator" class="doc-link">Custom comparator</a></li>
                <li><a [routerLink]="'/datagrid/sorting'" fragment="controlled" class="doc-link">Controlled sort</a></li>
                <li><a [routerLink]="'/datagrid/sorting'" fragment="null-order" class="doc-link">Null order and locale</a></li>
                <li><a [routerLink]="'/datagrid/sorting'" fragment="large-data" class="doc-link">Large data</a></li>
                <li><a [routerLink]="'/datagrid/sorting'" fragment="with-features" class="doc-link">Sorting with other features</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgSortingOverviewDoc {
    readonly code1: Code = {
        html: `<p-data-grid-thead-cell field="price" dataType="number">
    <p-data-grid-sort>
        <p-data-grid-thead-title>Price</p-data-grid-thead-title>
        <p-data-grid-sort-indicator match="asc">up</p-data-grid-sort-indicator>
        <p-data-grid-sort-indicator match="desc">down</p-data-grid-sort-indicator>
    </p-data-grid-sort>
</p-data-grid-thead-cell>`
    };
    readonly code2: Code = { html: `<p-data-grid-ui [data]="rows" dataKey="id" [columns]="columns" ariaLabel="Products" />` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts, DataGridSortIconsUI } from '@openng/optimus-ui/datagrid';
import { Badge } from '@openng/optimus-ui/badge';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-single-sort-demo',
    imports: [DataGridParts, Badge, DataGridSortIconsUI],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products, sorted by one column" sortMode="single" [rowHeight]="44" [rowHover]="true">
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [flex]="column.flex" [minWidth]="column.minWidth">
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
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category">{{ row.category }}</p-data-grid-cell>
                            <p-data-grid-cell field="price" />
                            <p-data-grid-cell field="quantity"><p-badge [value]="row.quantity" [severity]="row.quantity < 25 ? 'contrast' : 'secondary'" /></p-data-grid-cell>
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    styles: \`
        p-avatar {
            line-height: normal;
            vertical-align: middle;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SingleSortDemo {
    readonly rows: Product[] = createProducts(5000);
    readonly columns = [
        { field: 'name', title: 'Name', flex: 2, minWidth: 160, dataType: undefined },
        { field: 'category', title: 'Category', flex: 1, minWidth: 120, dataType: undefined },
        { field: 'price', title: 'Price', flex: 1, minWidth: 100, dataType: 'number' as const },
        { field: 'quantity', title: 'Quantity', flex: 1, minWidth: 120, dataType: 'number' as const }
    ];
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridUI, type DataGridUIColumn } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-one-tag-demo',
    imports: [DataGridUI],
    standalone: true,
    template: \`<p-data-grid-ui [data]="rows" dataKey="id" [columns]="columns" ariaLabel="Products in one tag" />\`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class OneTagDemo {
    readonly rows: Product[] = createProducts(10_000);
    readonly columns: DataGridUIColumn<Product>[] = [
        'name',
        'category',
        { field: 'price', dataType: 'number', align: 'end', format: { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } },
        { field: 'quantity', dataType: 'number', align: 'end' }
    ];
}`
    };
}
