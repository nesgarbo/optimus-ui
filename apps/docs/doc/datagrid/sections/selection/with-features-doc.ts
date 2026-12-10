import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-selection-with-features-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The selection holds row keys, not row positions. Rows can move, hide or leave the page, and the selection still refers to the same rows.</p>
            <h3 id="with-features-sorting">Sorting</h3>
            <p>
                Selected rows stay selected when a sort moves them. A range of cells keeps its place and size and covers whatever rows are there now. See <a [routerLink]="'/datagrid/selection'" fragment="cells" class="doc-link">Cells and ranges</a>.
            </p>
            <h3 id="with-features-filtering">Filtering</h3>
            <p>
                A row that a filter hides stays selected while its key is in the selection. Select all under a filter takes only the rows the filter lets through, on every page. See
                <a [routerLink]="'/datagrid/selection'" fragment="checkbox" class="doc-link">Checkbox selection</a>.
            </p>
            <h3 id="with-features-pagination">Pagination</h3>
            <p>
                Selection is kept across pages, and select all takes the rows of every page. With <i>selectionPageOnly</i> the header checkbox takes only the page shown; see
                <a [routerLink]="'/datagrid/selection'" fragment="checkbox" class="doc-link">Only the page shown</a>.
            </p>
            <h3 id="with-features-trees">Trees</h3>
            <p>
                A checkbox selects a node with all its descendants, and a node with some descendants selected is partly selected. A row click selects only that row; see
                <a [routerLink]="'/datagrid/tree'" fragment="selection" class="doc-link">Tree pagination and selection</a>.
            </p>
            <h3 id="with-features-groups">Groups</h3>
            <p>A group header can select the data rows below it. Turn it on with the <i>groupSelectsChildren</i> option of <i>selectionPlugin</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The root groups the rows with <i>[groupRowsBy]="['region']"</i>, and the body draws the group row:</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The control reads checked when every selectable row in the group is selected, and partly checked when some are. Pressing it, or Space on a focused header row, selects or clears the group.</p>
            <h3 id="with-features-rows-that-arrive">Rows that arrive</h3>
            <p>A row that arrives through a transaction after a select all is not selected. Select the new rows by key when they should count.</p>
            <h3 id="with-features-rows-that-leave-the-data">Rows that leave the data</h3>
            <p>A selected row that leaves the data leaves the selection, and <i>selectionChange</i> says so. A row that is in both the old and the new <i>data</i> array stays selected.</p>
            <p>An empty <i>data</i> array while new rows load clears the selection, so keep the old rows until the new ones arrive, or save the keys and select them again.</p>
            <h3 id="with-features-server-data">Server data</h3>
            <p>Select all sets <i>all: true</i> without loading the rest of the rows, and each request carries the selection. See Server rows.</p>
            <h3 id="with-features-copy-export-and-the-status-bar">Copy, export and the status bar</h3>
            <p>
                Ctrl or Cmd with C copies the selection (<a [routerLink]="'/datagrid/clipboard'" fragment="copy" class="doc-link">Copy</a>). An export with <i>scope: 'selection'</i>, or <i>selectionOnly: true</i>, writes only the selected rows (<a
                    [routerLink]="'/datagrid/export'"
                    fragment="options"
                    class="doc-link"
                    >Scope and Columns</a
                >). The <a [routerLink]="'/datagrid/more'" fragment="status-bar" class="doc-link">status bar</a> counts selected rows and cells and sums the numbers in them.
            </p>
            <h3 id="with-features-state-persistence">State persistence</h3>
            <p><i>selection</i> is not saved by default. Add it to <i>stateSections</i> next to <i>stateKey</i> and <i>statePlugin()</i>; see <a [routerLink]="'/datagrid/more'" fragment="state-persistence" class="doc-link">State persistence</a>.</p>
            <h3 id="with-features-details">Details</h3>
            <ul>
                <li>Group select with paging: the whole group is selected, including its rows on other pages. <i>selectionPageOnly</i> leaves the group controls alone.</li>
                <li>Nested groups: an outer header selects every row below it, and an inner header reads only its own rows.</li>
                <li>With server data a closed group holds no rows on the client, so the option does nothing there: <i>selectsGroups()</i> is false and <i>selectGroup</i> returns false.</li>
                <li>A key selected before its row arrived, such as a saved selection passed before the rows load, waits for the row. On server data a key the grid cannot see is kept.</li>
            </ul>
            <h3 id="with-features-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/selection'" fragment="checkbox" class="doc-link">Checkbox selection</a></li>
                <li><a [routerLink]="'/datagrid/selection'" fragment="locked" class="doc-link">Rows that cannot be selected</a></li>
                <li><a [routerLink]="'/datagrid/selection'" fragment="value" class="doc-link">The selection value</a></li>
                <li><a [routerLink]="'/datagrid/keyboard'" fragment="keys" class="doc-link">Keyboard</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgSelectionWithFeaturesDoc {
    readonly code1: Code = { typescript: `provideDataGridPlugins(() => [selectionPlugin({ groupSelectsChildren: true }), groupPlugin()]);` };
    readonly code2: Code = {
        html: `<p-data-grid-tbody>
    <p-data-grid-row *pDataGridRowDef="let row of rows">...</p-data-grid-row>
    <ng-template pDataGridGroupRowDef>
        <p-data-grid-group-row>
            <p-data-grid-selection #s="pDataGridSelection">
                <input type="checkbox" [checked]="s.isSelected()" [indeterminate]="s.isSomeSelected()" [attr.aria-label]="s.label()" (click)="s.toggle($event)" />
            </p-data-grid-selection>
        </p-data-grid-group-row>
    </ng-template>
</p-data-grid-tbody>`
    };
}
