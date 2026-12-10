import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'dg-reference-rows-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Start with <a [routerLink]="'/datagrid/footer'" fragment="overview" class="doc-link">Footer</a> or <a [routerLink]="'/datagrid/frozen-rows'" fragment="overview" class="doc-link">Frozen rows</a>.</p>
            <h3 id="rows-footer-rows">Footer rows</h3>
            <p>See <a [routerLink]="'/datagrid/footer'" fragment="footer-rows" class="doc-link">Footer Rows</a>.</p>
            <ul>
                <li>Footer rows are not data: they are not selected or edited.</li>
                <li>A cell in a frozen zone sticks with its column.</li>
                <li>Footer rows scroll sideways with the columns.</li>
                <li>Each footer row has the track list of the header row, so a total sits under its column when the grid scrolls sideways.</li>
                <li>A footer cell is drawn only while its columns are in view, so a footer under 1,000 columns costs what the visible columns cost.</li>
                <li><i>aria-rowcount</i> counts footer rows, and their <i>aria-rowindex</i> follows the last row of the view.</li>
                <li>The first cell of <i>p-data-grid-footer-row</i> holds the label and stays at the start edge while the columns scroll.</li>
            </ul>
            <h3 id="rows-group-footers">Group footers</h3>
            <p>See <a [routerLink]="'/datagrid/footer'" fragment="group-footer" class="doc-link">Group Footers</a>.</p>
            <ul>
                <li>The label cell stays at the start edge while the columns scroll. The aggregate cells stay as they are.</li>
                <li>A group footer is a row of the view, so it counts in <i>aria-rowindex</i> and <i>aria-rowcount</i>, and the keyboard moves through it.</li>
                <li><i>toggle</i> ignores it, and it does not move the group's rows.</li>
            </ul>
            <h3 id="rows-header-and-footer-regions">Header and footer regions</h3>
            <p>See <a [routerLink]="'/datagrid/footer'" fragment="overview" class="doc-link">Footer</a>.</p>
            <ul>
                <li>The regions hold application content, and the grid does not read them.</li>
            </ul>
            <h3 id="rows-frozen-rows">Frozen rows</h3>
            <p>See <a [routerLink]="'/datagrid/frozen-rows'" fragment="overview" class="doc-link">Frozen Rows</a>.</p>
            <ul>
                <li>A frozen row appears once, not again among the scrolling rows.</li>
                <li>Frozen rows work like any row: the keyboard moves through them, and they are selected and edited like any row.</li>
                <li>Frozen rows are drawn however far the grid has scrolled and however many rows it holds.</li>
                <li><i>aria-rowindex</i> counts frozen rows first. The <i>index</i> the row template receives is 0, 1, and so on.</li>
                <li>Frozen columns and frozen rows work together.</li>
                <li>
                    Export and copy write the rows frozen at the top first, the rows frozen at the bottom last, and every other row once. The <i>view</i> and <i>page</i> scopes agree, and a selection export or a copy includes the frozen rows that are
                    selected.
                </li>
                <li>With groups, a tree or detail panels the frozen rows keep their place among the other rows in the export.</li>
            </ul>
            <h3 id="rows-rows-at-the-bottom">Rows at the bottom</h3>
            <p>See <a [routerLink]="'/datagrid/frozen-rows'" fragment="bottom" class="doc-link">Rows at the Bottom</a>.</p>
            <ul>
                <li><i>aria-rowindex</i> counts the bottom rows last.</li>
                <li>Both inputs can be set on one grid: a total at the top and the compared rows at the bottom.</li>
            </ul>
            <h3 id="rows-frozen-rows-with-other-features">Frozen rows with other features</h3>
            <p>See <a [routerLink]="'/datagrid/frozen-rows'" fragment="with-features" class="doc-link">Frozen Rows with Other Features</a>.</p>
            <ul>
                <li>In a plain grid with a paginator the frozen rows are taken out before the pages are cut, so every page holds its full number of other rows and the paginator counts only those.</li>
                <li>With groups, a tree or detail panels the frozen rows stay in the flow, so a frozen row counts toward the page it falls on.</li>
                <li>The frozen row above is a plain row: it has no level and no toggle of a group or a node.</li>
                <li>Rows frozen at the bottom are shown under the groups in the same way.</li>
                <li>Frozen rows work in a grid with <i>groupPlugin()</i>, <i>treePlugin()</i> or <i>detailPlugin()</i>, and while the pivot is on.</li>
            </ul>
            <h3 id="rows-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/footer'" fragment="overview" class="doc-link">Footer</a></li>
                <li><a [routerLink]="'/datagrid/frozen-rows'" fragment="overview" class="doc-link">Frozen rows</a></li>
                <li><a [routerLink]="'/datagrid/reference'" fragment="columns" class="doc-link">Column details</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgReferenceRowsDoc {}
