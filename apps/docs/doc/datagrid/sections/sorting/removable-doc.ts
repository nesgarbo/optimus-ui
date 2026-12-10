import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesSortingRemovableSortDemo } from '../../demos/features-sorting-removable-sort-demo';

@Component({
    selector: 'dg-sorting-removable-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesSortingRemovableSortDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="removable-turning-the-sort-off">Turning the sort off</h3>
            <p>By default a sorted column only flips between ascending and descending. Where the source order means something, let a third click remove the sort. In the demo, click Category: ascending, descending, off. Name never turns off.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-removable-sort-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="removable-per-grid-and-per-column">Per grid and per column</h3>
            <p>Set <i>[removableSort]="true"</i> on the root to apply the cycle to every sort button.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>removable</i> on a <i>p-data-grid-sort</i> overrides the root for that column.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>In a multi sort, removing one column keeps the others. See <a [routerLink]="'/datagrid/sorting'" fragment="multiple" class="doc-link">Multiple columns</a>.</p>
            <h3 id="removable-removing-the-sort-from-elsewhere">Removing the sort from elsewhere</h3>
            <p>
                Set the model to an empty array, see <a [routerLink]="'/datagrid/sorting'" fragment="controlled" class="doc-link">Controlled sort</a>, or use the Clear sort item of the
                <a [routerLink]="'/datagrid/toolbar'" fragment="column-menu" class="doc-link">Column menu</a>. Screen readers hear "Sorting removed from Price".
            </p>
        </app-docsectiontext>
    `
})
export class DgSortingRemovableDoc {
    readonly code1: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Orders" [removableSort]="true"> </p-data-grid-root>` };
    readonly code2: Code = {
        html: `<p-data-grid-sort [removable]="false">
    <p-data-grid-thead-title>Name</p-data-grid-thead-title>
</p-data-grid-sort>`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts, DataGridSortIconsUI } from '@openng/optimus-ui/datagrid';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-removable-sort-demo',
    imports: [DataGridParts, DataGridSortIconsUI],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products with a name column that stays sorted">
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [flex]="column.flex" [minWidth]="column.minWidth">
                                    <p-data-grid-sort [removable]="column.removable">
                                        <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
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
export class RemovableSortDemo {
    readonly rows = createProducts(5000);
    readonly columns = [
        { field: 'name', title: 'Name', flex: 2, minWidth: 220, dataType: undefined, removable: false },
        { field: 'category', title: 'Category', flex: 1, minWidth: 150, dataType: undefined, removable: true },
        { field: 'price', title: 'Price', flex: 1, minWidth: 120, dataType: 'number' as const, removable: true }
    ];
}`
    };
}
