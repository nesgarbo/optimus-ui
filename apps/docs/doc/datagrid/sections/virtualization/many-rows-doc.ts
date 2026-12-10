import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgGettingStartedLargeLargeDataDemo } from '../../demos/getting-started-large-large-data-demo';
import { DgFeaturesLargeDataEndReachedDemo } from '../../demos/features-large-data-end-reached-demo';
import { DgFeaturesLargeDataScrollToCellDemo } from '../../demos/features-large-data-scroll-to-cell-demo';

@Component({
    selector: 'dg-virtualization-many-rows-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgGettingStartedLargeLargeDataDemo, DgFeaturesLargeDataEndReachedDemo, DgFeaturesLargeDataScrollToCellDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Scrolling stays smooth at any row count because the grid draws only the rows in view. This page has two sizes: 100,000 rows as an array of objects, and one million rows from typed arrays.</p>
            <h3 id="many-rows-_100000-rows">100,000 rows</h3>
            <p>Twenty columns, the first one frozen, over an ordinary array of 100,000 objects. Scroll down, then sideways where the Id column stays in place, and try <i>Tab</i> into the grid and <i>Ctrl</i> or <i>Cmd</i> with <i>End</i>.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-large-data-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>An array of objects is fine at this size. Past a few hundred thousand rows the objects themselves become the cost, and the next section applies.</p>
            <h3 id="many-rows-_1000000-rows">1,000,000 rows</h3>
            <p>
                One million rows and 16,384 columns: the product, then its units sold on each day since 1 January 1980. Every column sorts, filters, resizes and drags. Type <i>2008-09</i> in the search above the grid and click a result to scroll to
                that column.
            </p>
            <p>
                The rows are a <a [routerLink]="'/datagrid/data-binding'" fragment="columnar-sources" class="doc-link">columnar source</a>: typed arrays for numbers, dates and booleans, and dictionary codes for text. No row objects exist, so the data
                stays small.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="many-rows-sorting-search-selection-and-editing-together">Sorting, search, selection and editing together</h3>
            <p>One grid of a million rows that sorts, searches, selects and edits at once.</p>
            <p>Type <i>Garden</i> in the search box, or click a Price cell, type a number and press Enter.</p>
            <h4>What each piece does</h4>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Piece</th>
                            <th>What it does</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>createColumnarSource</i></td>
                            <td>Holds each column as one typed array, with no row objects.</td>
                        </tr>
                        <tr>
                            <td><i>dataKey</i></td>
                            <td>Names the field that identifies a row.</td>
                        </tr>
                        <tr>
                            <td><i>p-data-grid-thead-cell</i></td>
                            <td>Declares a column, in the order of the template.</td>
                        </tr>
                        <tr>
                            <td><i>p-data-grid-sort</i></td>
                            <td>Sorts the column on a click. Shift, Ctrl or Cmd adds a second sort.</td>
                        </tr>
                        <tr>
                            <td><i>globalFilter</i>, <i>globalFilterFields</i></td>
                            <td>Search the name and the category as the user types.</td>
                        </tr>
                        <tr>
                            <td><i>[(selection)]</i></td>
                            <td>Keeps the selected rows in the component.</td>
                        </tr>
                        <tr>
                            <td><i>editMode="cell"</i>, <i>[editable]="true"</i></td>
                            <td>Open a cell with a click, Enter, F2 or a typed character.</td>
                        </tr>
                        <tr>
                            <td><i>(cellEdit)</i>, <i>applyColumnChanges</i></td>
                            <td>Write the edit into the data. The grid never changes the data itself.</td>
                        </tr>
                        <tr>
                            <td><i>p-data-grid-status-bar</i></td>
                            <td>Shows the row count, and the selected count when there is a selection.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="many-rows-the-end-of-a-tall-scroll-bar">The end of a tall scroll bar</h3>
            <p>
                A browser limits how tall an element can be. Above about 222,500 rows at the default row height, the grid scales the scroll range: each pixel of scroll covers more rows, and dragging the scroll bar still reaches every row. For an
                exact row, call <i>scrollToRow(index)</i> on the root. <i>Ctrl</i> or <i>Cmd</i> with <i>End</i> is exact too.
            </p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>endReached</i> fires each time the last row comes into view, so it is the place to append the next rows to an array in the application.</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The grid below starts with 200 of 2,000 products. Scroll to the last row and the next 200 arrive.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-end-reached-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>When the rows come from a server, use a <i>dataSource</i> instead; see <a [routerLink]="'/datagrid/more'" fragment="infinite" class="doc-link">Infinite scroll</a>.</p>
            <h3 id="many-rows-scrolling-to-a-cell">Scrolling to a cell</h3>
            <p>
                <i>scrollToCell(target, field, options)</i> on the root scrolls both axes so one cell is fully on screen, and resolves with the cell's element. <i>target</i> is a view row index, or <i>&#123; key &#125;</i> for the key of a row.
                <i>options.align</i> is <i>nearest</i> (the default), <i>start</i>, <i>end</i> or <i>center</i>, and <i>options.focus</i> also focuses the cell.
            </p>
            <p>Each button below scrolls to a cell, focuses it and reads its text.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-scroll-to-cell-demo />
        </div>
        <app-code [code]="demo2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="many-rows-details">Details</h3>
            <ul>
                <li>The scroll height is capped at 8,900,000 pixels.</li>
                <li>The <i>item</i> of the row template reads the typed arrays; call <i>item.toObject()</i> to keep a row (see <a [routerLink]="'/datagrid/data-binding'" fragment="reading-rows" class="doc-link">Reading rows</a>).</li>
                <li><i>scrollToCell</i> resolves with <i>null</i>, and scrolls nothing, when the row is not in the view or the field is not a visible column.</li>
                <li>Frozen columns and pinned rows never scroll, so no cell ends up under them.</li>
            </ul>
            <h3 id="many-rows-related-docs">Related Docs</h3>
            <ul>
                <li>Large data</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgVirtualizationManyRowsDoc {
    readonly code1: Code = {
        typescript: `import { createColumnarSource } from '@primeui/angular-datagrid';

const source = createColumnarSource(1_000_000, {
    id: { type: 'number', values: ids },
    name: { type: 'string', codes: nameCodes, dictionary: names },
    price: { type: 'number', values: prices }
});`
    };
    readonly code2: Code = {
        typescript: `@Component({ selector: 'app-products' })
export class Products {
    private readonly grid = viewChild.required(DataGridRoot);

    toLastRow(): void {
        void this.grid().scrollToRow(rowCount - 1);
    }
}`
    };
    readonly code3: Code = {
        html: `<p-data-grid-root [data]="rows()" dataKey="id" ariaLabel="Events" (endReached)="loadMore()">
    <p-data-grid-table-container>...</p-data-grid-table-container>
</p-data-grid-root>`
    };
    readonly code4: Code = {
        typescript: `@Component({
    selector: 'app-orders-page',
    imports: [DataGridParts],
    template: \`<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Orders">...</p-data-grid-root>\`
})
export class OrdersPage {
    readonly rows: Order[] = [];
    readonly grid = viewChild.required(DataGridRoot);

    async showOrder(key: number) {
        await this.grid().scrollToCell({ key }, 'status', { align: 'center', focus: true });
    }

    showLastPrice() {
        void this.grid().scrollToCell(this.rows.length - 1, 'price', { align: 'end' });
    }
}`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

interface ColumnSpec {
    field: keyof Product;
    title: string;
    width: number;
    dataType?: 'number' | 'date' | 'boolean';
}

@Component({
    selector: 'data-grid-large-data-demo',
    imports: [DataGridParts],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="100,000 products">
            <p-data-grid-table-container [style.height.px]="520">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="id" dataType="number" [width]="100" frozen="start"><p-data-grid-thead-title>Id</p-data-grid-thead-title></p-data-grid-thead-cell>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [width]="column.width">
                                    <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            <p-data-grid-cell field="id" />
                            @for (column of columns; track column.field) {
                                <p-data-grid-cell [field]="column.field" />
                            }
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class LargeDataDemo {
    readonly rows: Product[] = createProducts(100_000);

    readonly columns: ColumnSpec[] = [
        { field: 'code', title: 'Code', width: 130 },
        { field: 'name', title: 'Name', width: 190 },
        { field: 'category', title: 'Category', width: 130 },
        { field: 'brand', title: 'Brand', width: 120 },
        { field: 'price', title: 'Price', width: 110, dataType: 'number' },
        { field: 'cost', title: 'Cost', width: 110, dataType: 'number' },
        { field: 'quantity', title: 'Quantity', width: 110, dataType: 'number' },
        { field: 'rating', title: 'Rating', width: 100, dataType: 'number' },
        { field: 'status', title: 'Status', width: 130 },
        { field: 'warehouse', title: 'Warehouse', width: 120 },
        { field: 'country', title: 'Country', width: 140 },
        { field: 'city', title: 'City', width: 130 },
        { field: 'weight', title: 'Weight', width: 100, dataType: 'number' },
        { field: 'created', title: 'Created', width: 130, dataType: 'date' },
        { field: 'updated', title: 'Updated', width: 130, dataType: 'date' },
        { field: 'discount', title: 'Discount', width: 110, dataType: 'number' },
        { field: 'supplier', title: 'Supplier', width: 150 },
        { field: 'sku', title: 'SKU', width: 150 },
        { field: 'active', title: 'Active', width: 100, dataType: 'boolean' }
    ];
}`
    };
    readonly demo1: Code = {
        typescript: `import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-end-reached-demo',
    imports: [DataGridParts, DecimalPipe],
    standalone: true,
    template: \`
        <p class="m-0 mb-3" role="status">
            @if (drawn()) {
                {{ rows().length | number }} of {{ all.length | number }} products loaded.
            } @else {
                Drawing the grid.
            }
        </p>
        <p-data-grid-root [data]="rows()" dataKey="id" ariaLabel="Products that load as the end is reached" [rowHover]="true" (ready)="drawn.set(true)" (endReached)="more()">
            <p-data-grid-table-container [style.height.px]="400">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [width]="140">
                                <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="120">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class EndReachedDemo {
    readonly all = createProducts(2000);
    readonly rows = signal(this.all.slice(0, 200));
    readonly drawn = signal(false);

    more() {
        this.rows.update((rows) => (rows.length < this.all.length ? this.all.slice(0, rows.length + 200) : rows));
    }
}`
    };
    readonly demo2: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { DataGridParts, DataGridRoot } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';

const COLUMNS = Array.from({ length: 12 }, (_, index) => \`c\${index + 1}\`);
const ROWS = Array.from({ length: 20_000 }, (_, index) => ({ id: index + 1, ...Object.fromEntries(COLUMNS.map((field, column) => [field, \`R\${index + 1} C\${column + 1}\`])) }));

@Component({
    selector: 'data-grid-scroll-to-cell-demo',
    imports: [DataGridParts, ButtonDirective],
    standalone: true,
    template: \`
        <div class="flex flex-wrap items-center gap-3 mb-3">
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="go(14999, 'c11', 'center')">Row 15,000, column 11, centered</button>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="go(19999, 'c12', 'end')">Last cell, at the end</button>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="go(0, 'c1', 'start')">First cell</button>
        </div>
        <p class="m-0 mb-3" role="status">{{ status() }}</p>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Twenty thousand rows and twelve columns">
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="id" dataType="number" [width]="90" frozen="start"><p-data-grid-thead-title>Id</p-data-grid-thead-title></p-data-grid-thead-cell>
                            @for (field of columns; track field; let index = $index) {
                                <p-data-grid-thead-cell [field]="field" [width]="150">
                                    <p-data-grid-thead-title>Column {{ index + 1 }}</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            <p-data-grid-cell field="id" />
                            @for (field of columns; track field) {
                                <p-data-grid-cell [field]="field" />
                            }
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ScrollToCellDemo {
    readonly columns = COLUMNS;
    readonly rows = ROWS;
    readonly grid = viewChild.required(DataGridRoot);
    readonly status = signal('Pick a button: the grid scrolls both ways and says which cell it reached.');

    async go(target: number, field: string, align: 'start' | 'center' | 'end' | 'nearest'): Promise<void> {
        const cell = await this.grid().scrollToCell(target, field, { align, focus: true });

        this.status.set(cell ? \`Reached "\${cell.textContent?.trim()}" with align \${align}; the cell has the focus.\` : 'That cell is not in the grid.');
    }
}`
    };
}
