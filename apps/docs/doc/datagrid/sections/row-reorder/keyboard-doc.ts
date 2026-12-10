import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesRowReorderRowReorderDemo } from '../../demos/features-row-reorder-row-reorder-demo';

@Component({
    selector: 'dg-row-reorder-keyboard-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesRowReorderRowReorderDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Move a row without dragging, with keys on the handle or with custom buttons. Both emits the same <i>rowReorder</i> as a drop.</p>
            <p>In the demo, press a row's Up or Down button, or use the keys on a grip.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-row-reorder-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="keyboard-with-the-keyboard">With the keyboard</h3>
            <p>
                Move to the cell with the handle, press Enter to focus it, then press Ctrl or Cmd with Shift and the Up or Down arrow. The row moves one place, focus stays on the handle and the move is announced. The handle is disabled while the view
                is sorted, filtered, grouped or paged; see <a [routerLink]="'/datagrid/row-reorder'" fragment="options" class="doc-link">Options</a>.
            </p>
            <h3 id="keyboard-without-dragging">Without dragging</h3>
            <p><i>moveRow(viewIndex, direction, event)</i> on the root moves a row one place up (<i>-1</i>) or down (<i>1</i>) as the keys do, and returns false at the first or last row. The demo gives each row an Up and a Down button.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="keyboard-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/row-reorder'" fragment="options" class="doc-link">Options</a></li>
                <li><a [routerLink]="'/datagrid/row-reorder'" fragment="trees" class="doc-link">Trees</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgRowReorderKeyboardDoc {
    readonly code1: Code = {
        html: `<p-data-grid-root #grid="pDataGrid" [data]="rows()" dataKey="id" reorderableRows (rowReorder)="rows.set($event.value)">
    ...
    <p-data-grid-tbody>
        <p-data-grid-row *pDataGridRowDef="let item of rows(); let index = index">
            <p-data-grid-cell field="move">
                <button type="button" (click)="grid.moveRow(index, -1, $event)">Up</button>
                <button type="button" (click)="grid.moveRow(index, 1, $event)">Down</button>
            </p-data-grid-cell>
        </p-data-grid-row>
    </p-data-grid-tbody>
</p-data-grid-root>`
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
