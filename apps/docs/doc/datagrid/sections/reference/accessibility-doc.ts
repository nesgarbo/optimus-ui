import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-reference-accessibility-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The grid takes one place in the Tab order, and the arrow keys move between cells inside it. A screen reader user hears the grid name on entry, then the header and position of each cell.</p>
            <p>
                Three pages go deeper: <a [routerLink]="'/datagrid/reference'" fragment="accessibility-support" class="doc-link">WCAG support</a> lists every criterion with the test that shows it,
                <a [routerLink]="'/datagrid/reference'" fragment="accessibility-keyboard" class="doc-link">Keyboard map</a> every key, and
                <a [routerLink]="'/datagrid/reference'" fragment="accessibility-announcements" class="doc-link">Announcements</a> every live region text.
            </p>
            <h3 id="accessibility-structure">Structure</h3>
            <p>
                The table part is <i>role="grid"</i>, or <i>treegrid</i> while rows are grouped, pivoted, nested or carry detail panels. The header is a <i>rowgroup</i> of <i>row</i>s of <i>columnheader</i>s, and the body is a <i>rowgroup</i> of
                <i>row</i>s of <i>gridcell</i>s. Every part renders its role on its own host element, so the cells of a row are direct children of the row in the accessibility tree.
            </p>
            <p>
                Give the grid a name with <i>ariaLabel</i> or <i>ariaLabelledby</i> on the root. A grid without a header row has its cells announced without column names; a
                <a [routerLink]="'/datagrid/columns'" fragment="header" class="doc-link">visually hidden head</a> keeps the names.
            </p>
            <h4>Where each row and cell is</h4>
            <p>Only some rows and columns are in the page at a time, so every row and every cell says where it is.</p>
            <ul>
                <li><i>aria-rowcount</i> is the whole view, header rows and footer rows included. It is <i>-1</i> while an infinite source may have more rows.</li>
                <li>On a page of a paginated grid, <i>aria-rowcount</i> is still the whole view, and <i>aria-rowindex</i> counts over the whole view too.</li>
                <li><i>aria-rowindex</i> is on every row, the empty state included. The row after the header rows has the index right after them.</li>
                <li><i>aria-colcount</i> is the number of visible columns.</li>
                <li><i>aria-colindex</i> is on every cell and header cell in the column window, so a cell that scrolled into the window still says which column it belongs to.</li>
            </ul>
            <h4>State of a row or the table</h4>
            <ul>
                <li>A tree grid row has <i>aria-level</i>, <i>aria-setsize</i> and <i>aria-posinset</i>, and <i>aria-expanded</i> when it can open.</li>
                <li>A grid with detail panels gives every row level 1 and <i>aria-expanded</i>, closed or open. Its panels are level 2.</li>
                <li>
                    <i>aria-sort</i> is on the sortable header cells: <i>ascending</i> or <i>descending</i> on the primary sort and <i>none</i> on the others. The header of a column sorted after the first also has an <i>aria-description</i> such as
                    "Sort priority 2, descending", so a screen reader user can learn the whole order; its texts are <i>sortPriorityAscending</i> and <i>sortPriorityDescending</i> in the locale text.
                </li>
                <li><i>aria-busy</i> is on the table while rows are loading, and on a row that has not arrived.</li>
                <li><i>aria-selected</i> is on the row, or on the cells when the unit is cell or range. A row that <i>rowSelectable</i> locks has no <i>aria-selected</i>. <i>aria-multiselectable</i> is on the table in multiple mode.</li>
            </ul>
            <h4>Row headers</h4>
            <p>
                Body cells are <i>gridcell</i>s. When one column holds the title of each row, such as a name, set <i>rowHeader</i> on its <i>p-data-grid-thead-cell</i>; its cells become <i>rowheader</i>s and a screen reader names the row as the user
                moves along it.
            </p>
            <p>Use it on one column only, and leave it off when no column titles the rows. Keys, selection and editing work on those cells as on any other. In the demo the names are the row headers.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="accessibility-names">Names</h3>
            <p>A header cell and its sort button take their name from <i>p-data-grid-thead-title</i>, so a resizer inside the cell does not add its width to the name ("Code 120"). Without a title, the cell names itself from its content.</p>
            <p>
                The resizer is a <i>separator</i> named "Resize Code column". Its <i>aria-valuenow</i> is in pixels and its <i>aria-valuetext</i> reads such as "170 pixels", and it follows the width while the width changes. The selection checkboxes
                are named "Select row" and "Select all rows".
            </p>
            <p>The toggle of a tree node or a detail panel carries the text of the first column of its row: "Expand row Documents" or "Collapse row Documents". In a group the toggle carries the group: "Expand East".</p>
            <p>A group row is named by its value and its size with a comma between them: "East, 1,204 rows", or "East, 1 row" for one row. The count follows the plural forms of the locale.</p>
            <p>All of these texts are labels that can be translated: <i>expandNamedRow</i>, <i>collapseNamedRow</i>, <i>expandGroup</i>, <i>collapseGroup</i> and <i>groupName</i>.</p>
            <h4>When the active cell scrolls out of the window</h4>
            <p>Focus moves to the scroll container, which holds the tab stop until the cell is back. Meanwhile it is a <i>group</i> named after the grid. Once a cell has the tab stop again, the container drops its role and name.</p>
            <h4>Landmarks of the presets</h4>
            <p>The preset toolbar and paginator name their landmarks after the grid ("Pagination, Products"), so two grids on one page do not repeat a landmark name. Pass <i>ariaLabel</i> to a preset to set the name by hand.</p>
            <h3 id="accessibility-what-a-screen-reader-is-told">What a screen reader is told</h3>
            <p>One visually hidden <i>role="status"</i> region of the root announces what changed, politely and once. A separate <i>role="alert"</i> region carries a refused edit.</p>
            <ul>
                <li>Sorting: "Sorted by Price, ascending", and the removal of a sort.</li>
                <li>Filtering: how many rows are left ("1,234 rows", "No rows"), whoever wrote the filter, a search box of the page included. The filter the grid starts with is not announced.</li>
                <li>Selection: "5 selected", after a short pause so a held key says it once.</li>
                <li>Opening and closing a group, a tree node or a detail panel, from the pointer, the keyboard or a button: "East expanded, 1,204 rows" for a group, "docs collapsed" for the rest, named by the first column of the row.</li>
                <li>The page, after the paginator moved it: "Page 2 of 800". The paginator's page report is plain text and has no live region of its own.</li>
                <li>A committed edit ("Edited Price, row 12"), a paste, an undo and a redo, a column or a row that moved.</li>
                <li>A fill: "Filled 6 cells" (<i>labels.cellsFilled</i>).</li>
                <li>A column resize, a column move, a row move or a fill by pointer that was dropped because the grid changed under it before its frame: "Change discarded, the grid was updated" (<i>labels.dragDiscarded</i>).</li>
            </ul>
            <h4>Refused edits</h4>
            <p>A refused edit goes to the alert region once for each cell and message. The field is <i>aria-invalid</i> with <i>aria-describedby</i> pointing at the message, which is also shown under the field.</p>
            <h4>What is not announced</h4>
            <p>
                What the application sets through the API (<i>toggleRow</i>, a model such as <i>sort</i>) is not announced, because the application already knows. The filter result is the exception, because a person who typed in a search box wants
                the count.
            </p>
            <h3 id="accessibility-keyboard-and-focus">Keyboard and focus</h3>
            <p>
                Tab enters the grid and Tab leaves it. Inside, the arrow keys move between cells, following the APG grid keys; see <a [routerLink]="'/datagrid/keyboard'" fragment="overview" class="doc-link">Keyboard</a>. Escape leaves a control. An
                editor that is open keeps Enter, Tab and Escape for itself.
            </p>
            <p>The mechanism is a roving <i>tabindex</i>: one cell at a time is in the Tab order, and the grid moves that place as focus moves.</p>
            <p>
                The focus ring is 2 pixels wide and drawn inside the cell. It does not depend on color. In forced colors mode the ring takes <i>Highlight</i>, selected rows and cells get an outline, and an invalid field gets an outline as well as the
                message.
            </p>
            <h3 id="accessibility-reading-order">Reading order</h3>
            <p>
                Browse mode of a screen reader reads a row's cells in document order, and the grid keeps that order the same as the column order. A virtualized row holds cells for lanes, not for columns, so after the column window moved, the cells of
                a row can be out of column order in the document.
            </p>
            <p>The grid puts them back in order of <i>aria-colindex</i> once the columns have stopped moving (150 ms after the last change). This applies to:</p>
            <ul>
                <li>every rendered row, the group and footer rows included;</li>
                <li>explicit cells declared in another order than their columns, such as a column frozen at the start but declared after the others.</li>
            </ul>
            <p>A row that holds the focus waits until the focus leaves it, because moving a node blurs it.</p>
            <h4>Header cells keep the order of the template</h4>
            <p>
                Header cells keep the order of the template, because that order is the column order. A header cell registers its column when it is created, and the place of a column among the others comes from where its header cell is in the
                document. Moving header cells to follow a user's reorder would change the registrations with the markup, and a column a user had placed would jump when the template changed.
            </p>
            <p>
                The effect is limited. After a user reorders or freezes a column, browse mode of a screen reader reads the header cells in template order. Everything that follows the grid pattern follows <i>aria-colindex</i> instead: the arrow keys,
                focus mode, and the table commands of VoiceOver, NVDA and JAWS. Cells of the body are not affected, because they are put in order of <i>aria-colindex</i> after the columns stop moving.
            </p>
            <p>What to do about it:</p>
            <ul>
                <li>Declare frozen columns first, and declare columns that a user cannot move in their natural order, so the template order is the order users see at first.</li>
                <li>Keep <i>aria-colindex</i> in mind when testing with a screen reader: the position it speaks is true even when the header cell is read out of visual order.</li>
            </ul>
            <h3 id="accessibility-dragging-has-an-alternative">Dragging has an alternative</h3>
            <p>Every drag of a column, a row within the grid, a group field or a pivot field has an alternative that needs no drag, as WCAG 2.5.7 asks: a click or a key. Moving a row to another grid has no such alternative yet; it needs a drag.</p>
            <ul>
                <li>A column moves one place with the column menu's "Move earlier" and "Move later", or with Ctrl or Cmd, Shift and an arrow on a header cell.</li>
                <li>A column's width changes with "Wider" and "Narrower" (32 pixels a step), or with the arrows on the resizer (F2 on the header cell).</li>
                <li>
                    A row moves with <i>moveRow</i> and the buttons the application gives it, or with Ctrl or Cmd, Shift and an arrow on its handle. The presets ship <i>p-data-grid-row-move-ui</i>, a pair of move up and move down buttons for pointer
                    users.
                </li>
            </ul>
            <p>Two drags have a keyboard alternative and a context menu alternative. A range is selected with Shift and the movement keys, or with Shift and a click on its far corner. The fill handle has Ctrl or Cmd with D and R.</p>
            <p>
                WCAG 2.5.7 asks for a single pointer alternative to dragging. The cell context menu offers Select range to here, shown when <i>selectionMode</i> is <i>multiple</i>, and Fill down and Fill right, shown when <i>fillHandle</i> is on and
                a fill is possible.
            </p>
            <p>The items need a context menu part in the template and come after its own items.</p>
            <h3 id="accessibility-target-size">Target size</h3>
            <p>
                Controls that are targets of their own are at least 24 by 24 CSS pixels (WCAG 2.5.8): the row toggle, the sort button, the paginator and menu buttons, the row handle. The resizer is 8 pixels wide, so that it does not cover the header.
                Its equivalent is the column menu's "Wider" and "Narrower", so a template that leaves out the column menu part has none.
            </p>
            <h3 id="accessibility-motion-and-color">Motion and color</h3>
            <p>Sorting, filtering, grouping, column and row moves and live flashes animate only when <i>prefers-reduced-motion: reduce</i> is not set and <i>motion</i> is not off.</p>
            <p>Under reduced motion, a live flash still marks the changed cell, held for its duration without a fade. The bar a worker shows while it computes stops moving and stays in place.</p>
            <p>
                Every state has a cue besides color. A selected row has an outline in forced colors, the sort has an indicator and an invalid field has a message. A flash that went up is darkest at the top of the cell and one that went down is
                darkest at the bottom, so the direction reads in grayscale too; <i>--p-data-grid-flash-edge</i> adds a line on that edge.
            </p>
            <h3 id="accessibility-right-to-left-and-text-direction">Right to left and text direction</h3>
            <p>
                Put <i>dir="rtl"</i> on any ancestor; see <a [routerLink]="'/datagrid/internationalization'" fragment="rtl" class="doc-link">Right to left</a>. The frozen start column is at the right edge, the arrows follow the screen and the scroll
                offset stays logical. Text of the other direction inside a cell is isolated (<i>unicode-bidi: isolate</i>), so a Latin code in an Arabic name does not reorder its neighbours.
            </p>
            <h3 id="accessibility-what-was-checked-and-what-was-not">What was checked, and what was not</h3>
            <h4>Checked automatically</h4>
            <p>
                The browser suite checks every page of these docs that has a grid, left to right and right to left. On December 4, 2026 it ran on the three showcases: the axe scan covered the 196 pages that have a grid on each, left to right and
                right to left, 392 runs per showcase with no violation. The forced colors emulation runs only on the demos of its own spec. The checks are:
            </p>
            <ul>
                <li>axe-core with the tags wcag2a, wcag2aa, wcag21a, wcag21aa and wcag22aa, without the best-practice rules, on the first render of each page, so the menus, panels and dialogs that open later are not scanned;</li>
                <li>the invariants of the structure above (indices, order, names, one tab stop, two live regions), read from the DOM.</li>
            </ul>
            <p>The keyboard paths and what each step announces were run in a browser and read from the live regions and the browser's accessibility tree.</p>
            <h4>One grid is checked apart</h4>
            <p>
                axe-core lays a map over the whole scroll area for its color contrast and target size rules. The 16,384 columns over 100,000 rows of the wide columns demo are more than that map holds, so those two rules run on every grid but that
                one, whose cells are styled like the rest. If the application's own tests run axe on a page with a grid that wide, leave those two rules to a narrower grid as well.
            </p>
            <h4>Not checked here</h4>
            <p>How NVDA, JAWS, VoiceOver and TalkBack speak the grid has not been tested. Run the main path with the screen reader and browser pairs the application supports:</p>
            <ul>
                <li>Tab into the grid and hear the name and size.</li>
                <li>Arrow through cells and hear each header.</li>
                <li>Sort and hear the announcement.</li>
                <li>Select and hear the count.</li>
                <li>Open a group.</li>
                <li>Edit a cell with a bad value and hear the message.</li>
                <li>Scroll a virtualized grid with Page Down and check the row numbers.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgReferenceAccessibilityDoc {
    readonly code1: Code = { html: `<p-data-grid-thead-cell field="name" [rowHeader]="true" />` };
}
