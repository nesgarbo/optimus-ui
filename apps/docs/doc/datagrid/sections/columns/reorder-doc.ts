import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesColumnsReorderDemo } from '../../demos/features-columns-reorder-demo';
import { DgFeaturesColumnsReorderPartsDemo } from '../../demos/features-columns-reorder-parts-demo';

@Component({
    selector: 'dg-columns-reorder-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesColumnsReorderDemo, DgFeaturesColumnsReorderPartsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Let users put the columns they care about next to each other, by dragging, with the keyboard or from a menu.</p>
            <h3 id="reorder-usage">Usage</h3>
            <p>Reordering is a plugin. Add <i>columnReorderPlugin()</i> to the root's <i>plugins</i> and set <i>reorderableColumns</i>.</p>
            <p>Drag a header cell in the demo, or focus one and press Ctrl or Cmd with Shift and Left or Right. Status has <i>[reorderable]="false"</i>, so it cannot move.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-reorder-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="reorder-ways-to-move-a-column">Ways to move a column</h3>
            <ul>
                <li><strong>Mouse or pen.</strong> Drag a header. A ghost follows the pointer, a line shows where the column will go, and the column moves on release.</li>
                <li><strong>Touch.</strong> Press and hold the header, then drag.</li>
                <li><strong>Keyboard.</strong> Focus a header cell and press Ctrl or Cmd with Shift and Left or Right. The column moves one place, and the move is announced, for example "Price moved to position 3".</li>
                <li><strong>Menu.</strong> The <a [routerLink]="'/datagrid/toolbar'" fragment="column-menu" class="doc-link">column menu</a> has "Move earlier" and "Move later".</li>
                <li><strong>Code.</strong> <i>moveColumns(fields, toIndex)</i> on the root, with <i>toIndex</i> counted among the visible columns of the columns' group. Pass one field to move one column.</li>
            </ul>
            <h3 id="reorder-across-the-frozen-boundary">Across the frozen boundary</h3>
            <p>
                Drag a body column into the frozen start zone and it freezes at the start, at the drop position. Drop it into the frozen end zone and it freezes at the end, and drop a frozen column into the body and it unfreezes. Set
                <i>[dragToPin]="false"</i> on the root to keep every drag inside its zone.
            </p>
            <h3 id="reorder-the-reorder-event">The reorder event</h3>
            <p>
                <i>columnReorder</i> fires with <i>&#123; originalEvent, dragIndex, dropIndex, field &#125;</i>, with positions counted among the visible columns. For a moved
                <a [routerLink]="'/datagrid/columns'" fragment="group-move" class="doc-link">column group</a>, <i>fields</i> lists every column that moved.
            </p>
            <h3 id="reorder-grip-drop-target-and-indicators">Grip, drop target and indicators</h3>
            <p>Four parts compose the feedback of a drag. The header cell stays the drag source, so a press anywhere on it starts the drag.</p>
            <ul>
                <li><i>p-data-grid-column-reorder</i> is a grip inside a header cell. It shows its content only while the column can move.</li>
                <li>
                    <i>p-data-grid-column-reorder-target</i> wraps the content of a header cell. While a dragged column would land next to it, it carries <i>data-drop-active</i> and <i>data-drop-side</i> with <i>start</i> or <i>end</i>.
                    <i>side()</i> on the part gives the same to a template.
                </li>
                <li><i>p-data-grid-column-reorder-indicator-up</i> and <i>-down</i> show their content above and below the header row at the gap the column would drop into. With either in the root, the grid draws no drop line of its own.</li>
            </ul>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Drag a header by its grip in the demo: the arrows mark the gap, and the header it lands next to shows the side. Then drag a resizer to see a line at the edge the column will end at.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-reorder-parts-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="reorder-details">Details</h3>
            <ul>
                <li>Without the plugin, <i>reorderableColumns</i> reports the missing plugin once.</li>
                <li>A touch long press takes about half a second, so a finger that moves at once still scrolls.</li>
                <li>At the edge of its zone, a key press moves the column into the next frozen zone, or announces "Price cannot move that way" where there is none.</li>
                <li>Hidden columns keep their place and do not count.</li>
                <li>The rest is in <a [routerLink]="'/datagrid/reference'" fragment="columns" class="doc-link">Reorder details</a>.</li>
            </ul>
            <h3 id="reorder-api">API</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Where</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>reorderableColumns</i></td>
                            <td>Root input</td>
                            <td>Allows dragging and the keyboard move; needs <i>columnReorderPlugin()</i></td>
                        </tr>
                        <tr>
                            <td><i>dragToPin</i></td>
                            <td>Root input</td>
                            <td><i>true</i> by default; <i>false</i> keeps every drag inside its zone</td>
                        </tr>
                        <tr>
                            <td><i>reorderable</i></td>
                            <td>Header cell</td>
                            <td><i>false</i> keeps the column in place and out of every zone</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="reorder-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/columns'" fragment="frozen" class="doc-link">Frozen Columns</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="group-move" class="doc-link">Move and Resize Groups</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="resize" class="doc-link">Resize</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="saving-layout" class="doc-link">Column Layout</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgColumnsReorderDoc {
    readonly code1: Code = {
        typescript: `import { columnReorderPlugin } from '@primeui/angular-datagrid';

export class ProductsPage {
    readonly plugins = [columnReorderPlugin()];
}`
    };
    readonly code2: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products" [plugins]="plugins" [reorderableColumns]="true" (columnReorder)="onReorder($event)">...</p-data-grid-root>` };
    readonly code3: Code = {
        html: `<p-data-grid-thead-cell field="price" dataType="number" [width]="120">
    <p-data-grid-column-reorder-target #target="pDataGridColumnReorderTarget">
        <p-data-grid-column-reorder><i class="pi pi-bars"></i></p-data-grid-column-reorder>
        <p-data-grid-thead-title [class.text-primary]="target.side() !== null">Price</p-data-grid-thead-title>
    </p-data-grid-column-reorder-target>
</p-data-grid-thead-cell>

<p-data-grid-column-reorder-indicator-up><i class="pi pi-arrow-down"></i></p-data-grid-column-reorder-indicator-up>
<p-data-grid-column-reorder-indicator-down><i class="pi pi-arrow-up"></i></p-data-grid-column-reorder-indicator-down>`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { columnReorderPlugin, DataGridParts } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-reorder-demo',
    imports: [DataGridParts],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Products with reorderable columns" [reorderableColumns]="true" [dragToPin]="true">
            <p-data-grid-table-container [style.height.px]="340">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="code" [width]="110" frozen="start">
                                <p-data-grid-thead-title>Code</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="190">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="130">
                                <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="110">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="quantity" dataType="number" [flex]="1" [minWidth]="110">
                                <p-data-grid-thead-title>Quantity</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="status" [flex]="1" [minWidth]="140" [reorderable]="false">
                                <p-data-grid-thead-title>Status</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="code" />
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price" />
                            <p-data-grid-cell field="quantity" />
                            <p-data-grid-cell field="status" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ReorderDemo {
    readonly plugins = [columnReorderPlugin()];
    readonly rows: Product[] = createProducts(10_000);
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { columnReorderPlugin, columnResizePlugin, DataGridParts } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-reorder-parts-demo',
    imports: [DataGridParts],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Products with composed column drag feedback" [reorderableColumns]="true" [resizableColumns]="true">
            <p-data-grid-table-container [style.height.px]="340">
                <p-data-grid-column-resize-indicator />
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="code" [width]="110" frozen="start">
                                <p-data-grid-thead-title>Code</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [flex]="column.flex" [minWidth]="column.minWidth">
                                    <p-data-grid-column-reorder-target class="target flex items-center gap-2">
                                        <p-data-grid-column-reorder>
                                            <i class="pi pi-grip-vertical" aria-hidden="true"></i>
                                        </p-data-grid-column-reorder>
                                        <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                    </p-data-grid-column-reorder-target>
                                    <p-data-grid-column-resizer />
                                </p-data-grid-thead-cell>
                            }
                            <p-data-grid-thead-cell field="status" [minWidth]="140" [flex]="1">
                                <div class="flex items-center gap-2">
                                    <p-data-grid-thead-title>Status</p-data-grid-thead-title>
                                    <p-data-grid-column-reorder-target field="status" class="target self-stretch flex-1" />
                                </div>
                                <p-data-grid-column-resizer />
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="code" />
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price" />
                            <p-data-grid-cell field="quantity" />
                            <p-data-grid-cell field="status" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-column-reorder-indicator-up>
                <i class="pi pi-arrow-down" aria-hidden="true"></i>
            </p-data-grid-column-reorder-indicator-up>
            <p-data-grid-column-reorder-indicator-down>
                <i class="pi pi-arrow-up" aria-hidden="true"></i>
            </p-data-grid-column-reorder-indicator-down>
        </p-data-grid-root>
    \`,
    styles: \`
        .target {
            position: relative;
        }
        .target[data-drop-active]::after {
            content: '';
            position: absolute;
            inset-block: -0.25rem;
            width: 3px;
            border-radius: 2px;
            background: var(--p-primary-color);
        }
        .target[data-drop-side='start']::after {
            inset-inline-start: -0.5rem;
        }
        .target[data-drop-side='end']::after {
            inset-inline-end: -0.5rem;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ReorderPartsDemo {
    readonly plugins = [columnResizePlugin(), columnReorderPlugin()];
    readonly rows: Product[] = createProducts(10_000);
    readonly columns = [
        { field: 'name', title: 'Name', flex: 2, minWidth: 190, dataType: undefined },
        { field: 'category', title: 'Category', flex: 1, minWidth: 130, dataType: undefined },
        { field: 'price', title: 'Price', flex: 1, minWidth: 110, dataType: 'number' as const },
        { field: 'quantity', title: 'Quantity', flex: 1, minWidth: 110, dataType: 'number' as const }
    ];
}`
    };
}
