import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesColumnsFlexColumnsDemo } from '../../demos/features-columns-flex-columns-demo';
import { DgFeaturesColumnsFlexHeightDemo } from '../../demos/features-columns-flex-height-demo';

@Component({
    selector: 'dg-columns-sizing-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesColumnsFlexColumnsDemo, DgFeaturesColumnsFlexHeightDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="sizing-fixed-and-flexible-widths">Fixed and flexible widths</h3>
            <p>
                <i>width</i> is a fixed size in pixels, and <i>flex</i> is a share of the free room. Columns with a <i>width</i> keep it, and the columns with <i>flex</i> split what is left, so Product with <i>flex</i> 2 gets twice the room of
                Category with 1. A column the user resizes stops sharing and keeps its width.
            </p>
            <p>Drag the edge of Product to resize it.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-flex-columns-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                <i>minWidth</i> and <i>maxWidth</i> limit a column however it got its width, including a resize. For widths in percent, give every column a <i>flex</i> equal to its percentage: 20, 30 and 50 stay 20%, 30% and 50% as the container is
                resized.
            </p>
            <h3 id="sizing-filling-the-container">Filling the container</h3>
            <p>With no <i>flex</i>, and widths that add up to less than the container, each column grows in proportion to its width. Widths that add up to more scroll sideways.</p>
            <p>Set <i>[fillWidth]="false"</i> on <i>p-data-grid-table-container</i> to keep the declared widths and leave the rest empty. The <a [routerLink]="'/datagrid/columns'" fragment="resize" class="doc-link">resize demo</a> does this.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="sizing-fit-the-columns-to-the-grid">Fit the columns to the grid</h3>
            <p>
                <i>sizeColumnsToFit()</i> on the root gives the visible columns widths in proportion to the ones they have, so together they fill the grid. It is a resize like the user's: the widths are kept and saved with the layout. For columns
                that should keep following the grid, give them <i>flex</i> instead.
            </p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="sizing-narrow-screens">Narrow screens</h3>
            <p>A column with <i>hideBelow</i> hides while the grid is narrower than that many pixels and shows again when it widens. It needs <i>columnVisibilityPlugin()</i> in the grid's plugins.</p>
        </app-docsectiontext>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="sizing-a-grid-as-tall-as-its-rows">A grid as tall as its rows</h3>
            <p><i>autoHeight</i> on <i>p-data-grid-table-container</i> makes the container as tall as all its rows. It never scrolls them, and the page scrolls past it. The first demo does this.</p>
        </app-docsectiontext>
        <app-code [code]="code5" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="sizing-a-grid-that-fills-a-panel">A grid that fills a panel</h3>
            <p>
                In a panel that has a height, give the root <i>flex: 1 1 auto</i> and <i>min-height: 0</i>, and the table container takes the room it gets. This is what <i>scrollHeight="flex"</i> does in PrimeNG Table. Drag the corner of the panel
                and the grid follows.
            </p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-flex-height-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="sizing-details">Details</h3>
            <ul>
                <li>A column the user hides or shows through the column menu or <i>setColumnsHidden</i> keeps that choice.</li>
                <li>
                    <i>autoHeight</i> renders every row, so keep it for short grids such as the lines of an order in a form. For thousands of rows, use a height and
                    <a [routerLink]="'/datagrid/virtualization'" fragment="overview" class="doc-link">virtualization</a>.
                </li>
                <li>A grid taller than the screen keeps a copy of its horizontal scrollbar at the bottom of the screen, so wide columns scroll without the page scrolling to the end of the grid first.</li>
                <li>The rest is in <a [routerLink]="'/datagrid/reference'" fragment="columns" class="doc-link">Sizing details</a>.</li>
            </ul>
            <h3 id="sizing-api">API</h3>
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
                            <td><i>width</i></td>
                            <td>Header cell</td>
                            <td>A fixed size in pixels</td>
                        </tr>
                        <tr>
                            <td><i>flex</i></td>
                            <td>Header cell</td>
                            <td>A share of the free room</td>
                        </tr>
                        <tr>
                            <td><i>minWidth</i></td>
                            <td>Header cell</td>
                            <td>The narrowest the column can be; <i>40</i> px when unset, for a resize</td>
                        </tr>
                        <tr>
                            <td><i>maxWidth</i></td>
                            <td>Header cell</td>
                            <td>The widest the column can be</td>
                        </tr>
                        <tr>
                            <td><i>hideBelow</i></td>
                            <td>Header cell</td>
                            <td>Hides the column while the grid is narrower than this many pixels</td>
                        </tr>
                        <tr>
                            <td><i>fillWidth</i></td>
                            <td>Table container</td>
                            <td><i>true</i> by default; <i>false</i> keeps the declared widths</td>
                        </tr>
                        <tr>
                            <td><i>autoHeight</i></td>
                            <td>Table container</td>
                            <td><i>false</i> by default; <i>true</i> makes the container as tall as its rows</td>
                        </tr>
                        <tr>
                            <td><i>stickyScrollbar</i></td>
                            <td>Table container</td>
                            <td><i>true</i> by default; <i>false</i> turns off the scrollbar copy</td>
                        </tr>
                        <tr>
                            <td><i>sizeColumnsToFit()</i></td>
                            <td>Root</td>
                            <td>Fits the visible columns to the grid</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="sizing-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/columns'" fragment="frozen" class="doc-link">Frozen Columns</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="resize" class="doc-link">Resize</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="header" class="doc-link">Header Options</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgColumnsSizingDoc {
    readonly code1: Code = {
        html: `<p-data-grid-thead-row>
    <p-data-grid-thead-cell field="code" [width]="110" />
    <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="160" />
    <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="120" />
    <p-data-grid-thead-cell field="quantity" dataType="number" [width]="100" />
</p-data-grid-thead-row>`
    };
    readonly code2: Code = { html: `<p-data-grid-table-container [fillWidth]="false">...</p-data-grid-table-container>` };
    readonly code3: Code = { html: `<button type="button" (click)="grid.sizeColumnsToFit()">Fit columns</button> <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" ariaLabel="Products"> ... </p-data-grid-root>` };
    readonly code4: Code = { html: `<p-data-grid-thead-cell field="supplier" [width]="180" [hideBelow]="720"><p-data-grid-thead-title>Supplier</p-data-grid-thead-title></p-data-grid-thead-cell>` };
    readonly code5: Code = { html: `<p-data-grid-table-container [autoHeight]="true">...</p-data-grid-table-container>` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { columnResizePlugin, DataGridParts } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-flex-columns-demo',
    imports: [DataGridParts],
    standalone: true,
    template: \`
        <section>
            <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Order lines" [plugins]="plugins" [resizableColumns]="true">
                <p-data-grid-table-container [autoHeight]="true" [stickyScrollbar]="true">
                    <p-data-grid-table>
                        <p-data-grid-thead>
                            <p-data-grid-thead-row>
                                <p-data-grid-thead-cell field="code" [width]="110">
                                    <p-data-grid-thead-title>Code</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="160">
                                    <p-data-grid-thead-title>Product</p-data-grid-thead-title>
                                    <p-data-grid-column-resizer />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="120">
                                    <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                                    <p-data-grid-column-resizer />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="quantity" dataType="number" [width]="100">
                                    <p-data-grid-thead-title>Quantity</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="price" dataType="number" [width]="110" [valueFormatter]="money">
                                    <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            </p-data-grid-thead-row>
                        </p-data-grid-thead>
                        <p-data-grid-tbody>
                            <p-data-grid-row *pDataGridRowDef>
                                <p-data-grid-cell field="code" />
                                <p-data-grid-cell field="name" />
                                <p-data-grid-cell field="category" />
                                <p-data-grid-cell field="quantity" />
                                <p-data-grid-cell field="price" />
                            </p-data-grid-row>
                        </p-data-grid-tbody>
                    </p-data-grid-table>
                </p-data-grid-table-container>
            </p-data-grid-root>
        </section>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FlexColumnsDemo {
    readonly plugins = [columnResizePlugin()];
    readonly rows: Product[] = createProducts(12).map((product, i) => ({ ...product, quantity: 1 + ((i * 5) % 9) }));
    readonly money = (value: number) => '$' + value.toFixed(2);
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-flex-height-demo',
    imports: [DataGridParts],
    standalone: true,
    template: \`
        <div class="flex flex-col resize-y overflow-hidden border border-surface" style="height: 420px; min-height: 220px">
            <header class="p-3 font-semibold">Products</header>
            <p-data-grid-root class="flex-1 min-h-0" [data]="rows" dataKey="id" ariaLabel="Products in a panel that can be resized">
                <p-data-grid-table-container>
                    <p-data-grid-table>
                        <p-data-grid-thead>
                            <p-data-grid-thead-row>
                                <p-data-grid-thead-cell field="code" [width]="140">
                                    <p-data-grid-thead-title>Code</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200">
                                    <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="140">
                                    <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="quantity" dataType="number" [width]="120">
                                    <p-data-grid-thead-title>Quantity</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            </p-data-grid-thead-row>
                        </p-data-grid-thead>
                        <p-data-grid-tbody>
                            <p-data-grid-row *pDataGridRowDef>
                                <p-data-grid-cell field="code" />
                                <p-data-grid-cell field="name" />
                                <p-data-grid-cell field="category" />
                                <p-data-grid-cell field="quantity" />
                            </p-data-grid-row>
                        </p-data-grid-tbody>
                    </p-data-grid-table>
                </p-data-grid-table-container>
            </p-data-grid-root>
            <footer class="p-3 text-sm text-muted-color">{{ rows.length }} products</footer>
        </div>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FlexHeightDemo {
    readonly rows: Product[] = createProducts(500);
}`
    };
}
