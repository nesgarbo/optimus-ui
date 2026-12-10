import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-pivot-sort-filter-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>A filter decides which rows are summed. A sort decides the order of the groups. Click a generated header in the <a [routerLink]="'/datagrid/pivot'" fragment="overview" class="doc-link">overview demo</a> to sort by it.</p>
            <h3 id="sort-filter-sorting">Sorting</h3>
            <p>
                A sort on a row field, or on the row group column, orders the groups by value. A sort on a generated column orders the groups at every level by that column, so a click on Q1 puts the region with the highest Q1 first. Empty cells
                follow <i>nullOrder</i>, and the grand total row stays put.
            </p>
            <p>Generated headers have a sort part by default. A template only changes the content; see <a [routerLink]="'/datagrid/pivot'" fragment="panel" class="doc-link">the pivot header</a>.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="sort-filter-filtering">Filtering</h3>
            <p>Filters apply before the pivot: <i>filters</i>, the global filter and the filter parts narrow the rows, and the totals follow. A filter on <i>year</i> equal to 2025 gives a pivot of 2025 only.</p>
            <p>
                The header cells and their filter controls are hidden in pivot mode, so put filters in a toolbar, bound to <i>globalFilter</i> or <i>filters</i>. See
                <a [routerLink]="'/datagrid/filtering'" fragment="overview" class="doc-link">Filtering</a>.
            </p>
            <h3 id="sort-filter-details">Details</h3>
            <ul>
                <li>The global filter searches the data columns even while the pivot hides them.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgPivotSortFilterDoc {
    readonly code1: Code = {
        html: `<p-data-grid-pivot-header>
    <ng-template pDataGridPivotHeaderCellDef let-title="title">
        <p-data-grid-sort><p-data-grid-thead-title>{{ title }}</p-data-grid-thead-title></p-data-grid-sort>
    </ng-template>
</p-data-grid-pivot-header>`
    };
}
