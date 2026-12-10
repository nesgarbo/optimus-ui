import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-server-side-caching-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="caching-the-inputs">The inputs</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Input</th>
                            <th>Default</th>
                            <th>What it sets</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>blockSize</i></td>
                            <td>100</td>
                            <td>How many rows one request asks for; with a paginator the default is the page size.</td>
                        </tr>
                        <tr>
                            <td><i>maxBlocks</i></td>
                            <td>50</td>
                            <td>How many blocks the grid keeps; the least recently used go first.</td>
                        </tr>
                        <tr>
                            <td><i>requestDelay</i></td>
                            <td>100</td>
                            <td>Milliseconds the view must stay still before a block is requested.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>A smaller block answers faster. A larger one makes fewer requests during a steady scroll.</p>
            <h3 id="caching-what-happens-when">What happens when</h3>
            <ul>
                <li><strong>Scrolling.</strong> The grid also asks for the next block in the scroll direction.</li>
                <li><strong>A fast scroll.</strong> A request waits for <i>requestDelay</i>, so blocks passed on the way are not asked for.</li>
                <li><strong>A block leaves the view.</strong> Its <i>signal</i> is aborted. Pass the signal to <i>fetch</i> so the browser cancels the request too.</li>
                <li><strong>A sort or a filter change.</strong> Everything in flight is cancelled, loaded rows are dropped and the rows in view are asked for again.</li>
                <li>
                    <strong>A block fails.</strong> the <i>(requestError)</i> output reports <i>&#123; error, block &#125;</i>. Call <i>retryRequests()</i> on the root to ask again, or show
                    <a [routerLink]="'/datagrid/server-side'" fragment="loading" class="doc-link">the error state</a>.
                </li>
            </ul>
            <p>
                A cached block is not refreshed by the grid. To update a loaded row after a save, use <i>applyTransaction(&#123; update: [row] &#125;)</i>; see
                <a [routerLink]="'/datagrid/server-side'" fragment="with-features" class="doc-link">Selection, editing and export</a>.
            </p>
            <h3 id="caching-details">Details</h3>
            <ul>
                <li>The grid keeps <i>blockSize * maxBlocks</i> rows at most, 5,000 with the defaults.</li>
                <li>The first request, and the one after a sort or filter change, do not wait for <i>requestDelay</i>.</li>
                <li>A source that ignores the signal wastes an answer and nothing more.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgServerSideCachingDoc {
    readonly code1: Code = {
        html: `<p-data-grid-root dataMode="server" [dataSource]="orders" dataKey="id" [plugins]="plugins" [blockSize]="50" [maxBlocks]="20" [requestDelay]="150" (requestError)="onError($event)" ariaLabel="Orders">...</p-data-grid-root>`
    };
}
