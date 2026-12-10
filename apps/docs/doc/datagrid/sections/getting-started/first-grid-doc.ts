import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgGettingStartedBasicBasicDemo } from '../../demos/getting-started-basic-basic-demo';

@Component({
    selector: 'dg-getting-started-first-grid-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgGettingStartedBasicBasicDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>A grid is written the way a table is written: nested parts, one inside the other. Header cells declare the columns, so there is no column object to keep in step with the template.</p>
            <p>
                <a [routerLink]="'/datagrid'" fragment="data-grid-ui" class="doc-link"><i>DataGridUI</i></a> is the quickest start. One tag gives a working grid:
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The parts give full control over every element, and moving from <i>DataGridUI</i> to the parts is possible when more is needed.</p>
            <p>This page builds a small product grid and makes it sortable. It assumes <a [routerLink]="'/datagrid'" fragment="setup" class="doc-link">Setup</a> is done.</p>
            <h3 id="first-grid-the-smallest-grid">The smallest grid</h3>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The root takes the rows in <i>data</i>, and <i>dataKey</i> names the field that identifies a row. The table container scrolls, so give it a height. Columns appear in the order of the header cells. The row template,
                <i>*pDataGridRowDef</i>, holds one <i>p-data-grid-cell</i> per column, and a cell without content shows the value of its field.
            </p>
            <h3 id="first-grid-sorting">Sorting</h3>
            <p>
                Put a <i>p-data-grid-sort</i> in a header cell to make the column sortable. Add <i>SortUp</i> and <i>SortDown</i> from <i>&#64;primeicons/angular/sort-up</i> and <i>&#64;primeicons/angular/sort-down</i> to <i>imports</i>, after
                <i>npm install &#64;primeicons/angular</i>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                A <i>p-data-grid-sort-indicator</i> shows its content only while the column is sorted in its direction. Without one, the button shows no arrow. <i>p-data-grid-sort-priority</i> shows the column's position when more than one column is
                sorted. See <a [routerLink]="'/datagrid/sorting'" fragment="indicators" class="doc-link">Custom Indicators</a>.
            </p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-basic-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Click Price to sort, and click again to reverse. Shift-click Name to sort by both.</p>
            <h3 id="first-grid-columns">Columns</h3>
            <p>Each <i>p-data-grid-thead-cell</i> registers one column by <i>field</i>. These inputs are optional:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Input</th>
                            <th>What it sets</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>dataType</i></td>
                            <td>How values compare and format: <i>string</i>, <i>number</i>, <i>date</i>, <i>boolean</i> or <i>bigint</i></td>
                        </tr>
                        <tr>
                            <td><i>width</i>, <i>minWidth</i>, <i>maxWidth</i></td>
                            <td>The width in pixels and its limits</td>
                        </tr>
                        <tr>
                            <td><i>flex</i></td>
                            <td>A share of the free space, like CSS <i>flex-grow</i></td>
                        </tr>
                        <tr>
                            <td><i>frozen</i></td>
                            <td><i>start</i> or <i>end</i> keeps the column at that edge of the writing direction</td>
                        </tr>
                        <tr>
                            <td><i>hidden</i></td>
                            <td>Hides the column</td>
                        </tr>
                        <tr>
                            <td><i>align</i></td>
                            <td>The alignment of the cell content</td>
                        </tr>
                        <tr>
                            <td><i>valueGetter</i></td>
                            <td>A function that reads the value from the row</td>
                        </tr>
                        <tr>
                            <td><i>valueFormatter</i></td>
                            <td>A function that turns the value into text</td>
                        </tr>
                        <tr>
                            <td><i>comparator</i></td>
                            <td>A function that sorts two values</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="first-grid-cells">Cells</h3>
            <p>
                A self closing <i>p-data-grid-cell</i> writes the formatted value of its field. A cell with content renders that instead. If the content can be empty, wrap it in an element: a cell whose only child is an <i>&#64;if</i> that renders
                nothing stays on the plain value path.
            </p>
            <p>To loop over columns, put <i>#grid="pDataGrid"</i> on <i>p-data-grid-root</i> and loop over <i>grid.renderedColumns()</i>. Handle exceptions in a <i>&#64;switch (field)</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="first-grid-row-template">Row template</h3>
            <p>
                Write the row with <i>*pDataGridRowDef</i> on <i>p-data-grid-row</i>. A cell that reads the row uses <i>*pDataGridRowDef="let item of products"</i>. To put the row under control flow, write the directive on a template:
                <i>&lt;ng-template pDataGridRowDef [pDataGridRowDefOf]="products" let-item&gt;</i>.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Variable</th>
                            <th>What it holds</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>item</i></td>
                            <td>The row object</td>
                        </tr>
                        <tr>
                            <td><i>index</i></td>
                            <td>The row's position in the view</td>
                        </tr>
                        <tr>
                            <td><i>row</i></td>
                            <td>The row's <i>key</i>, <i>loading</i>, <i>columns</i>, <i>span</i>, <i>groupMeta</i> and <i>position</i></td>
                        </tr>
                        <tr>
                            <td><i>frozen</i></td>
                            <td><i>'start'</i> or <i>'end'</i> for a row of <i>frozenValue</i> or <i>frozenBottomValue</i>, otherwise <i>false</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>Read the others as <i>let index = index; let row = row; let frozen = frozen</i>. <i>of</i> only types <i>item</i>. A misspelled context field fails at compile time.</p>
            <h3 id="first-grid-accessibility">Accessibility</h3>
            <p>The table has <i>role="grid"</i>. Name the grid with <i>ariaLabel</i> or <i>ariaLabelledby</i> on the root. See <a [routerLink]="'/datagrid/reference'" fragment="accessibility" class="doc-link">Accessibility</a>.</p>
            <h3 id="first-grid-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid'" fragment="parts-and-directives" class="doc-link">Composition</a></li>
                <li><a [routerLink]="'/datagrid'" fragment="data-grid-ui" class="doc-link">Ready-made Grid</a></li>
                <li><a [routerLink]="'/datagrid'" fragment="architecture" class="doc-link">Architecture</a></li>
                <li>Examples</li>
                <li>API</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgGettingStartedFirstGridDoc {
    readonly code1: Code = { html: `<p-data-grid-ui [data]="products" dataKey="id" [columns]="columns" ariaLabel="Products" />` };
    readonly code2: Code = {
        typescript: `import { Component } from '@angular/core';
import { DataGridParts } from '@primeui/angular-datagrid';

@Component({
    selector: 'app-products',
    imports: [DataGridParts],
    template: \`
        <p-data-grid-root [data]="products" dataKey="id" ariaLabel="Products">
            <p-data-grid-table-container [style.height.px]="260">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="1">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [width]="140">
                                <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [width]="120">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`
})
export class Products {
    readonly products = [
        { id: 1, name: 'Bamboo Watch', category: 'Accessories', price: 65 },
        { id: 2, name: 'Black Watch', category: 'Accessories', price: 72 },
        { id: 3, name: 'Blue Band', category: 'Fitness', price: 79 },
        { id: 4, name: 'Desk Lamp', category: 'Office', price: 41 },
        { id: 5, name: 'Garden Chair', category: 'Garden', price: 120 }
    ];
}`
    };
    readonly code3: Code = {
        html: `<p-data-grid-root [data]="products" dataKey="id" ariaLabel="Products">
    ...
    <p-data-grid-thead-cell field="price" dataType="number" [width]="120">
        <p-data-grid-sort>
            <p-data-grid-thead-title>Price</p-data-grid-thead-title>
            <p-data-grid-sort-indicator match="asc"><svg data-p-icon="sort-up" aria-hidden="true"></svg></p-data-grid-sort-indicator>
            <p-data-grid-sort-indicator match="desc"><svg data-p-icon="sort-down" aria-hidden="true"></svg></p-data-grid-sort-indicator>
            <p-data-grid-sort-priority />
        </p-data-grid-sort>
    </p-data-grid-thead-cell>
    ...
</p-data-grid-root>`
    };
    readonly code4: Code = {
        html: `<p-data-grid-row>
    @for (field of grid.renderedColumns(); track $index) { @switch (field) { @case ('price') {
    <p-data-grid-cell [field]="field">{{ item.price.toFixed(2) }} USD</p-data-grid-cell>
    } @default {
    <p-data-grid-cell [field]="field" />
    } } }
</p-data-grid-row>`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts, DataGridSortIconsUI } from '@openng/optimus-ui/datagrid';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-basic-demo',
    imports: [DataGridParts, DataGridSortIconsUI],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products">
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="150">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [width]="140">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [width]="120">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class BasicDemo {
    readonly rows = createProducts(20);
}`
    };
}
