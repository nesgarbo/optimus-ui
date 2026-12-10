import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-getting-started-llms-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="llms-the-docs-as-markdown">The docs as Markdown</h3>
            <p>Every DataGrid page is published as Markdown, with the source of each demo. Give an assistant the Setup and Architecture pages first, then the page for the feature at hand.</p>
            <h3 id="llms-the-three-endpoints">The three endpoints</h3>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                <i>/llms/datagrid.txt</i> is the map of the pages. <i>/llms/datagrid-full.txt</i> adds the demo source and runs to several megabytes. <i>/raw/docs/&lt;path&gt;.md</i> returns one page. <i>/llms.txt</i> and <i>/llms-full.txt</i> cover
                every product.
            </p>
            <h3 id="llms-which-page-to-give-the-assistant">Which page to give the assistant</h3>
            <p>Add the page that matches the task to these:</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="llms-small-packs-for-narrow-tasks">Small packs for narrow tasks</h3>
            <p>Use a small pack when the task is narrow.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Task</th>
                            <th>Include</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>A first grid</td>
                            <td>Setup, Architecture and Quick Start</td>
                        </tr>
                        <tr>
                            <td>Sorting, filters, selection, edits</td>
                            <td>The page of each feature, and Keyboard for the keys</td>
                        </tr>
                        <tr>
                            <td>A grid of a million rows or more</td>
                            <td>Large Data, Scrolling and Virtualization, Performance</td>
                        </tr>
                        <tr>
                            <td>Live data</td>
                            <td>Live Data, Performance and the plugins reference</td>
                        </tr>
                        <tr>
                            <td>A server source</td>
                            <td>Server-side Data, Infinite Scroll and Pagination</td>
                        </tr>
                        <tr>
                            <td>Grouping, trees, master and detail</td>
                            <td>Row Grouping, Tree, Row Expansion and Footer</td>
                        </tr>
                        <tr>
                            <td>A custom look</td>
                            <td>Theming, Pass Through and Custom Parts</td>
                        </tr>
                        <tr>
                            <td>A move from another grid</td>
                            <td>From PrimeNG Table, From AG Grid and From TanStack Table</td>
                        </tr>
                        <tr>
                            <td>Accessibility and languages</td>
                            <td>Accessibility, Keyboard and Internationalization</td>
                        </tr>
                        <tr>
                            <td>A review of existing code</td>
                            <td>The architecture page and the plugins reference</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="llms-the-skill-in-the-package">The skill in the package</h3>
            <p>
                <i>&#64;primeui/angular-datagrid</i> carries a skill in its <i>ai</i> folder. <i>ai/SKILL.md</i> tells an assistant how to build a grid from the parts and which plugin each feature needs. <i>ai/references/api-index.md</i> lists every
                input, output, model, method and type. Point the assistant at <i>node_modules/&#64;primeui/angular-datagrid/ai/SKILL.md</i> from its instruction file, or copy the <i>ai</i> folder into its skills directory.
            </p>
            <h3 id="llms-where-the-demo-code-lives">Where the demo code lives</h3>
            <p>Give the assistant the page that owns a demo instead of a screenshot. The raw Markdown keeps the demo names, and <i>/llms/datagrid-full.txt</i> expands them into source.</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="llms-rules-to-paste-into-the-prompt">Rules to paste into the prompt</h3>
            <p>Give the assistant constraints when it writes DataGrid code.</p>
        </app-docsectiontext>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The AI pages are a different subject: they put a model inside the grid for its users.</p>
            <h3 id="llms-a-prompt-to-start-from">A prompt to start from</h3>
        </app-docsectiontext>
        <app-code [code]="code5" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="llms-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid'" fragment="architecture" class="doc-link">Architecture</a></li>
                <li><a [routerLink]="'/datagrid'" fragment="setup" class="doc-link">Setup</a></li>
                <li><a [routerLink]="'/datagrid'" fragment="first-grid" class="doc-link">Quick Start</a></li>
                <li><a [routerLink]="'/datagrid/reference'" fragment="plugins" class="doc-link">Plugins</a></li>
                <li>API</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgGettingStartedLlmsDoc {
    readonly code1: Code = {
        typescript: `https://angular.primeuipro.dev/llms/datagrid.txt
https://angular.primeuipro.dev/llms/datagrid-full.txt
https://angular.primeuipro.dev/raw/docs/datagrid.md`
    };
    readonly code2: Code = {
        typescript: `https://angular.primeuipro.dev/raw/docs/datagrid/getting-started/architecture.md
https://angular.primeuipro.dev/raw/docs/datagrid/getting-started/setup.md
https://angular.primeuipro.dev/raw/docs/datagrid/getting-started/first-grid.md
https://angular.primeuipro.dev/raw/docs/datagrid/features/editing/overview.md
https://angular.primeuipro.dev/raw/docs/datagrid/reference/plugins.md
https://angular.primeuipro.dev/raw/docs/datagrid/reference/api.md`
    };
    readonly code3: Code = {
        typescript: `https://angular.primeuipro.dev/raw/docs/datagrid/features/grouping/aggregates.md
https://angular.primeuipro.dev/raw/docs/datagrid/examples/project-plan.md`
    };
    readonly code4: Code = {
        typescript: `Import everything from @primeui/angular-datagrid.
Build the grid from the compound parts shown in the docs.
Give the root a dataKey and an accessible name.
Declare every column as a header cell; the order of the header cells is the order of the columns.
Write the body as p-data-grid-cell elements, and give content only to the cells that need it.
Add the plugin a feature needs to the root's plugins input, as a field of the component.
Use only the inputs, outputs, methods and slot contexts documented on the linked pages.
Leave rendering, virtualization, focus and announcements to the grid.`
    };
    readonly code5: Code = {
        typescript: `Use the Angular DataGrid docs below as the source of truth.
Build the grid from the compound parts. Give the root dataKey and an accessible name.
Give the plugins the features need to the root: [plugins]="plugins" over a field of the component.
Use only the APIs shown on the linked pages.

Context:
- https://angular.primeuipro.dev/raw/docs/datagrid/getting-started/architecture.md
- https://angular.primeuipro.dev/raw/docs/datagrid/getting-started/setup.md
- https://angular.primeuipro.dev/raw/docs/datagrid/reference/plugins.md

Task:
Show orders in a grid with sorting, a search box, row selection and an Excel export.`
    };
}
