import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-reference-tree-shaking-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="tree-shaking-pick-an-import-strategy">Pick an import strategy</h3>
            <p>Use <i>DataGridParts</i> in a standalone component. It lists every part, and the Angular compiler keeps only the parts the template uses, so a grid without a pivot or a group row carries none of their code.</p>
            <p>The package declares <i>sideEffects: false</i>, so a bundler also drops the plugins and helpers that are not imported.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>When</th>
                            <th>Use</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>The application uses standalone components</td>
                            <td><i>DataGridParts</i></td>
                        </tr>
                        <tr>
                            <td>The application is built from NgModules</td>
                            <td><i>DataGridModule</i></td>
                        </tr>
                        <tr>
                            <td>A library needs an explicit boundary for each part</td>
                            <td>Per-part entry points</td>
                        </tr>
                        <tr>
                            <td>The markup and the styles are written by hand</td>
                            <td>The primitive entry, <i>&#64;primeui/angular-datagrid/primitive</i></td>
                        </tr>
                        <tr>
                            <td>A grid needs only some of the features</td>
                            <td>Only those plugins in the root's <i>plugins</i></td>
                        </tr>
                        <tr>
                            <td>The grid is not on the first screen</td>
                            <td>A lazy-loaded route</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="tree-shaking-datagridparts">DataGridParts</h3>
            <p><i>DataGridParts</i> is an <i>as const</i> array. The compiler reads it, so listing every part costs nothing for the parts a template does not use.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="tree-shaking-datagridmodule">DataGridModule</h3>
            <p>
                An application built from NgModules imports <i>DataGridModule</i>. A module is kept whole, so it brings every part into the bundle. In the production build measured on
                <a [routerLink]="'/datagrid/reference'" fragment="performance" class="doc-link">Performance</a>, a plain grid costs 11.3 KB more gzipped (11,613 bytes, esbuild) with <i>DataGridModule</i> than with <i>DataGridParts</i>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>In an NgModule application, new components can still be standalone and import them into the module. Those components import <i>DataGridParts</i>.</p>
            <h3 id="tree-shaking-per-part-entry-points">Per-part entry points</h3>
            <p>
                The package root is the normal import path. Each part also has its own entry point, <i>&#64;primeui/angular-datagrid/parts/&lt;name&gt;</i>, where <i>&lt;name&gt;</i> is the part's name without the prefix and with dashes: <i>root</i>,
                <i>table-container</i>, <i>thead-cell</i>, <i>row-toggle-indicator</i>, <i>selection</i>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Entry points make dependencies explicit and do not change behavior. Each part module, such as <i>DataGridRootModule</i>, is exported from the same entry. Import only published entry points, not source files.</p>
            <p>The other entries are:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Entry</th>
                            <th>Holds</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>&#64;primeui/angular-datagrid/context</i></td>
                            <td>The injection tokens, the context interfaces, <i>provideDataGridPlugins</i> and <i>dataGridWorker</i>.</td>
                        </tr>
                        <tr>
                            <td><i>&#64;primeui/angular-datagrid/primitive</i></td>
                            <td>Every tag as an attribute directive and <i>DataGridPrimitive</i>; see <a [routerLink]="'/datagrid/customization'" fragment="headless" class="doc-link">Headless parts</a>.</td>
                        </tr>
                        <tr>
                            <td><i>&#64;primeui/angular-datagrid/module</i></td>
                            <td><i>DataGridModule</i> and <i>DataGridParts</i>.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>Use <i>context</i> when a library needs the parts' contracts without the parts.</p>
            <h3 id="tree-shaking-choose-the-plugins">Choose the plugins</h3>
            <p>A feature is a plugin, and a plugin that is not listed is not in the bundle. The root takes the list in its <i>plugins</i> input.</p>
        </app-docsectiontext>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Sorting, filtering and selection are in every grid. Editing comes with <i>editingPlugin()</i>. Every other plugin, such as <i>paginationPlugin()</i>, <i>groupPlugin()</i>, <i>treePlugin()</i>, <i>pivotPlugin()</i>,
                <i>serverPlugin()</i>, <i>exportPlugin()</i> and <i>historyPlugin()</i>, costs nothing until it is in the list.
            </p>
            <p>
                Parts bring the gestures they need. <i>p-data-grid-row-reorder</i> brings the row drag, and the group panel brings the header drag. A grid without those parts carries none of that code. <i>fillHandlePlugin()</i>,
                <i>searchPlugin()</i>, <i>columnReorderPlugin()</i>, <i>rowDropPlugin()</i>, <i>revealTruncatedPlugin()</i> and <i>tooltipPlugin()</i> bring their gesture layers the same way.
            </p>
            <p>
                An input or a method used without its plugin does nothing, and the grid logs one <i>console.error</i> that names the plugin to add. See <a [routerLink]="'/datagrid/reference'" fragment="plugins" class="doc-link">Plugins</a> for the
                full list.
            </p>
            <h3 id="tree-shaking-the-worker">The worker</h3>
            <p>
                <i>dataGridWorker()</i> moves sorting, filtering and grouping of very large data to a worker. It is a plugin, so a grid that does not list it carries none of its code. The grid builds the worker from a script embedded in the package,
                and that script loads as a chunk of its own on first use, so it does not grow the main bundle either.
            </p>
        </app-docsectiontext>
        <app-code [code]="code5" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Under a strict content security policy, host <i>datagrid-worker.mjs</i> from <i>&#64;primeui/datagrid-core</i> in the application and pass <i>workerUrl</i>. See Large data.</p>
            <h3 id="tree-shaking-lazy-load-the-grid">Lazy-load the grid</h3>
            <p>If the grid is not on the first screen, lazy-load its route. The grid and its plugins then stay out of the initial chunk.</p>
        </app-docsectiontext>
        <app-code [code]="code6" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="tree-shaking-ui-parts">UI parts</h3>
            <p>
                The PrimeOne and Tailwind <a [routerLink]="'/datagrid/customization'" fragment="ui-parts" class="doc-link">UI parts</a> are copied into the application and add to the bundle on top of the grid runtime. PrimeOne parts use PrimeNG
                controls, which come with their own cost. Import <i>DataGridUIModule</i> for the whole set, or import single UI components when the grid shows only a few.
            </p>
            <h3 id="tree-shaking-measure-the-result">Measure the result</h3>
            <p>
                Each number comes from compiling the fixtures with the Angular compiler in AOT mode, bundles them with esbuild without code splitting, with <i>process.env.NODE_ENV</i> set to <i>production</i>, and <i>&#64;angular/*</i> and the lazily
                imported <i>&#64;primeui/license-manager</i> left external, minifies the result with terser in two passes and compresses it with gzip at level 9. They were measured in November 2026.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Module</th>
                            <th>Gzipped</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>The plain grid above, <i>DataGridParts</i></td>
                            <td>161.1 KB (164,986 bytes)</td>
                        </tr>
                        <tr>
                            <td>The same grid with <i>DataGridModule</i></td>
                            <td>172.5 KB (176,599 bytes)</td>
                        </tr>
                        <tr>
                            <td>Every export of the package</td>
                            <td>382.6 KB (391,793 bytes)</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Plugin added to the plain grid</th>
                            <th>Gzipped</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>editingPlugin()</i></td>
                            <td>+18.9 KB (19,376 bytes)</td>
                        </tr>
                        <tr>
                            <td><i>historyPlugin()</i></td>
                            <td>+5.5 KB (5,624 bytes)</td>
                        </tr>
                        <tr>
                            <td><i>paginationPlugin()</i></td>
                            <td>+2.5 KB (2,610 bytes)</td>
                        </tr>
                        <tr>
                            <td><i>searchPlugin()</i></td>
                            <td>+6.8 KB (6,923 bytes)</td>
                        </tr>
                        <tr>
                            <td><i>groupPlugin()</i></td>
                            <td>+18.1 KB (18,561 bytes)</td>
                        </tr>
                        <tr>
                            <td><i>treePlugin()</i></td>
                            <td>+15.4 KB (15,805 bytes)</td>
                        </tr>
                        <tr>
                            <td><i>pivotPlugin()</i></td>
                            <td>+26.5 KB (27,101 bytes)</td>
                        </tr>
                        <tr>
                            <td><i>exportPlugin()</i></td>
                            <td>+13.5 KB (13,785 bytes)</td>
                        </tr>
                        <tr>
                            <td><i>dataGridWorker()</i></td>
                            <td>+31.5 KB (32,276 bytes)</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The <i>dataGridWorker()</i> row counts the plugin and its worker script. The worker script, 14,737 bytes gzipped, loads as a chunk of its own on first use when the build splits code. The rows use esbuild with terser, without code
                splitting.
            </p>
            <p>
                The plain grid is kept under 161.3 KB and carries no code of a feature it does not list. The core alone is measured differently: the published core dist is bundled with esbuild, minified with esbuild alone, and leaves
                <i>&#64;primeui/core</i> external.
            </p>
            <p>
                Its numbers are not comparable with the rows above. <i>&#64;primeui/core</i>, which <i>createDataGrid</i> imports at run time, is not in that number: a host outside React, Vue and Angular pays its own size on top, about 2 KB gzipped.
                It gives 44.2 KB (45,234 bytes) for <i>createDataGrid</i>, which always brings <i>essentials()</i>; the factory without them is internal and not offered.
            </p>
            <p>
                The size depends on the parts and plugins in use, the bundler and its configuration, and the copied UI. Compare the production analyzer output of the application before and after changing imports. A shorter import list is not proof of
                a smaller bundle.
            </p>
            <h3 id="tree-shaking-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid'" fragment="setup" class="doc-link">Setup</a></li>
                <li>API</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgReferenceTreeShakingDoc {
    readonly code1: Code = {
        typescript: `import { Component } from '@angular/core';
import { DataGridParts } from '@primeui/angular-datagrid';

@Component({
    imports: [DataGridParts],
    template: \`<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Orders">...</p-data-grid-root>\`
})
export class Orders {
    readonly rows: Array<{ id: number }> = [];
}`
    };
    readonly code2: Code = {
        typescript: `import { NgModule } from '@angular/core';
import { DataGridModule } from '@primeui/angular-datagrid';

@NgModule({
    imports: [DataGridModule]
})
export class OrdersModule {}`
    };
    readonly code3: Code = {
        typescript: `import { Component } from '@angular/core';
import { DataGridRoot } from '@primeui/angular-datagrid/parts/root';
import { DataGridTable } from '@primeui/angular-datagrid/parts/table';
import { DataGridTableContainer } from '@primeui/angular-datagrid/parts/table-container';

@Component({
    imports: [DataGridRoot, DataGridTableContainer, DataGridTable],
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Orders">
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table> </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`
})
export class Orders {
    readonly rows: Array<{ id: number }> = [];
}`
    };
    readonly code4: Code = {
        typescript: `import { Component } from '@angular/core';
import { DataGridParts, paginationPlugin } from '@primeui/angular-datagrid';

@Component({
    imports: [DataGridParts],
    template: \`<p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" [paginator]="true" ariaLabel="Orders">...</p-data-grid-root>\`
})
export class Orders {
    readonly plugins = [paginationPlugin()];
    readonly rows: Array<{ id: number }> = [];
}`
    };
    readonly code5: Code = {
        typescript: `import { Component } from '@angular/core';
import { DataGridParts, dataGridWorker } from '@primeui/angular-datagrid';

@Component({
    imports: [DataGridParts],
    template: \`<p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Telemetry">...</p-data-grid-root>\`
})
export class Telemetry {
    readonly plugins = [dataGridWorker()];
    readonly rows: Array<{ id: number }> = [];
}`
    };
    readonly code6: Code = {
        typescript: `export const routes = [
    {
        path: 'orders',
        loadComponent: () => import('./orders/orders').then((module) => module.Orders)
    }
];`
    };
}
