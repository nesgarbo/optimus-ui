import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'dg-reference-selection-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Start with <a [routerLink]="'/datagrid/selection'" fragment="overview" class="doc-link">Selection</a>.</p>
            <h3 id="selection-the-selection-value">The selection value</h3>
            <p>See <a [routerLink]="'/datagrid/selection'" fragment="value" class="doc-link">Selection Value</a>.</p>
            <ul>
                <li>
                    Up to 4,096 keys, <i>keys</i> is a plain <i>Set</i>. Above that, the grid can hand out a read only <i>Set</i> subclass that shares its keys with the selection before it, so toggling one row of a million row selection stays cheap.
                </li>
                <li>That subclass answers <i>has</i>, <i>size</i>, iteration, spread and <i>new Set(keys)</i> like any set, and <i>add</i>, <i>delete</i> and <i>clear</i> throw a <i>TypeError</i>.</li>
                <li><i>structuredClone(keys)</i> and <i>Set.prototype.has.call(keys, key)</i> see an empty set. Copy the keys first, for example before posting them to a worker or storing them in IndexedDB.</li>
                <li>
                    <i>selectionDelta(before, after)</i>, a separate import, returns <i>&#123; selected, unselected, all &#125;</i>. <i>all</i> is <i>'selected'</i> or <i>'cleared'</i> when the change selected or cleared every row at once, and
                    <i>false</i> otherwise.
                </li>
                <li>When <i>all</i> is set, <i>selected</i> and <i>unselected</i> hold only the rows the change left out.</li>
            </ul>
            <h3 id="selection-group-selection">Group selection</h3>
            <p>See <a [routerLink]="'/datagrid/selection'" fragment="with-features" class="doc-link">Selection with Other Features</a>.</p>
            <ul>
                <li>A group header does not put its own key in the selection, so <i>getSelectedRows()</i>, copy and export see ordinary rows.</li>
                <li>With a filter, only the rows it shows are selected. A group whose hidden rows are not selected reads partly checked when the filter clears.</li>
                <li>With paging, the whole group is selected, rows on other pages included. <i>selectionPageOnly</i> changes the header checkbox only.</li>
                <li>An outer group header selects every row below it, and an inner header reads only its own rows.</li>
                <li><i>rowSelectable</i> skips the rows it refuses, and the group reads checked once every other row is selected.</li>
                <li>On server data a closed group holds no rows on the client, so group selection does nothing there: <i>selectsGroups()</i> is false and <i>selectGroup</i> returns false.</li>
                <li>A group that covers the whole unfiltered grid is one flag, <i>all: true</i>. Any other group writes its keys in one pass.</li>
                <li>From code: <i>selectsGroups()</i>, <i>getGroupState(viewIndex)</i>, <i>selectGroup(viewIndex, selected)</i> and <i>toggleGroup(viewIndex)</i>, where <i>viewIndex</i> is the header's view row.</li>
            </ul>
            <h3 id="selection-rows-that-come-and-go">Rows that come and go</h3>
            <p>See <a [routerLink]="'/datagrid/selection'" fragment="with-features" class="doc-link">Selection with Other Features</a>.</p>
            <ul>
                <li>A row added after a select all is not selected: the new key joins the exclusions of <i>all: true</i>. Select new rows by key when they should count.</li>
                <li>A selected row that leaves the data leaves the selection, and <i>selectionChange</i> says so.</li>
                <li>A key selected before its row arrives, such as a saved selection passed before the rows load, waits for the row.</li>
                <li>On server data a key the grid cannot see is kept, and <i>rowSelectable</i> sees only the loaded rows.</li>
                <li>Setting <i>data</i> to an empty array while new rows load clears the selection. Keep the old rows until the new ones arrive, or save the keys.</li>
            </ul>
            <h3 id="selection-ranges">Ranges</h3>
            <p>See <a [routerLink]="'/datagrid/selection'" fragment="cells" class="doc-link">Cells and Ranges</a>.</p>
            <ul>
                <li>A sort or a live update that moves rows under a range keeps the range's place and size, and its keys follow the rows now there.</li>
                <li>When rows are added or removed, or a filter or a collapsed group changes the view, a range follows its rows by key instead.</li>
                <li>A range whose start or end row leaves the view is let go, and so is one whose place lies past the last row.</li>
                <li>A range keeps its start and end cells by row key and field, so moving a column can bring a new column inside it.</li>
                <li>Hiding the start or end column clips the range to the visible columns between them; a range whose columns are all hidden is let go.</li>
            </ul>
            <h3 id="selection-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/selection'" fragment="overview" class="doc-link">Selection</a></li>
                <li><a [routerLink]="'/datagrid/reference'" fragment="data" class="doc-link">Data details</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgReferenceSelectionDoc {}
