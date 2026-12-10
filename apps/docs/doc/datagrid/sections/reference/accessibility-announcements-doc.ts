import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'dg-reference-accessibility-announcements-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                This page lists what a screen reader user hears from the grid without moving the focus, for a tester who must check each message and a translator who must write them. The texts are the defaults of <i>defaultDataGridLocaleText</i> in
                English. <i>&#123;field&#125;</i>, <i>&#123;count&#125;</i> and the other braces are replaced, and a number is formatted for the locale of the grid ("1,204").
            </p>
            <h3 id="accessibility-announcements-the-two-regions">The two regions</h3>
            <p>The root draws two visually hidden regions.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Region</th>
                            <th>Attributes</th>
                            <th>Says</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>data-part="live-region"</i></td>
                            <td><i>role="status"</i>, <i>aria-live="polite"</i>, <i>aria-atomic="true"</i></td>
                            <td>Everything in the first table below</td>
                        </tr>
                        <tr>
                            <td><i>data-part="alert-region"</i></td>
                            <td><i>role="alert"</i>, <i>aria-live="assertive"</i>, <i>aria-atomic="true"</i></td>
                            <td>The message of a refused edit</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>A third element, the license banner, has <i>role="alert"</i> and appears only while the license is not valid. It says the license message.</p>
            <p>How the regions behave:</p>
            <ul>
                <li>Nothing is announced before the grid is ready, or after it is destroyed.</li>
                <li>A message that is the same as the one in the region now is not set again at once. The region is emptied and filled again 100 ms later, so a second sort by the same column, or a second edit of the same cell, is heard twice.</li>
                <li>A cancelled edit empties the status region, so an old message does not linger.</li>
                <li>The alert region says a refused value once for each cell and message. Fixing the value clears it.</li>
            </ul>
            <h3 id="accessibility-announcements-messages-of-the-status-region">Messages of the status region</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Text</th>
                            <th>When it fires</th>
                            <th>Label</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Sorted by Price, ascending</td>
                            <td>
                                A sort changes by a click, a key or <i>sortColumn</i>. With several sort columns the text of each is said in full, joined with ", then ": "Sorted by Category, ascending, then Sorted by Price, descending". Each part is
                                a whole label, so a translation can order its words freely.
                            </td>
                            <td><i>sortedAscending</i>, <i>sortedDescending</i>, <i>sortJoin</i></td>
                        </tr>
                        <tr>
                            <td>Sorting removed from Price</td>
                            <td>A column leaves the sort</td>
                            <td><i>sortRemoved</i></td>
                        </tr>
                        <tr>
                            <td>1,234 rows, 1 row, No rows</td>
                            <td>
                                The filter result changes, whoever wrote the filter (a search box of the page included), and when the data empties. While the user types, it is said once the count holds for half a second, not on every key. The filter
                                the grid starts with is not said.
                            </td>
                            <td><i>rowCount</i>, <i>rowCountOne</i>, <i>rowCountNone</i></td>
                        </tr>
                        <tr>
                            <td>5 selected, Selection cleared</td>
                            <td>The selection changes, after 250 ms of quiet so a held key or a drag says it once. For cells and ranges the count is of cells.</td>
                            <td><i>selectedCount</i>, <i>selectedNone</i></td>
                        </tr>
                        <tr>
                            <td>East expanded, 1,204 rows</td>
                            <td>A group opens. With one row: "East expanded, 1 row".</td>
                            <td><i>groupExpanded</i></td>
                        </tr>
                        <tr>
                            <td>docs expanded, docs collapsed</td>
                            <td>
                                A tree node, a detail panel or a group opens or closes. The name is the text of the first column of the row, or the group value, or the row number when there is no text. It fires for a pointer, a key or a button, and
                                not when the application calls <i>toggleRow</i>.
                            </td>
                            <td><i>rowExpanded</i>, <i>rowCollapsed</i></td>
                        </tr>
                        <tr>
                            <td>Page 2 of 800</td>
                            <td>The paginator changes the page or the rows per page</td>
                            <td><i>pageChanged</i></td>
                        </tr>
                        <tr>
                            <td>Loading</td>
                            <td>A request for rows to a server has been running for half a second; a faster answer is not announced, so it does not talk over a sort or a filter</td>
                            <td><i>loadingRows</i></td>
                        </tr>
                        <tr>
                            <td>The rows could not be loaded</td>
                            <td>A request fails</td>
                            <td><i>loadFailed</i></td>
                        </tr>
                        <tr>
                            <td>Edited Price, row 12</td>
                            <td>A cell edit is committed, after 250 ms. The row number is the place in the view, counted from 1.</td>
                            <td><i>cellEdited</i></td>
                        </tr>
                        <tr>
                            <td>Saved row 12</td>
                            <td>One commit changes several cells of one row, for example a row edit</td>
                            <td><i>rowSaved</i></td>
                        </tr>
                        <tr>
                            <td>Inserted row 3</td>
                            <td>A row command inserted a row</td>
                            <td><i>rowInserted</i></td>
                        </tr>
                        <tr>
                            <td>Removed 2 rows</td>
                            <td>A row command removed rows</td>
                            <td><i>rowsRemoved</i></td>
                        </tr>
                        <tr>
                            <td>Pasted 6 cells</td>
                            <td>A paste writes cells</td>
                            <td><i>cellsPasted</i></td>
                        </tr>
                        <tr>
                            <td>Pasted 3 cells, 1 not accepted</td>
                            <td>A paste leaves cells out: text that does not parse for its column, or a value the validator refuses</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td>3 cells were refused after checking</td>
                            <td>A validator that answers late refused cells a paste, fill or clear had written; one refused cell announces its own message</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td>Pasted 1 cell, 2 rows past the last row were left out</td>
                            <td>A paste runs past the last row and no handler adds the rows</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td>Filled 1 cell, Filled 6 cells</td>
                            <td>A fill by the handle or by Ctrl or Cmd with D or R</td>
                            <td><i>cellsFilled</i></td>
                        </tr>
                        <tr>
                            <td>Reverted 3 cells</td>
                            <td>The changes plugin gives original values back</td>
                            <td><i>cellsReverted</i></td>
                        </tr>
                        <tr>
                            <td>Undid the last change</td>
                            <td>Undo</td>
                            <td><i>undone</i></td>
                        </tr>
                        <tr>
                            <td>Redid the last change</td>
                            <td>Redo</td>
                            <td><i>redone</i></td>
                        </tr>
                        <tr>
                            <td>1 cell was left as it is, it changed since; 3 cells were left as they are, they changed since</td>
                            <td>Undo or redo left a cell alone because it changed after the edit. When other cells were written, it follows the undo or redo text, as in "Undid the last change. 1 cell was left as it is, it changed since"</td>
                            <td><i>undoConflict</i></td>
                        </tr>
                        <tr>
                            <td>Price moved to position 3</td>
                            <td>A column moves by a drag, by Ctrl or Cmd with Shift and an arrow, or from the column menu. A column group says its own name.</td>
                            <td><i>columnMoved</i></td>
                        </tr>
                        <tr>
                            <td>Price cannot move that way</td>
                            <td>Ctrl or Cmd with Shift and an arrow at the edge of the frozen zone, or of the group that holds the column or group.</td>
                            <td><i>columnCannotMove</i></td>
                        </tr>
                        <tr>
                            <td>Row moved from position 4 to 5</td>
                            <td>A row moves by a drag, by the keys or by <i>moveRow</i></td>
                            <td><i>rowMoved</i></td>
                        </tr>
                        <tr>
                            <td>Documents moved before Reports, Documents moved after Reports, Documents moved into Reports</td>
                            <td>A tree row moves. The names are the text of the first column.</td>
                            <td><i>rowMovedBefore</i>, <i>rowMovedAfter</i>, <i>rowMovedInside</i></td>
                        </tr>
                        <tr>
                            <td>3 rows moved into Reports</td>
                            <td>Several selected tree rows move together</td>
                            <td><i>rowsMoving</i></td>
                        </tr>
                        <tr>
                            <td>Documents cannot move that way</td>
                            <td>A tree row is asked to move where it cannot go</td>
                            <td><i>rowCannotMove</i></td>
                        </tr>
                        <tr>
                            <td>Change discarded, the grid was updated</td>
                            <td>A column resize, a column move, a row move or a fill by pointer is dropped because the grid changed under it before its frame</td>
                            <td><i>dragDiscarded</i></td>
                        </tr>
                        <tr>
                            <td>orders.csv is ready, 1,204 rows</td>
                            <td>An export of the export part is ready. With one row: "orders.csv is ready, 1 row".</td>
                            <td><i>exportReady</i></td>
                        </tr>
                        <tr>
                            <td>Rows grouped by Region, level 1</td>
                            <td>The group panel adds a level</td>
                            <td><i>groupAdded</i></td>
                        </tr>
                        <tr>
                            <td>Region is now group level 2</td>
                            <td>The group panel moves a level</td>
                            <td><i>groupMoved</i></td>
                        </tr>
                        <tr>
                            <td>Rows no longer grouped by Region</td>
                            <td>The group panel removes a level</td>
                            <td><i>groupRemoved</i></td>
                        </tr>
                        <tr>
                            <td>Region moved to Rows</td>
                            <td>The pivot panel puts a field in a list</td>
                            <td><i>pivotFieldMoved</i></td>
                        </tr>
                        <tr>
                            <td>Region removed from Rows</td>
                            <td>The pivot panel takes a field out</td>
                            <td><i>pivotFieldRemoved</i></td>
                        </tr>
                        <tr>
                            <td>The message of the validator</td>
                            <td>A validator that answers later says a value is not valid while the user is still in the editor.</td>
                            <td>The text the validator returns</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The sort, filter, selection, page and expansion messages are the ones people expect from the grid. The rest report an edit or a change of layout that the user made with a key or a menu, where nothing else on the screen says it
                happened to someone who cannot see it.
            </p>
            <h3 id="accessibility-announcements-messages-of-the-alert-region">Messages of the alert region</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Text</th>
                            <th>When it fires</th>
                            <th>Label</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Enter a number</td>
                            <td>A text that is not a number is committed in a number column</td>
                            <td><i>invalidNumber</i></td>
                        </tr>
                        <tr>
                            <td>Enter a date</td>
                            <td>The same for a date column</td>
                            <td><i>invalidDate</i></td>
                        </tr>
                        <tr>
                            <td>Enter true or false</td>
                            <td>The same for a boolean column</td>
                            <td><i>invalidBoolean</i></td>
                        </tr>
                        <tr>
                            <td>Enter a valid value</td>
                            <td>The column's <i>valueParser</i> returns <i>undefined</i> for the typed text</td>
                            <td><i>invalidValue</i></td>
                        </tr>
                        <tr>
                            <td>The message of the validator</td>
                            <td>A validator of <i>[validate]</i> refuses the value on commit</td>
                            <td>The text the validator returns</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>The field is <i>aria-invalid</i> and <i>aria-describedby</i> points at the same message, which is also shown under the field.</p>
            <h3 id="accessibility-announcements-what-is-not-announced">What is not announced</h3>
            <ul>
                <li>
                    What the application sets through the API (<i>toggleRow</i>, a model such as <i>sort</i> or <i>selection</i>). The application knows. The filter result is the exception, because a person who typed in a search box wants the count.
                </li>
                <li>The paginator's page report ("1 to 10 of 8,000"). It is plain text and has no live region of its own.</li>
                <li>The count on the control that brings new rows into view ("3 new rows"). It is the name of a button.</li>
                <li>A live flash of a changed cell. It is visual, and the new value is in the cell.</li>
            </ul>
            <h3 id="accessibility-announcements-translate-and-check-them">Translate and check them</h3>
            <p>
                Pass the changed texts in the <i>localeText</i> input of the root; a label that says how many takes one text for each plural form of the locale. See
                <a [routerLink]="'/datagrid/sorting'" fragment="accessibility" class="doc-link">Sort accessibility</a> and <a [routerLink]="'/datagrid/selection'" fragment="accessibility" class="doc-link">Selection accessibility</a> for examples.
            </p>
            <p>
                To check a message without a screen reader, read the text of <i>[data-part="live-region"]</i> and <i>[data-part="alert-region"]</i> after the action. The specs named in the
                <a [routerLink]="'/datagrid/reference'" fragment="accessibility-support" class="doc-link">WCAG support page</a> do exactly that.
            </p>
        </app-docsectiontext>
    `
})
export class DgReferenceAccessibilityAnnouncementsDoc {}
