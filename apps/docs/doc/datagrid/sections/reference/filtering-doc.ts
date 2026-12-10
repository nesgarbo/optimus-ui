import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'dg-reference-filtering-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The rules behind the filtering pages, for the cases they leave out. Start with <a [routerLink]="'/datagrid/filtering'" fragment="overview" class="doc-link">Filtering</a>.</p>
            <h3 id="filtering-global-filter">Global filter</h3>
            <p>See <a [routerLink]="'/datagrid/filtering'" fragment="global-filter" class="doc-link">Global Filter</a>.</p>
            <p>How the search box of the whole grid reads its columns.</p>
            <ul>
                <li><i>globalFilter</i> is a model: bind <i>[(globalFilter)]</i> to own the text. The toolbar search, <i>setGlobalFilter(text)</i> and <i>clearFilters()</i> write the new text to it.</li>
                <li>Each column is searched in the text its cells show, so a formatted price matches <i>$1,250.50</i>, <i>1,250</i> or <i>1250</i>, and a date column matches its formatted date.</li>
                <li>A boolean column matches the text it shows, <i>Yes</i> or <i>No</i> by default, and the words <i>true</i> and <i>false</i>.</li>
                <li>Columns of a columnar source without a <i>valueFormatter</i> are searched by their raw value.</li>
                <li>A plain number or boolean column, with no <i>format</i> and no <i>valueFormatter</i>, is skipped for text it cannot show. The grid reads every formatted column and date column.</li>
            </ul>
            <h3 id="filtering-match-modes">Match modes</h3>
            <p>See <a [routerLink]="'/datagrid/filtering'" fragment="match-modes" class="doc-link">Match Modes</a>.</p>
            <ul>
                <li>A <i>valueGetter</i> that throws reads as an empty cell for that row, and the grid reports the error once.</li>
                <li>A mode that is neither built in nor registered matches no row, and the grid reports it once through <i>reportError</i>. So does <i>custom</i> while no function is registered under that name.</li>
                <li>A filter function that throws counts that row as no match, and the grid reports it once.</li>
                <li><i>registerFunction(name, fn)</i> on the filter plugin returns a function that removes the mode. <i>filterPlugin(&#123; functions &#125;)</i> registers them up front.</li>
                <li>A filter that uses a function runs on the main thread, in slices, because a function cannot move to a worker.</li>
            </ul>
            <h3 id="filtering-filter-delay">Filter delay</h3>
            <p>See <a [routerLink]="'/datagrid/filtering'" fragment="column-filter" class="doc-link">Custom Column Filter</a>.</p>
            <ul>
                <li><i>filterDelay</i> defaults to 0 over rows in memory and 250 ms over rows from a server. Raise it for very large data in memory.</li>
                <li><i>setMatchMode</i> applies at once, and so does <i>set</i> when a match mode is its second argument.</li>
            </ul>
            <h3 id="filtering-row-filter">Row filter</h3>
            <p>See <a [routerLink]="'/datagrid/filtering'" fragment="model" class="doc-link">Filters as a Model</a>.</p>
            <ul>
                <li>The row filter runs after the column filters, once for each row they kept, so a narrow column filter makes it cheaper.</li>
                <li>Its result is kept: sorting, paging and scrolling do not call it again, and a write to a cell does.</li>
                <li>A row for which it throws is not shown, and the grid reports the error once.</li>
            </ul>
            <h3 id="filtering-filter-query-and-builder">Filter query and builder</h3>
            <p>See <a [routerLink]="'/datagrid/filtering'" fragment="query" class="doc-link">Filter Query</a>.</p>
            <ul>
                <li><i>setFilterQuery(query)</i> and <i>getFilterQuery()</i> on the filter plugin's API set and read the query from code.</li>
                <li>The builder's <i>move(from, to)</i> puts an item before the index <i>to</i> names and returns where it landed. <i>canMove</i> and <i>moves(path)</i> say where an item can go.</li>
                <li><i>start</i>, <i>over</i>, <i>drop</i> and <i>end</i> bind a drag, and <i>dragged</i> and <i>dropTarget</i> describe it for drawing.</li>
                <li>The builder part also takes <i>className</i>.</li>
            </ul>
            <h3 id="filtering-set-filter">Set filter</h3>
            <p>See <a [routerLink]="'/datagrid/filtering'" fragment="set-filter" class="doc-link">Set Filter</a>.</p>
            <ul>
                <li>The list is virtual: only the options in view are in the document, whatever the number of values.</li>
                <li>A column of a million rows is read in slices of a few milliseconds while the filter opens, and the status line says "Loading values".</li>
                <li>With the worker plugin, a column of more than a few thousand distinct texts is counted and ranked in the worker.</li>
                <li>Before a search narrows the list, the part writes its full height to <i>--px-data-grid-set-filter-list-height</i>. A custom set filter can use it as <i>min-height</i> so the buttons under the list do not jump.</li>
                <li>
                    <i>distinctValues(engine, field, &#123; otherFilters &#125;)</i> returns a list read by position: <i>length</i>, <i>value(i)</i>, <i>text(i)</i>, <i>count(i)</i>, <i>indexOf(value)</i>, <i>search(text)</i>, <i>blanks</i>,
                    <i>rows</i> and <i>counted</i>.
                </li>
            </ul>
            <h3 id="filtering-search-and-replace">Search and replace</h3>
            <p>See <a [routerLink]="'/datagrid/filtering'" fragment="find-replace" class="doc-link">Find and Replace</a>.</p>
            <ul>
                <li>A search reads the formatted text of every cell, so its cost is rows times fields. Up to two million cells it reads them in the call and <i>search</i> returns the full count.</li>
                <li>Past that it reads a few milliseconds at a time: <i>searchState().scanning</i> is true, and <i>whenScanned()</i> on the search plugin resolves with the final count.</li>
                <li>A new search or <i>clearSearch()</i> stops the one in progress, and <i>replaceAllMatches</i> writes nothing until every match is known.</li>
                <li>A replaced cell is parsed and validated for its column and reaches <i>cellEdit</i> with origin <i>replace</i>. With <i>historyPlugin()</i> a replace all is one undo step.</li>
                <li>A text cell whose formatter shows other text than its value is skipped without a <i>valueParser</i>, and <i>replacements</i> lists it with <i>unwritable: true</i>.</li>
            </ul>
            <h3 id="filtering-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="overview" class="doc-link">Filtering</a></li>
                <li><a [routerLink]="'/datagrid/reference'" fragment="selection" class="doc-link">Selection details</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgReferenceFilteringDoc {}
