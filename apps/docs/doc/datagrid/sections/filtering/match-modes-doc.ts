import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-filtering-match-modes-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>A filter is a value plus a match mode: "contains blue", "greater than 500". Every filter part takes its modes from the column's data type, so a number column offers "greater than" and a text column offers "starts with".</p>
            <p>
                Match modes appear in the filter model (<i>&#123; price: &#123; value: 500, matchMode: 'gte' &#125; &#125;</i>, see <a [routerLink]="'/datagrid/filtering'" fragment="model" class="doc-link">Filters as a model</a>), in the select of a
                <a [routerLink]="'/datagrid/filtering'" fragment="filter-menu" class="doc-link">filter menu</a> or <a [routerLink]="'/datagrid/filtering'" fragment="column-filter" class="doc-link">column filter</a>, and in a query condition (<a
                    [routerLink]="'/datagrid/filtering'"
                    fragment="query"
                    class="doc-link"
                    >Filter query</a
                >).
            </p>
            <h3 id="match-modes-modes-by-data-type">Modes by data type</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Data type</th>
                            <th>Modes offered, in this order</th>
                            <th>Default</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Text</td>
                            <td><i>startsWith</i>, <i>contains</i>, <i>notContains</i>, <i>endsWith</i>, <i>equals</i>, <i>notEquals</i>, <i>in</i>, <i>isEmpty</i>, <i>isNotEmpty</i></td>
                            <td><i>contains</i></td>
                        </tr>
                        <tr>
                            <td>Number, bigint</td>
                            <td><i>equals</i>, <i>notEquals</i>, <i>lt</i>, <i>lte</i>, <i>gt</i>, <i>gte</i>, <i>between</i>, <i>in</i>, <i>isEmpty</i>, <i>isNotEmpty</i></td>
                            <td><i>equals</i></td>
                        </tr>
                        <tr>
                            <td>Date</td>
                            <td><i>dateIs</i>, <i>dateIsNot</i>, <i>dateBefore</i>, <i>dateAfter</i>, <i>between</i>, <i>isEmpty</i>, <i>isNotEmpty</i></td>
                            <td><i>dateIs</i></td>
                        </tr>
                        <tr>
                            <td>Boolean</td>
                            <td><i>equals</i>, <i>notEquals</i></td>
                            <td><i>equals</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p><i>dateIs</i> means the same calendar day. Given a day, <i>dateBefore</i> means before that day starts and <i>dateAfter</i> means after it ends. Given a time, they compare with that moment.</p>
            <p>
                A new constraint on a column starts on the first mode offered. Two more modes are not in these lists: <i>notIn</i>, which the <a [routerLink]="'/datagrid/filtering'" fragment="set-filter" class="doc-link">set filter</a> writes, and
                <i>custom</i>, which runs a custom function. Both work in the model like any other mode.
            </p>
            <p>The labels come from the <i>matchModes</i> record of the <i>localeText</i> input. <i>FilterMatchMode</i> and <i>FilterOperator</i> are exported, for example <i>FilterMatchMode.Gte</i>, for a constant instead of a string.</p>
            <h3 id="match-modes-what-value-each-mode-takes">What value each mode takes</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Modes</th>
                            <th>Value</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>contains</i>, <i>notContains</i>, <i>startsWith</i>, <i>endsWith</i>, <i>equals</i>, <i>notEquals</i></td>
                            <td>A text, or a number or boolean for those types</td>
                        </tr>
                        <tr>
                            <td><i>lt</i>, <i>lte</i>, <i>gt</i>, <i>gte</i></td>
                            <td>A number, or a <i>Date</i> on a date column</td>
                        </tr>
                        <tr>
                            <td><i>between</i></td>
                            <td>A pair <i>[min, max]</i>, both ends included</td>
                        </tr>
                        <tr>
                            <td><i>in</i>, <i>notIn</i></td>
                            <td>An array of the values to match</td>
                        </tr>
                        <tr>
                            <td><i>dateIs</i>, <i>dateIsNot</i>, <i>dateBefore</i>, <i>dateAfter</i></td>
                            <td>A <i>Date</i>, or a text that reads as a date</td>
                        </tr>
                        <tr>
                            <td><i>isEmpty</i>, <i>isNotEmpty</i></td>
                            <td>None; the value is ignored and the rule always applies</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                A rule whose value is empty does not filter, so a half-filled filter leaves every row in. Empty means <i>null</i>, <i>undefined</i> or <i>''</i> for a single value, a pair with an end missing for <i>between</i>, and an empty array for
                <i>in</i> and <i>notIn</i>. <i>0</i> and <i>false</i> are values.
            </p>
            <h3 id="match-modes-choosing-the-modes-a-filter-offers">Choosing the modes a filter offers</h3>
            <p>The <i>matchModeOptions</i> input of the part replaces the list with custom <i>&#123; label, value &#125;</i> options, so a price filter can offer three comparisons:</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                <i>dataType</i> on the part chooses the modes and the default one when the column does not set a type. It takes <i>string</i>, <i>number</i>, <i>date</i> and <i>boolean</i>, and <i>text</i> and <i>numeric</i> as other names for the
                first two.
            </p>
            <h3 id="match-modes-a-custom-match-function">A custom match function</h3>
            <p>Any registered name is a match mode of its own, and a filter in the model can use it like a built-in one. The function receives the cell value, the filter's value and the locale, and returns whether the row stays.</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>To let the typed API accept the name, declare it once:</p>
        </app-docsectiontext>
        <app-code [code]="code5" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="match-modes-dates">Dates</h3>
            <ul>
                <li>A date given as a day, a <i>Date</i> at midnight or a text without a time, lets a record on that day match <i>dateIs</i> only.</li>
                <li>A date held as text without a time, such as <i>'2026-03-04'</i>, is that day in the user's time zone, so <i>dateIs</i> finds it west of UTC too. A text with a time or a zone keeps it.</li>
                <li>The end of a date <i>between</i> given as a day takes that whole day. An end with a time of its own is kept as it is.</li>
                <li>A text reads as a date when it is an ISO date or time, a numeric date in the order of the root's <i>locale</i>, or text with a month name and a four digit year. Any other text, such as <i>Item 1</i>, is not a date.</li>
            </ul>
            <h3 id="match-modes-text-and-lists">Text and lists</h3>
            <ul>
                <li>Text compares without accents and in lower case, using the root's <i>locale</i>, so "élodie" matches "Elodie".</li>
                <li>A cell with no value matches the negated modes <i>notEquals</i>, <i>notContains</i> and <i>dateIsNot</i>, and no other comparison mode. <i>isEmpty</i> and <i>in</i> with a null in the list find it too.</li>
                <li><i>in</i> matches a list exactly for text and numbers, and by deep equality for objects and arrays. A null in the list matches null and undefined cells, and <i>''</i> matches only empty text.</li>
                <li>
                    The comparison is strict and an item matches only cells of its column's type: <i>'5'</i> matches no cell in a number column. The exception is a number or date column whose cells hold text: there a text item matches a cell whose
                    text reads as the same number or date, such as <i>'5'</i> and <i>'5.0'</i>.
                </li>
                <li><i>notIn</i> keeps every row whose value is not in the list; blank cells stay unless the list names them. An empty list does not filter in either mode.</li>
            </ul>
            <h3 id="match-modes-details">Details</h3>
            <ul>
                <li><i>isEmpty</i> matches cells that are <i>null</i>, <i>undefined</i> or, in a text column, <i>''</i>.</li>
                <li>
                    The model also takes <i>lt</i>, <i>lte</i>, <i>gt</i>, <i>gte</i> and <i>between</i> on a text column. They compare in the order the column sorts, so <i>lt: 'm'</i> keeps the rows that sort before <i>m</i>, and a blank cell is in
                    no range.
                </li>
                <li>A <i>valueGetter</i> that throws reads as an empty cell for that row. The grid reports the error once.</li>
                <li>A declared mode may have a label in <i>labels.matchModes</i>; without one its name is shown.</li>
                <li>A filter that names a mode that is neither built in nor registered matches no row, and the grid reports it once through <i>reportError</i>. The same holds for <i>custom</i> while no function is registered under that name.</li>
            </ul>
            <h3 id="match-modes-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="model" class="doc-link">Filters as a model</a></li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="set-filter" class="doc-link">Set filter</a></li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="filter-menu" class="doc-link">Filter menu</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgFilteringMatchModesDoc {
    readonly code1: Code = {
        typescript: `readonly priceModes = [
    { label: 'Equal to', value: 'equals' as const },
    { label: 'At least', value: 'gte' as const },
    { label: 'At most', value: 'lte' as const }
];`
    };
    readonly code2: Code = { html: `<p-data-grid-filter field="price" [matchModeOptions]="priceModes"> ... </p-data-grid-filter>` };
    readonly code3: Code = { typescript: `const unregister = grid.engine.use('filter')?.registerFunction('startsWithAny', (value: unknown, filter: unknown) => (filter as string[]).some((prefix) => String(value).startsWith(prefix)));` };
    readonly code4: Code = { typescript: `readonly filters = signal<DataGridFilterMeta>({ code: { value: ['AB', 'CD'], matchMode: 'startsWithAny' } });` };
    readonly code5: Code = {
        typescript: `declare module '@primeui/datagrid-types' {
    interface DataGridFilterMatchModes {
        startsWithAny: true;
    }
}`
    };
}
