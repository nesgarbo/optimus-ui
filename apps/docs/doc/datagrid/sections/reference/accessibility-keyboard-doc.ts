import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'dg-reference-accessibility-keyboard-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                This is the complete list of keys for someone who tests the grid with a keyboard or writes a key reference for their own users. The <a [routerLink]="'/datagrid/keyboard'" fragment="keys" class="doc-link">Keys</a> page is the shorter
                list for a developer. This one adds the keys of the parts around the cells, the exact conditions, and the keys the grid leaves alone.
            </p>
            <p>The keys are the same in every framework the grid supports. "Ctrl or Cmd" means either one, and a key that needs a feature names the input and plugin that turn it on.</p>
            <h3 id="accessibility-keyboard-one-place-in-the-tab-order">One place in the Tab order</h3>
            <p>The grid is one tab stop. Tab lands on the active cell, or the first header cell, and the next Tab leaves.</p>
            <p>With <i>tabNavigation="cell"</i>, Tab and Shift with Tab walk the cells in reading order and leave past the last or before the first. The grid never takes Ctrl or Cmd with Tab.</p>
            <h3 id="accessibility-keyboard-moving-between-cells">Moving between cells</h3>
            <p>These work in the header and the body. A header row is row -1, and a grid with column groups has more header rows above it.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Key</th>
                            <th>Action</th>
                            <th>Needs</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Arrow Up, Arrow Down</td>
                            <td>Move one row. The grid stops at the first header row and at the last row.</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td>Arrow Left, Arrow Right</td>
                            <td>Move one column. In a right to left grid the left arrow goes to the next column. On a column group cell they step over the whole group.</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td>Home, End</td>
                            <td>First or last cell of the row</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td>Ctrl or Cmd with Home, End</td>
                            <td>First cell of the first header row, or last cell of the last row</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td>Page Up, Page Down</td>
                            <td>Move by the rows that fit the view</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td>Alt with Arrow Right, Arrow Left</td>
                            <td>Open or close the row (a tree node, a detail panel or a group). The same keys without Alt do it on the first cell of the row. See below.</td>
                            <td>Tree, detail or group</td>
                        </tr>
                        <tr>
                            <td>Shift with any movement key</td>
                            <td>Extend the selection from the cell where it started</td>
                            <td><i>selectionMode="multiple"</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                An arrow, Page Up, Page Down, Home or End pressed on a checkbox, a button, a link or the row handle inside a cell moves to the neighboring cell as if the cell had the focus. A text field, a select, a radio group and a slider keep
                their keys. That does not apply inside an open editor.
            </p>
            <h3 id="accessibility-keyboard-selecting">Selecting</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Key</th>
                            <th>Action</th>
                            <th>Needs</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Space</td>
                            <td>Select or unselect the active row. On a header cell it presses the sort button.</td>
                            <td><i>selectionMode</i></td>
                        </tr>
                        <tr>
                            <td>Ctrl or Cmd with A</td>
                            <td>Select all</td>
                            <td><i>selectionMode="multiple"</i></td>
                        </tr>
                        <tr>
                            <td>Ctrl or Cmd with Space</td>
                            <td>Select the column of the active cell</td>
                            <td><i>selectionUnit="range"</i></td>
                        </tr>
                        <tr>
                            <td>Ctrl or Cmd with Shift and Space</td>
                            <td>Select every column from the one the selection started on to the active one</td>
                            <td><i>selectionUnit="range"</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="accessibility-keyboard-header-cells">Header cells</h3>
            <p>A header cell can hold a sort button, a filter button, the column menu button and the resizer. None of them is a tab stop.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Key</th>
                            <th>Action</th>
                            <th>Needs</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Enter, Space</td>
                            <td>Press the sort button, or the toggle of a column group. A header cell with neither moves the focus to its first control.</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td>Shift, Ctrl or Cmd with Enter</td>
                            <td>Add the column to the sort, as a click with the same key does</td>
                            <td><i>sortMode="multiple"</i></td>
                        </tr>
                        <tr>
                            <td>F2</td>
                            <td>Move the focus into the cell without pressing anything: to the resizer when the column has one, otherwise to the first control</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td>Tab, Shift with Tab</td>
                            <td>From a control of the cell: the next or the previous control; past the last or before the first, back to the cell</td>
                            <td>A cell with controls</td>
                        </tr>
                        <tr>
                            <td>Escape</td>
                            <td>Leave the controls and return to the cell. Inside a popover or a dialog that is in the grid, the first Escape closes that.</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td>Alt with Arrow Down</td>
                            <td>Open the column menu and move the focus to its first item</td>
                            <td>The column menu part</td>
                        </tr>
                        <tr>
                            <td>Ctrl or Cmd with Shift and Arrow Left, Arrow Right</td>
                            <td>Move the column one place, or the whole group on a group header cell. The arrow is visual, so it flips in a right to left grid.</td>
                            <td><i>reorderableColumns</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h4>The column resizer</h4>
            <p>F2 on a header cell focuses the resizer. These keys work while it has the focus.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Key</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Arrow Right, Arrow Left</td>
                            <td>Wider or narrower by 8 pixels. In a right to left grid the arrows flip.</td>
                        </tr>
                        <tr>
                            <td>Shift with Arrow Right, Arrow Left</td>
                            <td>The same by 32 pixels</td>
                        </tr>
                        <tr>
                            <td>Home</td>
                            <td>The minimum width</td>
                        </tr>
                        <tr>
                            <td>End</td>
                            <td>The maximum width. A column with no maximum goes to its width or 1,000 pixels, whichever is larger.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>On a column group the resizer changes the group's width and shares it among its columns.</p>
            <h3 id="accessibility-keyboard-entering-a-cell-and-editing">Entering a cell and editing</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Key</th>
                            <th>Action</th>
                            <th>Needs</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Enter, F2</td>
                            <td>Enter the cell: press its button when it holds one button, focus its first control when it holds several, or open an editable cell for editing. Shift with Enter or F2 does not open the editor.</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td>A printable key</td>
                            <td>Open an editable cell for editing, starting with that character. Space opens it only when there is no <i>selectionMode</i>.</td>
                            <td><i>editMode</i></td>
                        </tr>
                        <tr>
                            <td>A key of an input method (composition)</td>
                            <td>Open the editor on the first key and leave the confirming Enter to the input method</td>
                            <td><i>editMode</i></td>
                        </tr>
                        <tr>
                            <td>Ctrl or Cmd with Z</td>
                            <td>Undo</td>
                            <td>History plugin or a shared history</td>
                        </tr>
                        <tr>
                            <td>Ctrl or Cmd with Shift and Z, Ctrl with Y</td>
                            <td>Redo. Cmd with Y does nothing.</td>
                            <td>History plugin or a shared history</td>
                        </tr>
                        <tr>
                            <td>Ctrl or Cmd with C</td>
                            <td>Copy the selection. With text marked inside one cell the browser copies that text instead.</td>
                            <td>A selection</td>
                        </tr>
                        <tr>
                            <td>Ctrl or Cmd with Shift and C</td>
                            <td>Copy the selection with the visible column titles as the first line</td>
                            <td>A selection</td>
                        </tr>
                        <tr>
                            <td>Ctrl or Cmd with X</td>
                            <td>Cut: copy the selected range, then clear its editable cells as one change</td>
                            <td><i>editMode</i>, <i>selectionUnit</i> other than <i>row</i></td>
                        </tr>
                        <tr>
                            <td>Ctrl or Cmd with V</td>
                            <td>Paste into the editable cells from the active cell</td>
                            <td><i>editMode</i></td>
                        </tr>
                        <tr>
                            <td>Ctrl or Cmd with D</td>
                            <td>Fill the selection down from its first row</td>
                            <td><i>fillHandle</i>, <i>selectionMode</i>, <i>selectionUnit</i> other than <i>row</i></td>
                        </tr>
                        <tr>
                            <td>Ctrl or Cmd with R</td>
                            <td>Fill the selection right from its first column</td>
                            <td>The same</td>
                        </tr>
                        <tr>
                            <td>Delete, Backspace</td>
                            <td>Clear the editable cells of the selected range as one change</td>
                            <td><i>editMode</i>, <i>selectionUnit</i> other than <i>row</i></td>
                        </tr>
                        <tr>
                            <td>Insert</td>
                            <td>Add a row below the active one</td>
                            <td><i>rowCommands</i></td>
                        </tr>
                        <tr>
                            <td>Delete</td>
                            <td>Remove the selected rows, or the active row when none is selected. A selected range of cells is cleared instead, see above.</td>
                            <td><i>rowCommands</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>Insert and Delete count only without a modifier and do nothing on a header cell. Ctrl or Cmd with C counts with Shift held, which adds the column titles; X, D, R and V do not count with Shift or Alt held.</p>
            <h4>While an editor is open</h4>
            <p>The editor keeps these keys. A custom editor can take more.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Key</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Enter</td>
                            <td>Commit and move down one row. Shift with Enter moves up. Enter is left to the field in a text area, on a button, with Alt, Ctrl or Cmd, and during input method composition.</td>
                        </tr>
                        <tr>
                            <td>Ctrl or Cmd with Enter</td>
                            <td>Commit and write the value into every editable cell of the selected range as one change. The selection stays.</td>
                        </tr>
                        <tr>
                            <td>Tab, Shift with Tab</td>
                            <td>Commit and move right or left. An editor with several controls moves among them first. In row edit mode Tab moves to the next editor of the row.</td>
                        </tr>
                        <tr>
                            <td>Escape</td>
                            <td>Cancel and return to the cell. A rich text field takes the first Escape when its own layer is closed.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="accessibility-keyboard-rows-trees-and-groups">Rows, trees and groups</h3>
            <p>On the first cell of a row (or on any cell with Alt held) the arrow that points into the content opens a closed node, and the arrow that points out closes an open one. In a right to left grid the two arrows swap.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Key</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Arrow Right</td>
                            <td>Open a closed node, group or detail panel</td>
                        </tr>
                        <tr>
                            <td>Arrow Left</td>
                            <td>Close an open one. On a closed node, go to its parent row.</td>
                        </tr>
                        <tr>
                            <td>Enter</td>
                            <td>Open or close a group row</td>
                        </tr>
                        <tr>
                            <td>Space</td>
                            <td>Open or close a group row when the grid does not select</td>
                        </tr>
                        <tr>
                            <td>Ctrl or Cmd with Shift and Arrow Up, Arrow Down</td>
                            <td>Move the row one place, from its handle or from the cell that holds the handle (<i>reorderableRows</i>)</td>
                        </tr>
                        <tr>
                            <td>Ctrl or Cmd with Shift and Arrow Left, Arrow Right</td>
                            <td>In a tree, take the row out of its parent or into the previous sibling (<i>treeRows</i>)</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>A flat grid with detail panels takes only the Alt form. A move that the data does not allow is announced: see <a [routerLink]="'/datagrid/reference'" fragment="accessibility-announcements" class="doc-link">Announcements</a>.</p>
            <h3 id="accessibility-keyboard-escape">Escape</h3>
            <p>Escape acts on what is nearest to the focus.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Where the focus is</th>
                            <th>What Escape does</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>In an open editor</td>
                            <td>Cancels the edit and returns to the cell</td>
                        </tr>
                        <tr>
                            <td>In the context menu or a popover menu of the grid</td>
                            <td>Closes it and returns the focus to the cell, or to the header cell</td>
                        </tr>
                        <tr>
                            <td>On a control inside a cell or a header cell</td>
                            <td>Returns the focus to the cell</td>
                        </tr>
                        <tr>
                            <td>Anywhere in the grid while a column resize, a column move, a row drag or a fill is in progress</td>
                            <td>Cancels it</td>
                        </tr>
                        <tr>
                            <td>On a cell whose truncated text is shown in full</td>
                            <td>Hides that text. The key is then handled as in the rows above.</td>
                        </tr>
                        <tr>
                            <td>Inside a dialog or popover that holds the grid</td>
                            <td>Closes the grid's own layer first, then the dialog</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="accessibility-keyboard-parts-around-the-cells">Parts around the cells</h3>
            <h4>Context menu</h4>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Key</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Context menu key, Shift with F10</td>
                            <td>Open the menu under the active cell</td>
                        </tr>
                        <tr>
                            <td>Arrow Down, Arrow Up</td>
                            <td>Next or previous item, wrapping, skipping disabled items</td>
                        </tr>
                        <tr>
                            <td>Home, End</td>
                            <td>First or last item</td>
                        </tr>
                        <tr>
                            <td>Escape, Tab</td>
                            <td>Close the menu and return the focus to the cell</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>A right click with Shift held still opens the browser's own menu, so a user can always reach it. Shift with F10 is a key press and opens the grid's menu.</p>
            <h4>Set filter</h4>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Key</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Arrow Down in the search field</td>
                            <td>Move the focus to the list</td>
                        </tr>
                        <tr>
                            <td>Enter in the search field</td>
                            <td>Keep exactly the values the search found and apply</td>
                        </tr>
                        <tr>
                            <td>Arrow Up, Arrow Down</td>
                            <td>Previous or next value</td>
                        </tr>
                        <tr>
                            <td>Home, End</td>
                            <td>First or last value</td>
                        </tr>
                        <tr>
                            <td>Page Up, Page Down</td>
                            <td>Move by a page of values</td>
                        </tr>
                        <tr>
                            <td>Space</td>
                            <td>Check or uncheck the value</td>
                        </tr>
                        <tr>
                            <td>Enter</td>
                            <td>Apply, when the set filter is shown as a menu</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="accessibility-keyboard-keys-the-grid-leaves-alone">Keys the grid leaves alone</h3>
            <ul>
                <li>Tab, when the grid is one tab stop and no cell holds two or more controls.</li>
                <li>Every key while the focus is in a field, a select or another custom control, except Escape, and Tab in a cell with two or more controls.</li>
                <li>Any key with Alt, except Alt with the left and right arrows on a row and Alt with Arrow Down on a header cell.</li>
                <li>Single character page shortcuts. The grid listens on its own table container only, so a page shortcut keeps working while the focus is outside the grid.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgReferenceAccessibilityKeyboardDoc {}
