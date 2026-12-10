import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'dg-reference-accessibility-support-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                This page shows, criterion by criterion, what the grid supports and which test shows it. It is a self assessment by the people who build the grid; no third party has audited it. A whole page meets WCAG, not a component, so that part
                belongs to the application: a page that uses the grid meets it only when the page does, in its own theme, templates and content. What the grid gives is support for the criteria below when it is used as these docs describe.
                <a [routerLink]="'/datagrid/reference'" fragment="accessibility" class="doc-link">Accessibility</a> describes the markup and the behavior.
            </p>
            <h3 id="accessibility-support-how-to-read-it">How to read it</h3>
            <p>
                The scope is the grid as a component: the root, its parts and the preset parts, in Angular. A page that uses the grid meets WCAG only if the page does, so the criteria that belong to a page (a title, a language, several ways to a
                page, consistent navigation) are marked not applicable here. Content put in a cell belongs to the application: the criteria below say so where it matters.
            </p>
            <p>Each row has one of four statuses.</p>
            <ul>
                <li><strong>Supports.</strong> A test shows it, and no known failure is left. For 1.3.3, which is about the wording of instructions, the evidence is a review of every default text, since a test cannot read meaning.</li>
                <li><strong>Partially supports.</strong> Part of the criterion is shown, or the whole is only reasoned. The remark says which part and why.</li>
                <li><strong>Does not support.</strong> None of the grid meets it. No criterion has this status today.</li>
                <li><strong>Not applicable.</strong> The grid has nothing the criterion asks about.</li>
            </ul>
            <p>
                Evidence is a test from the grid's own suite. The suite runs before each new version and is not part of the package; each test is quoted by what it checks. A browser test runs on a showcase in a real browser. The browser tests are
                written for the Angular, React and Vue showcases; the results recorded on this page come from the Angular showcase. A component test runs the Angular parts without a browser layout, and an engine test runs the core alone.
            </p>
            <h4>What the evidence cannot show</h4>
            <ul>
                <li>No row here was checked with a screen reader. Names, roles, states and live region texts are read from the DOM by the tests.</li>
                <li>axe-core finds only part of the failures of WCAG. The rows that name it add other evidence, or say that they have none.</li>
                <li>
                    The axe scan (<i>axe.spec.ts</i>) uses the tags wcag2a, wcag2aa, wcag21a, wcag21aa and wcag22aa, without the best-practice rules, and scans each page as first drawn: menus, panels and dialogs that open later are not scanned. On
                    December 4, 2026 it ran on the three showcases: on each, the 196 pages that have a grid, left to right and right to left, 392 runs with no violation. On 30 November 2026 axe-core 4.14 ran with the wcag2a, wcag2aa, wcag21a,
                    wcag21aa, wcag22aa and best-practice tags on 10 grid pages of each showcase, in the light and the dark theme, with no violation.
                </li>
                <li>A test shows the grid on the pages of these docs, in their themes. A custom theme and custom templates can change the result.</li>
            </ul>
            <h3 id="accessibility-support-summary">Summary</h3>
            <p>The tables below list every Level A and AA criterion of WCAG 2.2. No criterion has the status does not support.</p>
            <p>WCAG 2.2 removed 4.1.1 Parsing, so it has no row.</p>
            <h3 id="accessibility-support-perceivable">Perceivable</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Criterion</th>
                            <th>Level</th>
                            <th>Status</th>
                            <th>Evidence</th>
                            <th>Remarks</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>1.1.1 Non-text Content</td>
                            <td>A</td>
                            <td>Supports</td>
                            <td>
                                Browser test: "axe finds no WCAG A or AA violation in a grid" on every docs page with a grid, left to right and right to left, with the wcag2a, wcag2aa, wcag21a, wcag21aa and wcag22aa tags; Browser test: "are images
                                with one name, and nothing inside them is read or focused"
                            </td>
                            <td>The icons the grid draws are hidden from assistive technology, because aria-sort and the button names carry the state. Icons and images put in a cell need a text alternative from the application.</td>
                        </tr>
                        <tr>
                            <td>1.2.1 Audio-only and Video-only (Prerecorded)</td>
                            <td>A</td>
                            <td>Not applicable</td>
                            <td>The grid shows no audio or video.</td>
                            <td>Media put in a cell is the application's to caption and describe.</td>
                        </tr>
                        <tr>
                            <td>1.2.2 Captions (Prerecorded)</td>
                            <td>A</td>
                            <td>Not applicable</td>
                            <td>The grid shows no audio or video.</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td>1.2.3 Audio Description or Media Alternative (Prerecorded)</td>
                            <td>A</td>
                            <td>Not applicable</td>
                            <td>The grid shows no audio or video.</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td>1.2.4 Captions (Live)</td>
                            <td>AA</td>
                            <td>Not applicable</td>
                            <td>The grid shows no audio or video.</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td>1.2.5 Audio Description (Prerecorded)</td>
                            <td>AA</td>
                            <td>Not applicable</td>
                            <td>The grid shows no audio or video.</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td>1.3.1 Info and Relationships</td>
                            <td>A</td>
                            <td>Supports</td>
                            <td>
                                Browser test: "axe finds no WCAG A or AA violation in a grid" on every docs page with a grid, left to right and right to left, with the wcag2a, wcag2aa, wcag21a, wcag21aa and wcag22aa tags (the aria-required-children,
                                aria-required-parent and aria-allowed-role rules); Browser test: "a cell keeps its row whatever its place in the document: no cell collapses after the columns scrolled"; Browser test: "the label of a group row spans
                                its columns and leaves no empty cell beside it in the accessibility tree"; Component test: "screen reader contract" (the indices and names groups)
                            </td>
                            <td>Grid, treegrid, row, columnheader and gridcell roles, with aria-rowcount, aria-colcount, aria-rowindex and aria-colindex on a virtualized window.</td>
                        </tr>
                        <tr>
                            <td>1.3.2 Meaningful Sequence</td>
                            <td>A</td>
                            <td>Partially supports</td>
                            <td>
                                Browser test: "the header cells are read in column order when right to left is set"; Browser test: "rows that scroll into view are read in column order right to left"; Component test: "puts the lane cells of every row
                                in column order once the columns stop moving"
                            </td>
                            <td>
                                Body cells are put back in column order 150 ms after the columns stop moving. Header cells keep the order of the template, so after a user reorders or freezes a column a screen reader in browse mode reads the headers
                                in template order. The arrow keys, focus mode and table commands follow aria-colindex and are right. The reference page explains the workaround.
                            </td>
                        </tr>
                        <tr>
                            <td>1.3.3 Sensory Characteristics</td>
                            <td>A</td>
                            <td>Supports</td>
                            <td>Review of every default text in <i>defaultDataGridLocaleText</i>: none refers to shape, color, size or position.</td>
                            <td>Texts written in templates belong to the application.</td>
                        </tr>
                        <tr>
                            <td>1.3.4 Orientation</td>
                            <td>AA</td>
                            <td>Supports</td>
                            <td>A search of the Angular package, the core and the styles finds no orientation lock; the only match is the aria-orientation of the column resizer.; Browser test: every docs page at 320, 375 and 1280 CSS pixels wide</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td>1.3.5 Identify Input Purpose</td>
                            <td>AA</td>
                            <td>Not applicable</td>
                            <td>The grid asks for no information about the user. Its editors take application data.</td>
                            <td>A custom editor that collects personal data sets <i>autocomplete</i> itself.</td>
                        </tr>
                        <tr>
                            <td>1.4.1 Use of Color</td>
                            <td>A</td>
                            <td>Supports</td>
                            <td>
                                Browser test: "a selected row and a selected range are outlined, not only colored"; Browser test: "the toggle of a row and an open editor show a ring, and a refused value an outline and its message"; Browser test: "the
                                sort indicator and the row toggle draw with the text color, so they stay visible"
                            </td>
                            <td>Sort state has an indicator and aria-sort, an invalid field has a message, a selected row has aria-selected.</td>
                        </tr>
                        <tr>
                            <td>1.4.2 Audio Control</td>
                            <td>A</td>
                            <td>Not applicable</td>
                            <td>The grid plays no audio.</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td>1.4.3 Contrast (Minimum)</td>
                            <td>AA</td>
                            <td>Supports</td>
                            <td>
                                Browser test: "axe finds no WCAG A or AA violation in a grid" on every docs page with a grid, left to right and right to left, with the wcag2a, wcag2aa, wcag21a, wcag21aa and wcag22aa tags (the color-contrast rule)
                            </td>
                            <td>The check skips two rules on three oversized demos (wide columns, million rows, risk cube) whose cells use the same styles as the others. The application checks the contrast of custom theme tokens.</td>
                        </tr>
                        <tr>
                            <td>1.4.4 Resize Text</td>
                            <td>AA</td>
                            <td>Partially supports</td>
                            <td>Browser test: "the rows of large grids stay gap free, follow the scroll position and reach the last row" at 67% to 250% zoom</td>
                            <td>The test proves the layout at each zoom, not that no text is clipped at 200%. The text spacing test (1.4.12) measures clipping at the default zoom only.</td>
                        </tr>
                        <tr>
                            <td>1.4.5 Images of Text</td>
                            <td>AA</td>
                            <td>Not applicable</td>
                            <td>The grid draws text as text and icons as SVG.</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td>1.4.10 Reflow</td>
                            <td>AA</td>
                            <td>Supports</td>
                            <td>Browser test: every docs page at 320, 375 and 1280 CSS pixels wide, and the page does not scroll sideways (the overflow is at most 1 px)</td>
                            <td>A grid is a data table. It scrolls in both directions inside its own container, which the criterion allows for content that needs two dimensions. The page around it does not widen.</td>
                        </tr>
                        <tr>
                            <td>1.4.11 Non-text Contrast</td>
                            <td>AA</td>
                            <td>Partially supports</td>
                            <td>Browser test: "the edge of the selection checkbox is at least 3:1 against its row in light and dark"; Browser test: "the active cell, a header cell and the sort button show a ring of their own"</td>
                            <td>
                                Only the checkbox edge has a measured ratio in a browser. The focus ring, the sort icon, the resizer and the toggles are not measured there, and axe does not check this criterion. In light mode the PrimeOne preset
                                derives the range border, the fill preview, the resize indicator and the accent color from the primary color with <i>color-mix</i>; for Aura emerald that is about 6.0 to 1 on white, calculated with a script and not
                                measured on screen.
                            </td>
                        </tr>
                        <tr>
                            <td>1.4.12 Text Spacing</td>
                            <td>AA</td>
                            <td>Supports</td>
                            <td>Browser test: "1.4.12: with the text spacing of the criterion applied no cell or header cell clips its text vertically"; Browser test: "every header title and control fits its cell" (default spacing)</td>
                            <td>Measured at the default zoom. Cells truncate long text with an ellipsis by design and show it whole on focus.</td>
                        </tr>
                        <tr>
                            <td>1.4.13 Content on Hover or Focus</td>
                            <td>AA</td>
                            <td>Partially supports</td>
                            <td>
                                Component test: "lays the whole text over a truncated cell while the pointer is on it, and only over a truncated one"; Browser test: "the keyboard focus shows the text of a truncated cell, and shows it again after a
                                move that scrolled"; Browser test: "1.4.13: the text laid over a truncated cell is dismissed with Escape without moving the focus"
                            </td>
                            <td>
                                Escape dismisses the text laid over a truncated cell. That the pointer can move onto the text without it closing, and that it stays until dismissed, is not verified. The text is also the content of the cell, so nothing
                                is lost for a screen reader.
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="accessibility-support-operable">Operable</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Criterion</th>
                            <th>Level</th>
                            <th>Status</th>
                            <th>Evidence</th>
                            <th>Remarks</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>2.1.1 Keyboard</td>
                            <td>A</td>
                            <td>Supports</td>
                            <td>
                                Component test: "moves with the arrows through the header and the rows, and stops at the edges"; Component test: "pages by the rows that fit and reaches the last row with Ctrl+End in a 100k grid"; Browser test: "the
                                filter menu of a column opens from the keyboard: F2, Tab to the filter button, Enter"; Browser test: "the arrow keys resize a column from its resizer and Home and End go to the limits"; Browser test: "Ctrl+Shift+arrow
                                moves the focused column and announces it"; Browser test: "a row moves by dragging its grip and by Ctrl+Shift+Arrow, and the grips switch off while sorted"; Browser test: "Ctrl+D fills the selection down from its first
                                row, and stays with the grid"; Browser test: "the keyboard reaches every option: Down from the search, the arrows, Space to toggle and Enter to apply"; Browser test: "row commands work from the keyboard alone, keep the
                                focus on a row, announce, and a delete can be undone"; Browser test: "2.1.1: on a focused cell opens the context menu under it, and Escape closes it and returns to the cell", for the chords ContextMenu and Shift+F10
                            </td>
                            <td>Every function has a key, the context menu included: the ContextMenu key and Shift+F10 open it under the focused cell, and the browser test named above checks both chords.</td>
                        </tr>
                        <tr>
                            <td>2.1.2 No Keyboard Trap</td>
                            <td>A</td>
                            <td>Supports</td>
                            <td>
                                Browser test: "Escape from a control of a header cell returns the focus to the cell"; Browser test: "a nested grid is entered by keyboard, keeps its keys to itself, and Escape in it does not close or leave it"; Browser
                                test: "in a modal dialog, Escape in an editor or a widget of a cell returns to the cell and the next Escape closes the dialog"; Component test: "makes the grid one tab stop: the first header cell before any focus, so
                                Tab moves the focus once"
                            </td>
                            <td>Tab leaves the grid in one press. With <i>tabNavigation="cell"</i> Tab walks the cells and leaves past the last one.</td>
                        </tr>
                        <tr>
                            <td>2.1.4 Character Key Shortcuts</td>
                            <td>A</td>
                            <td>Supports</td>
                            <td>
                                The grid listens for keys on its own table container and registers none on the document. A printable key acts only while a cell has the focus.; Browser test: "typing on a cell opens the editor with that text, Enter
                                commits, and Escape cancels"
                            </td>
                            <td></td>
                        </tr>
                        <tr>
                            <td>2.2.1 Timing Adjustable</td>
                            <td>A</td>
                            <td>Not applicable</td>
                            <td>The grid sets no time limit.</td>
                            <td>The selection announcement waits 250 ms and the edit announcement 250 ms so a held key says it once. Neither limits the user.</td>
                        </tr>
                        <tr>
                            <td>2.2.2 Pause, Stop, Hide</td>
                            <td>A</td>
                            <td>Partially supports</td>
                            <td>Browser test: "a live feed still marks its changed cells, held without a fade"; Engine test: "pausing live updates (WCAG 2.2.2)"</td>
                            <td>
                                The live data plugin shows what the feed pushes. <i>pause()</i> on its API holds the updates that arrive through <i>applyTransactionAsync</i>, folded per row, until <i>resume()</i>, and a polite live region says so.
                                <i>liveDataPlugin(&#123; pauseButton: true &#125;)</i> adds a Pause updates toggle button to the toolbar of a preset. An <i>applyTransaction</i> call made by the application is not held and replaces any older held
                                update of the same row. The released updates do not flash. The grid cannot know which updates are a feed, so a page that feeds the grid in another way, or does not turn the button on, still needs its own control for a
                                feed that runs longer than five seconds. Under reduced motion a flash is held and does not fade.
                            </td>
                        </tr>
                        <tr>
                            <td>2.3.1 Three Flashes or Below Threshold</td>
                            <td>A</td>
                            <td>Partially supports</td>
                            <td>Browser test: "a live feed still marks its changed cells, held without a fade"</td>
                            <td>
                                A flash is one tint of a cell that fades once, up to 500 cells in a frame (<i>MAX_FLASHES_PER_FRAME</i>). No test measures how often one cell or the whole grid flashes, so no limit of three a second is proven. Turn
                                flashes off with <i>motion</i> for a feed that updates fast.
                            </td>
                        </tr>
                        <tr>
                            <td>2.4.1 Bypass Blocks</td>
                            <td>A</td>
                            <td>Supports</td>
                            <td>Browser test: "tabbing through a page with several grids stops once in each, in the order of the page"; Component test: "keeps exactly one tabindex 0 cell while moving"</td>
                            <td>A grid is one tab stop, so a keyboard user passes thousands of cells with one key. Skip links to the grid are the page's.</td>
                        </tr>
                        <tr>
                            <td>2.4.2 Page Titled</td>
                            <td>A</td>
                            <td>Not applicable</td>
                            <td>A page property. The grid does not own the page.</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td>2.4.3 Focus Order</td>
                            <td>A</td>
                            <td>Supports</td>
                            <td>
                                Engine test: "walks the cells in reading order, row after row, from the header into the rows"; Engine test: "keeps reading order in a right to left grid"; Component test: "reaches every control of a header cell with F2
                                and Tab, presses none of them, and returns to the cell with Escape or with Tab past the last"; Browser test: "tabbing through a page with several grids stops once in each, in the order of the page"
                            </td>
                            <td></td>
                        </tr>
                        <tr>
                            <td>2.4.4 Link Purpose (In Context)</td>
                            <td>A</td>
                            <td>Not applicable</td>
                            <td>The grid draws no links of its own.</td>
                            <td>A link put in a cell needs a purpose that reads from its text and its row.</td>
                        </tr>
                        <tr>
                            <td>2.4.5 Multiple Ways</td>
                            <td>AA</td>
                            <td>Not applicable</td>
                            <td>A property of a set of pages.</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td>2.4.6 Headings and Labels</td>
                            <td>AA</td>
                            <td>Supports</td>
                            <td>
                                Browser test: "a column header is named by its title, not by the width of its resizer"; Component test: "gives the resizer a value text with the unit"; Browser test: "the paginators of the pagination docs are landmarks
                                with names of their own"
                            </td>
                            <td></td>
                        </tr>
                        <tr>
                            <td>2.4.7 Focus Visible</td>
                            <td>AA</td>
                            <td>Supports</td>
                            <td>Browser test: "the active cell, a header cell and the sort button show a ring of their own"; Browser test: "the theming page restyles the grid with tokens and keeps the focus ring"</td>
                            <td>The ring is 2 px wide, drawn inside the cell, and does not depend on color.</td>
                        </tr>
                        <tr>
                            <td>2.4.11 Focus Not Obscured (Minimum)</td>
                            <td>AA</td>
                            <td>Partially supports</td>
                            <td>
                                Browser test: "the keyboard reveals the column it moves to and leaves none of it under a frozen column"; Browser test: "2.4.11: the active cell is never under the sticky header or past the end of the view while the
                                arrows and the page keys walk the rows"
                            </td>
                            <td>Frozen columns are covered. The vertical case under the sticky header is covered while the arrows and the page keys walk 100,000 rows. Pinned rows and the footer are not covered.</td>
                        </tr>
                        <tr>
                            <td>2.5.1 Pointer Gestures</td>
                            <td>A</td>
                            <td>Supports</td>
                            <td>Browser test: "the column menu moves a column with taps"; Browser test: "the column menu moves and resizes a column without dragging"</td>
                            <td>No multipoint or path based gesture is required. A long press picks a column up, and a tap on a menu item does the same.</td>
                        </tr>
                        <tr>
                            <td>2.5.2 Pointer Cancellation</td>
                            <td>A</td>
                            <td>Partially supports</td>
                            <td>Browser test: "2.5.2: a press on a header cell sorts on release only, and a release elsewhere sorts nothing"; Browser test: "Escape during the drag cancels it"</td>
                            <td>Buttons act on click. Drags can be cancelled with Escape. A press that starts a range selection acts on the down event, which is essential to a drag. Only the sort press is covered by a test.</td>
                        </tr>
                        <tr>
                            <td>2.5.3 Label in Name</td>
                            <td>A</td>
                            <td>Supports</td>
                            <td>Component test: "names a header by its title so the resizer value does not become part of the name"; Component test: "names a group row by its value and row count"</td>
                            <td>A header and its sort button take their name from the visible title. A group row name starts with the visible value. axe has no stable rule for this criterion.</td>
                        </tr>
                        <tr>
                            <td>2.5.4 Motion Actuation</td>
                            <td>A</td>
                            <td>Not applicable</td>
                            <td>The grid uses no device motion.</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td>2.5.7 Dragging Movements</td>
                            <td>AA</td>
                            <td>Partially supports</td>
                            <td>
                                Browser test: "the column menu moves and resizes a column without dragging"; Browser test: "a row moves one place from a button, and the live region says so"; Browser test: "a header dragged onto the group panel
                                becomes the innermost level, and its buttons take it out again"; Engine test: "offers Fill down and Fill right for a range and Select range to here from its anchor"
                            </td>
                            <td>
                                Moving and resizing a column, moving a row within the grid and grouping have a click or key alternative; moving a row to another grid needs a drag. Range selection by drag has Shift and the movement keys or Shift and a
                                click. The fill handle has Ctrl or Cmd with D and R. In the context menu of a cell, Fill down and Fill right fill the current range and Select range to here extends the range from its anchor, so a single pointer can do
                                both without a drag or a key; the items show only when the fill handle or multiple selection is on. The menu fills down and right only, the handle in four directions. These single pointer alternatives, like Wider and
                                Narrower for a resize, come from the column menu and context menu parts, so a grid has them only when its template includes those parts. Engine tests cover the items and what they run; no browser test of them has been
                                written yet.
                            </td>
                        </tr>
                        <tr>
                            <td>2.5.8 Target Size (Minimum)</td>
                            <td>AA</td>
                            <td>Supports</td>
                            <td>
                                Browser test: "the controls that make a target of their own are at least 24 by 24 CSS pixels"; Browser test: "axe finds no WCAG A or AA violation in a grid" on every docs page with a grid, left to right and right to
                                left, with the wcag2a, wcag2aa, wcag21a, wcag21aa and wcag22aa tags (the target-size rule)
                            </td>
                            <td>The column resizer is 8 px wide. The column menu items Wider and Narrower are its equivalent, which the criterion allows; the equivalent exists only when the template includes the column menu part.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="accessibility-support-understandable">Understandable</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Criterion</th>
                            <th>Level</th>
                            <th>Status</th>
                            <th>Evidence</th>
                            <th>Remarks</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>3.1.1 Language of Page</td>
                            <td>A</td>
                            <td>Not applicable</td>
                            <td>A page property.</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td>3.1.2 Language of Parts</td>
                            <td>AA</td>
                            <td>Partially supports</td>
                            <td>A search of the Angular package and the core finds no code that sets a <i>lang</i> attribute.</td>
                            <td>
                                The texts come from the <i>localeText</i> input in one language. When that language is not the page's, set <i>lang</i> on an ancestor of the grid. Cell content in another language needs <i>lang</i> from the
                                application.
                            </td>
                        </tr>
                        <tr>
                            <td>3.2.1 On Focus</td>
                            <td>A</td>
                            <td>Supports</td>
                            <td>
                                Component test: "reaches every control of a header cell with F2 and Tab, presses none of them, and returns to the cell with Escape or with Tab past the last"; Browser test: "a cell whose row the wheel scrolled out of
                                the window gets the focus back when the row returns"
                            </td>
                            <td>Focus moves only focus. Menus open on Enter, Space or Alt with Down.</td>
                        </tr>
                        <tr>
                            <td>3.2.2 On Input</td>
                            <td>A</td>
                            <td>Supports</td>
                            <td>
                                Browser test: "typing a filter reduces the rows and the empty state shows when nothing matches"; Browser test: "the set filter of a column lists its values, searches them, and filters the rows by the unchecked ones on
                                Apply"
                            </td>
                            <td>A filter input updates the rows in place and announces the count. The focus stays where it was. That is a change of content, not of context.</td>
                        </tr>
                        <tr>
                            <td>3.2.3 Consistent Navigation</td>
                            <td>AA</td>
                            <td>Not applicable</td>
                            <td>A property of a set of pages.</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td>3.2.4 Consistent Identification</td>
                            <td>AA</td>
                            <td>Supports</td>
                            <td>
                                Review: every text the grid shows or says is a key of one table, <i>defaultDataGridLocaleText</i>, so one control has one name in every grid.; Browser test: "the paginators of the pagination docs are landmarks with
                                names of their own"
                            </td>
                            <td></td>
                        </tr>
                        <tr>
                            <td>3.2.6 Consistent Help</td>
                            <td>A</td>
                            <td>Not applicable</td>
                            <td>The grid offers no help mechanism.</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td>3.3.1 Error Identification</td>
                            <td>A</td>
                            <td>Supports</td>
                            <td>Browser test: "the error of a refused value is shown below its field, not clipped by the row"; Browser test: "a refused value keeps the editor open with a described error and one announcement"</td>
                            <td>The field has aria-invalid and aria-describedby, the message is shown under it and the alert region says it once.</td>
                        </tr>
                        <tr>
                            <td>3.3.2 Labels or Instructions</td>
                            <td>A</td>
                            <td>Supports</td>
                            <td>Browser test: "3.3.2: an open editor is named after its column"; The editor field takes its <i>aria-label</i> from the title of the column.</td>
                            <td>An open editor is named after the title of its column. Hints beside an editor are the application's to add.</td>
                        </tr>
                        <tr>
                            <td>3.3.3 Error Suggestion</td>
                            <td>AA</td>
                            <td>Supports</td>
                            <td>Browser test: "Angular validators refuse a value through validate: a validator of the application and a built-in one"; Browser test: "with nothing checked Apply is disabled and says why"</td>
                            <td>Built-in messages say what to enter: "Enter a number", "Enter a date", "Enter true or false", "Check at least one value". The messages of custom validators belong to the application.</td>
                        </tr>
                        <tr>
                            <td>3.3.4 Error Prevention (Legal, Financial, Data)</td>
                            <td>AA</td>
                            <td>Partially supports</td>
                            <td>Browser test: "undo and redo take back and restore a commit and a pasted block as single steps"; Browser test: "a refused value keeps the editor open with a described error and one announcement"</td>
                            <td>
                                Validation checks a value before it is applied, and with the history plugin a commit can be undone. Without that plugin a commit is reversible only by editing again, and a submit to a server is the application's to
                                make reversible or confirmable.
                            </td>
                        </tr>
                        <tr>
                            <td>3.3.7 Redundant Entry</td>
                            <td>A</td>
                            <td>Not applicable</td>
                            <td>The grid has no multi step process.</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td>3.3.8 Accessible Authentication (Minimum)</td>
                            <td>AA</td>
                            <td>Not applicable</td>
                            <td>The grid has no authentication.</td>
                            <td></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="accessibility-support-compatibility-with-assistive-technology">Compatibility with assistive technology</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Criterion</th>
                            <th>Level</th>
                            <th>Status</th>
                            <th>Evidence</th>
                            <th>Remarks</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>4.1.2 Name, Role, Value</td>
                            <td>A</td>
                            <td>Supports</td>
                            <td>
                                Browser test: "axe finds no WCAG A or AA violation in a grid" on every docs page with a grid, left to right and right to left, with the wcag2a, wcag2aa, wcag21a, wcag21aa and wcag22aa tags (the aria-allowed-attr,
                                aria-valid-attr-value, aria-required-attr, aria-roles, button-name and label rules); Browser test: "a partly selected header checkbox reads as mixed to assistive technology, not as unchecked"; Browser test: "Alt+Down
                                opens a native popover column menu, moves the focus into it, and the button reports it expanded"; Component test: "screen reader contract"
                            </td>
                            <td>The name, role and state of content slotted into cells belong to the application.</td>
                        </tr>
                        <tr>
                            <td>4.1.3 Status Messages</td>
                            <td>AA</td>
                            <td>Supports</td>
                            <td>
                                Component test: "announces the same message again: the region is emptied and filled again later"; Component test: "announces a group opened and closed from the keyboard"; Browser test: "opening a group, a tree node or
                                a detail panel is announced whatever the way it was opened"; Browser test: "the same announcement made again is announced again: three single selections are three announcements"; Browser test: "a refused value keeps
                                the editor open with a described error and one announcement"
                            </td>
                            <td>Proven as the content of a polite <i>role="status"</i> region and an assertive <i>role="alert"</i> region. How a screen reader speaks them is not tested yet; see the screen reader page.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="accessibility-support-what-is-open">What is open</h3>
            <ul>
                <li>
                    <strong>1.3.2 Meaningful Sequence.</strong> Body cells are put back in column order 150 ms after the columns stop moving. Header cells keep the order of the template, so after a user reorders or freezes a column a screen reader in
                    browse mode reads the headers in template order. The arrow keys, focus mode and table commands follow aria-colindex and are right. The reference page explains the workaround.
                </li>
                <li><strong>1.4.4 Resize Text.</strong> The test proves the layout at each zoom, not that no text is clipped at 200%. The text spacing test (1.4.12) measures clipping at the default zoom only.</li>
                <li>
                    <strong>1.4.11 Non-text Contrast.</strong> Only the checkbox edge has a measured ratio in a browser. The focus ring, the sort icon, the resizer and the toggles are not measured there, and axe does not check this criterion. In
                    light mode the PrimeOne preset derives the range border, the fill preview, the resize indicator and the accent color from the primary color with <i>color-mix</i>; for Aura emerald that is about 6.0 to 1 on white, calculated with a
                    script and not measured on screen.
                </li>
                <li>
                    <strong>1.4.13 Content on Hover or Focus.</strong> Escape dismisses the text laid over a truncated cell. That the pointer can move onto the text without it closing, and that it stays until dismissed, is not verified. The text is
                    also the content of the cell, so nothing is lost for a screen reader.
                </li>
                <li>
                    <strong>2.2.2 Pause, Stop, Hide.</strong> The live data plugin shows what the feed pushes. <i>pause()</i> on its API holds the updates that arrive through <i>applyTransactionAsync</i>, folded per row, until <i>resume()</i>, and a
                    polite live region says so. <i>liveDataPlugin(&#123; pauseButton: true &#125;)</i> adds a Pause updates toggle button to the toolbar of a preset. An <i>applyTransaction</i> call made by the application is not held and replaces any
                    older held update of the same row. The released updates do not flash. The grid cannot know which updates are a feed, so a page that feeds the grid in another way, or does not turn the button on, still needs its own control for a
                    feed that runs longer than five seconds. Under reduced motion a flash is held and does not fade.
                </li>
                <li>
                    <strong>2.3.1 Three Flashes or Below Threshold.</strong> A flash is one tint of a cell that fades once, up to 500 cells in a frame (<i>MAX_FLASHES_PER_FRAME</i>). No test measures how often one cell or the whole grid flashes, so
                    no limit of three a second is proven. Turn flashes off with <i>motion</i> for a feed that updates fast.
                </li>
                <li>
                    <strong>2.4.11 Focus Not Obscured (Minimum).</strong> Frozen columns are covered. The vertical case under the sticky header is covered while the arrows and the page keys walk 100,000 rows. Pinned rows and the footer are not
                    covered.
                </li>
                <li>
                    <strong>2.5.2 Pointer Cancellation.</strong> Buttons act on click. Drags can be cancelled with Escape. A press that starts a range selection acts on the down event, which is essential to a drag. Only the sort press is covered by a
                    test.
                </li>
                <li>
                    <strong>2.5.7 Dragging Movements.</strong> Moving and resizing a column, moving a row within the grid and grouping have a click or key alternative; moving a row to another grid needs a drag. Range selection by drag has Shift and
                    the movement keys or Shift and a click. The fill handle has Ctrl or Cmd with D and R. In the context menu of a cell, Fill down and Fill right fill the current range and Select range to here extends the range from its anchor, so a
                    single pointer can do both without a drag or a key; the items show only when the fill handle or multiple selection is on. The menu fills down and right only, the handle in four directions. These single pointer alternatives, like
                    Wider and Narrower for a resize, come from the column menu and context menu parts, so a grid has them only when its template includes those parts. Engine tests cover the items and what they run; no browser test of them has been
                    written yet.
                </li>
                <li>
                    <strong>3.1.2 Language of Parts.</strong> The texts come from the <i>localeText</i> input in one language. When that language is not the page's, set <i>lang</i> on an ancestor of the grid. Cell content in another language needs
                    <i>lang</i> from the application.
                </li>
                <li>
                    <strong>3.3.4 Error Prevention (Legal, Financial, Data).</strong> Validation checks a value before it is applied, and with the history plugin a commit can be undone. Without that plugin a commit is reversible only by editing
                    again, and a submit to a server is the application's to make reversible or confirmable.
                </li>
            </ul>
            <h3 id="accessibility-support-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/reference'" fragment="accessibility-keyboard" class="doc-link">Keyboard map</a> for every key.</li>
                <li><a [routerLink]="'/datagrid/reference'" fragment="accessibility-announcements" class="doc-link">Announcements</a> for every text the live regions say.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgReferenceAccessibilitySupportDoc {}
