import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'dg-pagination-with-features-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The page is cut after the other features have worked, so each sees the whole view first.</p>
            <h3 id="with-features-sorting-and-filtering">Sorting and filtering</h3>
            <p>
                Sort and filter apply to all rows, then the page is cut. A new sort or filter goes back to page 0, as a change of the rows per page does, so the first rows of the new order are in view. A page the application sets together with the
                sort, as a restored state does, is kept. When rows are removed and the page no longer exists, the grid shows the last page that does.
            </p>
            <h3 id="with-features-grouping">Grouping</h3>
            <p>
                A page cuts through group rows: a group header can be on one page and its rows on the next. Opening a group does not change the page number. The page report counts group rows, so 39 accounts in 6 groups read "1 to 45 of 45", while the
                <a [routerLink]="'/datagrid/more'" fragment="status-bar" class="doc-link">status bar</a> counts 39.
            </p>
            <h3 id="with-features-trees">Trees</h3>
            <p><i>rows</i> counts root nodes and a page keeps each root with its open descendants. See <a [routerLink]="'/datagrid/pagination'" fragment="row-indices" class="doc-link">row indices</a>.</p>
            <h3 id="with-features-detail-panels">Detail panels</h3>
            <p>Detail panels open inside the page.</p>
            <h3 id="with-features-virtual-scrolling">Virtual scrolling</h3>
            <p>Virtual scrolling stays on inside a page.</p>
            <h3 id="with-features-server-data">Server data</h3>
            <p><i>dataMode="server"</i> and <i>infinite</i> work with a paginator. For one page per request, see <a [routerLink]="'/datagrid/pagination'" fragment="server" class="doc-link">Server pages</a>.</p>
            <h3 id="with-features-status-bar">Status bar</h3>
            <p>The status bar's <i>rowCount</i> is the whole view. Its <i>page</i>, <i>pageCount</i>, <i>first</i> and <i>rows</i> describe the page.</p>
        </app-docsectiontext>
    `
})
export class DgPaginationWithFeaturesDoc {}
