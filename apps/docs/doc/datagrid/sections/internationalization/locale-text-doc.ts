import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesInternationalizationGermanDemo } from '../../demos/features-internationalization-german-demo';

@Component({
    selector: 'dg-internationalization-locale-text-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesInternationalizationGermanDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The texts the grid itself shows or says, such as "No rows", "3 rows selected", the names of the sort buttons and the announcements a screen reader hears, lives in one object, <i>DataGridLocaleText</i>. Pass a custom object as
                <i>localeText</i> on the root. A text left out keeps its English default, so a translation can start with the few texts a page uses and grow.
            </p>
            <p>
                The demo is a German grid: German texts, search, sorting, selection and the status bar, over product names with umlauts and long compound words. Select two rows and read the status bar, then type a search that matches nothing to see
                the German empty message.
            </p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-german-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                <i>locale</i> and <i>localeText</i> are separate inputs: <i>localeText</i> carries the words, <i>locale</i> carries the numbers, dates, sorting and plural rules. Set both for a translated grid (<a
                    [routerLink]="'/datagrid/internationalization'"
                    fragment="locale"
                    class="doc-link"
                    >Locale</a
                >).
            </p>
            <h3 id="locale-text-what-localetext-covers">What localeText covers</h3>
            <p><i>defaultDataGridLocaleText</i> is the English object and lists every key. They fall into these groups:</p>
            <ul>
                <li><strong>Announcements</strong> read by the live region: sorting, selection, row and column moves, editing, paging, grouping, loading and exporting.</li>
                <li>The <strong>texts of the grid's own parts</strong>: the empty message, the group rows, the filter and pivot parts, the row editor and the selection checkboxes.</li>
                <li>The <strong>text of a boolean cell</strong>: <i>booleanTrue</i> and <i>booleanFalse</i>, <i>Yes</i> and <i>No</i> in English. A column with a <i>valueFormatter</i> or a cell template of its own shows what that writes.</li>
                <li>The <strong>accessible names</strong> the parts give their controls, and the value text of a resizer (<i>columnWidth</i>).</li>
            </ul>
            <p>
                Texts take placeholders in braces: <i>&#123;field&#125;</i>, <i>&#123;count&#125;</i>, <i>&#123;position&#125;</i>, <i>&#123;value&#125;</i>, <i>&#123;page&#125;</i> and the like. The comment on each key in
                <i>DataGridLocaleText</i> names its placeholders. Keep them in the translation, and the grid fills them in.
            </p>
            <h3 id="locale-text-the-ui-parts">The UI parts</h3>
            <p>
                The ready-made UI parts, such as the paginator, the toolbar, the column menu and the filter menu, are not in the package. The CLI copies them into the application, and each text they show or announce comes from <i>localeText</i>, so a
                translation on the root or in the application defaults reaches them. The keys they read, with their English defaults:
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Key</th>
                            <th>Default</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>columnCannotMove</i></td>
                            <td><i>&#123;field&#125; cannot move that way</i></td>
                        </tr>
                        <tr>
                            <td><i>firstPage</i>, <i>previousPage</i>, <i>nextPage</i></td>
                            <td><i>First page</i>, <i>Previous page</i>, <i>Next page</i></td>
                        </tr>
                        <tr>
                            <td><i>rowsPerPage</i></td>
                            <td><i>Rows per page</i></td>
                        </tr>
                        <tr>
                            <td><i>toolbar</i>, <i>pagination</i></td>
                            <td><i>Grid tools</i>, <i>Pagination</i></td>
                        </tr>
                        <tr>
                            <td><i>columnMenuFor</i></td>
                            <td><i>Column menu &#123;column&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>columnMenuDone</i></td>
                            <td><i>&#123;column&#125;, &#123;action&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>sortAscending</i>, <i>sortDescending</i></td>
                            <td><i>Sort ascending</i>, <i>Sort descending</i></td>
                        </tr>
                        <tr>
                            <td><i>groupByColumn</i>, <i>ungroupColumn</i></td>
                            <td><i>Group by this column</i>, <i>Remove from grouping</i></td>
                        </tr>
                        <tr>
                            <td><i>widenColumn</i>, <i>narrowColumn</i></td>
                            <td><i>Wider</i>, <i>Narrower</i></td>
                        </tr>
                        <tr>
                            <td><i>moveColumnEarlier</i>, <i>moveColumnLater</i></td>
                            <td><i>Move earlier</i>, <i>Move later</i></td>
                        </tr>
                        <tr>
                            <td><i>hideColumn</i>, <i>resetColumn</i></td>
                            <td><i>Hide column</i>, <i>Reset column</i></td>
                        </tr>
                        <tr>
                            <td><i>exportCsv</i>, <i>exportExcel</i></td>
                            <td><i>Export CSV</i>, <i>Export Excel</i></td>
                        </tr>
                        <tr>
                            <td><i>filterMatchAll</i>, <i>filterMatchAny</i></td>
                            <td><i>Match all</i>, <i>Match any</i></td>
                        </tr>
                        <tr>
                            <td><i>filterMenuOperator</i></td>
                            <td><i>Match all / Match any</i></td>
                        </tr>
                        <tr>
                            <td><i>filterMenuAddRule</i>, <i>filterMenuRemoveRule</i></td>
                            <td><i>Add rule</i>, <i>Remove rule &#123;index&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>filterMenuRuleMatchMode</i>, <i>filterMenuRuleValue</i></td>
                            <td><i>Rule &#123;index&#125; match mode</i>, <i>Rule &#123;index&#125; value</i></td>
                        </tr>
                        <tr>
                            <td><i>filterBuilderJoin</i></td>
                            <td><i>Join conditions with</i></td>
                        </tr>
                        <tr>
                            <td><i>filterBuilderAnd</i>, <i>filterBuilderOr</i></td>
                            <td><i>AND</i>, <i>OR</i></td>
                        </tr>
                        <tr>
                            <td><i>filterBuilderAddCondition</i>, <i>filterBuilderAddGroup</i></td>
                            <td><i>Add condition</i>, <i>Add group</i></td>
                        </tr>
                        <tr>
                            <td><i>filterBuilderEmpty</i></td>
                            <td><i>Add a condition to this group</i></td>
                        </tr>
                        <tr>
                            <td><i>filterBuilderMoveUp</i>, <i>filterBuilderMoveDown</i>, <i>filterBuilderMoveOut</i></td>
                            <td><i>Move up</i>, <i>Move down</i>, <i>Move out of the group</i></td>
                        </tr>
                        <tr>
                            <td><i>setFilterNoneChecked</i></td>
                            <td><i>Check at least one value</i></td>
                        </tr>
                        <tr>
                            <td><i>setFilterClear</i>, <i>setFilterApply</i></td>
                            <td><i>Clear</i>, <i>Apply</i></td>
                        </tr>
                        <tr>
                            <td><i>groupPanelAddColumn</i></td>
                            <td><i>Add a column</i></td>
                        </tr>
                        <tr>
                            <td><i>pivotNoFields</i></td>
                            <td><i>No fields</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>The tool panel keys are listed on <a [routerLink]="'/datagrid/toolbar'" fragment="tool-panel" class="doc-link">Tool panel</a>.</p>
            <p><i>localeText</i> does not reach the texts that PrimeNG components draw themselves, such as the month and day names of a date picker or the labels a PrimeNG paginator draws on its own. They come from the locale setting of PrimeNG.</p>
            <p>A custom part reads the same texts with <i>injectDataGridLocaleText()</i>, which returns a signal holding the defaults with the root's <i>localeText</i> on top, from <i>&#64;primeui/angular-datagrid</i>.</p>
            <h3 id="locale-text-plural-forms">Plural forms</h3>
            <p>
                A text that says how many is either a string or an object with a text for each plural category of the locale: <i>zero</i>, <i>one</i>, <i>two</i>, <i>few</i>, <i>many</i> and <i>other</i>. These keys take both: <i>rowCount</i>,
                <i>selectedCount</i>, <i>newRows</i>, <i>cellsPasted</i>, <i>cellsSkipped</i>, <i>cellsRefused</i>, <i>rowsBeyond</i>, <i>cellsCopied</i>, <i>cellsFilled</i>, <i>cellsReverted</i>, <i>groupCount</i>, <i>groupName</i>,
                <i>groupExpanded</i>, <i>exportReady</i>, <i>setFilterValueCount</i> and <i>toolPanelActiveFilters</i>. The grid picks the form with <i>Intl.PluralRules</i> for the grid's <i>locale</i>, and falls back to <i>other</i> for a category
                the object does not have.
            </p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                With these texts the row count reads "No rows" for 0, "1 row" for 1 and "1,234 rows" for 1234. A string works as well: <i>rowCountOne</i> is read for a count of one and <i>rowCountNone</i> for zero. With an object for <i>rowCount</i>,
                zero still reads <i>rowCountNone</i> and every other count, one included, reads its form. English and German need two forms, Arabic needs all six. The number in <i>&#123;count&#125;</i> is formatted with the locale, so <i>ar</i> and
                <i>de</i> print their own digits and separators.
            </p>
            <h3 id="locale-text-write-a-translation">Write a translation</h3>
            <p>The package carries the English texts only. A translation is an object in the application, typed with <i>DataGridLocaleText</i> from <i>&#64;primeui/angular-datagrid</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The choice of type is a decision about upgrades:</p>
            <ul>
                <li><i>Partial&lt;DataGridLocaleText&gt;</i> compiles after every release, and every text left out stays English. Use it to start, or for a handful of overrides.</li>
                <li><i>DataGridLocaleText</i> stops compiling when a release adds a text, until it is translated. Use it for a full translation that the compiler should keep complete.</li>
            </ul>
            <p>
                For a new language, copy <i>locale-text.de.ts</i> or <i>locale-text.ar.ts</i> from the demo folder as a start. Both are complete sets and export <i>localeTextDe</i> and <i>localeTextAr</i>. The count texts need one text per plural
                form of the language, and the German noun changes with the count (1 Zeile, 2 Zeilen).
            </p>
            <h4>Switch the language at run time</h4>
            <p><i>localeText</i> and <i>locale</i> are inputs, so a signal that holds the current pair switches the whole grid:</p>
        </app-docsectiontext>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code5" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>An empty object gives back the English defaults.</p>
            <h3 id="locale-text-for-every-grid-of-the-application">For every grid of the application</h3>
            <p>
                <i>provideDataGridDefaults</i> gives every grid below it the same texts and locale, so a German application sets them once instead of on each grid. A grid's own <i>locale</i> still wins. So does each text in its own <i>localeText</i>,
                and the texts it leaves out come from the defaults.
            </p>
        </app-docsectiontext>
        <app-code [code]="code6" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The Arabic demo in <a [routerLink]="'/datagrid/internationalization'" fragment="rtl" class="doc-link">Right to left</a> sets its texts this way, in the component's providers.</p>
            <h3 id="locale-text-all-keys">All keys</h3>
            <p>
                Every key of <i>DataGridLocaleText</i> with its English default, the part of the grid that reads it, and the placeholders its text takes. A default written as <i>one</i> and <i>other</i> is a plural object, and the key also takes a
                plain string (Plural forms). A key left out of the <i>localeText</i> input of the root keeps its default.
            </p>
            <p>A nested record is listed with dotted keys. <i>matchModes.contains</i> is the <i>contains</i> entry of the <i>matchModes</i> object, written like this:</p>
        </app-docsectiontext>
        <app-code [code]="code7" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Key</th>
                            <th>Default</th>
                            <th>Where it appears</th>
                            <th>Placeholders</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>toolPanel</i></td>
                            <td><i>Side panel</i></td>
                            <td>Tool panel</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>toolPanelFilters</i></td>
                            <td><i>Filters</i></td>
                            <td>Tool panel</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>toolPanelSearchFilters</i></td>
                            <td><i>Search filters</i></td>
                            <td>Tool panel</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>toolPanelSearchColumns</i></td>
                            <td><i>Search columns</i></td>
                            <td>Tool panel</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>showAllColumns</i></td>
                            <td><i>Show all</i></td>
                            <td>Tool panel</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>hideAllColumns</i></td>
                            <td><i>Hide all</i></td>
                            <td>Tool panel</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>toolPanelMoveEarlier</i></td>
                            <td><i>Move &#123;column&#125; earlier</i></td>
                            <td>Tool panel</td>
                            <td><i>&#123;column&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>toolPanelMoveLater</i></td>
                            <td><i>Move &#123;column&#125; later</i></td>
                            <td>Tool panel</td>
                            <td><i>&#123;column&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>toolPanelClearFilter</i></td>
                            <td><i>Clear the filter of &#123;column&#125;</i></td>
                            <td>Tool panel</td>
                            <td><i>&#123;column&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>toolPanelClearFilters</i></td>
                            <td><i>Clear all filters</i></td>
                            <td>Tool panel</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>toolPanelFilterCleared</i></td>
                            <td><i>Filter of &#123;column&#125; cleared. &#123;rows&#125;</i></td>
                            <td>Tool panel</td>
                            <td><i>&#123;column&#125;</i>, <i>&#123;rows&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>toolPanelFiltersCleared</i></td>
                            <td><i>All filters cleared. &#123;rows&#125;</i></td>
                            <td>Tool panel</td>
                            <td><i>&#123;rows&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>toolPanelActiveFilters</i></td>
                            <td>one: <i>&#123;count&#125; filter active</i><br />other: <i>&#123;count&#125; filters active</i></td>
                            <td>Tool panel</td>
                            <td><i>&#123;count&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>sortedAscending</i></td>
                            <td><i>Sorted by &#123;field&#125;, ascending</i></td>
                            <td>Sorting announcements and sort header</td>
                            <td><i>&#123;field&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>sortedDescending</i></td>
                            <td><i>Sorted by &#123;field&#125;, descending</i></td>
                            <td>Sorting announcements and sort header</td>
                            <td><i>&#123;field&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>sortRemoved</i></td>
                            <td><i>Sorting removed from &#123;field&#125;</i></td>
                            <td>Sorting announcements and sort header</td>
                            <td><i>&#123;field&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>sortJoin</i></td>
                            <td><i>, then </i></td>
                            <td>Sorting announcements and sort header</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>sortPriority</i></td>
                            <td><i>Sort priority &#123;position&#125;</i></td>
                            <td>Sorting announcements and sort header</td>
                            <td><i>&#123;position&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>sortPriorityAscending</i></td>
                            <td><i>Sort priority &#123;position&#125;, ascending</i></td>
                            <td>Sorting announcements and sort header</td>
                            <td><i>&#123;position&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>sortPriorityDescending</i></td>
                            <td><i>Sort priority &#123;position&#125;, descending</i></td>
                            <td>Sorting announcements and sort header</td>
                            <td><i>&#123;position&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>livePaused</i></td>
                            <td><i>Live updates are paused</i></td>
                            <td>Live data</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>liveResumed</i></td>
                            <td><i>Live updates resumed</i></td>
                            <td>Live data</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>livePause</i></td>
                            <td><i>Pause updates</i></td>
                            <td>Live data</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>fillDown</i></td>
                            <td><i>Fill down</i></td>
                            <td>Context menu</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>fillRight</i></td>
                            <td><i>Fill right</i></td>
                            <td>Context menu</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>selectRangeToHere</i></td>
                            <td><i>Select range to here</i></td>
                            <td>Context menu</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>menuCopy</i></td>
                            <td><i>Copy</i></td>
                            <td>Context menu</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>menuCopyWithHeaders</i></td>
                            <td><i>Copy with headers</i></td>
                            <td>Context menu</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>menuCut</i></td>
                            <td><i>Cut</i></td>
                            <td>Context menu</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>menuPaste</i></td>
                            <td><i>Paste</i></td>
                            <td>Context menu</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>menuInsertRowAbove</i></td>
                            <td><i>Insert row above</i></td>
                            <td>Context menu</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>menuInsertRowBelow</i></td>
                            <td><i>Insert row below</i></td>
                            <td>Context menu</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>menuDeleteRow</i></td>
                            <td><i>Delete row</i></td>
                            <td>Context menu</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>menuUndo</i></td>
                            <td><i>Undo</i></td>
                            <td>Context menu</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>menuRedo</i></td>
                            <td><i>Redo</i></td>
                            <td>Context menu</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>menuPinRowTop</i></td>
                            <td><i>Pin row to top</i></td>
                            <td>Context menu</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>menuPinRowBottom</i></td>
                            <td><i>Pin row to bottom</i></td>
                            <td>Context menu</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>menuUnpinRow</i></td>
                            <td><i>Unpin row</i></td>
                            <td>Context menu</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>menuHideColumn</i></td>
                            <td><i>Hide column</i></td>
                            <td>Context menu</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>rowCount</i></td>
                            <td><i>&#123;count&#125; rows</i></td>
                            <td>Status bar and row count</td>
                            <td><i>&#123;count&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>rowCountOne</i></td>
                            <td><i>1 row</i></td>
                            <td>Status bar and row count</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>rowCountNone</i></td>
                            <td><i>No rows</i></td>
                            <td>Status bar and row count</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>rowCountOfTotal</i></td>
                            <td><i>&#123;count&#125; of &#123;total&#125; rows</i></td>
                            <td>Status bar and row count</td>
                            <td><i>&#123;count&#125;</i>, <i>&#123;total&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>selectedCount</i></td>
                            <td><i>&#123;count&#125; selected</i></td>
                            <td>Selection</td>
                            <td><i>&#123;count&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>selectedNone</i></td>
                            <td><i>Selection cleared</i></td>
                            <td>Selection</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>selectRow</i></td>
                            <td><i>Select row</i></td>
                            <td>Selection</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>selectNamedRow</i></td>
                            <td><i>Select row &#123;value&#125;</i></td>
                            <td>Selection</td>
                            <td><i>&#123;value&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>selectAll</i></td>
                            <td><i>Select all rows</i></td>
                            <td>Selection</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>resizeColumn</i></td>
                            <td><i>Resize &#123;field&#125; column</i></td>
                            <td>Column resizer</td>
                            <td><i>&#123;field&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>resizeColumnGroup</i></td>
                            <td><i>Resize &#123;field&#125; group</i></td>
                            <td>Column resizer</td>
                            <td><i>&#123;field&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>columnMoved</i></td>
                            <td><i>&#123;field&#125; moved to position &#123;position&#125;</i></td>
                            <td>Column move announcements</td>
                            <td><i>&#123;field&#125;</i>, <i>&#123;position&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>columnCannotMove</i></td>
                            <td><i>&#123;field&#125; cannot move that way</i></td>
                            <td>Column move announcements</td>
                            <td><i>&#123;field&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>reorderRow</i></td>
                            <td><i>Reorder row &#123;position&#125;</i></td>
                            <td>Row reordering</td>
                            <td><i>&#123;position&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>rowMoveUp</i></td>
                            <td><i>Move row &#123;position&#125; up</i></td>
                            <td>Row reordering</td>
                            <td><i>&#123;position&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>rowMoveDown</i></td>
                            <td><i>Move row &#123;position&#125; down</i></td>
                            <td>Row reordering</td>
                            <td><i>&#123;position&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>rowMoved</i></td>
                            <td><i>Row moved from position &#123;from&#125; to &#123;to&#125;</i></td>
                            <td>Row reordering</td>
                            <td><i>&#123;from&#125;</i>, <i>&#123;to&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>rowMovedBefore</i></td>
                            <td><i>&#123;row&#125; moved before &#123;target&#125;</i></td>
                            <td>Row reordering</td>
                            <td><i>&#123;row&#125;</i>, <i>&#123;target&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>rowMovedAfter</i></td>
                            <td><i>&#123;row&#125; moved after &#123;target&#125;</i></td>
                            <td>Row reordering</td>
                            <td><i>&#123;row&#125;</i>, <i>&#123;target&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>rowMovedInside</i></td>
                            <td><i>&#123;row&#125; moved into &#123;target&#125;</i></td>
                            <td>Row reordering</td>
                            <td><i>&#123;row&#125;</i>, <i>&#123;target&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>rowCannotMove</i></td>
                            <td><i>&#123;row&#125; cannot move that way</i></td>
                            <td>Row reordering</td>
                            <td><i>&#123;row&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>rowsMoving</i></td>
                            <td>one: <i>&#123;count&#125; row</i><br />other: <i>&#123;count&#125; rows</i></td>
                            <td>Row reordering</td>
                            <td><i>&#123;count&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>reorderUnavailable</i></td>
                            <td><i>Rows cannot be reordered while &#123;reason&#125;</i></td>
                            <td>Row reordering</td>
                            <td><i>&#123;reason&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>reorderBlocked.server</i></td>
                            <td><i>the rows come from a server</i></td>
                            <td>Row reordering</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>reorderBlocked.columnar</i></td>
                            <td><i>the data is columnar</i></td>
                            <td>Row reordering</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>reorderBlocked.sorted</i></td>
                            <td><i>the grid is sorted</i></td>
                            <td>Row reordering</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>reorderBlocked.filtered</i></td>
                            <td><i>the grid is filtered</i></td>
                            <td>Row reordering</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>reorderBlocked.grouped</i></td>
                            <td><i>the rows are grouped</i></td>
                            <td>Row reordering</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>reorderBlocked.tree</i></td>
                            <td><i>the rows are a tree</i></td>
                            <td>Row reordering</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>reorderBlocked.paged</i></td>
                            <td><i>the grid is paged</i></td>
                            <td>Row reordering</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>reorderBlocked.frozen</i></td>
                            <td><i>rows are frozen</i></td>
                            <td>Row reordering</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>dragDiscarded</i></td>
                            <td><i>Change discarded, the grid was updated</i></td>
                            <td>Row reordering</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>empty</i></td>
                            <td><i>No rows to show</i></td>
                            <td>Grid body and loading</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>newRows</i></td>
                            <td>one: <i>&#123;count&#125; new row</i><br />other: <i>&#123;count&#125; new rows</i></td>
                            <td>Grid body and loading</td>
                            <td><i>&#123;count&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>cellEdited</i></td>
                            <td><i>Edited &#123;field&#125;, row &#123;position&#125;</i></td>
                            <td>Editing, clipboard and undo</td>
                            <td><i>&#123;field&#125;</i>, <i>&#123;position&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>cellsPasted</i></td>
                            <td>one: <i>Pasted &#123;count&#125; cell</i><br />other: <i>Pasted &#123;count&#125; cells</i></td>
                            <td>Editing, clipboard and undo</td>
                            <td><i>&#123;count&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>cellsSkipped</i></td>
                            <td><i>&#123;count&#125; not accepted</i></td>
                            <td>Editing, clipboard and undo</td>
                            <td><i>&#123;count&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>cellsRefused</i></td>
                            <td>one: <i>&#123;count&#125; cell was refused after checking</i><br />other: <i>&#123;count&#125; cells were refused after checking</i></td>
                            <td>Editing, clipboard and undo</td>
                            <td><i>&#123;count&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>rangesNotCopied</i></td>
                            <td><i>Nothing copied, the selected ranges share no rows or columns</i></td>
                            <td>Selection</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>cellsCopied</i></td>
                            <td>one: <i>Copied &#123;count&#125; cell</i><br />other: <i>Copied &#123;count&#125; cells</i></td>
                            <td>Selection</td>
                            <td><i>&#123;count&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>rowsBeyond</i></td>
                            <td>one: <i>&#123;count&#125; row past the last row was left out</i><br />other: <i>&#123;count&#125; rows past the last row were left out</i></td>
                            <td>Editing, clipboard and undo</td>
                            <td><i>&#123;count&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>booleanTrue</i></td>
                            <td><i>Yes</i></td>
                            <td>Editing, clipboard and undo</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>booleanFalse</i></td>
                            <td><i>No</i></td>
                            <td>Editing, clipboard and undo</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>cellsFilled</i></td>
                            <td>one: <i>Filled &#123;count&#125; cell</i><br />other: <i>Filled &#123;count&#125; cells</i></td>
                            <td>Editing, clipboard and undo</td>
                            <td><i>&#123;count&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>cellsCleared</i></td>
                            <td>one: <i>Cleared &#123;count&#125; cell</i><br />other: <i>Cleared &#123;count&#125; cells</i></td>
                            <td>Editing, clipboard and undo</td>
                            <td><i>&#123;count&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>cellsReverted</i></td>
                            <td>one: <i>Reverted &#123;count&#125; cell</i><br />other: <i>Reverted &#123;count&#125; cells</i></td>
                            <td>Editing, clipboard and undo</td>
                            <td><i>&#123;count&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>rowSaved</i></td>
                            <td><i>Saved row &#123;position&#125;</i></td>
                            <td>Editing, clipboard and undo</td>
                            <td><i>&#123;position&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>rowInserted</i></td>
                            <td><i>Inserted row &#123;position&#125;</i></td>
                            <td>Editing, clipboard and undo</td>
                            <td><i>&#123;position&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>rowsRemoved</i></td>
                            <td>one: <i>Removed &#123;count&#125; row</i><br />other: <i>Removed &#123;count&#125; rows</i></td>
                            <td>Editing, clipboard and undo</td>
                            <td><i>&#123;count&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>undone</i></td>
                            <td><i>Undid the last change</i></td>
                            <td>Editing, clipboard and undo</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>undoConflict</i></td>
                            <td>one: <i>&#123;count&#125; cell was left as it is, it changed since</i><br />other: <i>&#123;count&#125; cells were left as they are, they changed since</i></td>
                            <td>Editing, clipboard and undo</td>
                            <td><i>&#123;count&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>redone</i></td>
                            <td><i>Redid the last change</i></td>
                            <td>Editing, clipboard and undo</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>editRow</i></td>
                            <td><i>Edit row</i></td>
                            <td>Editing, clipboard and undo</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>saveRow</i></td>
                            <td><i>Save row</i></td>
                            <td>Editing, clipboard and undo</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>cancelRowEdit</i></td>
                            <td><i>Cancel editing</i></td>
                            <td>Editing, clipboard and undo</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>invalidNumber</i></td>
                            <td><i>Enter a number</i></td>
                            <td>Editing, clipboard and undo</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>invalidDate</i></td>
                            <td><i>Enter a date</i></td>
                            <td>Editing, clipboard and undo</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>invalidBoolean</i></td>
                            <td><i>Enter true or false</i></td>
                            <td>Editing, clipboard and undo</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>invalidValue</i></td>
                            <td><i>Enter a valid value</i></td>
                            <td>Editing, clipboard and undo</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>outOfRange</i></td>
                            <td><i>Enter a whole number from &#123;min&#125; to &#123;max&#125;</i></td>
                            <td>Editing, clipboard and undo</td>
                            <td><i>&#123;min&#125;</i>, <i>&#123;max&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>validating</i></td>
                            <td><i>Checking...</i></td>
                            <td>Editing, clipboard and undo</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>expandRow</i></td>
                            <td><i>Expand row</i></td>
                            <td>Rows, details and groups</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>collapseRow</i></td>
                            <td><i>Collapse row</i></td>
                            <td>Rows, details and groups</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>expandNamedRow</i></td>
                            <td><i>Expand row &#123;value&#125;</i></td>
                            <td>Rows, details and groups</td>
                            <td><i>&#123;value&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>collapseNamedRow</i></td>
                            <td><i>Collapse row &#123;value&#125;</i></td>
                            <td>Rows, details and groups</td>
                            <td><i>&#123;value&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>expandGroup</i></td>
                            <td><i>Expand &#123;value&#125;</i></td>
                            <td>Rows, details and groups</td>
                            <td><i>&#123;value&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>collapseGroup</i></td>
                            <td><i>Collapse &#123;value&#125;</i></td>
                            <td>Rows, details and groups</td>
                            <td><i>&#123;value&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>groupCount</i></td>
                            <td><i>(&#123;count&#125;)</i></td>
                            <td>Rows, details and groups</td>
                            <td><i>&#123;count&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>groupName</i></td>
                            <td>one: <i>&#123;value&#125;, &#123;count&#125; row</i><br />other: <i>&#123;value&#125;, &#123;count&#125; rows</i></td>
                            <td>Rows, details and groups</td>
                            <td><i>&#123;value&#125;</i>, <i>&#123;count&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>rowExpanded</i></td>
                            <td><i>&#123;value&#125; expanded</i></td>
                            <td>Rows, details and groups</td>
                            <td><i>&#123;value&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>rowCollapsed</i></td>
                            <td><i>&#123;value&#125; collapsed</i></td>
                            <td>Rows, details and groups</td>
                            <td><i>&#123;value&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>groupExpanded</i></td>
                            <td>one: <i>&#123;value&#125; expanded, &#123;count&#125; row</i><br />other: <i>&#123;value&#125; expanded, &#123;count&#125; rows</i></td>
                            <td>Rows, details and groups</td>
                            <td><i>&#123;value&#125;</i>, <i>&#123;count&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>loadingRows</i></td>
                            <td><i>Loading</i></td>
                            <td>Grid body and loading</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>loadFailed</i></td>
                            <td><i>The rows could not be loaded</i></td>
                            <td>Grid body and loading</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>retry</i></td>
                            <td><i>Try again</i></td>
                            <td>Grid body and loading</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>total</i></td>
                            <td><i>Total</i></td>
                            <td>Grid body and loading</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>pageReport</i></td>
                            <td><i>&#123;first&#125; to &#123;last&#125; of &#123;total&#125;</i></td>
                            <td>Paginator</td>
                            <td><i>&#123;first&#125;</i>, <i>&#123;last&#125;</i>, <i>&#123;total&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>firstPage</i></td>
                            <td><i>First page</i></td>
                            <td>Paginator</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>previousPage</i></td>
                            <td><i>Previous page</i></td>
                            <td>Paginator</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>nextPage</i></td>
                            <td><i>Next page</i></td>
                            <td>Paginator</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>lastPage</i></td>
                            <td><i>Last page</i></td>
                            <td>Paginator</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>pageChanged</i></td>
                            <td><i>Page &#123;page&#125; of &#123;pageCount&#125;</i></td>
                            <td>Paginator</td>
                            <td><i>&#123;page&#125;</i>, <i>&#123;pageCount&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>statusCount</i></td>
                            <td><i>Count &#123;value&#125;</i></td>
                            <td>Status bar and row count</td>
                            <td><i>&#123;value&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>statusSum</i></td>
                            <td><i>Sum &#123;value&#125;</i></td>
                            <td>Status bar and row count</td>
                            <td><i>&#123;value&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>statusAverage</i></td>
                            <td><i>Average &#123;value&#125;</i></td>
                            <td>Status bar and row count</td>
                            <td><i>&#123;value&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>statusMin</i></td>
                            <td><i>Min &#123;value&#125;</i></td>
                            <td>Status bar and row count</td>
                            <td><i>&#123;value&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>statusMax</i></td>
                            <td><i>Max &#123;value&#125;</i></td>
                            <td>Status bar and row count</td>
                            <td><i>&#123;value&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>columnMenu</i></td>
                            <td><i>Column menu</i></td>
                            <td>Column menu</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>clearSort</i></td>
                            <td><i>Clear sort</i></td>
                            <td>Column menu</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>freezeStart</i></td>
                            <td><i>Freeze at start</i></td>
                            <td>Column menu</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>freezeEnd</i></td>
                            <td><i>Freeze at end</i></td>
                            <td>Column menu</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>unfreeze</i></td>
                            <td><i>Unfreeze</i></td>
                            <td>Column menu</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>autosizeColumn</i></td>
                            <td><i>Fit to content</i></td>
                            <td>Column menu</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>columns</i></td>
                            <td><i>Columns</i></td>
                            <td>Column menu</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>columnsShown</i></td>
                            <td><i>&#123;count&#125; of &#123;total&#125; shown</i></td>
                            <td>Column menu</td>
                            <td><i>&#123;count&#125;</i>, <i>&#123;total&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>columnMenuFor</i></td>
                            <td><i>Column menu &#123;column&#125;</i></td>
                            <td>Column menu</td>
                            <td><i>&#123;column&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>columnMenuDone</i></td>
                            <td><i>&#123;column&#125;, &#123;action&#125;</i></td>
                            <td>Column menu</td>
                            <td><i>&#123;column&#125;</i>, <i>&#123;action&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>sortAscending</i></td>
                            <td><i>Sort ascending</i></td>
                            <td>Column menu</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>sortDescending</i></td>
                            <td><i>Sort descending</i></td>
                            <td>Column menu</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>groupByColumn</i></td>
                            <td><i>Group by this column</i></td>
                            <td>Column menu</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>ungroupColumn</i></td>
                            <td><i>Remove from grouping</i></td>
                            <td>Column menu</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>widenColumn</i></td>
                            <td><i>Wider</i></td>
                            <td>Column menu</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>narrowColumn</i></td>
                            <td><i>Narrower</i></td>
                            <td>Column menu</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>moveColumnEarlier</i></td>
                            <td><i>Move earlier</i></td>
                            <td>Column menu</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>moveColumnLater</i></td>
                            <td><i>Move later</i></td>
                            <td>Column menu</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>hideColumn</i></td>
                            <td><i>Hide column</i></td>
                            <td>Column menu</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>resetColumn</i></td>
                            <td><i>Reset column</i></td>
                            <td>Column menu</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>toolbar</i></td>
                            <td><i>Grid tools</i></td>
                            <td>Toolbar and export</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>pagination</i></td>
                            <td><i>Pagination</i></td>
                            <td>Paginator</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>rowsPerPage</i></td>
                            <td><i>Rows per page</i></td>
                            <td>Paginator</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>exportCsv</i></td>
                            <td><i>Export CSV</i></td>
                            <td>Toolbar and export</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>exportExcel</i></td>
                            <td><i>Export Excel</i></td>
                            <td>Toolbar and export</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>density</i></td>
                            <td><i>Density</i></td>
                            <td>Toolbar and export</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>compact</i></td>
                            <td><i>Compact</i></td>
                            <td>Toolbar and export</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>standard</i></td>
                            <td><i>Standard</i></td>
                            <td>Toolbar and export</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>comfortable</i></td>
                            <td><i>Comfortable</i></td>
                            <td>Toolbar and export</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>exportReady</i></td>
                            <td>one: <i>&#123;file&#125; is ready, &#123;count&#125; row</i><br />other: <i>&#123;file&#125; is ready, &#123;count&#125; rows</i></td>
                            <td>Toolbar and export</td>
                            <td><i>&#123;file&#125;</i>, <i>&#123;count&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>search</i></td>
                            <td><i>Search</i></td>
                            <td>Toolbar and export</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>landmarkFor</i></td>
                            <td><i>&#123;label&#125;, &#123;grid&#125;</i></td>
                            <td>Toolbar and export</td>
                            <td><i>&#123;label&#125;</i>, <i>&#123;grid&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>columnWidth</i></td>
                            <td><i>&#123;width&#125; pixels</i></td>
                            <td>Column resizer</td>
                            <td><i>&#123;width&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>matchModes.startsWith</i></td>
                            <td><i>Starts With</i></td>
                            <td>Filter match modes</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>matchModes.contains</i></td>
                            <td><i>Contains</i></td>
                            <td>Filter match modes</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>matchModes.notContains</i></td>
                            <td><i>Not Contains</i></td>
                            <td>Filter match modes</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>matchModes.endsWith</i></td>
                            <td><i>Ends With</i></td>
                            <td>Filter match modes</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>matchModes.equals</i></td>
                            <td><i>Equals</i></td>
                            <td>Filter match modes</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>matchModes.notEquals</i></td>
                            <td><i>Not Equals</i></td>
                            <td>Filter match modes</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>matchModes.in</i></td>
                            <td><i>In</i></td>
                            <td>Filter match modes</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>matchModes.notIn</i></td>
                            <td><i>Not In</i></td>
                            <td>Filter match modes</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>matchModes.lt</i></td>
                            <td><i>Less Than</i></td>
                            <td>Filter match modes</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>matchModes.lte</i></td>
                            <td><i>Less Than or Equal</i></td>
                            <td>Filter match modes</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>matchModes.gt</i></td>
                            <td><i>Greater Than</i></td>
                            <td>Filter match modes</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>matchModes.gte</i></td>
                            <td><i>Greater Than or Equal</i></td>
                            <td>Filter match modes</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>matchModes.between</i></td>
                            <td><i>Between</i></td>
                            <td>Filter match modes</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>matchModes.dateIs</i></td>
                            <td><i>Date Is</i></td>
                            <td>Filter match modes</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>matchModes.dateIsNot</i></td>
                            <td><i>Date Is Not</i></td>
                            <td>Filter match modes</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>matchModes.dateBefore</i></td>
                            <td><i>Date Before</i></td>
                            <td>Filter match modes</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>matchModes.dateAfter</i></td>
                            <td><i>Date After</i></td>
                            <td>Filter match modes</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>matchModes.custom</i></td>
                            <td><i>Custom</i></td>
                            <td>Filter match modes</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>matchModes.isEmpty</i></td>
                            <td><i>Is Empty</i></td>
                            <td>Filter match modes</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>matchModes.isNotEmpty</i></td>
                            <td><i>Is Not Empty</i></td>
                            <td>Filter match modes</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>filterMenu</i></td>
                            <td><i>Filter &#123;column&#125;</i></td>
                            <td>Filter menu</td>
                            <td><i>&#123;column&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>filterMenuActive</i></td>
                            <td><i>Filter &#123;column&#125;, filtered</i></td>
                            <td>Filter menu</td>
                            <td><i>&#123;column&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>filterMatchAll</i></td>
                            <td><i>Match all</i></td>
                            <td>Filter menu</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>filterMatchAny</i></td>
                            <td><i>Match any</i></td>
                            <td>Filter menu</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>filterMenuOperator</i></td>
                            <td><i>Match all / Match any</i></td>
                            <td>Filter menu</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>filterMenuAddRule</i></td>
                            <td><i>Add rule</i></td>
                            <td>Filter menu</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>filterMenuRemoveRule</i></td>
                            <td><i>Remove rule &#123;index&#125;</i></td>
                            <td>Filter menu</td>
                            <td><i>&#123;index&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>filterMenuRuleMatchMode</i></td>
                            <td><i>Rule &#123;index&#125; match mode</i></td>
                            <td>Filter menu</td>
                            <td><i>&#123;index&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>filterMenuRuleValue</i></td>
                            <td><i>Rule &#123;index&#125; value</i></td>
                            <td>Filter menu</td>
                            <td><i>&#123;index&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>filterBuilder</i></td>
                            <td><i>Filter query</i></td>
                            <td>Filter builder</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>filterBuilderGroup</i></td>
                            <td><i>Group &#123;index&#125;</i></td>
                            <td>Filter builder</td>
                            <td><i>&#123;index&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>filterBuilderCondition</i></td>
                            <td><i>Condition &#123;index&#125;</i></td>
                            <td>Filter builder</td>
                            <td><i>&#123;index&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>filterBuilderField</i></td>
                            <td><i>Condition &#123;index&#125; column</i></td>
                            <td>Filter builder</td>
                            <td><i>&#123;index&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>filterBuilderMatchMode</i></td>
                            <td><i>Condition &#123;index&#125; match mode</i></td>
                            <td>Filter builder</td>
                            <td><i>&#123;index&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>filterBuilderValue</i></td>
                            <td><i>Condition &#123;index&#125; value</i></td>
                            <td>Filter builder</td>
                            <td><i>&#123;index&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>filterBuilderRemove</i></td>
                            <td><i>Remove condition &#123;index&#125;</i></td>
                            <td>Filter builder</td>
                            <td><i>&#123;index&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>filterBuilderRemoveGroup</i></td>
                            <td><i>Remove group &#123;index&#125;</i></td>
                            <td>Filter builder</td>
                            <td><i>&#123;index&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>filterBuilderMove</i></td>
                            <td><i>Move condition &#123;index&#125;</i></td>
                            <td>Filter builder</td>
                            <td><i>&#123;index&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>filterBuilderMoveGroup</i></td>
                            <td><i>Move group &#123;index&#125;</i></td>
                            <td>Filter builder</td>
                            <td><i>&#123;index&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>filterBuilderMoveInto</i></td>
                            <td><i>Move into group &#123;index&#125;</i></td>
                            <td>Filter builder</td>
                            <td><i>&#123;index&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>filterBuilderJoin</i></td>
                            <td><i>Join conditions with</i></td>
                            <td>Filter builder</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>filterBuilderAnd</i></td>
                            <td><i>AND</i></td>
                            <td>Filter builder</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>filterBuilderOr</i></td>
                            <td><i>OR</i></td>
                            <td>Filter builder</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>filterBuilderAddCondition</i></td>
                            <td><i>Add condition</i></td>
                            <td>Filter builder</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>filterBuilderAddGroup</i></td>
                            <td><i>Add group</i></td>
                            <td>Filter builder</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>filterBuilderEmpty</i></td>
                            <td><i>Add a condition to this group</i></td>
                            <td>Filter builder</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>filterBuilderMoveUp</i></td>
                            <td><i>Move up</i></td>
                            <td>Filter builder</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>filterBuilderMoveDown</i></td>
                            <td><i>Move down</i></td>
                            <td>Filter builder</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>filterBuilderMoveOut</i></td>
                            <td><i>Move out of the group</i></td>
                            <td>Filter builder</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>setFilterSearch</i></td>
                            <td><i>Search values</i></td>
                            <td>Set filter</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>setFilterSelectAll</i></td>
                            <td><i>(Select all)</i></td>
                            <td>Set filter</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>setFilterBlanks</i></td>
                            <td><i>(Blanks)</i></td>
                            <td>Set filter</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>setFilterValues</i></td>
                            <td><i>Values of &#123;field&#125;</i></td>
                            <td>Set filter</td>
                            <td><i>&#123;field&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>setFilterLoading</i></td>
                            <td><i>Loading values</i></td>
                            <td>Set filter</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>setFilterNoMatches</i></td>
                            <td><i>No matches</i></td>
                            <td>Set filter</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>setFilterNoneChecked</i></td>
                            <td><i>Check at least one value</i></td>
                            <td>Set filter</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>setFilterClear</i></td>
                            <td><i>Clear</i></td>
                            <td>Set filter</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>setFilterApply</i></td>
                            <td><i>Apply</i></td>
                            <td>Set filter</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>setFilterLoadError</i></td>
                            <td><i>The values could not be loaded</i></td>
                            <td>Set filter</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>setFilterValueCount</i></td>
                            <td>one: <i>&#123;count&#125; value</i><br />other: <i>&#123;count&#125; values</i></td>
                            <td>Set filter</td>
                            <td><i>&#123;count&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>groupPanel</i></td>
                            <td><i>Row groups</i></td>
                            <td>Group panel</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>groupPanelEmpty</i></td>
                            <td><i>Drag a column header here to group the rows by it</i></td>
                            <td>Group panel</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>groupPanelAdd</i></td>
                            <td><i>Group rows by</i></td>
                            <td>Group panel</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>groupPanelAddColumn</i></td>
                            <td><i>Add a column</i></td>
                            <td>Group panel</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>groupMoveOut</i></td>
                            <td><i>Move &#123;field&#125; one level out</i></td>
                            <td>Group panel</td>
                            <td><i>&#123;field&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>groupMoveIn</i></td>
                            <td><i>Move &#123;field&#125; one level in</i></td>
                            <td>Group panel</td>
                            <td><i>&#123;field&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>groupRemove</i></td>
                            <td><i>Stop grouping by &#123;field&#125;</i></td>
                            <td>Group panel</td>
                            <td><i>&#123;field&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>groupAdded</i></td>
                            <td><i>Rows grouped by &#123;field&#125;, level &#123;level&#125;</i></td>
                            <td>Group panel</td>
                            <td><i>&#123;field&#125;</i>, <i>&#123;level&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>groupMoved</i></td>
                            <td><i>&#123;field&#125; is now group level &#123;level&#125;</i></td>
                            <td>Group panel</td>
                            <td><i>&#123;field&#125;</i>, <i>&#123;level&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>groupRemoved</i></td>
                            <td><i>Rows no longer grouped by &#123;field&#125;</i></td>
                            <td>Group panel</td>
                            <td><i>&#123;field&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>pivotPanel</i></td>
                            <td><i>Pivot</i></td>
                            <td>Pivot panel</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>pivotMode</i></td>
                            <td><i>Pivot mode</i></td>
                            <td>Pivot panel</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>pivotFields</i></td>
                            <td><i>Fields</i></td>
                            <td>Pivot panel</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>pivotRows</i></td>
                            <td><i>Rows</i></td>
                            <td>Pivot panel</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>pivotColumns</i></td>
                            <td><i>Columns</i></td>
                            <td>Pivot panel</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>pivotValues</i></td>
                            <td><i>Values</i></td>
                            <td>Pivot panel</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>pivotPlacement</i></td>
                            <td><i>Place &#123;field&#125;</i></td>
                            <td>Pivot panel</td>
                            <td><i>&#123;field&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>pivotUnused</i></td>
                            <td><i>Not used</i></td>
                            <td>Pivot panel</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>pivotNoFields</i></td>
                            <td><i>No fields</i></td>
                            <td>Pivot panel</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>pivotMoveUp</i></td>
                            <td><i>Move &#123;field&#125; up</i></td>
                            <td>Pivot panel</td>
                            <td><i>&#123;field&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>pivotMoveDown</i></td>
                            <td><i>Move &#123;field&#125; down</i></td>
                            <td>Pivot panel</td>
                            <td><i>&#123;field&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>pivotRemove</i></td>
                            <td><i>Remove &#123;field&#125;</i></td>
                            <td>Pivot panel</td>
                            <td><i>&#123;field&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>pivotAggregationOf</i></td>
                            <td><i>Aggregation of &#123;field&#125;</i></td>
                            <td>Pivot panel</td>
                            <td><i>&#123;field&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>pivotFieldMoved</i></td>
                            <td><i>&#123;field&#125; moved to &#123;zone&#125;</i></td>
                            <td>Pivot panel</td>
                            <td><i>&#123;field&#125;</i>, <i>&#123;zone&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>pivotFieldRemoved</i></td>
                            <td><i>&#123;field&#125; removed from &#123;zone&#125;</i></td>
                            <td>Pivot panel</td>
                            <td><i>&#123;field&#125;</i>, <i>&#123;zone&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>pivotValueHeader</i></td>
                            <td><i>&#123;value&#125; (&#123;aggregation&#125;)</i></td>
                            <td>Pivot panel</td>
                            <td><i>&#123;value&#125;</i>, <i>&#123;aggregation&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>pivotGroupColumn</i></td>
                            <td><i>Group</i></td>
                            <td>Pivot panel</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>pivotBlank</i></td>
                            <td><i>(Blank)</i></td>
                            <td>Pivot panel</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>pivotHeaderSeparator</i></td>
                            <td><i>, </i></td>
                            <td>Pivot panel</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>pivotAggregations.sum</i></td>
                            <td><i>Sum</i></td>
                            <td>Pivot panel</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>pivotAggregations.avg</i></td>
                            <td><i>Average</i></td>
                            <td>Pivot panel</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>pivotAggregations.min</i></td>
                            <td><i>Min</i></td>
                            <td>Pivot panel</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>pivotAggregations.max</i></td>
                            <td><i>Max</i></td>
                            <td>Pivot panel</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>pivotAggregations.count</i></td>
                            <td><i>Count</i></td>
                            <td>Pivot panel</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>pivotAggregations.first</i></td>
                            <td><i>First</i></td>
                            <td>Pivot panel</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>pivotAggregations.last</i></td>
                            <td><i>Last</i></td>
                            <td>Pivot panel</td>
                            <td></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="locale-text-formats-and-announcements">Formats and announcements</h3>
            <p>
                <a [routerLink]="'/datagrid/internationalization'" fragment="locale" class="doc-link">Locale</a> covers number, date and sort behavior, and
                <a [routerLink]="'/datagrid/reference'" fragment="accessibility" class="doc-link">Accessibility</a> explains how announcements work.
            </p>
        </app-docsectiontext>
    `
})
export class DgInternationalizationLocaleTextDoc {
    readonly code1: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" locale="de" [localeText]="localeText"> ... </p-data-grid-root>` };
    readonly code2: Code = {
        typescript: `const localeText: Partial<DataGridLocaleText> = {
    rowCountNone: 'No rows',
    rowCount: { one: '1 row', other: '{count} rows' },
    selectedCount: { one: '1 row selected', other: '{count} rows selected' }
};`
    };
    readonly code3: Code = {
        typescript: `import type { DataGridLocaleText } from '@primeui/angular-datagrid';

export const localeTextDe: Partial<DataGridLocaleText> = {
    empty: 'Keine Zeilen vorhanden',
    clearSort: 'Sortierung aufheben',
    rowCount: { one: '1 Zeile', other: '{count} Zeilen' }
};`
    };
    readonly code4: Code = {
        typescript: `readonly language = signal<'de' | 'en'>('de');
readonly localeText = computed(() => (this.language() === 'de' ? localeTextDe : {}));`
    };
    readonly code5: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" [locale]="language()" [localeText]="localeText()"> ... </p-data-grid-root>` };
    readonly code6: Code = {
        typescript: `import { provideDataGridDefaults } from '@primeui/angular-datagrid';
import { localeTextDe } from './locale-text.de';

bootstrapApplication(App, { providers: [provideDataGridDefaults({ localeText: localeTextDe, locale: 'de' })] });`
    };
    readonly code7: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products" [localeText]="{ matchModes: { contains: 'Enthält' } }"> ... </p-data-grid-root>` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts, DataGridSelectionCheckboxUI, DataGridSortIconsUI } from '@openng/optimus-ui/datagrid';
import { InputText } from '@openng/optimus-ui/inputtext';
import { localeTextDe } from '../data/locale-text.de';

const NAMEN = ['Äpfelschäler', 'Bürodrehstuhl', 'Straßenkarte', 'Öko-Wäscheständer', 'Zahnbürstenhalter', 'Übertopf', 'Kühlschrankthermometer', 'Maßband', 'Arbeitsplatzleuchte', 'Großraumbehälter'];
const KATEGORIEN = ['Küche', 'Büro', 'Haushalt', 'Garten'];

const artikel = Array.from({ length: 240 }, (_, id) => ({
    id,
    name: \`\${NAMEN[id % NAMEN.length]} \${id + 1}\`,
    kategorie: KATEGORIEN[(id * 7) % KATEGORIEN.length],
    preis: Math.round(((id * 7919) % 100003) / 37) / 10,
    datum: new Date(2026, id % 12, (id % 27) + 1)
}));

@Component({
    selector: 'data-grid-german-demo',
    imports: [DataGridSelectionCheckboxUI, DataGridParts, FormsModule, InputText, DataGridSortIconsUI],
    standalone: true,
    template: \`
        <label class="flex items-center gap-2 mb-3">Suchen <input pInputText type="search" [ngModel]="query()" (ngModelChange)="query.set($event)" /></label>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Artikel" locale="de" [localeText]="localeText" selectionMode="multiple" [globalFilter]="query()" [globalFilterFields]="['name', 'kategorie']">
            <p-data-grid-table-container [style.height.px]="360">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="auswahl" [width]="52"><p-data-grid-selection-checkbox-ui /></p-data-grid-thead-cell>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [flex]="column.flex" [minWidth]="column.minWidth">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                    </p-data-grid-sort>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            <p-data-grid-cell field="auswahl"><p-data-grid-selection-checkbox-ui /></p-data-grid-cell>
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="kategorie" />
                            <p-data-grid-cell field="preis" />
                            <p-data-grid-cell field="datum" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                    <p-data-grid-empty-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-status-bar />
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class GermanDemo {
    readonly rows = artikel;
    readonly localeText = localeTextDe;
    readonly query = signal('');
    readonly columns: { field: string; title: string; flex: number; minWidth: number; dataType?: 'number' | 'date' }[] = [
        { field: 'name', title: 'Bezeichnung', flex: 2, minWidth: 240 },
        { field: 'kategorie', title: 'Kategorie', flex: 1, minWidth: 150 },
        { field: 'preis', title: 'Preis', flex: 1, minWidth: 130, dataType: 'number' },
        { field: 'datum', title: 'Datum', flex: 1, minWidth: 150, dataType: 'date' }
    ];
}`
    };
}
