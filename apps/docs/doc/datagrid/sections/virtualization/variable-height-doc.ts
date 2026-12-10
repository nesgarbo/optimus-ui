import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesRowsRowHeightFunctionDemo } from '../../demos/features-rows-row-height-function-demo';
import { DgFeaturesRowsAutoRowHeightDemo } from '../../demos/features-rows-auto-row-height-demo';

@Component({
    selector: 'dg-virtualization-variable-height-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesRowsRowHeightFunctionDemo, DgFeaturesRowsAutoRowHeightDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p><i>rowHeight</i> takes a function or <i>auto</i> for this.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th><i>rowHeight</i></th>
                            <th>Each row is</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>a number</td>
                            <td>that many pixels tall (the default, 40)</td>
                        </tr>
                        <tr>
                            <td><i>(item, index) =&gt; px</i></td>
                            <td>as tall as the function says; <i>null</i> or nothing: a plain row</td>
                        </tr>
                        <tr>
                            <td><i>auto</i></td>
                            <td>as tall as its content, measured once it is rendered</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>Use a function when the height follows from the data. Use <i>auto</i> when only the browser knows it, because text wraps.</p>
            <h3 id="variable-height-a-height-from-a-function">A height from a function</h3>
            <p>Show stock notes adds a second line under the product name for products that are not in stock, and those rows become 64 pixels tall. Turn it on and off, then type a row number and press Scroll to row.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-row-height-function-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The grid calls the function once per row and keeps the answer, so a sort or a filter lays out the same heights without asking again. Call <i>resetRowHeights()</i> when the function reads other state that changed.</p>
            <h3 id="variable-height-a-height-from-the-content">A height from the content</h3>
            <p>The Description column wraps. Pick another width in Description column and the rows grow and shrink while the row in view stays in place.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-auto-row-height-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                With <i>auto</i> a row is as tall as its tallest cell and never shorter than a plain row. Give the cells that wrap <i>white-space: normal</i>. A row not rendered yet counts as <i>estimatedRowHeight</i>, so pick a value close to a
                typical row.
            </p>
            <h3 id="variable-height-what-still-works">What still works</h3>
            <ul>
                <li><i>scrollToRow</i> lands on the exact row, and <i>Page Up</i> and <i>Page Down</i> move by the height of the viewport.</li>
                <li>Frozen rows, group rows, detail panels and cells merged by <i>rowSpanField</i> (<a [routerLink]="'/datagrid/spans'" fragment="overview" class="doc-link">spans</a>) take their place among the rows.</li>
                <li>Sorts and filters slide rows by their own heights (<a [routerLink]="'/datagrid/more'" fragment="motion" class="doc-link">motion</a>).</li>
                <li>Rows added above the view by a transaction keep the top row in place (scrollAnchoring).</li>
                <li>Above the height limit the scroll range is scaled; see <a [routerLink]="'/datagrid/virtualization'" fragment="many-rows" class="doc-link">Many rows</a>.</li>
            </ul>
            <h3 id="variable-height-client-data-only">Client data only</h3>
            <p>A height per row needs <i>dataMode="client"</i>. In the other modes the grid must place rows the server has not sent yet, so it keeps one height. For server data, give every row the same height.</p>
            <h3 id="variable-height-details">Details</h3>
            <ul>
                <li>Measured heights stay with the row through sorts and filters, and a row whose content changes size reports again.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgVirtualizationVariableHeightDoc {
    readonly code1: Code = {
        typescript: `export class StockNotes {
    readonly notes = signal(false);
    readonly heightOf = (item: Product) => (this.notes() && item.status !== 'In Stock' ? 64 : 40);
}`
    };
    readonly code2: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" [rowHeight]="heightOf" ariaLabel="Stock notes">...</p-data-grid-root>` };
    readonly code3: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" rowHeight="auto" [estimatedRowHeight]="72" ariaLabel="Product descriptions">...</p-data-grid-root>` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts, type DataGridRoot } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-row-height-function-demo',
    imports: [DataGridParts, FormsModule, ButtonDirective, Checkbox, InputNumber],
    standalone: true,
    template: \`
        <div class="flex flex-wrap items-center gap-3 mb-3">
            <label class="flex flex-wrap items-center gap-2"><p-checkbox [binary]="true" [ngModel]="notes()" (ngModelChange)="toggleNotes($event)" /> Show stock notes</label>
            <label for="row-height-function-target">Row</label>
            <p-inputnumber inputId="row-height-function-target" [min]="1" [max]="rows.length" [ngModel]="target()" (ngModelChange)="target.set($event ?? 1)" />
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="go()">Scroll to row</button>
        </div>
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" ariaLabel="Stock notes" [rowHeight]="heightOf">
            <p-data-grid-table-container [style.height.px]="360">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="280"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="status" [flex]="1" [minWidth]="140"><p-data-grid-thead-title>Status</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="quantity" dataType="number" [flex]="1" [minWidth]="120"><p-data-grid-thead-title>Quantity</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
                            <p-data-grid-cell field="name">
                                <span class="flex flex-col justify-center h-full">
                                    <span class="name">{{ item.name }}</span>
                                    @if (notes() && item.status !== 'In Stock') {
                                        <span class="note text-sm">Reorder from {{ item.supplier }}, {{ item.quantity }} left</span>
                                    }
                                </span>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="status" />
                            <p-data-grid-cell field="quantity" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class RowHeightFunctionDemo {
    readonly rows: Product[] = createProducts(100_000);
    readonly notes = signal(true);
    readonly target = signal(50_000);
    private readonly grid = viewChild.required<DataGridRoot<Product>>('grid');

    readonly heightOf = (item: Product) => (this.notes() && item.status !== 'In Stock' ? 64 : 40);

    toggleNotes(on: boolean): void {
        this.notes.set(on);
        this.grid().resetRowHeights();
    }

    go(): void {
        void this.grid().scrollToRow(Math.max(0, Math.min(this.rows.length, this.target()) - 1));
    }
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts, type DataGridRoot } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { Select } from '@openng/optimus-ui/select';
import { createProducts, describeProduct, type Product } from '../data/products';

type Described = Product & { description: string };

@Component({
    selector: 'data-grid-auto-row-height-demo',
    imports: [DataGridParts, FormsModule, ButtonDirective, InputNumber, Select],
    standalone: true,
    template: \`
        <div class="flex flex-wrap items-center gap-3 mb-3">
            <label class="flex flex-wrap items-center gap-2">
                Description column
                <p-select ariaLabel="Description column" [options]="widthOptions" optionLabel="label" optionValue="value" [ngModel]="width()" (ngModelChange)="width.set($event)" />
            </label>
            <label for="auto-row-height-target">Row</label>
            <p-inputnumber inputId="auto-row-height-target" [min]="1" [max]="rows.length" [ngModel]="target()" (ngModelChange)="target.set($event ?? 1)" />
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="go()">Scroll to row</button>
        </div>
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" ariaLabel="Product descriptions" rowHeight="auto" [estimatedRowHeight]="72">
            <p-data-grid-table-container [style.height.px]="360">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="1" [minWidth]="200"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="description" [width]="width()"><p-data-grid-thead-title>Description</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="110" [valueFormatter]="money"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="description">
                                <span class="block py-2 whitespace-normal">{{ item.description }}</span>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class AutoRowHeightDemo {
    readonly rows: Described[] = createProducts(100_000).map((product) => ({ ...product, description: describeProduct(product) }));
    readonly width = signal(360);
    readonly widthOptions = [240, 360, 520].map((value) => ({ label: \`\${value} px\`, value }));
    readonly target = signal(50_000);
    readonly money = (value: unknown) => Number(value).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
    private readonly grid = viewChild.required<DataGridRoot<Described>>('grid');

    go(): void {
        void this.grid().scrollToRow(Math.max(0, Math.min(this.rows.length, this.target()) - 1));
    }
}`
    };
}
