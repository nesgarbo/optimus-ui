import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'dg-keyboard-keys-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The movement keys always work; the others need the matching feature.</p>
            <h3 id="keys-moving">Moving</h3>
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
                            <td>Arrow keys</td>
                            <td>Move to the next cell</td>
                        </tr>
                        <tr>
                            <td><i>Home</i>, <i>End</i></td>
                            <td>First or last cell of the row</td>
                        </tr>
                        <tr>
                            <td><i>Ctrl</i> or <i>Cmd</i> with <i>Home</i>, <i>End</i></td>
                            <td>First or last cell of the grid</td>
                        </tr>
                        <tr>
                            <td><i>Page Up</i>, <i>Page Down</i></td>
                            <td>Move by the rows that fit the viewport</td>
                        </tr>
                        <tr>
                            <td><i>Tab</i></td>
                            <td>Next control inside a cell; otherwise out of the grid, or with <i>tabNavigation="cell"</i> the next cell</td>
                        </tr>
                        <tr>
                            <td><i>Escape</i></td>
                            <td>Leave the control and return to the cell; inside a popover or dialog it closes that first</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The up arrow from the column header row goes to the group header rows above it, if there are any. With <a [routerLink]="'/datagrid/pagination'" fragment="row-indices" class="doc-link">pagination</a> the movement keys stay inside the
                page.
            </p>
            <h3 id="keys-selecting">Selecting</h3>
            <p>These need <i>selectionMode</i>. Extending a selection and selecting all need <i>selectionMode="multiple"</i>.</p>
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
                            <td><i>Shift</i> with a movement key</td>
                            <td>Extend the selection from the cell where it started</td>
                        </tr>
                        <tr>
                            <td><i>Ctrl</i> or <i>Cmd</i> with <i>A</i></td>
                            <td>Select all</td>
                        </tr>
                        <tr>
                            <td><i>Space</i></td>
                            <td>Select the active row</td>
                        </tr>
                        <tr>
                            <td><i>Ctrl</i> or <i>Cmd</i> with <i>Space</i></td>
                            <td>Select the column of the active cell; with <i>Shift</i>, every column from where the selection started (<i>selectionUnit="range"</i>)</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="keys-clipboard">Clipboard</h3>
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
                            <td><i>Ctrl</i> or <i>Cmd</i> with <i>C</i></td>
                            <td>Copy the selection</td>
                        </tr>
                        <tr>
                            <td><i>Ctrl</i> or <i>Cmd</i> with <i>Shift</i> and <i>C</i></td>
                            <td>Copy the selection with the column titles as the first line</td>
                        </tr>
                        <tr>
                            <td><i>Ctrl</i> or <i>Cmd</i> with <i>X</i></td>
                            <td>Copy the selected range, then clear its editable cells (needs <i>editingPlugin()</i>)</td>
                        </tr>
                        <tr>
                            <td><i>Ctrl</i> or <i>Cmd</i> with <i>V</i></td>
                            <td>Emit the clipboard rows as <i>(cellsPaste)</i>; editable cells are written from the active cell</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>See <a [routerLink]="'/datagrid/clipboard'" fragment="overview" class="doc-link">Clipboard</a>.</p>
            <h3 id="keys-header-cells">Header cells</h3>
            <p>
                The sort button, filter button, column menu button and resizer stay out of the Tab order, so the grid is still one tab stop. These keys reach them, as the
                <a href="https://www.w3.org/WAI/ARIA/apg/patterns/grid/" target="_blank" rel="noopener" class="doc-link">grid pattern</a> describes. A text field in a header, such as a
                <a [routerLink]="'/datagrid/filtering'" fragment="filter-row" class="doc-link">filter row</a>, keeps its own tab stop.
            </p>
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
                            <td><i>Space</i>, <i>Enter</i></td>
                            <td>Press the sort button or the toggle of a column group; with neither, focus the first control</td>
                        </tr>
                        <tr>
                            <td><i>F2</i></td>
                            <td>Focus the resizer when the column has one, otherwise the first control, without pressing anything</td>
                        </tr>
                        <tr>
                            <td><i>Tab</i>, <i>Shift</i> with <i>Tab</i></td>
                            <td>Next or previous control in the cell; past the last or before the first, back to the cell</td>
                        </tr>
                        <tr>
                            <td><i>Escape</i></td>
                            <td>Leave the controls and return to the cell</td>
                        </tr>
                        <tr>
                            <td><i>Alt</i> with <i>Down</i></td>
                            <td>Open the column menu and focus its first item; closing it returns to the cell</td>
                        </tr>
                        <tr>
                            <td><i>Shift</i>, <i>Ctrl</i> or <i>Cmd</i> with <i>Enter</i></td>
                            <td>With <i>sortMode="multiple"</i>, add the column to the sort</td>
                        </tr>
                        <tr>
                            <td><i>Ctrl</i> or <i>Cmd</i> with <i>Shift</i> and an arrow</td>
                            <td>With <i>reorderableColumns</i>, move the focused column header one place</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>To open a filter menu, press <i>F2</i> on the header cell, <i>Tab</i> to the filter button and press <i>Enter</i>.</p>
            <h3 id="keys-entering-a-cell-and-editing">Entering a cell and editing</h3>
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
                            <td><i>Enter</i>, <i>F2</i></td>
                            <td>Focus the first control of the cell, press it when it is a button, or open an editable cell (needs <i>editMode</i>)</td>
                        </tr>
                        <tr>
                            <td>A printable key</td>
                            <td>Open an editable cell, starting with that character</td>
                        </tr>
                        <tr>
                            <td><i>Ctrl</i> or <i>Cmd</i> with <i>Z</i></td>
                            <td>Undo the last change (needs <i>historyPlugin()</i>)</td>
                        </tr>
                        <tr>
                            <td><i>Ctrl</i> or <i>Cmd</i> with <i>Shift</i> and <i>Z</i>, <i>Ctrl</i> with <i>Y</i></td>
                            <td>Redo</td>
                        </tr>
                        <tr>
                            <td><i>Ctrl</i> or <i>Cmd</i> with <i>D</i>, <i>R</i></td>
                            <td>Fill down or right from the first row or column of the selection (needs <i>fillHandle</i> and <i>fillHandlePlugin()</i>)</td>
                        </tr>
                        <tr>
                            <td><i>Delete</i>, <i>Backspace</i></td>
                            <td>Clear the editable cells of the selected range (needs a range selection and <i>editingPlugin()</i>)</td>
                        </tr>
                        <tr>
                            <td><i>Ctrl</i> or <i>Cmd</i> with <i>Enter</i> while editing</td>
                            <td>Commit the value and write it into every editable cell of the selected range</td>
                        </tr>
                        <tr>
                            <td><i>Insert</i>, <i>Delete</i></td>
                            <td>Add a row below the active one, remove the selected rows (needs <i>rowCommands</i> and <i>rowCommandsPlugin()</i>)</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                While an editor is open, <i>Enter</i>, <i>Tab</i>, <i>Escape</i> and, in a one-line field, the up and down arrows belong to it; see <a [routerLink]="'/datagrid/editing'" fragment="cell" class="doc-link">Cell edit</a>. More on
                <a [routerLink]="'/datagrid/editing'" fragment="undo-redo" class="doc-link">Undo and redo</a> and the <a [routerLink]="'/datagrid/clipboard'" fragment="fill-handle" class="doc-link">Fill handle</a>.
            </p>
            <h3 id="keys-opening-rows">Opening rows</h3>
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
                            <td><i>Alt</i> with <i>Right</i>, <i>Left</i></td>
                            <td>Open and close the detail panel or tree node of the row</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>On the first cell of a group or tree row the plain arrows work too; see <a [routerLink]="'/datagrid/keyboard'" fragment="structures" class="doc-link">Groups, trees and RTL</a>.</p>
            <h3 id="keys-details">Details</h3>
            <ul>
                <li>While a range of cells is selected, <i>Delete</i> clears the cells and removes no row.</li>
                <li>A character typed with AltGr or Option counts as typing.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgKeyboardKeysDoc {}
