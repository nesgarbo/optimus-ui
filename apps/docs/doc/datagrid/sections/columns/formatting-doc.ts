import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesColumnsFormattingDemo } from '../../demos/features-columns-formatting-demo';
import { DgFeaturesColumnsRevealTruncatedDemo } from '../../demos/features-columns-reveal-truncated-demo';

@Component({
    selector: 'dg-columns-formatting-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesColumnsFormattingDemo, DgFeaturesColumnsRevealTruncatedDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="formatting-number-and-date-formats">Number and date formats</h3>
            <p>
                <i>format</i> on a header cell takes the options of <i>Intl.NumberFormat</i> for a number column and of <i>Intl.DateTimeFormat</i> for a date column. The grid applies them in its own <i>locale</i>, so a currency column follows the way
                that locale writes money.
            </p>
            <p>Change the locale in the demo: the separators, the date order and the currency symbol follow, and the code does not change.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-formatting-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The body cell needs no content, so it stays plain text. Group row totals and the footer use the same options. Keep the options in a field, not in the template, so the column gets the same object each time.</p>
            <h3 id="formatting-when-the-text-depends-on-the-row">When the text depends on the row</h3>
            <p><i>valueFormatter</i> is <i>(value, row, context) =&gt; string</i> and wins over <i>format</i>. Use it when the text depends on more than the value, as Stock does in the demo. Margin is a <i>valueGetter</i> shown as a percent.</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>An empty cell reaches the formatter with <i>value</i> as <i>null</i>, so it can return a placeholder such as <i>n/a</i>. The row keeps its value; only the text changes.</p>
            <h3 id="formatting-formatting-inside-a-cell-template">Formatting inside a cell template</h3>
            <p>
                A value formatted by hand inside a cell, such as a <i>currency</i> pipe or a <i>toFixed</i> call, changes only the screen. Copy, export, the global search and screen readers still use the column's own value, so they show
                <i>1299.5</i> where the cell shows <i>$1,299.50</i>. Set <i>format</i> or <i>valueFormatter</i> on the column instead.
            </p>
            <p>
                When the cell wraps the text in markup, read <i>formatted</i> from the cell context. A <i>pDataGridCellTemplate</i> inside <i>p-data-grid-cell</i> receives <i>value</i>, <i>formatted</i>, <i>item</i>, <i>index</i> and <i>field</i>:
                <i>value</i> is the raw value and <i>formatted</i> is the text the grid copies and exports. Margin in the demo colors a tag by <i>value</i> and writes <i>formatted</i>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>A component inside a cell reads the same context with <i>injectDataGridCell()</i>, whose signals follow the row the cell shows.</p>
        </app-docsectiontext>
        <app-code [code]="code5" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="formatting-text-that-does-not-fit">Text that does not fit</h3>
            <p>
                A cell keeps its text on one line and ends it with an ellipsis when the column is too narrow. Add <i>revealTruncated</i> on the root and <i>revealTruncatedPlugin()</i> to <i>plugins</i>, and the whole text shows over the neighbouring
                cells while the pointer or the focus is on the cell.
            </p>
        </app-docsectiontext>
        <app-code [code]="code6" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Point at a name or a description in the demo, or arrow onto one.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-reveal-truncated-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                To wrap the text instead, make the rows taller and set a <i>line-height</i>, as <a [routerLink]="'/datagrid/rows'" fragment="styling" class="doc-link">Gridlines, stripes and row classes</a> explains, or let rows measure themselves
                with <a [routerLink]="'/datagrid/virtualization'" fragment="variable-height" class="doc-link">automatic row height</a>. The header row has its own setting:
                <a [routerLink]="'/datagrid/columns'" fragment="header" class="doc-link">Header row height</a>.
            </p>
            <h3 id="formatting-details">Details</h3>
            <ul>
                <li><i>valueFormatter</i> also runs for text with no row, such as filter options and totals, so read the row as <i>row?.status</i>.</li>
                <li>A value of <i>null</i> also arrives for a missing field, so check it before calling a method on it.</li>
                <li>A formatter that throws breaks neither the grid nor an export.</li>
                <li>A group row or footer with no total stays empty.</li>
                <li>The rest is in <a [routerLink]="'/datagrid/reference'" fragment="columns" class="doc-link">Formatting details</a>.</li>
            </ul>
            <h3 id="formatting-api">API</h3>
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
                            <td><i>format</i></td>
                            <td>Header cell input</td>
                            <td><i>Intl.NumberFormat</i> or <i>Intl.DateTimeFormat</i> options, by <i>dataType</i></td>
                        </tr>
                        <tr>
                            <td><i>valueFormatter</i></td>
                            <td>Header cell input</td>
                            <td><i>(value, row, context) =&gt; string</i>; wins over <i>format</i></td>
                        </tr>
                        <tr>
                            <td><i>revealTruncated</i></td>
                            <td>Root input</td>
                            <td>Shows the whole text of a cut off cell; needs <i>revealTruncatedPlugin()</i></td>
                        </tr>
                        <tr>
                            <td><i>injectDataGridCell()</i></td>
                            <td>Function</td>
                            <td>The cell context, <i>&#123; value, formatted, item, index, field &#125;</i>, as signals</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="formatting-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/columns'" fragment="header" class="doc-link">Header Options</a></li>
                <li><a [routerLink]="'/datagrid/rows'" fragment="styling" class="doc-link">Gridlines and Stripes</a></li>
                <li><a [routerLink]="'/datagrid/virtualization'" fragment="variable-height" class="doc-link">Variable Row Height</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgColumnsFormattingDoc {
    readonly code1: Code = {
        html: `<p-data-grid-thead-cell field="price" dataType="number" [format]="money" />
<p-data-grid-thead-cell field="created" dataType="date" [format]="shortDate" />
...
<p-data-grid-cell field="price" />`
    };
    readonly code2: Code = {
        typescript: `readonly money = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } as const;
readonly shortDate = { dateStyle: 'medium' } as const;`
    };
    readonly code3: Code = { typescript: `readonly stock = (value: number | null, row?: Product) => (row?.status === 'Out of Stock' ? 'Sold out' : value == null ? '' : \`\${value} units\`);` };
    readonly code4: Code = {
        html: `<p-data-grid-cell field="margin">
    <ng-template pDataGridCellTemplate let-value="value" let-formatted="formatted">
        <span class="margin" [class.low]="$any(value) < 0.25">{{ formatted }}</span>
    </ng-template>
</p-data-grid-cell>`
    };
    readonly code5: Code = {
        typescript: `@Component({
    selector: 'app-margin',
    template: \`<span class="margin" [class.low]="$any(cell.value()) < 0.25">{{ cell.formatted() }}</span>\`
})
export class Margin {
    readonly cell = injectDataGridCell<Product>();
}`
    };
    readonly code6: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products" [plugins]="plugins" [revealTruncated]="true">...</p-data-grid-root>` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { Select } from '@openng/optimus-ui/select';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-formatting-demo',
    imports: [DataGridParts, FormsModule, Select],
    standalone: true,
    template: \`
        <label class="flex items-center gap-3 mb-3">
            Locale
            <p-select ariaLabel="Locale" [options]="locales" optionLabel="label" optionValue="value" [ngModel]="locale()" (ngModelChange)="locale.set($event)" />
        </label>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products with formatted numbers and dates" [locale]="locale()">
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="170">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [format]="money" [flex]="1" [minWidth]="120">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="margin" dataType="number" [valueGetter]="margin" [format]="percent" [flex]="1" [minWidth]="110">
                                <p-data-grid-thead-title>Margin</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="quantity" dataType="number" [valueFormatter]="stock" [flex]="1" [minWidth]="130">
                                <p-data-grid-thead-title>Stock</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="created" dataType="date" [format]="shortDate" [flex]="1" [minWidth]="140">
                                <p-data-grid-thead-title>Created</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="price" />
                            <p-data-grid-cell field="margin" />
                            <p-data-grid-cell field="quantity" />
                            <p-data-grid-cell field="created" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FormattingDemo {
    readonly rows: Product[] = createProducts(2_000);
    readonly locales = [
        { label: 'English (United States)', value: 'en-US' },
        { label: 'German (Germany)', value: 'de-DE' },
        { label: 'Japanese (Japan)', value: 'ja-JP' }
    ];
    readonly locale = signal('en-US');
    readonly money = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } as const;
    readonly percent = { style: 'percent', maximumFractionDigits: 1 } as const;
    readonly shortDate = { dateStyle: 'medium' } as const;
    readonly margin = (row: Product) => (row.price - row.cost) / row.price;
    readonly stock = (value: number | null, row?: Product) => (row?.status === 'Out of Stock' ? 'Sold out' : value == null ? '' : \`\${value} units\`);
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts, revealTruncatedPlugin } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-reveal-truncated-demo',
    imports: [DataGridParts],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Products in narrow columns" [revealTruncated]="true">
            <p-data-grid-table-container [style.height.px]="300">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [width]="110">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="description" [width]="160">
                                <p-data-grid-thead-title>Description</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [width]="90">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="description" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class RevealTruncatedDemo {
    readonly plugins = [revealTruncatedPlugin()];
    readonly rows: Array<Product & { description: string }> = createProducts(500).map((product) => ({ ...product, description: \`\${product.name} by \${product.brand}, \${product.category.toLowerCase()} for every day\` }));
}`
    };
}
