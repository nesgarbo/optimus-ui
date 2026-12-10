import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-rows-names-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>A screen reader needs a name for the grid and for the buttons placed in its cells.</p>
            <h3 id="names-name-the-grid">Name the grid</h3>
            <p>A page with two grids needs two names. Give the root <i>ariaLabel</i>, or <i>ariaLabelledby</i> with the id of a heading on the page; a grid needs one of them.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>ariaLabelledby</i> reads the visible heading, so translating the heading translates the name. With <i>ariaLabel</i>, say what the grid shows ("Open orders"), not what it is ("Data grid").</p>
            <h3 id="names-what-the-grid-names">What the grid names</h3>
            <p>These need no added name:</p>
            <ul>
                <li><strong>Rows and cells.</strong> Each has its position, and a cell is read with its header.</li>
                <li><strong>Toggles.</strong> "Expand row Documents" for a tree node or detail panel, "Expand East" for a group.</li>
                <li><strong>Group rows.</strong> "East, 1,204 rows".</li>
                <li><strong>Selection and resizers.</strong> "Select row", "Select all rows", "Resize Price column".</li>
            </ul>
            <p>
                Translate the labels with <i>localeText</i>; see <a [routerLink]="'/datagrid/internationalization'" fragment="locale-text" class="doc-link">Texts and translations</a>.
                <a [routerLink]="'/datagrid/reference'" fragment="accessibility" class="doc-link">Accessibility</a> has the full structure.
            </p>
            <h3 id="names-buttons-in-cells">Buttons in cells</h3>
            <p>A button or link in a cell belongs to the application, so its name does too. Two rules:</p>
            <ol>
                <li><strong>Say which row.</strong> "Delete Bamboo Watch", not "Delete".</li>
                <li><strong>Contain the visible text.</strong> A button that shows "Remove" can be named "Remove Bamboo Watch from comparison", but not "Stop comparing Bamboo Watch"; otherwise voice control fails.</li>
            </ol>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>tabindex="-1"</i> keeps a thousand rows from being a thousand tab stops: the arrow keys move between cells, Enter or F2 focuses the first control, and Escape returns to the cell. Icon-only buttons need an <i>aria-label</i>.</p>
            <h3 id="names-what-the-grid-announces">What the grid announces</h3>
            <p>
                One hidden live region says what changed: a sort, the rows a filter leaves, a selection, an opened group, a committed edit, a moved column or row. Changes made through the API are not announced; see
                <a [routerLink]="'/datagrid/reference'" fragment="accessibility" class="doc-link">Accessibility</a>. Give a custom status line <i>role="status"</i>.
            </p>
            <h3 id="names-details">Details</h3>
            <ul>
                <li>The preset toolbar and paginator name their landmarks after the grid, as in "Pagination, Products".</li>
            </ul>
            <h3 id="names-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/reference'" fragment="accessibility" class="doc-link">Accessibility</a></li>
                <li><a [routerLink]="'/datagrid/internationalization'" fragment="locale-text" class="doc-link">Texts and translations</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgRowsNamesDoc {
    readonly code1: Code = {
        html: `<h3 id="products-title">Products</h3>
<p-data-grid-root [data]="rows" dataKey="id" ariaLabelledby="products-title">
    <p-data-grid-toolbar ariaLabelledby="products-title">...</p-data-grid-toolbar>
    ...
</p-data-grid-root>`
    };
    readonly code2: Code = {
        html: `<p-data-grid-cell field="compare">
    <button type="button" tabindex="-1" [attr.aria-pressed]="isCompared(item)" [attr.aria-label]="isCompared(item) ? 'Remove ' + item.name + ' from comparison' : 'Compare ' + item.name" (click)="toggle(item)">
        {{ isCompared(item) ? 'Remove' : 'Compare' }}
    </button>
</p-data-grid-cell>`
    };
}
