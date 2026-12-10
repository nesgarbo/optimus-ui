import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-reference-data-attributes-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="data-attributes-parts">Parts</h3>
            <p>
                Every element the grid renders carries <i>data-scope="datagrid"</i> and a <i>data-part</i>, named after the part in lowercase with dashes: <i>p-data-grid-thead-cell</i> is <i>thead-cell</i>. Select a part with
                <i>[data-scope="datagrid"][data-part="row"]</i>; the root is <i>data-part="root"</i> on <i>p-data-grid-root</i> itself.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Area</th>
                            <th><i>data-part</i> values</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Root</td>
                            <td><i>root</i>, <i>live-region</i>, <i>alert-region</i>, <i>header</i>, <i>footer</i></td>
                        </tr>
                        <tr>
                            <td>Scroll and table</td>
                            <td>
                                <i>table-container</i>, <i>table</i>, <i>thead</i>, <i>thead-row</i>, <i>thead-cell</i>, <i>thead-title</i>, <i>tbody</i>, <i>frozen-tbody</i>, <i>frozen-bottom-tbody</i>, <i>sticky-groups</i>, <i>render-zone</i>,
                                <i>spacer</i>, <i>tfoot</i>, <i>tfoot-row</i>, <i>tfoot-cell</i>
                            </td>
                        </tr>
                        <tr>
                            <td>Rows</td>
                            <td><i>row</i>, <i>group-row</i>, <i>group-footer</i>, <i>detail-row</i>, <i>loading-row</i>, <i>footer-row</i>, <i>empty-tbody</i>, <i>new-rows</i>, <i>new-rows-button</i></td>
                        </tr>
                        <tr>
                            <td>Cells</td>
                            <td><i>cell</i>, <i>footer-cell</i>, <i>group-cell</i>, <i>group-label</i>, <i>group-value</i>, <i>group-count</i>, <i>detail-cell</i>, <i>empty-cell</i></td>
                        </tr>
                        <tr>
                            <td>Editing</td>
                            <td>
                                <i>cell-editor</i>, <i>cell-editor-input</i>, <i>cell-editor-error</i>, <i>row-editor</i>, <i>row-editor-init</i>, <i>row-editor-save</i>, <i>row-editor-cancel</i>, <i>cell-editor-content</i>,
                                <i>cell-editor-display</i>, <i>row-editor-button</i>
                            </td>
                        </tr>
                        <tr>
                            <td>Sort and filter</td>
                            <td>
                                <i>sort</i>, <i>sort-button</i>, <i>sort-indicator</i>, <i>sort-priority</i>, <i>filter</i>, <i>set-filter</i>, <i>set-filter-list</i>, <i>set-filter-option</i>, <i>set-filter-select-all</i>, <i>set-filter-actions</i>
                            </td>
                        </tr>
                        <tr>
                            <td>Columns</td>
                            <td>
                                <i>column-menu</i>, <i>column-resizer</i>, <i>column-toggle</i>, <i>column-group-cell</i>, <i>column-group-label</i>, <i>column-group-toggle</i>, <i>column-reorder</i>, <i>column-reorder-target</i>,
                                <i>column-reorder-indicator-up</i>, <i>column-reorder-indicator-down</i>, <i>column-resize-indicator</i>
                            </td>
                        </tr>
                        <tr>
                            <td>Row controls</td>
                            <td><i>selection</i>, <i>row-toggle</i>, <i>row-toggle-button</i>, <i>row-toggle-indicator</i>, <i>row-reorder</i>, <i>row-drag-source</i>, <i>row-number</i></td>
                        </tr>
                        <tr>
                            <td>Panels</td>
                            <td>
                                <i>pagination</i>, <i>status-bar</i>, <i>toolbar</i>, <i>export</i>, <i>export-button</i>, <i>group-panel</i>, <i>tool-panel</i>, <i>filter-builder</i>, <i>pivot-panel</i>, <i>pivot-header</i>, <i>loading</i>,
                                <i>error</i>, <i>error-retry</i>
                            </td>
                        </tr>
                        <tr>
                            <td>Overlays</td>
                            <td>
                                <i>range-layer</i>, <i>range</i>, <i>fill-preview</i>, <i>context-menu</i>, <i>fill-handle</i>, <i>column-drag-ghost</i>, <i>column-drop-indicator</i>, <i>row-drag-ghost</i>, <i>row-drop-indicator</i>,
                                <i>paste-field</i>, <i>sticky-scrollbar</i>, <i>overflow-reveal</i>, <i>sticky-scrollbar-track</i>, <i>sticky-scrollbar-content</i>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                <i>detail-row</i> is the detail row below an expanded row, and <i>loading-row</i> is the placeholder for rows that have not arrived. The sub parts of the set filter, the group panel and the pivot panel start with the name of their
                part, such as <i>group-panel-item</i> and <i>pivot-field</i>.
            </p>
            <p>
                The PrimeOne and Tailwind <a [routerLink]="'/datagrid/customization'" fragment="ui-parts" class="doc-link">UI parts</a> carry <i>data-part</i> values that end in <i>-ui</i>, such as <i>toolbar-ui</i>, and <i>data-preset</i> with the
                value <i>primeone</i> or <i>tailwind</i>. They also carry the class <i>p-data-grid-part-ui</i>.
            </p>
            <h3 id="data-attributes-state-attributes">State attributes</h3>
            <p>The grid writes state as attributes. An attribute marked "presence" has an empty value while the state is on and is absent otherwise.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Attribute</th>
                            <th>On</th>
                            <th>Value</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>data-density</i></td>
                            <td>Root</td>
                            <td><i>standard</i>, <i>compact</i> or <i>comfortable</i></td>
                        </tr>
                        <tr>
                            <td><i>data-selection-mode</i></td>
                            <td>Root</td>
                            <td><i>single</i> or <i>multiple</i></td>
                        </tr>
                        <tr>
                            <td><i>data-striped-rows</i>, <i>data-show-gridlines</i>, <i>data-row-hover</i>, <i>data-highlight-on-select</i>, <i>data-resizable-columns</i></td>
                            <td>Root</td>
                            <td>Presence, from the input of the same name</td>
                        </tr>
                        <tr>
                            <td><i>data-loading</i>, <i>data-computing</i></td>
                            <td>Root</td>
                            <td>Presence while a request runs, or while a sort or filter computes</td>
                        </tr>
                        <tr>
                            <td><i>data-tool-panel</i></td>
                            <td>Root</td>
                            <td>Presence while a tool panel sits in the grid</td>
                        </tr>
                        <tr>
                            <td><i>data-row-height</i></td>
                            <td>Root</td>
                            <td><i>function</i> or <i>auto</i>, absent for a fixed height</td>
                        </tr>
                        <tr>
                            <td><i>data-header-height</i></td>
                            <td>Root</td>
                            <td><i>auto</i>, absent otherwise</td>
                        </tr>
                        <tr>
                            <td><i>data-row-span</i></td>
                            <td>Root</td>
                            <td>Presence while <i>rowSpanField</i> or <i>cellSpan</i> is set</td>
                        </tr>
                        <tr>
                            <td><i>data-auto-height</i>, <i>data-scrolling</i></td>
                            <td>Table container</td>
                            <td>Presence</td>
                        </tr>
                        <tr>
                            <td><i>data-resizing</i>, <i>data-reordering</i>, <i>data-filling</i>, <i>data-row-reordering</i>, <i>data-row-drop</i></td>
                            <td>Table container</td>
                            <td>Presence while that drag runs</td>
                        </tr>
                        <tr>
                            <td><i>data-frozen-columns</i></td>
                            <td>Table</td>
                            <td>Presence while any column is frozen</td>
                        </tr>
                        <tr>
                            <td><i>data-range</i></td>
                            <td>Render zone</td>
                            <td>Presence while a range selection is drawn in it</td>
                        </tr>
                        <tr>
                            <td><i>data-index</i>, <i>data-key</i></td>
                            <td>Row</td>
                            <td>View index and key of the row</td>
                        </tr>
                        <tr>
                            <td><i>data-selected</i></td>
                            <td>Row, selection part</td>
                            <td>Presence. With <i>selectionUnit</i> <i>cell</i> or <i>range</i>, the cells carry <i>aria-selected</i> instead</td>
                        </tr>
                        <tr>
                            <td><i>data-odd</i></td>
                            <td>Row</td>
                            <td>Presence on odd rows while <i>stripedRows</i> is on</td>
                        </tr>
                        <tr>
                            <td><i>data-hover</i></td>
                            <td>Row</td>
                            <td>Presence on the row under the pointer, not while scrolling</td>
                        </tr>
                        <tr>
                            <td><i>data-context-menu</i></td>
                            <td>Row</td>
                            <td>Presence while a <i>p-data-grid-context-menu</i> is open on the row</td>
                        </tr>
                        <tr>
                            <td><i>data-loading</i></td>
                            <td>Row</td>
                            <td>Presence while the row has not arrived from the server</td>
                        </tr>
                        <tr>
                            <td><i>data-pinned</i></td>
                            <td>Row</td>
                            <td>
                                Presence on the row being edited while it is scrolled out of the window: the grid keeps its view and editor alive, out of sight. The rows of <i>p-data-grid-frozen-tbody</i> and
                                <i>p-data-grid-frozen-bottom-tbody</i> are found by their part, <i>[data-part="frozen-tbody"] [data-part="row"]</i>.
                            </td>
                        </tr>
                        <tr>
                            <td><i>data-modified</i></td>
                            <td>Row, cell</td>
                            <td>Presence while the changes plugin counts it as changed</td>
                        </tr>
                        <tr>
                            <td><i>data-editing</i></td>
                            <td>Cell, row, cell editor, row editor</td>
                            <td>Presence while it is open for editing</td>
                        </tr>
                        <tr>
                            <td><i>data-field</i></td>
                            <td>Header cell, cell, tfoot cell, column parts</td>
                            <td>The <i>field</i> of the column</td>
                        </tr>
                        <tr>
                            <td><i>data-frozen</i></td>
                            <td>Header cell, cell</td>
                            <td><i>start</i> or <i>end</i></td>
                        </tr>
                        <tr>
                            <td><i>data-hidden</i></td>
                            <td>Header cell, cell</td>
                            <td>Presence while the column is hidden</td>
                        </tr>
                        <tr>
                            <td><i>data-selection-cell</i></td>
                            <td>Header cell, cell</td>
                            <td>Presence while a selection part is the content of the cell</td>
                        </tr>
                        <tr>
                            <td><i>data-collapsible</i>, <i>data-labelled</i></td>
                            <td>Column group cell</td>
                            <td>Presence while the group has an expand button, and while a column group label is its content</td>
                        </tr>
                        <tr>
                            <td><i>data-align</i></td>
                            <td>Header cell, cell, tfoot cell</td>
                            <td><i>start</i>, <i>center</i> or <i>end</i></td>
                        </tr>
                        <tr>
                            <td><i>data-col-span</i>, <i>data-row-span</i></td>
                            <td>Header cell; header cell and cell</td>
                            <td>The span count; presence</td>
                        </tr>
                        <tr>
                            <td><i>data-sorted</i>, <i>data-unsorted</i></td>
                            <td>Sort part</td>
                            <td>Presence</td>
                        </tr>
                        <tr>
                            <td><i>data-sort-order</i></td>
                            <td>Sort part</td>
                            <td><i>asc</i> or <i>desc</i>, absent while unsorted</td>
                        </tr>
                        <tr>
                            <td><i>data-sort-index</i></td>
                            <td>Sort order badge</td>
                            <td>Position in a multi sort</td>
                        </tr>
                        <tr>
                            <td><i>data-match</i></td>
                            <td>Sort indicator, row toggle indicator</td>
                            <td>The <i>match</i> input</td>
                        </tr>
                        <tr>
                            <td><i>data-expanded</i>, <i>data-expandable</i></td>
                            <td>Row toggle</td>
                            <td>Presence; presence while the row can expand</td>
                        </tr>
                        <tr>
                            <td><i>data-indeterminate</i>, <i>data-disabled</i></td>
                            <td>Selection part</td>
                            <td>Presence</td>
                        </tr>
                        <tr>
                            <td><i>data-page</i></td>
                            <td>Pagination part</td>
                            <td>The page, counted from 0</td>
                        </tr>
                        <tr>
                            <td><i>data-active</i>, <i>data-display</i></td>
                            <td>Filter part</td>
                            <td>Presence while the filter holds a value; <i>row</i> or <i>menu</i></td>
                        </tr>
                        <tr>
                            <td><i>data-flash</i>, <i>data-flash-again</i>, <i>data-flash-hold</i></td>
                            <td>Cell</td>
                            <td><i>up</i>, <i>down</i> or <i>none</i>; presence; presence</td>
                        </tr>
                        <tr>
                            <td><i>data-search-match</i>, <i>data-search-current</i></td>
                            <td>Cell</td>
                            <td>Presence</td>
                        </tr>
                        <tr>
                            <td><i>data-drag-source</i>, <i>data-drop-target</i>, <i>data-drop-position</i></td>
                            <td>Row</td>
                            <td>Presence; presence; <i>before</i> or <i>after</i></td>
                        </tr>
                        <tr>
                            <td><i>data-busy</i>, <i>data-format</i></td>
                            <td>Export part</td>
                            <td>Presence while a file is made; <i>csv</i>, <i>xlsx</i> or <i>html</i></td>
                        </tr>
                        <tr>
                            <td><i>data-pivot-kind</i>, <i>data-zone</i></td>
                            <td>Pivot header cell, pivot panel zone</td>
                            <td>The kind of generated column; the list the field is in</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>The grid also writes a few attributes for cell layout, such as <i>data-placed</i> and <i>data-skip</i>. They are internal and may change. Do not select on them.</p>
            <h3 id="data-attributes-runtime-classes">Runtime classes</h3>
            <p>The classes name parts and carry no state, so style states with the attributes above. A class is a hook for the part, for a <i>className</i> input or for a pass-through <i>class</i>.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Class</th>
                            <th>Part</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>p-data-grid</i></td>
                            <td>Root element</td>
                        </tr>
                        <tr>
                            <td><i>p-data-grid-header</i>, <i>p-data-grid-footer</i></td>
                            <td>Regions above and below the table</td>
                        </tr>
                        <tr>
                            <td><i>p-data-grid-table-container</i>, <i>p-data-grid-table</i>, <i>p-data-grid-thead</i>, <i>p-data-grid-thead-row</i>, <i>p-data-grid-thead-cell</i>, <i>p-data-grid-thead-title</i></td>
                            <td>Scroll element, table and header</td>
                        </tr>
                        <tr>
                            <td><i>p-data-grid-tbody</i>, <i>p-data-grid-frozen-tbody</i>, <i>p-data-grid-render-zone</i>, <i>p-data-grid-row</i>, <i>p-data-grid-cell</i></td>
                            <td>Body, rows and cells</td>
                        </tr>
                        <tr>
                            <td><i>p-data-grid-tfoot</i>, <i>p-data-grid-tfoot-row</i>, <i>p-data-grid-tfoot-cell</i>, <i>p-data-grid-footer-row</i></td>
                            <td>Table footer and footer row</td>
                        </tr>
                        <tr>
                            <td><i>p-data-grid-group-row</i>, <i>p-data-grid-group-cell</i>, <i>p-data-grid-group-label</i>, <i>p-data-grid-group-value</i>, <i>p-data-grid-group-count</i>, <i>p-data-grid-group-footer</i></td>
                            <td>Group header and footer rows</td>
                        </tr>
                        <tr>
                            <td>
                                <i>p-data-grid-detail-row</i>, <i>p-data-grid-detail-cell</i>, <i>p-data-grid-loading-row</i>, <i>p-data-grid-empty-tbody</i>, <i>p-data-grid-empty-cell</i>, <i>p-data-grid-loading</i>, <i>p-data-grid-error</i>,
                                <i>p-data-grid-error-retry</i>
                            </td>
                            <td>Detail, loading and empty states</td>
                        </tr>
                        <tr>
                            <td><i>p-data-grid-sort</i>, <i>p-data-grid-sort-button</i>, <i>p-data-grid-sort-indicator</i>, <i>p-data-grid-sort-priority</i></td>
                            <td>Sort button and its visuals</td>
                        </tr>
                        <tr>
                            <td><i>p-data-grid-filter</i>, <i>p-data-grid-set-filter</i>, <i>p-data-grid-set-filter-search</i>, <i>p-data-grid-set-filter-list</i>, <i>p-data-grid-set-filter-option</i></td>
                            <td>Filters</td>
                        </tr>
                        <tr>
                            <td><i>p-data-grid-cell-editor</i>, <i>p-data-grid-cell-editor-input</i>, <i>p-data-grid-cell-editor-error</i>, <i>p-data-grid-row-editor</i>, <i>p-data-grid-row-editor-button</i></td>
                            <td>Editing</td>
                        </tr>
                        <tr>
                            <td><i>p-data-grid-column-resizer</i>, <i>p-data-grid-column-group-cell</i>, <i>p-data-grid-column-group-label</i>, <i>p-data-grid-column-menu</i>, <i>p-data-grid-column-toggle</i></td>
                            <td>Column parts</td>
                        </tr>
                        <tr>
                            <td><i>p-data-grid-column-drop-indicator</i>, <i>p-data-grid-column-drag-ghost</i>, <i>p-data-grid-row-reorder-ghost</i>, <i>p-data-grid-row-reorder-indicator</i></td>
                            <td>Drag visuals</td>
                        </tr>
                        <tr>
                            <td>
                                <i>p-data-grid-selection</i>, <i>p-data-grid-selection-input</i>, <i>p-data-grid-row-toggle</i>, <i>p-data-grid-row-toggle-button</i>, <i>p-data-grid-row-toggle-indicator</i>, <i>p-data-grid-row-reorder</i>,
                                <i>p-data-grid-row-number</i>
                            </td>
                            <td>Row controls</td>
                        </tr>
                        <tr>
                            <td><i>p-data-grid-range</i>, <i>p-data-grid-range-layer</i>, <i>p-data-grid-fill-handle</i>, <i>p-data-grid-fill-preview</i>, <i>p-data-grid-paste-field</i></td>
                            <td>Range selection overlays</td>
                        </tr>
                        <tr>
                            <td><i>p-data-grid-pagination</i>, <i>p-data-grid-status-bar</i>, <i>p-data-grid-toolbar</i>, <i>p-data-grid-export</i>, <i>p-data-grid-export-button</i>, <i>p-data-grid-live-region</i></td>
                            <td>Panels and the live region</td>
                        </tr>
                        <tr>
                            <td><i>p-data-grid-group-panel</i>, <i>p-data-grid-tool-panel</i>, <i>p-data-grid-pivot-header</i>, <i>p-data-grid-pivot-panel</i>, <i>p-data-grid-pivot-zone</i>, <i>p-data-grid-pivot-field</i></td>
                            <td>Group, tool and pivot parts</td>
                        </tr>
                        <tr>
                            <td><i>p-data-grid-sticky-scrollbar</i>, <i>p-data-grid-sticky-scrollbar-track</i></td>
                            <td>The sticky horizontal scrollbar</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="data-attributes-styling-and-testing">Styling and testing</h3>
            <p>Style a state with the attribute, and a part with its class or its <i>data-part</i>:</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                In a test, find a row by <i>data-key</i> and a column by <i>data-field</i>. A header cell for the price column is <i>[data-part="thead-cell"][data-field="price"]</i>, and the row with key 42 is <i>[data-part="row"][data-key="42"]</i>.
            </p>
            <p>Only the rows on screen exist in the DOM. Scroll a row into view, or assert through an output such as <i>selectionEvent</i>. Prefer attributes over classes, and skip the internal attributes named above.</p>
            <h3 id="data-attributes-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/customization'" fragment="pass-through" class="doc-link">Pass-through</a></li>
                <li><a [routerLink]="'/datagrid/reference'" fragment="accessibility" class="doc-link">Accessibility</a></li>
                <li><a [routerLink]="'/datagrid/reference'" fragment="theming" class="doc-link">Theming</a></li>
                <li><a [routerLink]="'/datagrid/customization'" fragment="styles" class="doc-link">Custom styles</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgReferenceDataAttributesDoc {
    readonly code1: Code = {
        scss: `.p-data-grid-row[data-selected] {
    font-weight: 600;
}

[data-scope='datagrid'][data-part='sort'][data-sort-order='desc'] {
    font-weight: 600;
}`
    };
}
