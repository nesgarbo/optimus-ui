import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-reference-slots-contexts-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="slots-contexts-composition-model">Composition model</h3>
            <p>
                A grid is made of nested parts and normal content projection. The root takes the data, the table container scrolls, the header cells declare the columns and the body writes the rows. See
                <a [routerLink]="'/datagrid'" fragment="first-grid" class="doc-link">Quick Start</a> for the full tree.
            </p>
            <p>A part draws what it owns, such as a button or a cell, and projects the rest. A part takes custom markup in these ways:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Way</th>
                            <th>Use it for</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Projected content</td>
                            <td>Text, icons and controls inside a part: a title, a sort indicator, a checkbox.</td>
                        </tr>
                        <tr>
                            <td><i>exportAs</i> on a part</td>
                            <td>
                                Reading a part's state in a custom template. <i>p-data-grid-selection</i>, <i>p-data-grid-pagination</i>, <i>p-data-grid-pivot-panel</i>, <i>p-data-grid-group-panel</i>, <i>p-data-grid-tool-panel</i>,
                                <i>p-data-grid-set-filter</i>.
                            </td>
                        </tr>
                        <tr>
                            <td>A <i>*Def</i> template directive</td>
                            <td>Replacing what a part renders from its state, or declaring a repeated template.</td>
                        </tr>
                        <tr>
                            <td>An injection token</td>
                            <td>A custom component that sits inside a part and reads its state.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>The grid draws no icon of its own. Sort, row toggle and the selection checkbox take their visuals from projected content, so the application picks the icon set.</p>
            <h3 id="slots-contexts-reading-the-state-of-a-part-with-exportas">Reading the state of a part with exportAs</h3>
            <p><i>p-data-grid-selection</i> and <i>p-data-grid-pagination</i> draw nothing; the control goes inside. Export the part to a template reference and bind the control to it.</p>
            <p>
                <i>pDataGridPivotPanel</i>, <i>pDataGridGroupPanel</i> and <i>pDataGridSetFilter</i> work the same way; see <a [routerLink]="'/datagrid/pivot'" fragment="panel" class="doc-link">Pivot</a>,
                <a [routerLink]="'/datagrid/grouping'" fragment="group-panel" class="doc-link">Grouping</a> and <a [routerLink]="'/datagrid/filtering'" fragment="set-filter" class="doc-link">Filtering</a>.
            </p>
            <p><i>p-data-grid-selection</i> holds the state of the row it sits in, or of every row when it is inside a header cell. It is exported as <i>pDataGridSelection</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The control takes <i>tabindex="-1"</i> because the grid is one tab stop, and Space on the active row selects it.</p>
            <p>The part exposes:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Member</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>isHeader</i></td>
                            <td>True in a header cell.</td>
                        </tr>
                        <tr>
                            <td><i>isSelected()</i></td>
                            <td>The row is selected. False in a header cell.</td>
                        </tr>
                        <tr>
                            <td><i>isAllSelected()</i></td>
                            <td>In a header cell, every selectable row is selected. False in a row.</td>
                        </tr>
                        <tr>
                            <td><i>isSomeSelected()</i></td>
                            <td>Partly checked: some rows in a header cell, or a tree node or group with some rows below it selected.</td>
                        </tr>
                        <tr>
                            <td><i>disabled()</i></td>
                            <td>True for a row that <i>rowSelectable</i> refuses.</td>
                        </tr>
                        <tr>
                            <td><i>single()</i></td>
                            <td>True in single mode, where the control is a radio.</td>
                        </tr>
                        <tr>
                            <td><i>visible()</i></td>
                            <td>False unless <i>selectionUnit</i> is <i>row</i>. A header cell needs <i>selectionMode="multiple"</i>.</td>
                        </tr>
                        <tr>
                            <td><i>label()</i></td>
                            <td>The accessible name: which row, or select all.</td>
                        </tr>
                        <tr>
                            <td><i>toggle(event?)</i>, <i>toggleAll(event?)</i></td>
                            <td>Select or clear the row, or every row in a header cell. Pass the event so Shift can extend a range.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p><i>p-data-grid-pagination</i> holds the grid's page state. It is exported as <i>pDataGridPagination</i> and stays hidden while the root's <i>paginator</i> is off or <i>paginationPlugin()</i> is missing.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Member</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>page()</i>, <i>pageCount()</i>, <i>rows()</i>, <i>totalRecords()</i></td>
                            <td>The page counted from 0, the page count, rows per page and rows in the view.</td>
                        </tr>
                        <tr>
                            <td><i>first()</i></td>
                            <td>Index of the first row of the page in the view.</td>
                        </tr>
                        <tr>
                            <td><i>canPrev()</i>, <i>canNext()</i></td>
                            <td>Whether there is a page before or after.</td>
                        </tr>
                        <tr>
                            <td><i>rowsPerPageOptions()</i></td>
                            <td>The choices of the root's <i>rowsPerPageOptions</i>.</td>
                        </tr>
                        <tr>
                            <td><i>report()</i></td>
                            <td>The page report in the grid's locale, such as "1 to 10 of 230".</td>
                        </tr>
                        <tr>
                            <td><i>paginate(change)</i></td>
                            <td>Applies a change <i>&#123; first?, rows?, page? &#125;</i>, such as the event <i>p-paginator</i> emits.</td>
                        </tr>
                        <tr>
                            <td><i>setPage(page)</i>, <i>setRows(rows)</i></td>
                            <td>Go to a page. A new rows per page returns to the first page.</td>
                        </tr>
                        <tr>
                            <td><i>next()</i>, <i>prev()</i>, <i>goFirst()</i>, <i>goLast()</i></td>
                            <td>Page moves.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="slots-contexts-indicators">Indicators</h3>
            <p>
                <i>p-data-grid-sort</i> and <i>p-data-grid-row-toggle</i> are buttons that draw no icon. Project <i>p-data-grid-sort-indicator</i> and <i>p-data-grid-row-toggle-indicator</i> into them. An indicator shows its content while the state
                matches and is hidden otherwise.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Part</th>
                            <th><i>match</i></th>
                            <th>Default</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>p-data-grid-sort-indicator</i></td>
                            <td><i>asc</i>, <i>desc</i>, <i>unsorted</i>, <i>always</i></td>
                            <td><i>always</i></td>
                        </tr>
                        <tr>
                            <td><i>p-data-grid-row-toggle-indicator</i></td>
                            <td><i>expanded</i>, <i>collapsed</i>, <i>always</i></td>
                            <td><i>always</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The indicators are <i>aria-hidden</i>, and the button carries the name and the state: <i>aria-sort</i> on the header cell and <i>aria-expanded</i> on the toggle. <i>p-data-grid-sort-priority</i> shows the column's position in a multi
                sort.
            </p>
            <p>The <i>DataGridSortIconsUI</i> part of <a [routerLink]="'/datagrid/customization'" fragment="ui-parts" class="doc-link">UI Parts</a> writes the three sort indicators in one line.</p>
            <h3 id="slots-contexts-row-templates">Row templates</h3>
            <p>The body renders one row template for every row in the window. Write it on the row, as a structural directive, or in an <i>ng-template</i>. The two are the same template.</p>
        </app-docsectiontext>
        <app-code [code]="code5" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code6" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                In both forms the data comes from the root; <i>of</i> only types the row. Use the structural form when cell content reads <i>item</i>. A self closing <i>p-data-grid-cell</i> is faster, so give content only to the cells that need it.
            </p>
            <p>The content sees the row template context (<i>$implicit</i> and <i>item</i>, <i>index</i>, <i>key</i>). When the columns come from an array, loop <i>grid.renderedColumns()</i> and put the exceptions in a <i>&#64;switch (field)</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code7" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="slots-contexts-template-directives">Template directives</h3>
            <p>
                A <i>*Def</i> directive is a template a part renders in place of its default content. In the row, detail row and cell directives <i>$implicit</i> is the item. In every other directive each field is available by name and the whole
                object is <i>$implicit</i>, so both <i>let-count="count"</i> and <i>let-ctx</i> work.
            </p>
        </app-docsectiontext>
        <app-code [code]="code8" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>A part without a template projects its content, so a <i>*Def</i> is needed only when the content depends on the part's state.</p>
            <h4>Rows and cells</h4>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Directive</th>
                            <th>Goes in</th>
                            <th>Context</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>*pDataGridRowDef</i></td>
                            <td><i>p-data-grid-tbody</i></td>
                            <td><i>$implicit</i> and <i>item</i>, <i>index</i>, <i>row</i>, <i>frozen</i></td>
                        </tr>
                        <tr>
                            <td><i>pDataGridDetailRowDef</i></td>
                            <td><i>p-data-grid-tbody</i></td>
                            <td><i>$implicit</i> and <i>item</i>, <i>panel</i> (<i>index</i>, <i>key</i>, <i>collapse()</i>)</td>
                        </tr>
                        <tr>
                            <td><i>pDataGridGroupRowDef</i></td>
                            <td><i>p-data-grid-tbody</i></td>
                            <td><i>group</i>, <i>depth</i>, <i>count</i>, <i>expanded</i>, <i>toggle()</i>, <i>aggregates</i>, <i>index</i>, <i>key</i>, <i>valueText</i>, <i>countText</i></td>
                        </tr>
                        <tr>
                            <td><i>pDataGridGroupFooterDef</i></td>
                            <td><i>p-data-grid-tbody</i></td>
                            <td><i>group</i>, <i>depth</i>, <i>count</i>, <i>aggregates</i>, <i>index</i>, <i>key</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                In the row context, <i>row</i> holds <i>key</i>, <i>loading</i>, <i>columns</i>, <i>position</i>, <i>span</i> and <i>groupMeta</i>, and <i>frozen</i> is <i>'start'</i>, <i>'end'</i> or <i>false</i>. <i>row.span</i> is
                <i>&#123; start, count, value &#125;</i> for <i>rowSpanField</i>. <i>groupMeta</i> is <i>&#123; isGroupStart, isGroupEnd, groupValue, groupCount, groupIndex &#125;</i> for the first field of <i>groupRowsBy</i>, and is
                <i>undefined</i> without one.
            </p>
            <p>A group row template wraps a <i>p-data-grid-group-row</i>, and a group footer template wraps a <i>p-data-grid-group-footer</i>. Declaring <i>pDataGridGroupFooterDef</i> turns the footers on.</p>
            <h4>Header, column and filter parts</h4>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Directive</th>
                            <th>Goes in</th>
                            <th>Context</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>pDataGridSortDef</i></td>
                            <td><i>p-data-grid-sort</i></td>
                            <td><i>order</i>, <i>priority</i>, <i>toggle(event?)</i></td>
                        </tr>
                        <tr>
                            <td><i>pDataGridFilterDef</i></td>
                            <td><i>p-data-grid-filter</i></td>
                            <td>
                                <i>value</i>, <i>matchMode</i>, <i>matchModes</i>, <i>matchModeOptions</i>, <i>operator</i>, <i>constraints</i>, <i>valueType</i>, <i>isActive</i>, <i>canAddConstraint</i>, <i>canRemoveConstraint</i>, <i>set()</i>,
                                <i>setMatchMode()</i>, <i>setOperator()</i>, <i>setConstraint()</i>, <i>setConstraintMatchMode()</i>, <i>addConstraint()</i>, <i>removeConstraint()</i>, <i>apply()</i>, <i>discard()</i>, <i>clear()</i>
                            </td>
                        </tr>
                        <tr>
                            <td><i>pDataGridColumnMenuDef</i></td>
                            <td><i>p-data-grid-column-menu</i></td>
                            <td>
                                <i>field</i>, <i>title</i>, <i>column</i>, <i>sortOrder</i>, <i>sortable</i>, <i>frozen</i>, <i>hidden</i>, <i>grouped</i>, <i>canGroup</i>, <i>canReset</i>, <i>canMoveEarlier</i>, <i>canMoveLater</i>,
                                <i>canResize</i>, and the actions <i>sortAsc</i>, <i>sortDesc</i>, <i>clearSort</i>, <i>freezeStart</i>, <i>freezeEnd</i>, <i>unfreeze</i>, <i>hide</i>, <i>groupBy</i>, <i>ungroup</i>, <i>moveEarlier</i>,
                                <i>moveLater</i>, <i>widen</i>, <i>narrow</i>, <i>autosize</i>, <i>reset</i>
                            </td>
                        </tr>
                        <tr>
                            <td><i>pDataGridRowToggleDef</i></td>
                            <td><i>p-data-grid-row-toggle</i></td>
                            <td><i>expanded</i> (<i>null</i> while the row cannot expand), <i>level</i>, <i>toggle()</i></td>
                        </tr>
                        <tr>
                            <td><i>pDataGridPivotHeaderCellDef</i></td>
                            <td><i>p-data-grid-pivot-header</i></td>
                            <td><i>column</i>, <i>title</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h4>Editing</h4>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Directive</th>
                            <th>Goes in</th>
                            <th>Context</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>pDataGridCellEditorDisplayDef</i></td>
                            <td><i>p-data-grid-cell-editor</i></td>
                            <td><i>value</i>, <i>formatted</i>, <i>field</i>, <i>key</i>, <i>index</i>, <i>item</i></td>
                        </tr>
                        <tr>
                            <td><i>pDataGridCellEditorContentDef</i></td>
                            <td><i>p-data-grid-cell-editor</i></td>
                            <td><i>value</i>, <i>set(value)</i>, <i>commit()</i>, <i>cancel()</i>, <i>error</i>, <i>checking</i>, <i>errorId</i>, <i>field</i>, <i>key</i>, <i>item</i></td>
                        </tr>
                        <tr>
                            <td><i>pDataGridRowEditorDef</i></td>
                            <td><i>p-data-grid-row-editor</i></td>
                            <td><i>editing</i>, <i>init()</i>, <i>save()</i>, <i>cancel()</i>, and the aliases <i>isEditing</i>, <i>onInitClick</i>, <i>onSaveClick</i>, <i>onCancelClick</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The grid focuses the first control of a content template and handles Enter, Tab and Escape on it. Use <i>aria-busy</i> while <i>checking</i> is true and <i>aria-invalid</i> only when <i>error</i> is set. See
                <a [routerLink]="'/datagrid/editing'" fragment="cell" class="doc-link">Editing</a>.
            </p>
            <h4>Typing a template</h4>
            <p>
                A <i>*Def</i> directive takes the rows only to type its template. Nothing is read from them at run time, because the data comes from the root. The structural form binds the input named after the directive, so
                <i>let item of rows</i> sets <i>pDataGridRowDefOf</i>; the attribute form on <i>ng-template</i> sets <i>of</i>.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Directive</th>
                            <th>Input of the structural form</th>
                            <th>Types</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>pDataGridRowDef</i></td>
                            <td><i>pDataGridRowDefOf</i></td>
                            <td><i>item</i></td>
                        </tr>
                        <tr>
                            <td><i>pDataGridDetailRowDef</i></td>
                            <td><i>pDataGridDetailRowDefOf</i></td>
                            <td><i>item</i></td>
                        </tr>
                        <tr>
                            <td><i>pDataGridGroupRowDef</i></td>
                            <td><i>pDataGridGroupRowDefOf</i></td>
                            <td><i>group</i></td>
                        </tr>
                        <tr>
                            <td><i>pDataGridGroupFooterDef</i></td>
                            <td><i>pDataGridGroupFooterDefOf</i></td>
                            <td><i>group</i></td>
                        </tr>
                        <tr>
                            <td><i>pDataGridCellEditorDisplayDef</i></td>
                            <td><i>pDataGridCellEditorDisplayDefOf</i></td>
                            <td><i>item</i></td>
                        </tr>
                        <tr>
                            <td><i>pDataGridCellEditorContentDef</i></td>
                            <td><i>pDataGridCellEditorContentDefOf</i></td>
                            <td><i>item</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>The group directives and the two editor directives also take <i>field</i>: the group field or fields, which type <i>group.value</i>, and the field of the cell, which types <i>value</i> (and <i>set</i> in the content template).</p>
        </app-docsectiontext>
        <app-code [code]="code9" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h4>Toolbar and summary parts</h4>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Directive</th>
                            <th>Goes in</th>
                            <th>Context</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>pDataGridToolbarDef</i></td>
                            <td><i>p-data-grid-toolbar</i></td>
                            <td><i>globalFilter</i>, <i>setGlobalFilter()</i>, <i>density</i>, <i>setDensity()</i>, the column toggle fields, <i>rowCount</i>, <i>selectedRows</i>, <i>exportCSV()</i>, <i>exportXLSX()</i></td>
                        </tr>
                        <tr>
                            <td><i>pDataGridColumnToggleDef</i></td>
                            <td><i>p-data-grid-column-toggle</i></td>
                            <td><i>columns</i>, <i>shown</i>, <i>matched</i>, <i>more</i>, <i>query</i>, <i>setQuery(text)</i>, <i>visibleFields</i>, <i>isVisible(field)</i>, <i>toggle(event, field)</i>, <i>showAll()</i>, <i>hideAll()</i></td>
                        </tr>
                        <tr>
                            <td><i>pDataGridStatusBarDef</i></td>
                            <td><i>p-data-grid-status-bar</i></td>
                            <td>
                                <i>rowCount</i>, <i>totalRecords</i>, <i>filtered</i>, <i>selectedRows</i>, <i>selectedCells</i>, <i>count</i>, <i>sum</i>, <i>avg</i>, <i>min</i>, <i>max</i>, <i>page</i>, <i>pageCount</i>, <i>first</i>, <i>rows</i>
                            </td>
                        </tr>
                        <tr>
                            <td><i>pDataGridEmptyDef</i></td>
                            <td><i>p-data-grid-empty-tbody</i></td>
                            <td><i>filtered</i>: true when a filter hides every row, false when there is no data</td>
                        </tr>
                        <tr>
                            <td><i>pDataGridErrorDef</i></td>
                            <td><i>p-data-grid-error</i></td>
                            <td><i>error</i>: what the request rejected with; <i>block</i>: the block that failed; <i>retry()</i>: asks again</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="slots-contexts-injection-tokens">Injection tokens</h3>
            <p>
                Context tokens are exported from <i>&#64;primeui/angular-datagrid</i> and from <i>&#64;primeui/angular-datagrid/context</i>. Use a token when a custom component sits inside a part and needs its state. A projected control, such as a
                custom checkbox in <i>p-data-grid-selection</i>, can inject the part's context instead of taking a template reference.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Token</th>
                            <th>Interface</th>
                            <th>Provided by</th>
                            <th>Available inside</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>DATA_GRID_CONTEXT</i></td>
                            <td><i>DataGridRootContext</i></td>
                            <td><i>p-data-grid-root</i></td>
                            <td>Every part.</td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_THEAD_CELL_CONTEXT</i></td>
                            <td><i>DataGridTheadCellContextValue</i></td>
                            <td><i>p-data-grid-thead-cell</i></td>
                            <td>A header cell.</td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_COLUMN_GROUP_CELL_CONTEXT</i></td>
                            <td><i>DataGridColumnGroupCellContextValue</i></td>
                            <td><i>p-data-grid-column-group-cell</i></td>
                            <td>A column group cell.</td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_SORT_CONTEXT</i></td>
                            <td><i>DataGridSortContextValue</i></td>
                            <td><i>p-data-grid-sort</i></td>
                            <td>A sort button, with its indicators and order badge.</td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_FILTER_CONTEXT</i></td>
                            <td><i>DataGridFilterContextValue</i></td>
                            <td><i>p-data-grid-filter</i></td>
                            <td>A filter part.</td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_SELECTION_CONTEXT</i></td>
                            <td><i>DataGridSelectionContextValue</i></td>
                            <td><i>p-data-grid-selection</i></td>
                            <td>A selection part.</td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_ROW_CONTEXT</i></td>
                            <td><i>DataGridRowContext</i></td>
                            <td>A row, detail row, footer row, group row or group footer</td>
                            <td>That row.</td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_CELL_CONTEXT</i></td>
                            <td><i>DataGridCellOwner</i></td>
                            <td><i>p-data-grid-cell</i></td>
                            <td>A cell, such as a cell editor.</td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_GROUP_ROW_CONTEXT</i></td>
                            <td><i>DataGridGroupRowContextValue</i></td>
                            <td><i>p-data-grid-group-row</i></td>
                            <td>A group row.</td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_ROW_TOGGLE_CONTEXT</i></td>
                            <td><i>DataGridRowToggleContextValue</i></td>
                            <td><i>p-data-grid-row-toggle</i></td>
                            <td>A row toggle, with its indicators.</td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_ROW_EDITOR_CONTEXT</i></td>
                            <td><i>DataGridRowEditorContext</i></td>
                            <td><i>p-data-grid-row-editor</i></td>
                            <td>A row editor, with its init, save and cancel parts.</td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_CELL_EDITOR_CONTEXT</i></td>
                            <td><i>DataGridCellEditorContext</i></td>
                            <td><i>p-data-grid-cell-editor</i></td>
                            <td>A cell editor, with its display and content parts.</td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_PAGINATION_CONTEXT</i></td>
                            <td><i>DataGridPaginationContextValue</i></td>
                            <td><i>p-data-grid-pagination</i></td>
                            <td>A pagination part.</td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_STATUS_BAR_CONTEXT</i></td>
                            <td><i>DataGridStatusBarContext</i></td>
                            <td><i>p-data-grid-status-bar</i></td>
                            <td>A status bar.</td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_COLUMN_MENU_CONTEXT</i></td>
                            <td><i>DataGridColumnMenuContext</i></td>
                            <td><i>p-data-grid-column-menu</i></td>
                            <td>A column menu.</td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_COLUMN_TOGGLE_CONTEXT</i></td>
                            <td><i>DataGridColumnToggleContextValue</i></td>
                            <td><i>p-data-grid-column-toggle</i></td>
                            <td>A column toggle.</td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_TOOLBAR_CONTEXT</i></td>
                            <td><i>DataGridToolbarContextValue</i></td>
                            <td><i>p-data-grid-toolbar</i></td>
                            <td>A toolbar.</td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_PIVOT_PANEL_CONTEXT</i></td>
                            <td><i>DataGridPivotPanelContextValue</i></td>
                            <td><i>p-data-grid-pivot-panel</i></td>
                            <td>A pivot panel.</td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_GROUP_PANEL_CONTEXT</i></td>
                            <td><i>DataGridGroupPanelContextValue</i></td>
                            <td><i>p-data-grid-group-panel</i></td>
                            <td>A group panel.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>Use <i>inject(token)</i> for a required boundary, or <i>inject(token, &#123; optional: true &#125;)</i> when a reusable component may also render outside a grid. Every state field in a context is a signal.</p>
        </app-docsectiontext>
        <app-code [code]="code10" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="slots-contexts-contexts">Contexts</h3>
            <p>What each context holds, beyond the fields its <i>*Def</i> template shows:</p>
            <ul>
                <li><i>DataGridSortContextValue</i>: <i>order</i>, <i>priority</i> and <i>toggle(event?)</i>. <i>priority</i> counts from 1 and is <i>null</i> for an unsorted column or the only sorted column.</li>
                <li><i>DataGridSelectionContextValue</i>: <i>isHeader</i>, <i>isSelected</i>, <i>isAllSelected</i>, <i>isSomeSelected</i>, <i>disabled</i>, <i>toggle</i> and <i>toggleAll</i>.</li>
                <li>
                    <i>DataGridRowContext</i>: <i>index</i>, <i>position</i>, <i>key</i>, <i>item</i>, <i>version</i>, <i>editing</i>, <i>initEdit(field?)</i>, <i>saveEdit()</i> and <i>cancelEdit()</i>. <i>version</i> changes when a row's data may
                    have changed while its index stayed the same.
                </li>
                <li>
                    <i>DataGridCellOwner</i>: <i>field</i>, the column the cell shows. <i>injectDataGridCell()</i> reads the rest of the cell from it. <i>DataGridCellContext</i> is the cell itself,
                    <i>&#123; value, formatted, item, index, field &#125;</i>, the same type React and Vue export: the <i>pDataGridCellTemplate</i> context and what <i>injectDataGridCell()</i> follows.
                </li>
                <li><i>DataGridRowToggleContextValue</i>: <i>expanded</i>, <i>level</i> and <i>toggle()</i>.</li>
                <li><i>DataGridGroupRowContextValue</i>: <i>index</i>, <i>key</i>, <i>group</i>, <i>count</i>, <i>expanded</i>, <i>depth</i>, <i>aggregates</i> and <i>toggle()</i>.</li>
                <li>
                    <i>DataGridPaginationContextValue</i>, <i>DataGridStatusBarContext</i>, <i>DataGridColumnMenuContext</i>, <i>DataGridColumnToggleContextValue</i>, <i>DataGridToolbarContextValue</i> and <i>DataGridPivotPanelContextValue</i>: the
                    same fields as the matching <i>*Def</i> template, as signals, plus the moves.
                </li>
                <li>
                    <i>DataGridGroupPanelContextValue</i>: the levels and choices of <i>p-data-grid-group-panel</i> as signals, with <i>disabled</i>, <i>dropTarget</i> and <i>dragged</i>, and its moves: <i>moveTo</i>, <i>add</i>, <i>choose</i>,
                    <i>move</i>, <i>remove</i>, <i>name</i>, and the drag handlers <i>start</i>, <i>end</i>, <i>over</i>, <i>leave</i> and <i>drop</i>, like React's and Vue's group panel context.
                </li>
            </ul>
            <p>Members whose names start with <i>ɵ</i> are internal to the grid parts. Do not call them.</p>
            <h3 id="slots-contexts-root-context">Root context</h3>
            <p>
                <i>DATA_GRID_CONTEXT</i> is the contract between the root and its parts. It exposes resolved inputs, state signals and the methods the parts call. It is an advanced surface. For commands such as sorting, selecting or exporting from a
                custom toolbar, export the root instead:
            </p>
        </app-docsectiontext>
        <app-code [code]="code11" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Inside the grid, prefer a part's narrower context; outside it, use <i>#grid="pDataGrid"</i>.</p>
            <h3 id="slots-contexts-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/customization'" fragment="custom-parts" class="doc-link">Custom parts</a></li>
                <li><a [routerLink]="'/datagrid/selection'" fragment="single" class="doc-link">Selection</a></li>
                <li><a [routerLink]="'/datagrid/pagination'" fragment="overview" class="doc-link">Pagination</a></li>
                <li>API</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgReferenceSlotsContextsDoc {
    readonly code1: Code = {
        typescript: `import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts } from '@primeui/angular-datagrid';
import { Checkbox } from 'primeng/checkbox';

@Component({
    imports: [DataGridParts, FormsModule, Checkbox],
    template: \`
        <p-data-grid-root [data]="products" dataKey="id" selectionMode="multiple" ariaLabel="Products">
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="select" [width]="52">
                                <p-data-grid-selection #all="pDataGridSelection">
                                    <p-checkbox [binary]="true" [tabindex]="-1" [ngModel]="all.isAllSelected()" [indeterminate]="all.isSomeSelected()" (onChange)="all.toggle($event.originalEvent)" />
                                </p-data-grid-selection>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="1" />
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of products">
                            <p-data-grid-cell field="select">
                                <p-data-grid-selection #s="pDataGridSelection">
                                    <p-checkbox [binary]="true" [tabindex]="-1" [ngModel]="s.isSelected()" [disabled]="s.disabled()" (onChange)="s.toggle($event.originalEvent)" />
                                </p-data-grid-selection>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="name" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`
})
export class Products {
    readonly products: Array<{ id: number; name: string }> = [];
}`
    };
    readonly code2: Code = {
        typescript: `import { Component } from '@angular/core';
import { DataGridParts } from '@primeui/angular-datagrid';
import { Paginator } from 'primeng/paginator';

@Component({
    imports: [DataGridParts, Paginator],
    template: \`
        <p-data-grid-root #grid="pDataGrid" [data]="products" dataKey="id" [paginator]="true" [rows]="20" ariaLabel="Products">
            <p-data-grid-pagination #pg="pDataGridPagination">
                <p-paginator [first]="pg.first()" [rows]="pg.rows()" [totalRecords]="pg.totalRecords()" (onPageChange)="pg.paginate($event)" />
            </p-data-grid-pagination>
        </p-data-grid-root>
    \`
})
export class Products {
    readonly products: Array<{ id: number }> = [];
}`
    };
    readonly code3: Code = {
        html: `<p-data-grid-thead-cell field="price" dataType="number">
    <p-data-grid-sort>
        <p-data-grid-thead-title>Price</p-data-grid-thead-title>
        <p-data-grid-sort-indicator match="unsorted"><svg data-p-icon="sort-alt" aria-hidden="true"></svg></p-data-grid-sort-indicator>
        <p-data-grid-sort-indicator match="asc"><svg data-p-icon="sort-amount-up-alt" aria-hidden="true"></svg></p-data-grid-sort-indicator>
        <p-data-grid-sort-indicator match="desc"><svg data-p-icon="sort-amount-down" aria-hidden="true"></svg></p-data-grid-sort-indicator>
        <p-data-grid-sort-priority />
    </p-data-grid-sort>
</p-data-grid-thead-cell>`
    };
    readonly code4: Code = {
        html: `<p-data-grid-row-toggle>
    <p-data-grid-row-toggle-indicator match="collapsed"><svg data-p-icon="chevron-right" aria-hidden="true"></svg></p-data-grid-row-toggle-indicator>
    <p-data-grid-row-toggle-indicator match="expanded"><svg data-p-icon="chevron-down" aria-hidden="true"></svg></p-data-grid-row-toggle-indicator>
</p-data-grid-row-toggle>`
    };
    readonly code5: Code = {
        html: `<p-data-grid-tbody>
    <p-data-grid-row *pDataGridRowDef="let item of rows; let index = index">
        <p-data-grid-cell field="name" />
        <p-data-grid-cell field="price">{{ item.price | currency }}</p-data-grid-cell>
    </p-data-grid-row>
</p-data-grid-tbody>`
    };
    readonly code6: Code = {
        html: `<p-data-grid-tbody>
    <ng-template pDataGridRowDef [pDataGridRowDefOf]="rows" let-index="index">
        <p-data-grid-row>
            <p-data-grid-cell field="name" />
            <p-data-grid-cell field="price" />
        </p-data-grid-row>
    </ng-template>
</p-data-grid-tbody>`
    };
    readonly code7: Code = {
        html: `<p-data-grid-row>
    @for (field of grid.renderedColumns(); track $index) { @switch (field) { @case ('price') {
    <p-data-grid-cell [field]="field">{{ item.price | currency }}</p-data-grid-cell>
    } @default {
    <p-data-grid-cell [field]="field" />
    } } }
</p-data-grid-row>`
    };
    readonly code8: Code = {
        html: `<p-data-grid-empty-tbody>
    <ng-template pDataGridEmptyDef let-filtered="filtered">{{ filtered ? 'No row matches the filters' : 'No data yet' }}</ng-template>
</p-data-grid-empty-tbody>`
    };
    readonly code9: Code = { html: `<ng-template pDataGridGroupFooterDef field="category" let-group="group">{{ group.value }}</ng-template>` };
    readonly code10: Code = {
        typescript: `import { Component, inject } from '@angular/core';
import { DATA_GRID_SORT_CONTEXT, type DataGridSortContextValue } from '@primeui/angular-datagrid/context';

@Component({
    selector: 'app-sort-label',
    template: \`{{ sort.order() === 1 ? 'ascending' : sort.order() === -1 ? 'descending' : 'not sorted' }}\`
})
export class SortLabel {
    readonly sort: DataGridSortContextValue = inject(DATA_GRID_SORT_CONTEXT);
}`
    };
    readonly code11: Code = { html: `<p-data-grid-root #grid="pDataGrid" [data]="rows()" dataKey="id" ariaLabel="Orders"> </p-data-grid-root> <button type="button" (click)="grid.clearSelection()">Clear selection</button>` };
}
