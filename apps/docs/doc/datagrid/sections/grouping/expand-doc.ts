import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesGroupingOneLevelGroupingDemo } from '../../demos/features-grouping-one-level-grouping-demo';

@Component({
    selector: 'dg-grouping-expand-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesGroupingOneLevelGroupingDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-one-level-grouping-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="expand-the-open-state">The open state</h3>
            <p><i>[(expandedGroups)]</i> lists the keys of the open groups. Set the model to open groups from outside, and read it to save them.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>groupKey(path)</i> builds a key from the values down to a group, outermost first. Use it to start with a group open.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                <i>expandAllRows()</i> and <i>collapseAllRows()</i> open and close every group, and <i>toggleRow(index)</i> toggles the group row at a view index. <i>groupPlugin(&#123; defaultExpandedDepth &#125;)</i> sets the first state:
                <i>0</i> opens nothing, <i>1</i> the first level and <i>-1</i> every level.
            </p>
            <h3 id="expand-keyboard">Keyboard</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Key</th>
                            <th>On</th>
                            <th>Effect</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Enter</td>
                            <td>A group row</td>
                            <td>Open or close the group</td>
                        </tr>
                        <tr>
                            <td>Space</td>
                            <td>A group row</td>
                            <td>Open or close the group, while rows cannot be selected</td>
                        </tr>
                        <tr>
                            <td>Right arrow</td>
                            <td>First cell, closed</td>
                            <td>Open the group</td>
                        </tr>
                        <tr>
                            <td>Left arrow</td>
                            <td>First cell, open</td>
                            <td>Close the group</td>
                        </tr>
                        <tr>
                            <td>Left arrow</td>
                            <td>First cell, other</td>
                            <td>Go to the parent group row</td>
                        </tr>
                        <tr>
                            <td>Alt with Right or Left</td>
                            <td>Any cell</td>
                            <td>Open or close the row, as the arrows do on the first cell</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>A double click on a group row's label cell toggles it as well. In a right to left grid the two arrows swap.</p>
            <h3 id="expand-reading-and-setting-one-row">Reading and setting one row</h3>
            <p>These root methods take a row's view index and work for groups, tree nodes and detail rows.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Method</th>
                            <th>Description</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>setRowExpanded</i></td>
                            <td><i>setRowExpanded(index, expanded, target?)</i> opens or closes a row; false when nothing changed</td>
                        </tr>
                        <tr>
                            <td><i>nodeExpanded</i></td>
                            <td><i>nodeExpanded(index)</i> is whether a group or tree node is open, null without children</td>
                        </tr>
                        <tr>
                            <td><i>detailOpen</i></td>
                            <td><i>detailOpen(key)</i> is whether a row's detail row is open</td>
                        </tr>
                        <tr>
                            <td><i>groupInfo</i></td>
                            <td><i>groupInfo(index)</i> is <i>&#123; key, field, value, level, count, expanded &#125;</i>, or null</td>
                        </tr>
                        <tr>
                            <td><i>groupAggregates</i></td>
                            <td><i>groupAggregates(index)</i> is the aggregates of a group row, by field</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="expand-row-toggle">Row toggle</h3>
            <p>
                <i>p-data-grid-row-toggle</i> is the button the group rows use. Put it in a cell of a data row to open and close that row's tree node or detail panel; <i>target="node"</i> or <i>target="detail"</i> picks one when a row has both.
                <i>pDataGridRowToggleDef</i> replaces the chevron. See <a [routerLink]="'/datagrid/tree'" fragment="overview" class="doc-link">Tree data</a> and
                <a [routerLink]="'/datagrid/row-detail'" fragment="overview" class="doc-link">Row expansion</a>.
            </p>
            <h3 id="expand-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/grouping'" fragment="overview" class="doc-link">Row grouping</a></li>
                <li><a [routerLink]="'/datagrid/grouping'" fragment="nested" class="doc-link">Nested groups</a></li>
                <li><a [routerLink]="'/datagrid/row-detail'" fragment="overview" class="doc-link">Row expansion</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgGroupingExpandDoc {
    readonly code1: Code = {
        html: `<p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" [plugins]="plugins" [groupRowsBy]="['category']" [(expandedGroups)]="expanded">...</p-data-grid-root>
<button type="button" (click)="grid.expandAllRows()">Expand all</button>
<button type="button" (click)="grid.collapseAllRows()">Collapse all</button>`
    };
    readonly code2: Code = {
        typescript: `import { groupKey } from '@primeui/angular-datagrid';

const expanded: readonly string[] = [groupKey(['Electronics'])];`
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
