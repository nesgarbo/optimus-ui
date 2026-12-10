import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-rows-styling-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Gridlines, stripes and row classes help the eye follow a row across a wide grid.</p>
            <h3 id="styling-gridlines-and-striped-rows">Gridlines and striped rows</h3>
            <p><i>showGridlines</i> draws a line between the columns and around the table, and <i>stripedRows</i> shades every other row. Switch them on and off in the demo.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="styling-highlights-and-classes">Highlights and classes</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Input</th>
                            <th>Default</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>rowHover</i></td>
                            <td><i>false</i></td>
                            <td>Marks the row under the pointer with <i>data-hover</i>.</td>
                        </tr>
                        <tr>
                            <td><i>columnHover</i></td>
                            <td><i>false</i></td>
                            <td>Marks the column under the pointer with <i>data-hover</i>.</td>
                        </tr>
                        <tr>
                            <td><i>highlightOnSelect</i></td>
                            <td><i>true</i></td>
                            <td>Paints a selected row; <i>aria-selected</i> is set either way.</td>
                        </tr>
                        <tr>
                            <td><i>rowClassName</i></td>
                            <td>none</td>
                            <td><i>(data, &#123; index, props &#125;) =&gt; string</i> returns a class for a row.</td>
                        </tr>
                        <tr>
                            <td><i>rowHeight</i></td>
                            <td><i>40</i></td>
                            <td>The row height in pixels; <i>density</i> can replace it (see <a [routerLink]="'/datagrid/toolbar'" fragment="toolbar" class="doc-link">Toolbar and column menu</a>).</td>
                        </tr>
                        <tr>
                            <td><i>estimatedRowHeight</i></td>
                            <td>the row height</td>
                            <td>The height assumed for an <i>auto</i> row until it is measured.</td>
                        </tr>
                        <tr>
                            <td><i>stripedRows</i>, <i>showGridlines</i></td>
                            <td>off, off</td>
                            <td>The presentation flags. For other row sizes use <i>density</i> (<a [routerLink]="'/datagrid/reference'" fragment="theming" class="doc-link">Theming</a>).</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p><i>rowHeight</i> also takes a function of the row or <i>auto</i>, which give each row a height of its own; see <a [routerLink]="'/datagrid/virtualization'" fragment="variable-height" class="doc-link">Rows of their own heights</a>.</p>
            <h3 id="styling-classes-from-the-data">Classes from the data</h3>
            <p><i>rowClassName</i> is a function of the row that returns its class.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The class lands on the row element, so with emulated view encapsulation use <i>:host ::ng-deep</i>, as the demo on the <a [routerLink]="'/datagrid/rows'" fragment="overview" class="doc-link">Rows overview</a> does.</p>
            <p>A cell takes a class in the row template, so it can depend on the row: <i>&lt;p-data-grid-cell field="stock" [className]="item.stock &lt; 5 ? 'low' : undefined" /&gt;</i>. A header cell takes <i>className</i> too.</p>
            <h3 id="styling-line-height-in-tall-rows">Line height in tall rows</h3>
            <p>A cell's line height is the row height, so several lines in a tall row need their own <i>line-height</i>, for example <i>1.35</i>.</p>
        </app-docsectiontext>
    `
})
export class DgRowsStylingDoc {
    readonly code1: Code = { html: `<p-data-grid-root [data]="customers" dataKey="id" ariaLabel="Customers" [showGridlines]="true" [stripedRows]="true">...</p-data-grid-root>` };
    readonly code2: Code = { typescript: `readonly rowClass = (product: Product) => (product.quantity < 25 ? 'low-stock' : undefined);` };
    readonly code3: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products" [rowClassName]="rowClass">...</p-data-grid-root>` };
}
