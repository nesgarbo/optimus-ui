import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-spans-body-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Give a body cell a <i>colSpan</i> when a row has something to say across columns, or let a function decide the spans.</p>
            <h3 id="body-a-cell-that-covers-columns">A cell that covers columns</h3>
            <p>Write the row's cells by hand and give one a <i>colSpan</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Do not write the cells the span covers. A condition in the row template, as the demo on the <a [routerLink]="'/datagrid/spans'" fragment="overview" class="doc-link">overview</a> does, picks between one wide cell and the usual cells.
            </p>
            <h3 id="body-spans-from-a-function">Spans from a function</h3>
            <p>
                When a rule decides the span, give the root a <i>cellSpan</i> function. It gets the row, the column's field and the row's index in the view, and returns <i>&#123; rowSpan, colSpan &#125;</i> or nothing. A cell's own <i>colSpan</i> or
                <i>rowSpan</i> input wins over it.
            </p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                In the demo, products are sorted by category and each carries <i>run</i>, the rows left in its category. The function gives Category a <i>rowSpan</i> of <i>run</i>, and an Out of Stock status a <i>colSpan</i> of 2. For a run that
                began above the visible rows, return the rest of the run from each of its rows, as <i>daysLeftInWeek</i> does.
            </p>
            <h3 id="body-details">Details</h3>
            <ul>
                <li>A span stops at the last row, a group header, a detail panel and the edge of its frozen group.</li>
                <li>Keep <i>cellSpan</i> cheap and stable between renders; the index follows the order on screen, so a sort changes which rows a span joins.</li>
            </ul>
            <h3 id="body-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/spans'" fragment="rowspan" class="doc-link">Merging rows by value</a></li>
                <li><a [routerLink]="'/datagrid/spans'" fragment="overview" class="doc-link">Spans</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgSpansBodyDoc {
    readonly code1: Code = {
        html: `<p-data-grid-row>
    <p-data-grid-cell field="name" [colSpan]="2">{{ item.name }} ({{ item.code }})</p-data-grid-cell>
    <p-data-grid-cell field="price" />
</p-data-grid-row>`
    };
    readonly code2: Code = {
        typescript: `import type { DataGridCellSpan } from '@primeui/angular-datagrid';

export class OrdersPage {
    readonly spans: DataGridCellSpan<Order> = (order, field) => {
        if (field === 'note' && order.note) return { colSpan: 3 };
        if (field === 'week') return { rowSpan: order.daysLeftInWeek };

        return null;
    };
}`
    };
    readonly code3: Code = { html: `<p-data-grid-root [data]="orders" dataKey="id" [cellSpan]="spans"> ... </p-data-grid-root>` };
}
