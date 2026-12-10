import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'dg-reference-columns-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Start with <a [routerLink]="'/datagrid/columns'" fragment="overview" class="doc-link">Columns</a>; come here when a column does not behave as expected.</p>
            <h3 id="columns-formatting">Formatting</h3>
            <p>See <a [routerLink]="'/datagrid/columns'" fragment="formatting" class="doc-link">Formatting</a>.</p>
            <h4>Formatter input</h4>
            <ul>
                <li>
                    <i>valueFormatter</i> also runs for text that has no row, and <i>row</i> is <i>undefined</i> there. <i>context.kind</i> is <i>label</i> for a filter or set filter option, a group or pivot key and a selection label, and
                    <i>aggregate</i> for a group, footer or pivot total.
                </li>
                <li>A total reaches the formatter only when it is a value of the column: <i>first</i>, <i>last</i>, and <i>sum</i>, <i>avg</i>, <i>min</i>, <i>max</i> or a custom aggregation that returns a number on a number column.</li>
                <li>A <i>count</i>, or a total of another type such as the earliest date of a date column, use the column's <i>format</i> and the grid locale.</li>
                <li>A formatter that throws shows the value as the column would without it. The grid reports the error once for the column.</li>
            </ul>
            <h4>Speed</h4>
            <ul>
                <li>A pipe inside the cell makes every such cell a template, so plain text is the faster cell.</li>
                <li>A new <i>format</i> object makes a new formatter, so <i>[format]="&#123; style: 'currency', currency: 'USD' &#125;"</i> written in the template makes one on every change. Keep the object in a field.</li>
                <li>The cell context reads the value and the text only when the template asks for them. A cell without the template does not make one.</li>
            </ul>
            <h4>Revealed text</h4>
            <ul>
                <li>The full text shown over a truncated cell takes no pointer events and is hidden from assistive technology, since the cell holds the same text.</li>
                <li>It goes away while the grid scrolls, and a focused cell shows it again once the scroll stops.</li>
                <li>It has the class <i>.p-data-grid-overflow-reveal</i>.</li>
            </ul>
            <h3 id="columns-frozen-columns">Frozen columns</h3>
            <p>See <a [routerLink]="'/datagrid/columns'" fragment="frozen" class="doc-link">Frozen Columns</a>.</p>
            <ul>
                <li><i>frozen="start"</i> and <i>frozen="end"</i> follow the writing direction: the start edge is the left in a left to right grid and the right in a right to left one.</li>
                <li>Frozen columns stay where they are while the other columns scroll under them. Several on one edge keep their order.</li>
                <li>The body cells take the frozen edge from the header cell of their column.</li>
                <li>A selected range follows the frozen columns as the grid scrolls.</li>
                <li>A column that is not reorderable stays where it is when it is frozen or unfrozen with the keyboard.</li>
                <li>
                    A span stops at the edge of the frozen zone, and a footer span that crosses a boundary shows its first run; see <a [routerLink]="'/datagrid/spans'" fragment="body" class="doc-link">Spanning body cells</a> and
                    <a [routerLink]="'/datagrid/footer'" fragment="footer-rows" class="doc-link">Footer Rows</a>.
                </li>
                <li>Each segment of a split group has its own <i>aria-colspan</i>.</li>
            </ul>
            <h3 id="columns-move-and-resize-groups">Move and resize groups</h3>
            <p>See <a [routerLink]="'/datagrid/columns'" fragment="group-move" class="doc-link">Move and Resize Groups</a>.</p>
            <ul>
                <li>The new width is shared by the widths the columns had, each held within its own <i>minWidth</i> and <i>maxWidth</i>. In <i>fit</i> mode the column after the group gives or takes the difference.</li>
                <li>The arrow keys work on a group resizer as on a column resizer.</li>
                <li>A group that cannot move that way is announced as "Pricing cannot move that way".</li>
            </ul>
            <h3 id="columns-column-groups">Column groups</h3>
            <p>See <a [routerLink]="'/datagrid/columns'" fragment="groups" class="doc-link">Column Groups</a>.</p>
            <ul>
                <li>A hidden column leaves the span.</li>
                <li>When a frozen boundary or a reorder separates the columns of a group, it shows one segment per run.</li>
                <li>Each group cell carries <i>aria-colindex</i> and <i>aria-colspan</i>, and the grid has one <i>aria-rowindex</i> per header row. In a split group the first segment is the group cell and the others are copies of its text.</li>
                <li>A group that starts outside the visible columns reaches into the spacer track, so its width stays right. Its name stays between the frozen columns while the columns scroll.</li>
                <li>The million rows demo on Many columns puts 45 years and 538 months over about 16,000 day columns. A group with none of its days in view stays hidden.</li>
            </ul>
            <h3 id="columns-header-options">Header options</h3>
            <p>See <a [routerLink]="'/datagrid/columns'" fragment="header" class="doc-link">Header Options</a>.</p>
            <h4>Inputs</h4>
            <ul>
                <li>The writing direction decides which side <i>start</i> is. A column without <i>dataType</i> has no default alignment.</li>
                <li>With <i>[filterable]="false"</i>, <i>p-data-grid-filter</i> renders nothing and writes no filter.</li>
                <li>A header cell registers its column when it renders, in document order, and unregisters when the surrounding component stops rendering it. The header cells of a hidden head keep registering their columns.</li>
                <li>A cell that holds a control and text, such as a tree's name cell with its toggle, is a data column.</li>
                <li>The grid sees body cells once the first rows render. The header cell of a select all column marks its column at once.</li>
            </ul>
            <h4>Tooltips</h4>
            <ul>
                <li>The tooltip is a <i>role="tooltip"</i> layer drawn under the cell, linked to the header or cell with <i>aria-describedby</i>. An empty text shows nothing.</li>
                <li>It goes when the focus or the pointer leaves the cell.</li>
                <li><i>tooltip</i> runs only for the cell that is hovered or focused, so it costs no pass over the rows.</li>
                <li>The layer has the part name <i>tooltip</i> and the class <i>p-data-grid-tooltip</i>.</li>
            </ul>
            <h4>Header height</h4>
            <ul>
                <li>With <i>auto</i>, the first line of each title stays where it is in a header of normal height, so titles line up across the row.</li>
                <li>The grid measures the header whatever its height, so two group rows and a column row, or a wrapping header, keep the pointer, a range drag and the paging keys on the right rows.</li>
                <li>A header cell with <i>rowSpan</i> spans that many header rows.</li>
                <li>
                    The row height of a grid of cards is a number, such as <i>[rowHeight]="88"</i>. Content of several lines in a tall row sets its own <i>line-height</i>, as
                    <a [routerLink]="'/datagrid/rows'" fragment="styling" class="doc-link">Gridlines, stripes and row classes</a> explains.
                </li>
            </ul>
            <h3 id="columns-reorder">Reorder</h3>
            <p>See <a [routerLink]="'/datagrid/columns'" fragment="reorder" class="doc-link">Reorder</a>.</p>
            <h4>Dragging</h4>
            <ul>
                <li>A mouse or pen drag starts after 4 px, and the grid scrolls sideways near its edges. A cancelled pointer (<i>pointercancel</i>) drops the ghost and moves nothing.</li>
                <li>On touch, only the header waits for the page on a move, so scrolling the rows is unaffected.</li>
                <li>During a drag, the drop line carries <i>data-zone</i>, and the column's target carries <i>data-drop-zone</i>, each with <i>start</i>, <i>center</i> or <i>end</i>.</li>
                <li>A zone that holds no column takes a drop only in a narrow strip at its edge of the grid, and only after the pointer has left that strip.</li>
                <li>Columns slide to their places when <i>columnReorderPlugin()</i>, the column menu or the tool panel is in the grid. A bare <i>moveColumns</i> call in a grid with none of them moves the column without the slide.</li>
                <li>The slide is off when the reduced motion setting is on or <i>motion</i> is <i>off</i>. Up to 12 header cells slide, and if more than 16 body cells would slide, the body cross fades instead.</li>
            </ul>
            <h4>Keyboard</h4>
            <ul>
                <li>A key press keeps the focus on the header cell.</li>
                <li>A key press never pins a column into a frozen zone that holds no column.</li>
                <li>Ctrl or Cmd with Shift and an arrow freezes or unfreezes a column at the edge of a zone.</li>
            </ul>
            <h4>Position and state</h4>
            <ul>
                <li>The frozen state and the position are part of the column state, so <i>[(columnState)]</i> and the saved layout carry them.</li>
                <li>The menu moves and <i>moveColumns</i> stay inside the column's own group. Dragging a column group stays inside its zone.</li>
                <li>After a drag across the frozen boundary, <i>frozen</i> in the <i>columnReorder</i> event holds the new edge, or <i>false</i> once the column left a frozen zone. It is not set while the column stayed in its zone.</li>
                <li>
                    Shortly after the columns stop moving, the rows on screen are put in the new order in the document, which is the order a screen reader reads (<a [routerLink]="'/datagrid/reference'" fragment="accessibility" class="doc-link"
                        >Accessibility</a
                    >). The header cells keep the order of the template.
                </li>
            </ul>
            <h4>Parts</h4>
            <ul>
                <li>The grip is <i>aria-hidden</i>, since the keyboard moves a column from its header cell.</li>
            </ul>
            <h3 id="columns-resize">Resize</h3>
            <p>See <a [routerLink]="'/datagrid/columns'" fragment="resize" class="doc-link">Resize</a>.</p>
            <h4>Dragging</h4>
            <ul>
                <li>A drag changes the widths on screen, and the width is committed once, on release. Widths are held to <i>minWidth</i> and <i>maxWidth</i>.</li>
                <li>A cancelled pointer (<i>pointercancel</i>) puts the widths back, as Escape does.</li>
                <li>A key press on the resizer or a double click has no drag and shows no guide line.</li>
                <li>The hit area is 24 px wide for a mouse, a pen and a touch screen.</li>
            </ul>
            <h4>Keyboard and screen readers</h4>
            <ul>
                <li>The resizer is a vertical <i>separator</i> at the inline end edge of the cell. It is out of the tab order, like every control inside the grid's cells.</li>
                <li>A column without a <i>maxWidth</i> goes to 1,000 px (or its current width, if larger) on End.</li>
                <li>
                    The resizer reports <i>aria-valuenow</i>, <i>aria-valuemin</i> and <i>aria-valuemax</i> in pixels, <i>aria-valuetext</i> with the unit ("170 pixels", from the <i>columnWidth</i> label), and is named "Resize Price column" from the
                    <i>resizeColumn</i> label.
                </li>
            </ul>
            <h4>Fit to content</h4>
            <ul>
                <li>It measures the widest text among the rows on screen and up to 1,000 other rows spread evenly over the data, so it does not measure every row.</li>
                <li>The header counts the room of a sort icon when the header cell holds a sort part.</li>
                <li><i>autosizeColumns</i> measures each column on its own, the way a double click on the resizer does, and each reports <i>columnResizeEnd</i>.</li>
                <li>A column whose header is not drawn, for instance a column outside the visible range of a very wide grid, keeps its width.</li>
                <li><i>autosizeOnData</i> fits on the first frame that draws rows, which is the first frame with data when the rows arrive late.</li>
            </ul>
            <h4>Guide line</h4>
            <ul>
                <li>Without an indicator part, the guide is an element with <i>data-part="column-resize-indicator"</i> and <i>data-default</i>. In an unstyled grid, style it with a rule on <i>[data-part="column-resize-indicator"]</i>.</li>
                <li><i>p-data-grid-column-resize-indicator</i> takes <i>className</i>, <i>pt</i> (also through the root's <i>pt.columnResizeIndicator</i>) and content, and carries <i>data-active</i> during the drag.</li>
                <li>The table container handles the pointer and keyboard input of the resizer, so the part holds no listeners.</li>
            </ul>
            <h3 id="columns-column-layout">Column layout</h3>
            <p>See <a [routerLink]="'/datagrid/columns'" fragment="saving-layout" class="doc-link">Column Layout</a>.</p>
            <ul>
                <li>The layout is read before the first row is written, so a restored layout does not shift.</li>
                <li>
                    The demos on <a [routerLink]="'/datagrid/columns'" fragment="toggle" class="doc-link">Show and Hide</a> and <a [routerLink]="'/datagrid/columns'" fragment="frozen" class="doc-link">Frozen Columns</a> read <i>columnState</i> to
                    show which columns are hidden or frozen.
                </li>
                <li>The layout has no functions, so it can go to local storage, a URL or a server.</li>
            </ul>
            <h3 id="columns-sizing">Sizing</h3>
            <p>See <a [routerLink]="'/datagrid/columns'" fragment="sizing" class="doc-link">Sizing</a>.</p>
            <ul>
                <li><i>hideBelow</i> follows the width of the grid, not of the page.</li>
                <li>A column hidden by <i>hideBelow</i> is saved as shown by <i>getState(['columns'])</i> and the saved layout, so a wider grid restores it.</li>
                <li><i>autoHeight</i> leaves the root's flex layout, and the page scrolls past the grid even when the root has a height.</li>
                <li>A container with no height of its own grows with up to 20,000 px of rows.</li>
                <li>The scrollbar copy goes away once the end of the grid is on screen. It takes no room, is hidden from assistive technology and is out of the tab order.</li>
                <li>A frozen column has the same width rules as any other; see <a [routerLink]="'/datagrid/columns'" fragment="frozen" class="doc-link">Frozen Columns</a>.</li>
            </ul>
            <h3 id="columns-show-and-hide">Show and hide</h3>
            <p>See <a [routerLink]="'/datagrid/columns'" fragment="toggle" class="doc-link">Show and Hide</a>.</p>
            <ul>
                <li>Hidden columns keep their place when the columns are reordered and do not count among the positions.</li>
                <li>A column group follows its columns: a hidden column leaves the span, and a group whose columns are all hidden is not shown.</li>
                <li>The choice is part of the column state, so it is saved with the layout; see <a [routerLink]="'/datagrid/columns'" fragment="saving-layout" class="doc-link">Column Layout</a>.</li>
            </ul>
            <h3 id="columns-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/columns'" fragment="overview" class="doc-link">Columns</a></li>
                <li><a [routerLink]="'/datagrid/footer'" fragment="overview" class="doc-link">Footer</a></li>
                <li><a [routerLink]="'/datagrid/frozen-rows'" fragment="overview" class="doc-link">Frozen Rows</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgReferenceColumnsDoc {}
