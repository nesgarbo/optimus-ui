import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-data-binding-reading-rows-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>A row template and the row events hand over a row. With an array of objects it is the original object. With a columnar source it is a temporary one that must be copied to be kept.</p>
            <h3 id="reading-rows-rows-from-an-array-of-objects">Rows from an array of objects</h3>
            <p>
                The <i>item</i> of a row template is the object from the array, and so is the <i>data</i> of <i>(rowClick)</i> and the other <a [routerLink]="'/datagrid/rows'" fragment="events" class="doc-link">row events</a>. Do not change it; set a
                new array instead, see <a [routerLink]="'/datagrid/data-binding'" fragment="updating-data" class="doc-link">Updating data</a>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="reading-rows-reading-a-row-back">Reading a row back</h3>
            <p>
                With a <a [routerLink]="'/datagrid/data-binding'" fragment="columnar-sources" class="doc-link">columnar source</a> a cell reads its value from the arrays and needs no row. The template's <i>item</i> is a proxy that reads the arrays
                when a property is read.
            </p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Do not store <i>item</i>. To keep a row, copy it:</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>keepRow(item)</i> from <i>&#64;primeui/angular-datagrid</i> does the same where only an <i>unknown</i> is at hand. It returns the plain object of a proxy and any other value as it is.</p>
            <h3 id="reading-rows-finding-a-row-by-key">Finding a row by key</h3>
            <p>Two methods of the root go from a key to a row:</p>
            <ul>
                <li>
                    <i>getViewIndex(key)</i> gives the place of the row in what the grid shows now, or -1 when no shown row has that key. Pass it to <i>getRowElement</i> or <i>focusCell</i>. To scroll to a row by key, pass <i>&#123; key &#125;</i> to
                    <i>scrollToRow</i>.
                </li>
                <li><i>getRowData(key)</i> gives the row object, also one a filter hides, or <i>undefined</i> for an unknown key.</li>
            </ul>
        </app-docsectiontext>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                A columnar source has no row objects, so <i>getRowData</i> gives <i>undefined</i> there. Use <i>getViewIndex</i> and read the values of that row as
                <a [routerLink]="'/datagrid/data-binding'" fragment="columnar-sources" class="doc-link">Columnar sources</a> shows.
            </p>
            <h3 id="reading-rows-details">Details</h3>
            <ul>
                <li><i>getViewIndex</i> counts rows after sorting, filtering and grouping.</li>
                <li>Lookups by key cost no scan on a large source; see Row lookup by key.</li>
                <li>Methods that take a key, such as <i>focusCell</i> and <i>setCellValue</i>, do the lookup themselves.</li>
                <li>Row proxies and event objects of a columnar source are under <a [routerLink]="'/datagrid/reference'" fragment="data" class="doc-link">Data details</a>.</li>
            </ul>
            <h3 id="reading-rows-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/rows'" fragment="events" class="doc-link">Row events</a></li>
                <li>Row lookup by key</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgDataBindingReadingRowsDoc {
    readonly code1: Code = {
        html: `<p-data-grid-row *pDataGridRowDef="let order of orders()">
    <p-data-grid-cell field="customer">{{ order.customer }} ({{ order.status }})</p-data-grid-cell>
</p-data-grid-row>`
    };
    readonly code2: Code = {
        html: `<p-data-grid-row *pDataGridRowDef="let item of source">
    <p-data-grid-cell field="name">{{ item.name }} ({{ item.category }})</p-data-grid-cell>
</p-data-grid-row>`
    };
    readonly code3: Code = {
        typescript: `const saved = item.toObject();
const savedFromUnknown = keepRow(value);`
    };
    readonly code4: Code = {
        typescript: `if (grid.getViewIndex(1234) >= 0) await grid.scrollToRow({ key: 1234 });

const order = grid.getRowData(1234);`
    };
}
