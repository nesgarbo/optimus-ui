import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesRowReorderRowReorderDemo } from '../../demos/features-row-reorder-row-reorder-demo';

@Component({
    selector: 'dg-row-reorder-overview-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesRowReorderRowReorderDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The grid shows the drag and reports the new order, and the application keeps the data.</p>
            <h3 id="overview-usage">Usage</h3>
            <p>Drag a grip to a new place, or press a row's Up or Down button. Sort by name to see the grips switch off.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-row-reorder-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="overview-set-it-up">Set it up</h3>
            <p>Set <i>reorderableRows</i> on the root, put a <i>p-data-grid-row-reorder</i> handle in a cell, and set <i>data</i> from the <i>rowReorder</i> event.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The event carries <i>dragIndex</i>, <i>dropIndex</i>, <i>key</i> and <i>value</i>, the data with the row moved. The grid does not change <i>data</i> itself, so save the order to the server in the handler too.</p>
            <h3 id="overview-move-buttons">Move buttons</h3>
            <p><i>p-data-grid-row-move-ui</i> from the presets draws a move up and a move down button. Put it in the handle's cell or in one of its own. A click moves the row one place and emits <i>rowReorder</i> like a drag.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Import <i>DataGridRowMoveUI</i> from <i>&#64;ui/datagrid</i>. For custom buttons, inject <i>DATA_GRID_CONTEXT</i> and <i>DATA_GRID_ROW_CONTEXT</i> and call <i>moveRow(index, direction, event)</i>.</p>
            <h3 id="overview-when-the-handle-is-off">When the handle is off</h3>
            <p>A sort, a filter, grouping or pagination switches the handle off, and it says why. <a [routerLink]="'/datagrid/row-reorder'" fragment="options" class="doc-link">Row reorder options</a> lists every reason.</p>
            <h3 id="overview-reorder-tree-move-and-drag-between-grids">Reorder, tree move and drag between grids</h3>
            <p>
                In a flat grid the event is <i>rowReorder</i>. In a <a [routerLink]="'/datagrid/tree'" fragment="overview" class="doc-link">tree</a> the same handle moves a node and the event is <i>rowMove</i>. To drag rows into another grid, see
                <a [routerLink]="'/datagrid/row-reorder'" fragment="between-grids" class="doc-link">Between grids</a>.
            </p>
            <h3 id="overview-keyboard-and-screen-readers">Keyboard and screen readers</h3>
            <p>Ctrl or Cmd with Shift and an arrow key on a focused handle moves the row, and Escape cancels a drag. See <a [routerLink]="'/datagrid/row-reorder'" fragment="keyboard" class="doc-link">Keyboard and buttons</a>.</p>
            <h3 id="overview-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/row-reorder'" fragment="keyboard" class="doc-link">Keyboard and buttons</a></li>
                <li><a [routerLink]="'/datagrid/row-reorder'" fragment="options" class="doc-link">Options</a></li>
                <li><a [routerLink]="'/datagrid/row-reorder'" fragment="trees" class="doc-link">Trees</a></li>
                <li><a [routerLink]="'/datagrid/row-reorder'" fragment="between-grids" class="doc-link">Between grids</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgRowReorderOverviewDoc {
    readonly code1: Code = {
        html: `<p-data-grid-root #grid="pDataGrid" [data]="rows()" dataKey="id" reorderableRows (rowReorder)="rows.set($event.value)">
    <p-data-grid-table-container>
        <p-data-grid-table>
            <p-data-grid-thead>...</p-data-grid-thead>
            <p-data-grid-tbody>
                <p-data-grid-row *pDataGridRowDef="let row of rows()">
                    <p-data-grid-cell field="grip"><p-data-grid-row-reorder /></p-data-grid-cell>
                    @for (field of grid.renderedColumns(); track $index) { <p-data-grid-cell [field]="field" /> }
                </p-data-grid-row>
            </p-data-grid-tbody>
        </p-data-grid-table>
    </p-data-grid-table-container>
</p-data-grid-root>`
    };
    readonly code2: Code = {
        html: `<p-data-grid-cell field="grip">
    <p-data-grid-row-reorder />
    <p-data-grid-row-move-ui />
</p-data-grid-cell>`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridParts, DataGridRowMoveUI, type DataGridRowReorderEvent, DataGridSortIconsUI } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-row-reorder-demo',
    imports: [DataGridSortIconsUI, DataGridRowMoveUI, DataGridParts],
    standalone: true,
    template: \`
        <p class="status mb-3 text-sm text-muted-color" role="status">{{ last() }}</p>
        <p-data-grid-root [data]="rows()" dataKey="id" ariaLabel="Products with reorderable rows" [reorderableRows]="true" (rowReorder)="onReorder($event)">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="grip" [width]="56">
                                <p-data-grid-thead-title><span class="sr-only">Reorder</span></p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="move" [width]="100">
                                <p-data-grid-thead-title><span class="sr-only">Move one place</span></p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="code" [width]="110"><p-data-grid-thead-title>Code</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="130">
                                <p-data-grid-sort><p-data-grid-thead-title>Name</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [format]="money" [flex]="1" [minWidth]="90"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows()">
                            <p-data-grid-cell field="grip"><p-data-grid-row-reorder /></p-data-grid-cell>
                            <p-data-grid-cell field="move"><p-data-grid-row-move-ui /></p-data-grid-cell>
                            <p-data-grid-cell field="code" />
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class RowReorderDemo {
    readonly money = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } as const;
    readonly rows = signal<Product[]>(createProducts(2_000));
    readonly last = signal("Drag a grip or press a row's Up or Down button.");

    onReorder(event: DataGridRowReorderEvent): void {
        this.rows.set(event.value as Product[]);
        this.last.set(\`Row \${event.dragIndex + 1} moved to \${event.dropIndex + 1}.\`);
    }
}`
    };
}
