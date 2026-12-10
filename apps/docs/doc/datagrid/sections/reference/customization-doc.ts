import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'dg-reference-customization-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Start with <a [routerLink]="'/datagrid/customization'" fragment="overview" class="doc-link">Customization</a>.</p>
            <h3 id="customization-headless-parts">Headless parts</h3>
            <p>See <a [routerLink]="'/datagrid/customization'" fragment="headless" class="doc-link">Headless Parts</a>.</p>
            <ul>
                <li>
                    <i>p-data-grid-tbody</i> also writes a layer for sticky group rows when <i>stickyGroupRows</i> is on. A headless body adds <i>pDataGridStickyGroups</i> with an outlet of its own. The empty state is <i>pDataGridEmptyTbody</i> after
                    the body, which shows itself while no row is in the view.
                </li>
                <li>
                    <i>p-data-grid-sort</i> writes a <i>button</i> around its content. On a primitive directive the element is the button, and <i>order()</i>, <i>priority()</i> and <i>toggle()</i> are on the directive (<i>#sort="pDataGridSort"</i>).
                </li>
                <li>A part written on a primitive directive stays in step with the grid: when the grid adds a required piece of structure to a tag, such as another outlet in the body, the markup needs it too.</li>
                <li>To give a custom element another part's behavior, put the directive on it, or read the part's state with a token.</li>
            </ul>
            <h3 id="customization-ui-parts">UI parts</h3>
            <p>See <a [routerLink]="'/datagrid/customization'" fragment="ui-parts" class="doc-link">UI Parts</a>.</p>
            <ul>
                <li>The parts of <i>&#64;primeui/angular-datagrid</i> hold state, keyboard and accessibility, and draw no controls; the UI parts draw them.</li>
                <li>In PrimeOne the panels use PrimeNG's toggle switch, select, menu, checkbox, input and buttons with PrimeIcons. In Tailwind they use native controls, with a <i>DataGridPopoverUI</i> in the top layer for menus.</li>
                <li>In PrimeOne <i>DataGridSelectionCheckboxUI</i> is a PrimeNG checkbox, or a radio button when <i>selectionMode</i> is <i>single</i>. It keeps the grid at one tab stop.</li>
                <li><i>DataGridSortIconsUI</i> shows the PrimeIcons of the three sort states.</li>
                <li><i>DataGridToolPanelUI</i> takes <i>[(open)]</i>.</li>
                <li>
                    <i>DataGridSetFilterUI</i> goes in the panel of a column menu, or anywhere under the root with <i>field</i>. It takes the inputs of <i>p-data-grid-set-filter</i>: <i>field</i>, <i>display</i>, <i>otherFilters</i>,
                    <i>itemHeight</i>, <i>scrollHeight</i> and <i>values</i>.
                </li>
            </ul>
            <h3 id="customization-custom-parts">Custom parts</h3>
            <p>See <a [routerLink]="'/datagrid/customization'" fragment="custom-parts" class="doc-link">Custom Parts</a>.</p>
            <ul>
                <li>A part projects its content when it has no template, so a component inside needs no <i>pDataGridSortDef</i> template.</li>
                <li>
                    As the user scrolls, the same cell and component show another row. <i>injectDataGridCell()</i> returns signals that follow the row; a value copied in a constructor or in <i>ngOnInit</i> stays the value of the row the cell showed
                    first.
                </li>
                <li>
                    <i>injectDataGrid()</i> returns what <i>DATA_GRID_CONTEXT</i> holds. <i>injectDataGridLocaleText()</i> returns the texts as a signal; call it in the part's injection context, inside <i>p-data-grid-root</i>. A translation set with
                    <i>localeText</i> or <i>provideDataGridDefaults</i> reaches the part as well.
                </li>
                <li><i>DATA_GRID_CONTEXT</i> carries the engine and the signals the built-in parts need. Members that begin with <i>ɵ</i> are internal and can change between versions; the members the tables list are the contract.</li>
                <li><i>announce(message)</i> on the root, or on <i>injectDataGrid()</i>, says the message through the grid's live region. <i>titleOf(field)</i> gives the title of a column as its header shows it.</li>
                <li>A part that opens or closes a row for the user calls <i>toggleRow(index, target, true)</i>. The third argument has the change announced the way the built-in toggle announces it, while a call from the application stays quiet.</li>
                <li><i>headerElement(field)</i> is the header cell of a column, to measure it or to anchor an overlay to it. It is undefined while the column window does not draw that column.</li>
                <li><i>frozenRowCount()</i> is how many rows <i>frozenValue</i> keeps under the header, and <i>frozenBottomRowCount()</i> how many <i>frozenBottomValue</i> keeps above the footer.</li>
                <li><i>sortEvent</i> carries the field and the event, as for a press on the header.</li>
                <li>A custom editor calls <i>moveActiveCell(rows, columns)</i> after it commits: <i>1, 0</i> for Enter and <i>0, 1</i> for Tab. After a cancel it calls <i>moveActiveCell(0, 0)</i> to hand the focus back to its cell.</li>
                <li><i>focusDataGridHeader(trigger)</i> returns focus to the header cell of the control that opened a menu, or the next shown one when the menu hid the column.</li>
                <li><i>tabindex="-1"</i> on a control in a cell keeps one tab stop for the grid; Enter or F2 on the cell moves focus to its first control.</li>
                <li>A read of the DOM layout between writes while the user scrolls forces a layout.</li>
                <li>A component in a cell costs one component per visible cell. A cell without children renders no component; see <a [routerLink]="'/datagrid/reference'" fragment="performance" class="doc-link">Performance</a>.</li>
            </ul>
            <h3 id="customization-unstyled">Unstyled</h3>
            <p>See <a [routerLink]="'/datagrid/customization'" fragment="unstyled" class="doc-link">Unstyled</a>.</p>
            <ul>
                <li>
                    While unstyled, each part writes the layout the grid computes as <i>element.style</i> properties, which a content security policy that blocks <i>style</i> attributes still allows. An inline declaration wins over a class rule that
                    is not marked <i>!important</i>.
                </li>
                <li>A part on a <i>tr</i> or <i>td</i> keeps the table's own layout.</li>
                <li>
                    <i>unstyled</i>, <i>classes</i> and <i>classPrefix</i> are read once, with the first inputs of the root, and <i>plugins</i> once, when the grid is made. A later change of <i>unstyled</i>, <i>classes</i> or <i>classPrefix</i> is
                    not applied. A change of the names in <i>plugins</i> is not applied either, and the grid logs <i>DataGrid error 129</i>; make a new grid with an <i>&#64;if</i> or an <i>&#64;for</i> whose <i>track</i> changes with the list.
                    <i>pt</i> and <i>ptOptions</i> are applied when they change.
                </li>
            </ul>
            <h3 id="customization-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/customization'" fragment="overview" class="doc-link">Customization</a></li>
                <li><a [routerLink]="'/datagrid/reference'" fragment="theming" class="doc-link">Theming</a></li>
                <li><a [routerLink]="'/datagrid/reference'" fragment="security" class="doc-link">Security</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgReferenceCustomizationDoc {}
