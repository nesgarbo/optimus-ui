import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-getting-started-setup-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="setup-smallest-working-grid">Smallest working grid</h3>
            <ol>
                <li>Install the packages: <i>npm install &#64;primeui/angular-datagrid &#64;primeui/datagrid-style</i>.</li>
                <li>Call <i>registerLicense</i> in <i>main.ts</i> before <i>bootstrapApplication</i>; see License.</li>
                <li>Import the two stylesheets in <i>styles.css</i>; see Styles.</li>
                <li>Import <i>DataGridParts</i> in a standalone component and write the grid as in <a [routerLink]="'/datagrid'" fragment="first-grid" class="doc-link">Quick Start</a>.</li>
            </ol>
            <h3 id="setup-installation">Installation</h3>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                <i>&#64;primeui/angular-datagrid</i> brings the engine and the types through its dependencies. The stylesheets are imported by path from the app, so <i>&#64;primeui/datagrid-style</i> is installed as a direct dependency; a strict
                package manager such as pnpm does not resolve it otherwise.
            </p>
            <p>DataGrid supports Angular 20, 21 and 22 (<i>&gt;=20.0.0 &lt;23.0.0</i>) and has no PrimeNG dependency. The demos and the PrimeOne UI parts use PrimeNG controls; install <i>primeng</i> to use them. The Tailwind preset draws its own.</p>
            <h3 id="setup-angular-cli-budgets">Angular CLI budgets</h3>
            <p>A new Angular CLI project fails <i>ng build</i> at an initial bundle of 1 MB, and the Quick Start pages together come close. Raise the limits of the <i>initial</i> budget in <i>angular.json</i>:</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><a [routerLink]="'/datagrid/reference'" fragment="performance" class="doc-link">Performance</a> lists the size of the grid by feature.</p>
            <h3 id="setup-es-modules-and-node">ES modules and Node</h3>
            <p><i>&#64;primeui/angular-datagrid</i> and its packages publish ES modules only. A test runner that loads files as CommonJS, such as Jest in its default mode, needs its ESM mode or a transformer; see Jest's ECMAScript Modules guide.</p>
            <h3 id="setup-license">License</h3>
            <p>
                DataGrid needs a license key. See <a href="https://primeui.dev/licenses" target="_blank" rel="noopener" class="doc-link">Licenses</a> for which licenses cover it and
                <a href="https://primeui.store/primeui" target="_blank" rel="noopener" class="doc-link">PrimeStore</a> for plans. Without a valid key the grid keeps working and shows a banner above the table.
            </p>
            <h4>Commercial PrimeUI License</h4>
            <p>One Commercial PrimeUI key covers PrimeNG and DataGrid. If the app uses PrimeNG, pass the key to <i>providePrimeNG</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Without PrimeNG, call <i>registerLicense(&#123; primeui: 'PRIMEUI-COMMERCIAL-LICENSE-KEY' &#125;)</i> as shown next.</p>
            <h4>DataGrid License</h4>
            <p>
                Register a DataGrid key under the <i>datagrid</i> name in <i>main.ts</i>, before <i>bootstrapApplication</i>. DataGrid already depends on <i>&#64;primeui/license-manager</i>; add it to the app as a direct dependency so the entry file
                can import it.
            </p>
        </app-docsectiontext>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code5" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>With server rendering, keep the call in <i>main.ts</i>, the browser entry. A key registered only in <i>main.server.ts</i> never reaches the browser, and the grid shows "license is not configured".</p>
            <p>Each <i>registerLicense</i> call replaces the previous one. With PrimeNG and its own PrimeUI key, pass both keys in one call and leave <i>license</i> out of <i>providePrimeNG</i>:</p>
        </app-docsectiontext>
        <app-code [code]="code6" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="setup-import">Import</h3>
            <p>
                Import <i>DataGridParts</i> in the component that renders a grid, with <i>imports: [DataGridParts]</i>. The compiler keeps only the parts the template uses. A single part has its own entry point, such as
                <i>&#64;primeui/angular-datagrid/parts/root</i>. An NgModule app imports <i>DataGridModule</i> instead, which is kept whole and adds 11.3 KB gzipped more for a plain grid (11,613 bytes, esbuild); see
                <a [routerLink]="'/datagrid/reference'" fragment="performance" class="doc-link">Performance</a>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code7" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="setup-styles">Styles</h3>
            <p>Load the theme first and the structure second, for example in <i>styles.css</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code8" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                <i>themes/default.css</i> sets neutral <i>--p-data-grid-*</i> custom properties. With PrimeNG, import <i>themes/primeone.css</i> instead so the grid follows the library theme and dark mode. Override the properties to change colors and
                cell padding; set the row height with the root's <i>[rowHeight]</i> or <i>density</i> input.
            </p>
            <h4>Cascade layer</h4>
            <p>Under Tailwind, import the styles into a layer named before <i>utilities</i> so utility classes win over the grid.</p>
        </app-docsectiontext>
        <app-code [code]="code9" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Unlayered application CSS beats a layered grid. Put a reset that styles <i>button</i> or <i>input</i> in a layer named before <i>primeui.datagrid</i>.</p>
            <p><i>&#64;primeui/datagrid-style/style.layered.css</i> is a shorter option: it holds the same rules inside <i>&#64;layer primeui.datagrid</i>. Import it instead of <i>style.css</i>.</p>
            <h4>Dark mode</h4>
            <p>The theme picks dark values from the element's <i>color-scheme</i>. A PrimeOne theme sets it automatically; on any other page, set it next to the dark class:</p>
        </app-docsectiontext>
        <app-code [code]="code10" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>color-scheme</i> is inherited, so the rule can also sit on a wrapper to make one grid dark.</p>
            <h3 id="setup-ui-parts">UI Parts</h3>
            <p>The grid works with the package alone. The controls built on PrimeNG are source code the PrimeUI CLI copies into the project; see <a [routerLink]="'/datagrid'" fragment="data-grid-ui" class="doc-link">Ready-made Grid</a>.</p>
            <h3 id="setup-content-security-policy">Content security policy</h3>
            <p>
                The grid writes its layout through the CSSOM, which a style policy accepts. A policy that forbids style attributes (<i>style-src-attr 'none'</i>) still blocks a <i>style="height: 400px"</i> on <i>p-data-grid-table-container</i>, so
                set the height from a class or a <i>[style.height.px]</i> binding. On a server render, the <i>CSP_NONCE</i> token or the root's <i>nonce</i> input copies the parts' <i>style</i> into a nonce <i>&lt;style&gt;</i> element; see
                <a [routerLink]="'/datagrid'" fragment="server-side-rendering" class="doc-link">Server-side rendering</a>. The compute worker needs <i>worker-src blob:</i>, or a self-hosted file named with <i>workerUrl</i>; see Large data.
            </p>
            <h3 id="setup-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid'" fragment="first-grid" class="doc-link">Quick Start</a></li>
                <li><a [routerLink]="'/datagrid'" fragment="parts-and-directives" class="doc-link">Composition</a></li>
                <li><a [routerLink]="'/datagrid'" fragment="data-grid-ui" class="doc-link">Ready-made Grid</a></li>
                <li><a [routerLink]="'/datagrid'" fragment="architecture" class="doc-link">Architecture</a></li>
                <li>Examples</li>
                <li>API</li>
                <li><a [routerLink]="'/datagrid/reference'" fragment="theming" class="doc-link">Theming</a></li>
                <li>From PrimeNG Table</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgGettingStartedSetupDoc {
    readonly code1: Code = { command: `npm install @primeui/angular-datagrid @primeui/datagrid-style` };
    readonly code2: Code = {
        typescript: `{
    "type": "initial",
    "maximumWarning": "1.2MB",
    "maximumError": "2MB"
}`
    };
    readonly code3: Code = {
        typescript: `import { ApplicationConfig } from '@angular/core';
import { providePrimeNG } from 'primeng/config';

export const appConfig: ApplicationConfig = {
    providers: [
        providePrimeNG({
            license: 'PRIMEUI-COMMERCIAL-LICENSE-KEY'
        })
    ]
};`
    };
    readonly code4: Code = { command: `npm install @primeui/license-manager` };
    readonly code5: Code = {
        typescript: `import { bootstrapApplication } from '@angular/platform-browser';
import { registerLicense } from '@primeui/license-manager';
import { App } from './app/app';
import { appConfig } from './app/app.config';

registerLicense({ datagrid: 'PRIMEUI-PRO-DATAGRID-LICENSE-KEY' });

bootstrapApplication(App, appConfig);`
    };
    readonly code6: Code = {
        typescript: `registerLicense({
    primeui: 'PRIMEUI-LICENSE-KEY',
    datagrid: 'PRIMEUI-PRO-DATAGRID-LICENSE-KEY'
});`
    };
    readonly code7: Code = {
        typescript: `import { Component } from '@angular/core';
import { DataGridParts } from '@primeui/angular-datagrid';

@Component({
    selector: 'app-products',
    imports: [DataGridParts],
    template: \`...\`
})
export class Products {}`
    };
    readonly code8: Code = {
        typescript: `@import '@primeui/datagrid-style/themes/default.css';
@import '@primeui/datagrid-style/style.css';`
    };
    readonly code9: Code = {
        typescript: `@layer theme, base, primeui.datagrid, components, utilities;

@import 'tailwindcss';
@import '@primeui/datagrid-style/themes/default.css' layer(primeui.datagrid);
@import '@primeui/datagrid-style/style.css' layer(primeui.datagrid);`
    };
    readonly code10: Code = {
        scss: `:root {
    color-scheme: light;
}

:root.dark {
    color-scheme: dark;
}`
    };
}
