import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-live-data-transactions-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                A transaction tells the grid which rows were added, replaced and removed, and the grid updates its sort, filters and screen from that list alone. Use it when a message arrives for one row and the array should not be rebuilt. The
                <a [routerLink]="'/datagrid/live-data'" fragment="overview" class="doc-link">live data demo</a> applies transactions on a timer.
            </p>
            <h3 id="transactions-applying-one">Applying one</h3>
            <p>
                <i>applyTransaction</i> on the root takes the rows by key. For client data add <i>liveDataPlugin()</i>; server and infinite data take a transaction without it (<a
                    [routerLink]="'/datagrid/server-side'"
                    fragment="limits"
                    class="doc-link"
                    >Server-side limits</a
                >).
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Rows are found by <i>dataKey</i>. <i>remove</i> takes keys, or objects that have the key.</p>
            <h3 id="transactions-what-an-update-is">What an update is</h3>
            <p>An update is the whole new row object, and it takes the place of the row with the same key. A partial object would leave out the fields it does not name, so spread the old row: <i>&#123; ...quote17, last: 13.02 &#125;</i>.</p>
            <p>
                An update or removal for a key the grid does not have is skipped, and so is an addition for a key it already has. <i>result.skipped</i> counts them, and <i>result</i> also lists the keys added and removed and the cells that changed
                with their old values.
            </p>
            <h3 id="transactions-what-not-to-do">What not to do</h3>
            <p>
                Do not change a row object in place: the grid would not see it. If another library mutates rows, call <i>refresh()</i> on the root; see
                <a [routerLink]="'/datagrid/data-binding'" fragment="updating-data" class="doc-link">Updating data</a>.
            </p>
            <h3 id="transactions-what-the-grid-does-with-it">What the grid does with it</h3>
            <p>The sort and the filters follow a transaction instead of starting over: a row whose sorted value changed goes back where it belongs in one pass, and a filter tests only the rows that were added or replaced.</p>
            <p>
                Group and tree views rebuild all their groups and aggregates after a transaction. A feed that changes rows many times a second cannot keep a very large grouped grid inside a frame, so group fewer rows or send the changes a few times a
                second.
            </p>
            <h3 id="transactions-other-kinds-of-data">Other kinds of data</h3>
            <p>
                A columnar source refuses transactions. Replace a field's vector through the source's <i>update</i>, or turn a change list into updates with <i>applyColumnChanges</i>; see
                <a [routerLink]="'/datagrid/data-binding'" fragment="columnar-sources" class="doc-link">Columnar sources</a>.
            </p>
            <p>With <i>dataMode="server"</i> or <i>"infinite"</i> the server owns the rows; see <a [routerLink]="'/datagrid/server-side'" fragment="transactions" class="doc-link">Changes from the server</a>.</p>
            <h3 id="transactions-details">Details</h3>
            <ul>
                <li>One call removes first, then updates, then adds. A key in both <i>remove</i> and <i>add</i> is removed and added again at the end.</li>
                <li>An update of a key that the same call removes is skipped.</li>
                <li>Passing the same object that was already changed to <i>update</i> works; the grid compares it with its cached values.</li>
                <li>After the first addition or removal the grid keeps its own copy of the array.</li>
            </ul>
            <h3 id="transactions-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/live-data'" fragment="streams" class="doc-link">Streaming updates</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgLiveDataTransactionsDoc {
    readonly code1: Code = {
        typescript: `@Component({ selector: 'app-quotes' })
export class Quotes {
    readonly plugins = [liveDataPlugin()];
    private readonly grid = viewChild.required(DataGridRoot);

    apply(quote17: Quote, quote18: Quote): void {
        const result = this.grid().applyTransaction({
            add: [{ id: 5001, symbol: 'K4TB', last: 12.4 }],
            update: [
                { ...quote17, last: 13.02 },
                { ...quote18, last: 9.5 }
            ],
            remove: [3, { id: 4 }]
        });
    }
}`
    };
}
