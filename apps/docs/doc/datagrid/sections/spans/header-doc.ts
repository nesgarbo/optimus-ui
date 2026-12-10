import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-spans-header-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p><i>colSpan</i> on a header cell covers that many columns, and <i>rowSpan</i> makes it as tall as that many header rows. Use <i>rowSpan</i> for a column with no sub-column, such as Product beside the two columns under Sale Rate.</p>
            <p>A cell that only labels columns is a <i>p-data-grid-column-group-cell</i>; unlike a <i>p-data-grid-thead-cell</i> it has no <i>field</i>. A group cell starts after the header cells before it, or where the previous group cell ended.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The second row has cells for the two columns only, since Product is already in the first row. The demo on the <a [routerLink]="'/datagrid/spans'" fragment="overview" class="doc-link">overview</a> is built this way.</p>
            <h3 id="header-frozen-header-cells">Frozen header cells</h3>
            <p><i>frozen="start"</i> or <i>frozen="end"</i> on the header cell freezes the column at that edge of the writing direction, so a right to left grid mirrors it. The body cells of the column follow the header cell.</p>
            <h3 id="header-group-cells">Group cells</h3>
            <p>
                Group cells have their own pages: <a [routerLink]="'/datagrid/columns'" fragment="groups" class="doc-link">Column groups</a> for naming and spanning columns,
                <a [routerLink]="'/datagrid/columns'" fragment="tree" class="doc-link">Column tree</a> for groups that fold, and <a [routerLink]="'/datagrid/columns'" fragment="group-move" class="doc-link">Moving and resizing groups</a>.
            </p>
            <h3 id="header-details">Details</h3>
            <ul>
                <li>A <i>rowSpan</i> is <i>aria-rowspan</i> on the cell and a <i>colSpan</i> is <i>aria-colspan</i>.</li>
            </ul>
            <h3 id="header-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/spans'" fragment="overview" class="doc-link">Spans</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="frozen" class="doc-link">Frozen columns</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="groups" class="doc-link">Column groups</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgSpansHeaderDoc {
    readonly code1: Code = {
        html: `<p-data-grid-thead-row>
    <p-data-grid-thead-cell field="product" [rowSpan]="2"><p-data-grid-thead-title>Product</p-data-grid-thead-title></p-data-grid-thead-cell>
    <p-data-grid-column-group-cell [colSpan]="2">Sale Rate</p-data-grid-column-group-cell>
</p-data-grid-thead-row>
<p-data-grid-thead-row>
    <p-data-grid-thead-cell field="lastYearSale">...</p-data-grid-thead-cell>
    <p-data-grid-thead-cell field="thisYearSale">...</p-data-grid-thead-cell>
</p-data-grid-thead-row>`
    };
}
