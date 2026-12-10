import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesGroupingOneLevelGroupingDemo } from '../../demos/features-grouping-one-level-grouping-demo';

@Component({
    selector: 'dg-grouping-overview-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesGroupingOneLevelGroupingDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Use grouping to see how rows are spread by category, region or status.</p>
            <h3 id="overview-turn-grouping-on">Turn grouping on</h3>
            <p>Add <i>groupPlugin()</i> to <i>plugins</i> and name the fields in <i>groupRowsBy</i>. Groups start closed; open a category in the demo.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-one-level-grouping-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Without a <i>pDataGridGroupRowDef</i> template, each group row shows a toggle, the value and the number of rows. For custom group rows, see
                <a [routerLink]="'/datagrid/grouping'" fragment="custom-rows" class="doc-link">Custom group rows</a>. Sorting works inside every group, and a filter removes the groups it empties.
            </p>
            <h3 id="overview-row-grouping-tree-or-pivot">Row grouping, tree or pivot</h3>
            <ul>
                <li>Use <strong>row grouping</strong> when the rows are flat and a column's values should become the folders.</li>
                <li>Use a <a [routerLink]="'/datagrid/tree'" fragment="overview" class="doc-link">tree</a> when each row names its parent and folders have values of their own.</li>
                <li>Use a pivot to compare totals: the values of one field become columns and no single rows show.</li>
            </ul>
            <p>A grid holds one of the three. Giving it a pair throws, except that pivot mode pauses grouping and restores it afterwards.</p>
            <h3 id="overview-what-users-get-by-default">What users get by default</h3>
            <p>
                While rows are grouped the root becomes a <i>treegrid</i>, and each group row reports its level and whether it is open. Enter opens and closes a group; see
                <a [routerLink]="'/datagrid/grouping'" fragment="expand" class="doc-link">Expanding and collapsing</a>.
            </p>
            <h3 id="overview-how-values-are-grouped">How values are grouped</h3>
            <p>
                Rows share a group when their values print the same, so <i>1</i> and <i>'1'</i> land together, and objects group by their JSON text. <i>null</i>, <i>undefined</i>, <i>''</i>, <i>NaN</i> and invalid dates share one blank group, and
                <i>Infinity</i> and <i>-Infinity</i> each get a group.
            </p>
            <h3 id="overview-group-parts-in-the-body">Group parts in the body</h3>
            <p>
                Declare <i>pDataGridGroupRowDef</i>, <i>pDataGridGroupFooterDef</i> and the other body templates directly in the body. To share a label, put the component inside the part:
                <i>&lt;p-data-grid-group-row&gt;&lt;my-label /&gt;&lt;/p-data-grid-group-row&gt;</i>.
            </p>
            <h3 id="overview-the-grouping-pages">The grouping pages</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/grouping'" fragment="nested" class="doc-link">Nested groups</a></li>
                <li><a [routerLink]="'/datagrid/grouping'" fragment="expand" class="doc-link">Expanding and collapsing</a></li>
                <li><a [routerLink]="'/datagrid/grouping'" fragment="aggregates" class="doc-link">Aggregates and totals</a></li>
                <li><a [routerLink]="'/datagrid/grouping'" fragment="custom-rows" class="doc-link">Custom group rows</a></li>
                <li><a [routerLink]="'/datagrid/grouping'" fragment="group-panel" class="doc-link">Group panel</a></li>
                <li><a [routerLink]="'/datagrid/grouping'" fragment="sticky" class="doc-link">Sticky group rows</a></li>
                <li><a [routerLink]="'/datagrid/grouping'" fragment="group-field" class="doc-link">groupRowsBy without group rows</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgGroupingOverviewDoc {
    readonly code1: Code = {
        typescript: `readonly plugins = [groupPlugin()];
readonly expanded = signal<readonly string[]>([]);`
    };
    readonly code2: Code = {
        html: `<p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Products" [groupRowsBy]="['category']" [(expandedGroups)]="expanded">
    <p-data-grid-table-container>
        <p-data-grid-table>
            <p-data-grid-thead>...</p-data-grid-thead>
            <p-data-grid-tbody>
                <p-data-grid-row *pDataGridRowDef>...</p-data-grid-row>
            </p-data-grid-tbody>
        </p-data-grid-table>
    </p-data-grid-table-container>
</p-data-grid-root>`
    };
    readonly demo0: Code = {
        typescript: `import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridParts, DataGridRowToggleIconsUI, groupKey, groupPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-one-level-grouping-demo',
    imports: [DataGridRowToggleIconsUI, DataGridParts, DecimalPipe, ButtonDirective],
    standalone: true,
    template: \`
        <div class="controls mb-3 flex flex-wrap items-center gap-2">
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="grid.expandAllRows()"><i class="pi pi-chevron-down" aria-hidden="true"></i>Expand all</button>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="grid.collapseAllRows()"><i class="pi pi-chevron-right p-data-grid-icon-flip" aria-hidden="true"></i>Collapse all</button>
            <span class="ms-auto">{{ expanded().length }} of 4 groups open</span>
        </div>
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Products grouped by category" [groupRowsBy]="['category']" [(expandedGroups)]="expanded">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="140"><p-data-grid-thead-title>Category</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [width]="110" aggregate="sum" [format]="money"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <ng-template pDataGridGroupRowDef field="category" let-group="group" let-count="count">
                            <p-data-grid-group-row>
                                <p-data-grid-row-toggle><p-data-grid-row-toggle-icons-ui /></p-data-grid-row-toggle>
                                <span class="font-semibold">{{ group.value }}</span> ({{ count | number }})
                            </p-data-grid-group-row>
                        </ng-template>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class OneLevelGroupingDemo {
    readonly plugins = [groupPlugin()];
    readonly rows: Product[] = createProducts(10_000);
    readonly expanded = signal<readonly string[]>([groupKey(['Accessories'])]);
    readonly money = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } as const;
}`
    };
}
