import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesSortingMultiSortDemo } from '../../demos/features-sorting-multi-sort-demo';

@Component({
    selector: 'dg-sorting-multiple-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesSortingMultiSortDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="multiple-sorting-by-several-columns">Sorting by several columns</h3>
            <p>A multi sort orders rows by one column, then by a second column where the first ties. Click Category, then hold Shift and click Price. The small number next to a column is its priority.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-multi-sort-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="multiple-how-the-clicks-combine">How the clicks combine</h3>
            <p>
                <i>sortMode</i> is <i>multiple</i> by default. A plain click sorts by that column alone. A click with Shift, Ctrl or Cmd adds a column to the sort, or cycles it in place if it is already there. With
                <a [routerLink]="'/datagrid/sorting'" fragment="removable" class="doc-link"><i>removableSort</i></a> the third modified click takes it out. With <i>sortMode="single"</i> every click replaces the sort.
            </p>
            <p>From the keyboard, press Shift, Ctrl or Cmd with Enter on the header cell.</p>
            <h3 id="multiple-showing-the-priority">Showing the priority</h3>
            <p>
                <i>p-data-grid-sort-priority</i> shows the column's position as a badge. It stays hidden while the column is unsorted or the only sorted one. A template reads <i>priority()</i> and <i>order()</i> through
                <i>#position="pDataGridSortPriority"</i> to replace the number.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>To draw the whole button by hand, put a <i>pDataGridSortDef</i> template in <i>p-data-grid-sort</i>. It receives:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Value</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>order</i></td>
                            <td>1 ascending, -1 descending, 0 not sorted</td>
                        </tr>
                        <tr>
                            <td><i>priority</i></td>
                            <td>Position in a multi sort, starting at 1, or <i>null</i> while not sorted or the only sorted one</td>
                        </tr>
                        <tr>
                            <td><i>toggle</i></td>
                            <td>A function that sorts the column as a click does; pass the event to honor the modifier keys</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="multiple-setting-a-multi-sort-from-code">Setting a multi sort from code</h3>
            <p>
                Bind <i>[(sort)]</i> to start with several columns or to read them back. Call <i>toggleSort(field, event)</i> or <i>sortColumn(field, order)</i> on the root. See
                <a [routerLink]="'/datagrid/sorting'" fragment="controlled" class="doc-link">Controlled sort</a>.
            </p>
            <h3 id="multiple-details">Details</h3>
            <ul>
                <li>A modified click on a new column adds it last, ascending. On a column already sorted it keeps its place.</li>
                <li>Removing a column moves the later ones up one priority.</li>
                <li>A screen reader hears the priority as <i>aria-description</i> "Sort priority 2". See <a [routerLink]="'/datagrid/sorting'" fragment="accessibility" class="doc-link">Accessibility</a>.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgSortingMultipleDoc {
    readonly code1: Code = {
        html: `<p-data-grid-sort>
    <p-data-grid-thead-title>Price</p-data-grid-thead-title>
    <p-data-grid-sort-indicator match="asc">up</p-data-grid-sort-indicator>
    <p-data-grid-sort-indicator match="desc">down</p-data-grid-sort-indicator>
    <p-data-grid-sort-priority />
</p-data-grid-sort>`
    };
    readonly code2: Code = {
        html: `<p-data-grid-sort>
    <ng-template pDataGridSortDef let-order="order" let-priority="priority">
        Price {{ order === 1 ? 'asc' : order === -1 ? 'desc' : '' }} @if (priority) {
        <sup>{{ priority }}</sup>
        }
    </ng-template>
</p-data-grid-sort>`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts, DataGridSortIconsUI } from '@openng/optimus-ui/datagrid';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-multi-sort-demo',
    imports: [DataGridParts, DataGridSortIconsUI],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products, sorted by several columns">
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [flex]="column.flex" [minWidth]="column.minWidth">
                                    <p-data-grid-sort>
                                        <ng-template pDataGridSortDef let-priority="priority">
                                            <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                            <p-data-grid-sort-icons-ui />
                                            @if (priority) {
                                                <sup>{{ priority }}</sup>
                                            }
                                        </ng-template>
                                    </p-data-grid-sort>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class MultiSortDemo {
    readonly rows = createProducts(5000);
    readonly columns = [
        { field: 'category', title: 'Category', flex: 2, minWidth: 150, dataType: undefined },
        { field: 'brand', title: 'Brand', flex: 1, minWidth: 110, dataType: undefined },
        { field: 'price', title: 'Price', flex: 1, minWidth: 100, dataType: 'number' as const }
    ];
}`
    };
}
