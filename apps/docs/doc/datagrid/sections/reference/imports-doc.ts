import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-reference-imports-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="imports-one-package">One package</h3>
            <p>Everything a grid needs comes from <i>&#64;primeui/angular-datagrid</i>: the parts, the template directives, the plugins, the helpers and the types.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Need</th>
                            <th>Import</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>The tags of the grid</td>
                            <td><i>DataGridParts</i>, in the <i>imports</i> of a standalone component</td>
                        </tr>
                        <tr>
                            <td>The tags in an NgModule</td>
                            <td><i>DataGridModule</i></td>
                        </tr>
                        <tr>
                            <td>A feature</td>
                            <td>Its plugin, such as <i>groupPlugin</i>, <i>editingPlugin</i> or <i>exportPlugin</i>; see <a [routerLink]="'/datagrid/reference'" fragment="plugins" class="doc-link">Plugins</a></td>
                        </tr>
                        <tr>
                            <td>A type for a binding or an event</td>
                            <td>The type by name, such as <i>DataGridSelection</i>, <i>DataGridCellEditEvent</i> or <i>DataGridSortMeta</i></td>
                        </tr>
                        <tr>
                            <td>Typed arrays as data</td>
                            <td><i>createColumnarSource</i> and <i>applyColumnChanges</i></td>
                        </tr>
                        <tr>
                            <td>Defaults for every grid of an app</td>
                            <td><i>provideDataGridDefaults</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                <i>DataGridParts</i> lists every part, and the compiler keeps only the parts a template uses. <a [routerLink]="'/datagrid/reference'" fragment="tree-shaking" class="doc-link">Tree Shaking</a> measures the difference between the import
                styles.
            </p>
            <h3 id="imports-other-entry-points">Other entry points</h3>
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
                            <td><i>&#64;primeui/angular-datagrid/primitive</i></td>
                            <td>Every tag as an attribute directive, and <i>DataGridPrimitive</i>, which holds all of them</td>
                        </tr>
                        <tr>
                            <td><i>&#64;primeui/angular-datagrid/io</i></td>
                            <td>Reading and writing files: <i>readXlsx</i>, <i>writeXlsx</i>, <i>writeXlsxWorkbook</i>, <i>parseCsv</i>, <i>csvLines</i>, <i>writeZip</i> and their types</td>
                        </tr>
                        <tr>
                            <td><i>&#64;primeui/angular-datagrid/parts/&lt;name&gt;</i></td>
                            <td>One part and its module, for example <i>parts/root</i> or <i>parts/thead-cell</i></td>
                        </tr>
                        <tr>
                            <td><i>&#64;primeui/angular-datagrid/context</i></td>
                            <td>The injection tokens and context interfaces, for a library that writes parts of its own</td>
                        </tr>
                        <tr>
                            <td><i>&#64;primeui/angular-datagrid/module</i></td>
                            <td><i>DataGridModule</i> and <i>DataGridParts</i> alone</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>Import only these entry points. A path into the package's files, or a name that starts with <i>ɵ</i>, is private and can change in any release.</p>
            <h3 id="imports-styles">Styles</h3>
            <p>
                The stylesheet is a separate package, <i>&#64;primeui/datagrid-style</i>, that the grid depends on; install it in the application as well, because a stylesheet imported by package name has to be a direct dependency. Load the theme
                tokens first and the structure second; use <i>themes/default.css</i> on a page without a PrimeOne theme:
            </p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><a [routerLink]="'/datagrid'" fragment="setup" class="doc-link">Setup</a> covers the cascade layer and dark mode, and <a [routerLink]="'/datagrid/reference'" fragment="theming" class="doc-link">Theming</a> lists the tokens.</p>
            <h3 id="imports-ui-parts">UI parts</h3>
            <p>
                The ready-made controls, such as <i>p-data-grid-paginator-ui</i>, <i>p-data-grid-column-menu-ui</i> and <i>p-data-grid-ui</i>, are not in the package. The PrimeUI CLI copies them into the application as source;
                <a [routerLink]="'/datagrid'" fragment="data-grid-ui" class="doc-link">Copy the parts</a> has the command.
            </p>
            <p>They are then imported from that folder, as <i>DataGridUIModule</i> or one part at a time. The documentation writes the folder as <i>&#64;ui/datagrid</i>.</p>
            <h3 id="imports-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid'" fragment="parts-and-directives" class="doc-link">Composition</a></li>
                <li>API</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgReferenceImportsDoc {
    readonly code1: Code = { typescript: `import { DataGridParts, type DataGridSelection, groupPlugin, paginationPlugin } from '@primeui/angular-datagrid';` };
    readonly code2: Code = {
        typescript: `@import '@primeui/datagrid-style/themes/primeone.css';
@import '@primeui/datagrid-style/style.css';`
    };
}
