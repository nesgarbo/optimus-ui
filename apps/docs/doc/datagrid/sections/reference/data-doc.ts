import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'dg-reference-data-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Start with <a [routerLink]="'/datagrid/data-binding'" fragment="overview" class="doc-link">Data binding</a>.</p>
            <h3 id="data-keys">Keys</h3>
            <p>See <a [routerLink]="'/datagrid/data-binding'" fragment="overview" class="doc-link">Data Binding</a>.</p>
            <ul>
                <li>
                    When a new key function has the same code, the grid asks it for the keys of its first, middle and last row and keys the rows again if it does not find them. A key function that reads a captured <i>keyField</i> therefore follows a
                    change of it.
                </li>
                <li>A captured value that changes the keys of other rows only is not seen. Key such rows by a field name, or by a function with other code.</li>
                <li>Row views, the selection, the edits and the frozen rows are kept by the <i>dataKey</i> value.</li>
                <li><i>isKeyShared(key)</i> on the engine says whether another row holds the same key. An edit, a transaction or a selection by a shared key reaches one of the rows or none.</li>
                <li>A 64 bit id stays a bigint in events, in the selection and in the saved state.</li>
                <li>A <i>bigint</i> column compares exactly in sorting, filtering, grouping and the set filter, also beyond 2^53. The built-in aggregates add it as double precision numbers.</li>
            </ul>
            <h3 id="data-columnar-sources">Columnar sources</h3>
            <p>See <a [routerLink]="'/datagrid/data-binding'" fragment="columnar-sources" class="doc-link">Columnar Sources</a>.</p>
            <ul>
                <li>The grid creates no row objects. It adds a 4 byte index per row for the order on show.</li>
                <li>Twelve categories over ten million rows cost one byte a row in a text column.</li>
                <li>The <i>nulls</i> array is a <i>Uint32Array</i> with one bit a row, so it needs <i>Math.ceil(rowCount / 32)</i> entries.</li>
                <li>The code check in <i>createColumnarSource</i> is one pass over the rows. The length check cannot be skipped.</li>
                <li>Columns a feed updates in the same tick are followed together, once, before the next frame.</li>
                <li>A custom <i>ColumnarSource</i> gets the same by offering <i>subscribe(listener)</i>, called after <i>version</i> changed. Without it, the grid follows a new <i>version</i> the next time it reads the rows.</li>
                <li>Rows made in a worker can be handed to the grid without copying, as the demo does.</li>
                <li>See also <a [routerLink]="'/datagrid/large-data'" fragment="arrow" class="doc-link">Computed columns on Arrow data</a>.</li>
            </ul>
            <h3 id="data-reading-rows">Reading rows</h3>
            <p>See <a [routerLink]="'/datagrid/data-binding'" fragment="reading-rows" class="doc-link">Reading Rows</a>.</p>
            <ul>
                <li>The grid creates the object an <i>item</i> or an event provides on demand.</li>
                <li>A proxy is kept for a limited number of rows near the viewport. Reading the proxy of a row that has left that range gives nothing.</li>
                <li><i>(rowClick)</i>, <i>(rowDoubleClick)</i>, <i>(rowContextMenu)</i> and the edit outputs give a plain object for a columnar source, because an event outlives the render.</li>
                <li>A row number computed from the position uses <i>columnarRowIndex(item)</i>.</li>
            </ul>
            <h3 id="data-updating-data">Updating data</h3>
            <p>See <a [routerLink]="'/datagrid/data-binding'" fragment="updating-data" class="doc-link">Updating Data</a>.</p>
            <ul>
                <li>A new object with the same key has its cells compared, and only what the grid keeps for those cells is updated.</li>
                <li>A sort or a filter on another column keeps its result.</li>
                <li><i>refresh()</i> costs a pass over every row.</li>
            </ul>
            <h3 id="data-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/data-binding'" fragment="overview" class="doc-link">Data binding</a></li>
                <li><a [routerLink]="'/datagrid/data-binding'" fragment="columnar-sources" class="doc-link">Columnar sources</a></li>
                <li><a [routerLink]="'/datagrid/data-binding'" fragment="reading-rows" class="doc-link">Reading rows</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgReferenceDataDoc {}
