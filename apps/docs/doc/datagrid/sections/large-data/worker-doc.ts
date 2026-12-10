import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-large-data-worker-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Sorting millions of rows on the main thread freezes the page. <i>dataGridWorker()</i> moves that work to a web worker, so the grid keeps painting and answering input while a sort or a filter runs.</p>
            <h3 id="worker-usage">Usage</h3>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The <a [routerLink]="'/datagrid/data-binding'" fragment="columnar-sources" class="doc-link">ten million row demo</a> uses it: sort a column and the table keeps scrolling while a bar runs along the bottom of the header. The old order
                stays on screen until the new one is ready.
            </p>
            <h3 id="worker-what-moves-to-the-worker">What moves to the worker</h3>
            <p>
                Above <i>workerThreshold</i> rows (200,000 by default) the plugin takes over sorting, filtering, grouping with its sums, and the lookup of a row by key. Grouping needs its own plugin, so list both:
                <i>[groupPlugin(), dataGridWorker()]</i>.
            </p>
            <p>While a job runs the table has <i>aria-busy</i> and the root has <i>data-computing</i>.</p>
            <h3 id="worker-what-stays-on-the-main-thread">What stays on the main thread</h3>
            <p>
                Functions stay in the page, so a column with a <i>comparator</i>, a <i>valueGetter</i> over object rows, a custom filter match mode, a list of objects in an <i>in</i> filter or a <i>rowFilter</i> runs on the main thread, in short
                slices that keep the page painting.
            </p>
            <p>The same happens when the browser has no worker or a policy refuses it. The plugin says so once in the console, with the reason.</p>
            <h3 id="worker-options">Options</h3>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <ul>
                <li><i>workerThreshold</i> is the row count from which the work leaves the main thread.</li>
                <li><i>sliceMs</i> is how long a slice runs before it gives the thread back.</li>
                <li><i>retainMs</i> is how long the worker keeps the columns sent to it.</li>
                <li><i>worker: false</i> keeps all the work on the main thread.</li>
            </ul>
            <h3 id="worker-content-security-policy">Content security policy</h3>
            <p>
                By default the worker starts from a blob URL, which needs <i>worker-src blob:</i> in the policy. With a stricter policy, copy <i>dist/datagrid-worker.mjs</i> from the <i>&#64;primeui/datagrid-core</i> package, which
                <i>&#64;primeui/angular-datagrid</i> installs, to a path the application serves and pass its URL.
            </p>
        </app-docsectiontext>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                If the page requires Trusted Types for scripts, list the policy name <i>primeui-datagrid-worker</i> (<i>trusted-types primeui-datagrid-worker</i>) or define a <i>default</i> policy. A page that loads two copies of the grid also needs
                <i>'allow-duplicates'</i>.
            </p>
            <h4>Hosting the file with the Angular CLI</h4>
            <p>Add an <i>assets</i> entry in <i>angular.json</i>, under <i>architect.build.options</i>. It copies the file from the package to <i>assets/</i> in the build output.</p>
        </app-docsectiontext>
        <app-code [code]="code5" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Add <i>&#64;primeui/datagrid-core</i> as a direct dependency. The URL <i>/assets/datagrid-worker.mjs</i> assumes the application is served from the site root. The file is a module worker, so the server must send it with a JavaScript
                MIME type. This recipe follows the CLI's documented <i>assets</i> options and was not run in an Angular build.
            </p>
            <h3 id="worker-details">Details</h3>
            <ul>
                <li>A global filter moves to the worker when the row count times the searched columns reaches eight times <i>workerThreshold</i>.</li>
                <li>An array of objects works, but the grid first builds typed columns from it.</li>
            </ul>
            <h3 id="worker-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/large-data'" fragment="finding-rows" class="doc-link">Row lookup by key</a></li>
                <li><a [routerLink]="'/datagrid/large-data'" fragment="measurements" class="doc-link">Measurements</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgLargeDataWorkerDoc {
    readonly code1: Code = {
        typescript: `import { dataGridWorker } from '@primeui/angular-datagrid';

export class Products {
    readonly plugins = [dataGridWorker()];
}`
    };
    readonly code2: Code = { html: `<p-data-grid-root [data]="source" dataKey="id" [plugins]="plugins" ariaLabel="Products">...</p-data-grid-root>` };
    readonly code3: Code = {
        typescript: `dataGridWorker({
    workerThreshold: 100_000,
    sliceMs: 5,
    retainMs: 10_000,
    worker: true
});`
    };
    readonly code4: Code = { typescript: `dataGridWorker({ workerUrl: '/assets/datagrid-worker.mjs' });` };
    readonly code5: Code = {
        typescript: `{
    "glob": "datagrid-worker.mjs",
    "input": "node_modules/@primeui/datagrid-core/dist",
    "output": "assets"
}`
    };
}
