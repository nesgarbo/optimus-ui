import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-reference-events-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="events-models-and-change-outputs">Models and change outputs</h3>
            <p>
                A two-way property of the root is bound as <i>[(page)]="page"</i>, which is <i>[page]="page" (pageChange)="page = $event"</i>. The property is either a <i>model()</i> (<i>page</i>) or an input with a <i>&lt;name&gt;Change</i> output
                (<i>sort</i>, <i>columnState</i> and <i>selection</i>). Both bind the same way, and the change output carries only the new value. With one of these inputs bound one way, the grid keeps its own value. With the input bound and its
                change output handled, the grid shows only the value bound back, so a handler that does not write the value back refuses the change.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Use a model when the page only needs to hold or restore the value. Use the event output next to it when the handler needs to know what happened, such as the column that was clicked or the event that caused it.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Model</th>
                            <th>Value</th>
                            <th>Event output next to it</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>page</i>, <i>rows</i></td>
                            <td>Page counted from 0, rows per page</td>
                            <td><i>paginate</i></td>
                        </tr>
                        <tr>
                            <td><i>sort</i></td>
                            <td>The sorted columns, the primary column first</td>
                            <td><i>sortEvent</i></td>
                        </tr>
                        <tr>
                            <td><i>filters</i></td>
                            <td>Column filters by field</td>
                            <td><i>filter</i></td>
                        </tr>
                        <tr>
                            <td><i>filterQuery</i></td>
                            <td>The filter query across columns, or <i>null</i></td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>globalFilter</i></td>
                            <td>The text searched in the columns the global filter covers</td>
                            <td><i>filter</i></td>
                        </tr>
                        <tr>
                            <td><i>selection</i></td>
                            <td><i>&#123; all, keys, ranges &#125;</i></td>
                            <td><i>selectionEvent</i></td>
                        </tr>
                        <tr>
                            <td><i>columnState</i></td>
                            <td>Width, order, frozen edge and visibility of the columns</td>
                            <td><i>stateChange</i></td>
                        </tr>
                        <tr>
                            <td><i>editingKeys</i></td>
                            <td>Rows open for editing in row mode</td>
                            <td><i>rowEditInit</i>, <i>rowEditSave</i>, <i>rowEditCancel</i></td>
                        </tr>
                        <tr>
                            <td><i>density</i></td>
                            <td><i>compact</i>, <i>standard</i> or <i>comfortable</i></td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>groupRowsBy</i>, <i>expandedGroups</i></td>
                            <td>Grouping fields, keys of the open groups</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>expandedKeys</i>, <i>expandedRows</i></td>
                            <td>Open tree nodes and open detail panels, as lists of keys</td>
                            <td></td>
                        </tr>
                        <tr>
                            <td><i>pivotMode</i>, <i>pivotRows</i>, <i>pivotColumns</i>, <i>pivotValues</i></td>
                            <td>The pivot setup</td>
                            <td></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The models follow the engine. A change the user makes reaches the model first and then emits the event output, so a <i>(sortEvent)</i> handler already reads the new <i>sort</i>. A value the page writes into a model is not news to the
                grid's own event outputs. <i>selectionEvent</i> does not fire for a selection the page wrote, for example. A method the page calls, such as <i>clearSelection()</i> or <i>selectColumns()</i>, does fire it, without an announcement.
            </p>
            <p>
                Output names follow one rule. An output has the same name as the Vue emit and the React prop, without <i>on</i>: <i>paginate</i>, <i>filter</i>, <i>rowEditSave</i>. A model owns <i>&lt;name&gt;Change</i> in Angular, and that output
                carries the value alone, so where React and Vue report the user's action on the change itself (<i>onSortChange(sort, event)</i>), the Angular output that carries the event is <i>&lt;name&gt;Event</i>: <i>sortEvent</i>,
                <i>selectionEvent</i>.
            </p>
            <p>
                An output ending in <i>Change</i> with no input of that name is a report all three adapters share, such as <i>stateChange</i>, <i>activeCellChange</i> and <i>rowWindowChange</i>; there is no <i>[(state)]</i>, so bind it as
                <i>(stateChange)</i> alone.
            </p>
            <p>The grid does not write the rows it receives. Outputs that carry a change hand over the new data to apply, as the sections below say.</p>
            <h3 id="events-data-and-state">Data and state</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Output</th>
                            <th>Payload</th>
                            <th>When</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>stateChange</i></td>
                            <td><i>DataGridStateSnapshot</i></td>
                            <td>The sections of <i>stateSections</i> changed and settled. It fires with or without <i>stateKey</i>, and once for a change from <i>applyState</i>.</td>
                        </tr>
                        <tr>
                            <td><i>stateRestore</i></td>
                            <td><i>DataGridStateSnapshot</i></td>
                            <td>A state stored under <i>stateKey</i> was read and applied when the grid started. It does not fire when nothing was stored. It needs <i>statePlugin()</i>.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>See <a [routerLink]="'/datagrid/more'" fragment="state-persistence" class="doc-link">State persistence</a> and <a [routerLink]="'/datagrid/data-binding'" fragment="overview" class="doc-link">Data binding</a>.</p>
            <h3 id="events-selection">Selection</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Output</th>
                            <th>Payload</th>
                            <th>When</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>selectionEvent</i></td>
                            <td><i>&#123; value, type, originalEvent? &#125;</i></td>
                            <td>The user changed the selection. <i>type</i> is <i>row</i>, <i>checkbox</i>, <i>radio</i> or <i>all</i>. <i>value</i> is what <i>[(selection)]</i> receives.</td>
                        </tr>
                        <tr>
                            <td><i>activeCellChange</i></td>
                            <td><i>&#123; key, field &#125;</i> or <i>null</i></td>
                            <td>The active cell moved by keyboard, pointer or <i>focusCell</i>. <i>null</i> for a header cell or a row without data.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>See <a [routerLink]="'/datagrid/selection'" fragment="single" class="doc-link">Selection</a> and <a [routerLink]="'/datagrid/keyboard'" fragment="overview" class="doc-link">Keyboard</a>.</p>
            <h3 id="events-sorting-and-filtering">Sorting and filtering</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Output</th>
                            <th>Payload</th>
                            <th>When</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>sortEvent</i></td>
                            <td><i>&#123; field, order, multiSortMeta?, originalEvent? &#125;</i></td>
                            <td>A sort changed. <i>field</i> is the column the change touched. <i>multiSortMeta</i> is set only when a click added to the sort.</td>
                        </tr>
                        <tr>
                            <td><i>filter</i></td>
                            <td><i>&#123; filters, originalEvent? &#125;</i></td>
                            <td>The filters changed. The <i>filters</i> model emits <i>filtersChange</i> as well, with the filters alone.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>See <a [routerLink]="'/datagrid/sorting'" fragment="overview" class="doc-link">Sorting</a> and <a [routerLink]="'/datagrid/filtering'" fragment="overview" class="doc-link">Filtering</a>.</p>
            <h3 id="events-editing">Editing</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Output</th>
                            <th>Payload</th>
                            <th>When</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>cellEdit</i></td>
                            <td><i>&#123; changes, origin &#125;</i></td>
                            <td>Cells need new values. <i>origin</i> is <i>edit</i>, <i>paste</i>, <i>fill</i>, <i>replace</i>, <i>undo</i>, <i>redo</i>, <i>revert</i> or <i>api</i>.</td>
                        </tr>
                        <tr>
                            <td><i>cellEditInit</i></td>
                            <td><i>&#123; key, field, rowIndex, originalEvent? &#125;</i></td>
                            <td>A cell edit opened.</td>
                        </tr>
                        <tr>
                            <td><i>cellEditComplete</i></td>
                            <td><i>&#123; key, field, rowData, newRowData, value, newValue, rowIndex, type, changes, preventDefault(), originalEvent? &#125;</i></td>
                            <td>A cell edit ended with a value. <i>type</i> is <i>enter</i>, <i>tab</i> or <i>outside</i>.</td>
                        </tr>
                        <tr>
                            <td><i>cellEditCancel</i></td>
                            <td>The same as <i>cellEditComplete</i>, with <i>type</i> set to <i>escape</i></td>
                            <td>A cell edit was cancelled.</td>
                        </tr>
                        <tr>
                            <td><i>rowEditInit</i></td>
                            <td><i>&#123; key, data, index, originalEvent? &#125;</i></td>
                            <td>A row edit opened.</td>
                        </tr>
                        <tr>
                            <td><i>rowEditSave</i></td>
                            <td><i>&#123; key, data, newData, changes, index, preventDefault(), originalEvent? &#125;</i></td>
                            <td>A row edit was saved.</td>
                        </tr>
                        <tr>
                            <td><i>rowEditCancel</i></td>
                            <td><i>&#123; key, data, index, originalEvent? &#125;</i></td>
                            <td>A row edit was cancelled.</td>
                        </tr>
                        <tr>
                            <td><i>cellsPaste</i></td>
                            <td><i>&#123; rows, values?, target, rowsBeyond, preventDefault() &#125;</i></td>
                            <td>The clipboard text of a paste was parsed into rows.</td>
                        </tr>
                        <tr>
                            <td><i>cellsRefused</i></td>
                            <td><i>&#123; cells: [&#123; key, field, rowIndex, value, message &#125;] &#125;</i></td>
                            <td>The cells a validator that answered late refused changed; <i>cells</i> lists every refused cell and is empty after the last one.</td>
                        </tr>
                        <tr>
                            <td><i>copyRequest</i></td>
                            <td><i>&#123; rows, columns, cells &#125;</i></td>
                            <td>A copy covers more cells than the copy limit, so nothing was copied.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>Each change in <i>changes</i> is <i>&#123; key, field, oldValue, value &#125;</i>. <i>applyCellChanges(rows, changes, dataKey)</i> returns a new array in which only the changed rows are new objects.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Apply changes in one place. <i>(cellEdit)</i> carries every origin. <i>(cellEditComplete)</i> carries only what the user typed, and its <i>preventDefault()</i> keeps the cell open. See
                <a [routerLink]="'/datagrid/editing'" fragment="cell" class="doc-link">Editing</a>, <a [routerLink]="'/datagrid/clipboard'" fragment="copy" class="doc-link">Clipboard</a> and
                <a [routerLink]="'/datagrid/editing'" fragment="undo-redo" class="doc-link">Undo and redo</a>.
            </p>
            <h3 id="events-rows">Rows</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Output</th>
                            <th>Payload</th>
                            <th>When</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>rowClick</i></td>
                            <td><i>&#123; data, index, originalEvent &#125;</i></td>
                            <td>A click on a data row. Not for clicks on controls or on cells with an editor.</td>
                        </tr>
                        <tr>
                            <td><i>rowDoubleClick</i></td>
                            <td><i>&#123; data, index, originalEvent &#125;</i></td>
                            <td>A double click on a data row.</td>
                        </tr>
                        <tr>
                            <td><i>rowContextMenu</i></td>
                            <td><i>&#123; data, index, originalEvent &#125;</i></td>
                            <td>A right click on a data row. The browser menu stays unless the handler prevents the event.</td>
                        </tr>
                        <tr>
                            <td><i>rowExpand</i>, <i>rowCollapse</i></td>
                            <td><i>&#123; data, key, index, target &#125;</i></td>
                            <td>A tree node or a detail panel opened or closed, by the toggle, the keyboard or <i>toggleRow</i>. <i>target</i> is <i>node</i> or <i>detail</i>.</td>
                        </tr>
                        <tr>
                            <td><i>rowReorder</i></td>
                            <td><i>&#123; key, dragIndex, dropIndex, value, originalEvent &#125;</i></td>
                            <td>A row was moved by a drag or the keyboard. Set <i>data</i> to <i>event.value</i>.</td>
                        </tr>
                        <tr>
                            <td><i>rowMove</i></td>
                            <td><i>&#123; key, targetKey, position, parentKey, data, originalEvent &#125;</i></td>
                            <td>A tree node was moved before, after or into another. Apply it with <i>moveTreeRow</i>.</td>
                        </tr>
                        <tr>
                            <td><i>rowsAdd</i></td>
                            <td><i>&#123; origin, rows, index, value, originalEvent? &#125;</i></td>
                            <td>Rows were inserted or duplicated. Set <i>data</i> to <i>event.value</i>.</td>
                        </tr>
                        <tr>
                            <td><i>rowsRemove</i></td>
                            <td><i>&#123; keys, rows, value, originalEvent? &#125;</i></td>
                            <td>Rows were removed by <i>removeRows</i> or the Delete key. Set <i>data</i> to <i>event.value</i>.</td>
                        </tr>
                        <tr>
                            <td><i>rowDrop</i></td>
                            <td><i>&#123; source, external, rows, keys, text, dropEffect, targetKey, position, index, value, originalEvent &#125;</i></td>
                            <td>Rows or text were dropped on a grid with <i>acceptDrop</i>. Validate <i>rows</i> when <i>external</i> is true.</td>
                        </tr>
                        <tr>
                            <td><i>rowDragEnd</i></td>
                            <td><i>&#123; dropEffect, keys, rows, value, originalEvent &#125;</i></td>
                            <td>Rows dragged out with <i>p-data-grid-row-drag-source</i> were dropped, or the drag was given up.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p><i>value</i> on these payloads is <i>data</i> with the change applied. The grid builds it on first read, so a handler that ignores it costs nothing.</p>
            <p>
                See <a [routerLink]="'/datagrid/rows'" fragment="events" class="doc-link">Rows</a>, <a [routerLink]="'/datagrid/row-reorder'" fragment="overview" class="doc-link">Row reorder</a> and
                <a [routerLink]="'/datagrid/tree'" fragment="overview" class="doc-link">Tree</a>.
            </p>
            <h3 id="events-columns">Columns</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Output</th>
                            <th>Payload</th>
                            <th>When</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>columnResizeEnd</i></td>
                            <td><i>&#123; field, columnIndex, width, previousWidth, delta, neighbor, originalEvent? &#125;</i></td>
                            <td>A resize ended, by a drag, the keyboard, a double click or the column menu. <i>neighbor</i> is the column that gave or took the difference in <i>fit</i> mode.</td>
                        </tr>
                        <tr>
                            <td><i>columnReorder</i></td>
                            <td><i>&#123; field, dragIndex, dropIndex, originalEvent? &#125;</i></td>
                            <td>A column was moved by a drag or the keyboard.</td>
                        </tr>
                        <tr>
                            <td><i>visibleFieldsChange</i> (column toggle part)</td>
                            <td><i>&#123; visibleFields, originalEvent? &#125;</i></td>
                            <td>The user showed or hid a column in <i>p-data-grid-column-toggle</i>.</td>
                        </tr>
                        <tr>
                            <td><i>columnStateChange</i></td>
                            <td><i>DataGridColumnState[]</i></td>
                            <td>The width, order, frozen edge or visibility of the columns changed. The payload is the whole layout, as <i>[(columnState)]</i> receives it.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Use <i>[(columnState)]</i> to keep the whole layout. See <a [routerLink]="'/datagrid/columns'" fragment="overview" class="doc-link">Columns</a> and
                <a [routerLink]="'/datagrid/toolbar'" fragment="column-menu" class="doc-link">Toolbar</a>.
            </p>
            <h3 id="events-pagination-and-server-data">Pagination and server data</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Output</th>
                            <th>Payload</th>
                            <th>When</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>paginate</i></td>
                            <td><i>&#123; page, rows, first, pageCount, originalEvent? &#125;</i></td>
                            <td>The page or the rows per page changed. The <i>page</i> model emits <i>pageChange</i> with the number alone.</td>
                        </tr>
                        <tr>
                            <td><i>requestError</i></td>
                            <td><i>&#123; error, block &#125;</i></td>
                            <td>A block of rows could not be loaded. <i>block</i> counts <i>blockSize</i> rows each.</td>
                        </tr>
                        <tr>
                            <td><i>loadStart</i></td>
                            <td>none</td>
                            <td>The grid started waiting for rows from its data source.</td>
                        </tr>
                        <tr>
                            <td><i>loadEnd</i></td>
                            <td>none</td>
                            <td>No request is on its way any more. Every block arrived or failed.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The <i>signal</i> of a data source request aborts when a sort, a filter or a scroll replaces the request. Pass it to <i>fetch</i>. See <a [routerLink]="'/datagrid/pagination'" fragment="overview" class="doc-link">Pagination</a>,
                Server side and <a [routerLink]="'/datagrid/more'" fragment="infinite" class="doc-link">Infinite scroll</a>.
            </p>
            <h3 id="events-export-and-print">Export and print</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Output</th>
                            <th>Payload</th>
                            <th>When</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>exportRequest</i></td>
                            <td><i>&#123; format, scope, rows, limit, options &#125;</i></td>
                            <td>More rows than <i>exportLimit</i> were asked for. Nothing was exported. Export them in the application.</td>
                        </tr>
                        <tr>
                            <td><i>printRequest</i></td>
                            <td><i>&#123; scope, rows, limit, columns &#125;</i></td>
                            <td>More rows than <i>printLimit</i> were asked for. Nothing was laid out.</td>
                        </tr>
                        <tr>
                            <td><i>exported</i> (export part)</td>
                            <td><i>&#123; blob, fileName, rows, format &#125;</i></td>
                            <td><i>p-data-grid-export</i> finished a file. The download is the application's.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>See <a [routerLink]="'/datagrid/export'" fragment="overview" class="doc-link">Export</a> and <a [routerLink]="'/datagrid/export'" fragment="print" class="doc-link">Print</a>.</p>
            <h3 id="events-lifecycle">Lifecycle</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Output</th>
                            <th>Payload</th>
                            <th>When</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>ready</i></td>
                            <td>none</td>
                            <td>The grid drew its rows for the first time. It fires once, in the browser only.</td>
                        </tr>
                        <tr>
                            <td><i>endReached</i></td>
                            <td>none</td>
                            <td>The last row came into the rendered rows: once each time the end is reached, and at once when every row fits. A place to ask for the next rows.</td>
                        </tr>
                        <tr>
                            <td><i>rowWindowChange</i></td>
                            <td><i>&#123; first, last &#125; | null</i></td>
                            <td>The first or the last row the body draws changed, as view indexes; <i>null</i> once it draws none.</td>
                        </tr>
                        <tr>
                            <td><i>pluginError</i></td>
                            <td><i>DataGridPluginErrorEvent</i></td>
                            <td>A plugin failed to install, or one of its hooks, commands or row steps threw. It fires once per failure, in addition to the error reported to the page.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="events-order-of-events">Order of events</h3>
            <ul>
                <li>Sorting, filtering, selection and paging write their models before the event output fires.</li>
                <li>
                    A cell edit that ends with a value emits <i>cellEditComplete</i> first. The cell is still open then, so <i>preventDefault()</i> keeps it open and no <i>cellEdit</i> follows. Otherwise the cell closes and <i>cellEdit</i> follows
                    with origin <i>edit</i>. A commit that changes nothing emits <i>cellEditComplete</i> alone, because <i>cellEdit</i> fires only when <i>changes</i> is not empty.
                </li>
                <li>A cancelled cell edit emits <i>cellEditCancel</i> only. Row mode follows the same order with <i>rowEditSave</i> and <i>rowEditCancel</i>.</li>
                <li>A paste emits <i>cellsPaste</i> first. Unless the handler calls <i>preventDefault()</i>, <i>cellEdit</i> follows with origin <i>paste</i>. A fill emits <i>cellEdit</i> with origin <i>fill</i>.</li>
                <li>Undo and redo emit <i>cellEdit</i> with origin <i>undo</i> or <i>redo</i>, and nothing else.</li>
                <li>Output handlers cannot cancel the work unless the payload has <i>preventDefault()</i>. A return value is ignored.</li>
            </ul>
            <h3 id="events-angular-template-syntax">Angular template syntax</h3>
            <p>Output names are camel case:</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="events-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/reference'" fragment="plugins" class="doc-link">Plugins</a></li>
                <li>API</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgReferenceEventsDoc {
    readonly code1: Code = { html: `<p-data-grid-root [data]="rows()" dataKey="id" [(page)]="page" [(rows)]="pageSize" [(sort)]="sort" [(filters)]="filters"> </p-data-grid-root>` };
    readonly code2: Code = {
        typescript: `import { Component, signal } from '@angular/core';
import { applyCellChanges, type DataGridCellEditEvent, DataGridParts, editingPlugin } from '@primeui/angular-datagrid';

@Component({
    imports: [DataGridParts],
    template: \`<p-data-grid-root [data]="rows()" dataKey="id" [plugins]="plugins" editMode="cell" ariaLabel="Orders" (cellEdit)="apply($event)">...</p-data-grid-root>\`
})
export class Orders {
    readonly rows = signal<Array<{ id: number; price: number }>>([]);
    readonly plugins = [editingPlugin()];

    apply(event: DataGridCellEditEvent): void {
        this.rows.set(applyCellChanges(this.rows(), event.changes, 'id'));
    }
}`
    };
    readonly code3: Code = {
        html: `<p-data-grid-root [data]="rows()" dataKey="id" selectionMode="multiple" (selectionEvent)="syncToolbar($event)" (sortEvent)="track($event)" (rowClick)="open($event.data)" (paginate)="load($event)"> </p-data-grid-root>`
    };
}
