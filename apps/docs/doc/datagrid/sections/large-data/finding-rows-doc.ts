import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'dg-large-data-finding-rows-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Selecting a cell, starting an edit, applying a transaction and keeping a selection all go from a key to a row. The grid keeps a lookup so none of them scans ten million rows. Application code reaches it through
                <i>getViewIndex(key)</i> and <i>getRowData(key)</i> on the root; see <a [routerLink]="'/datagrid/data-binding'" fragment="reading-rows" class="doc-link">Reading rows</a>.
            </p>
            <h3 id="finding-rows-what-the-grid-builds">What the grid builds</h3>
            <p>For an array of objects the grid builds a hash of the keys. For a big columnar source the worker looks at the key column once:</p>
            <ul>
                <li>Keys that increase from the first row to the last need nothing more; a lookup is a binary search over the column.</li>
                <li>Other keys are kept as a sorted list of rows, 4 bytes a row.</li>
                <li>Text keys keep the first row of every text.</li>
            </ul>
            <h3 id="finding-rows-what-it-means-for-the-data">What it means for the data</h3>
            <p>
                Keys that already increase in row order, such as an auto-increment id, need no extra memory. Keys in random order cost 4 bytes a row once the lookup exists, about 40 MB for ten million rows. That is why memory grows a little after the
                first sort or key lookup on a big source.
            </p>
            <p>Above <i>workerThreshold</i> rows the <a [routerLink]="'/datagrid/large-data'" fragment="worker" class="doc-link">worker plugin</a> builds the lookup off the main thread.</p>
        </app-docsectiontext>
    `
})
export class DgLargeDataFindingRowsDoc {}
