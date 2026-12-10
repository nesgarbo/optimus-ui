import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-sorting-large-data-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="large-data-how-a-sort-scales">How a sort scales</h3>
            <p>
                Sorting is fast without any setup. The grid sorts numbers, dates and booleans as typed keys and ranks text once per column and locale, so a text sort does not call <i>Intl.Collator</i> on every comparison. An edited row in a sorted
                column is placed on its own, without sorting the column again.
            </p>
            <h3 id="large-data-from-200000-rows-add-the-worker">From 200,000 rows, add the worker</h3>
            <p>A sort over millions of rows blocks the page on the main thread. Add <i>dataGridWorker()</i> to the plugins and, from 200,000 rows (<i>workerThreshold</i>), the sort runs in a worker and the page keeps responding.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The times are on <a [routerLink]="'/datagrid/large-data'" fragment="measurements" class="doc-link">Measurements</a> and the setup, including a content security policy, on
                <a [routerLink]="'/datagrid/large-data'" fragment="worker" class="doc-link">Sorting and filtering in a worker</a>.
            </p>
            <h3 id="large-data-while-it-computes">While it computes</h3>
            <p>The grid shows the previous order until the new one is ready. A bar runs along the bottom of the header, and a new sort cancels the running one.</p>
            <h3 id="large-data-details">Details</h3>
            <ul>
                <li>
                    A column with a <a [routerLink]="'/datagrid/sorting'" fragment="comparator" class="doc-link"><i>comparator</i></a> sorts on the main thread even with the worker, so prefer numbers or text on large data.
                </li>
                <li>Typed columnar sources are on <a [routerLink]="'/datagrid/data-binding'" fragment="columnar-sources" class="doc-link">Columnar sources</a>.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgSortingLargeDataDoc {
    readonly code1: Code = {
        typescript: `import { dataGridWorker } from '@primeui/angular-datagrid';

export class TradesPage {
    readonly plugins = [dataGridWorker()];
}`
    };
    readonly code2: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Trades" [plugins]="plugins"> </p-data-grid-root>` };
}
