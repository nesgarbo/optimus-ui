import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'dg-columns-api-performance-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="api-performance-inputs-outputs-and-methods">Inputs, outputs and methods</h3>
            <p>
                The per-column inputs of a header cell are in <a [routerLink]="'/datagrid/columns'" fragment="header" class="doc-link">Header Options</a>. A header cell also has <i>setFrozen</i> and <i>setHidden</i>, through
                <i>exportAs="pDataGridTheadCell"</i>. The methods are on the root.
            </p>
            <h4>On the root</h4>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Where</th>
                            <th>Name</th>
                            <th>Description</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Root input</td>
                            <td><i>columns</i></td>
                            <td>Column definitions as data, for thousands of columns; see <a [routerLink]="'/datagrid/columns'" fragment="metadata" class="doc-link">Columns from Metadata</a></td>
                        </tr>
                        <tr>
                            <td>Root input</td>
                            <td><i>resizableColumns</i></td>
                            <td>Turns the resizer handles on; needs <i>columnResizePlugin()</i></td>
                        </tr>
                        <tr>
                            <td>Root input</td>
                            <td><i>columnResizeMode</i></td>
                            <td><i>fit</i> (default) or <i>expand</i></td>
                        </tr>
                        <tr>
                            <td>Root input</td>
                            <td><i>reorderableColumns</i></td>
                            <td>Allows dragging and the keyboard move; needs <i>columnReorderPlugin()</i></td>
                        </tr>
                        <tr>
                            <td>Root input</td>
                            <td><i>headerRowHeight</i></td>
                            <td>A number of pixels, or <i>auto</i>; see <a [routerLink]="'/datagrid/columns'" fragment="header" class="doc-link">Header Options</a></td>
                        </tr>
                        <tr>
                            <td>Root input</td>
                            <td><i>revealTruncated</i></td>
                            <td>Shows the whole text of a cut off cell, with <i>revealTruncatedPlugin()</i>; see <a [routerLink]="'/datagrid/columns'" fragment="formatting" class="doc-link">Formatting</a></td>
                        </tr>
                        <tr>
                            <td>Root input</td>
                            <td><i>stateKey</i></td>
                            <td>Saves and restores layout, sort and filters; needs <i>statePlugin()</i></td>
                        </tr>
                        <tr>
                            <td>Root input</td>
                            <td><i>stateStorage</i></td>
                            <td><i>'local'</i>, <i>'session'</i> or <i>&#123; get, set &#125;</i></td>
                        </tr>
                        <tr>
                            <td>Root output</td>
                            <td><i>stateChange</i></td>
                            <td>The <i>stateSections</i> after a change settles</td>
                        </tr>
                        <tr>
                            <td>Root model</td>
                            <td><i>columnState</i></td>
                            <td>The serializable layout, owned by the application with <i>[(columnState)]</i></td>
                        </tr>
                        <tr>
                            <td>Root output</td>
                            <td><i>columnResizeEnd</i></td>
                            <td><i>&#123; originalEvent, columnIndex, delta, field, width, previousWidth, neighbor &#125;</i></td>
                        </tr>
                        <tr>
                            <td>Root output</td>
                            <td><i>columnReorder</i></td>
                            <td><i>&#123; originalEvent, dragIndex, dropIndex, field &#125;</i>, and <i>fields</i> when a group moved</td>
                        </tr>
                        <tr>
                            <td>Root method</td>
                            <td><i>setColumnWidth</i></td>
                            <td>Sets a width, held to the limits</td>
                        </tr>
                        <tr>
                            <td>Root method</td>
                            <td><i>sizeColumnsToFit</i></td>
                            <td>Gives the visible columns widths in proportion, so together they fill the grid</td>
                        </tr>
                        <tr>
                            <td>Root method</td>
                            <td><i>autosizeColumns</i></td>
                            <td>Fits the named columns, or every visible column, to their content</td>
                        </tr>
                        <tr>
                            <td>Root method</td>
                            <td><i>moveColumns</i></td>
                            <td>Moves one column, or adjacent columns together, inside their frozen group</td>
                        </tr>
                        <tr>
                            <td>Root method</td>
                            <td><i>resizeColumnGroup</i></td>
                            <td>Resizes adjacent columns together, as a group is resized</td>
                        </tr>
                        <tr>
                            <td>Root method</td>
                            <td><i>setColumnFrozen</i></td>
                            <td><i>'start'</i>, <i>'end'</i> or <i>false</i></td>
                        </tr>
                        <tr>
                            <td>Root method</td>
                            <td><i>setColumnsHidden</i></td>
                            <td>Shows or hides several columns as one change, however many there are</td>
                        </tr>
                        <tr>
                            <td>Root method</td>
                            <td><i>getState</i>, <i>applyState</i></td>
                            <td>Read and write the layout without the model, as the <i>columns</i> section; <i>applyState</i> needs <i>statePlugin()</i></td>
                        </tr>
                        <tr>
                            <td>Root method</td>
                            <td><i>renderedColumns</i></td>
                            <td>The fields of the columns drawn now; for the loop over body cells</td>
                        </tr>
                        <tr>
                            <td>Root method</td>
                            <td><i>headerColumns</i></td>
                            <td>The visible columns that come from <i>columns</i>; for the header loop</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h4>On the table container</h4>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Input</th>
                            <th>Description</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>fillWidth</i></td>
                            <td><i>false</i> keeps the declared widths and leaves the rest empty; see <a [routerLink]="'/datagrid/columns'" fragment="sizing" class="doc-link">Sizing</a></td>
                        </tr>
                        <tr>
                            <td><i>autoHeight</i></td>
                            <td>The container is as tall as all its rows</td>
                        </tr>
                        <tr>
                            <td><i>stickyScrollbar</i></td>
                            <td><i>false</i> turns off the copy of the horizontal scrollbar at the bottom of the screen</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="api-performance-labels">Labels</h3>
            <p>The <i>localeText</i> input has five more texts for the column features. Screen readers announce them, so translate them with the rest.</p>
            <ul>
                <li><i>resizeColumn</i>: "Resize column"</li>
                <li><i>resizeColumnGroup</i>: "Resize group"</li>
                <li><i>columnMoved</i>: " moved to position "</li>
                <li><i>columnCannotMove</i>: " cannot move that way"</li>
                <li><i>dragDiscarded</i>: "Change discarded, the grid was updated". A screen reader announces it when a resize or a move by pointer is dropped because the application changed the columns before it applied.</li>
            </ul>
            <h3 id="api-performance-performance">Performance</h3>
            <p>
                Resize, reorder, freeze and hide do not depend on the number of rows. Only the visible columns are drawn, so 1,000 columns cost what the visible ones cost. For many thousands, give the definitions to the root with <i>columns</i>. See
                <a [routerLink]="'/datagrid/virtualization'" fragment="many-columns" class="doc-link">Scrolling Thousands of Columns</a>.
            </p>
            <h3 id="api-performance-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/columns'" fragment="header" class="doc-link">Header Options</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="columns-as-data" class="doc-link">Columns as Data</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="sizing" class="doc-link">Sizing</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgColumnsApiPerformanceDoc {}
