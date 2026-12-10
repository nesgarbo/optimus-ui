import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-customization-overview-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Each level gives more control and costs more to maintain.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Level</th>
                            <th>Written</th>
                            <th>Changeable</th>
                            <th>Carried</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>1. CSS</td>
                            <td>rules for <i>data-part</i> and state attributes, or theme tokens</td>
                            <td>colors, spacing, type, borders, one grid or all grids</td>
                            <td>nothing: the grid keeps working as before</td>
                        </tr>
                        <tr>
                            <td>2. Pass-through</td>
                            <td><i>[pt]</i> objects on parts or on the root</td>
                            <td>attributes, classes and styles on the elements of any part</td>
                            <td>one object per customization</td>
                        </tr>
                        <tr>
                            <td>3. Copied UI parts</td>
                            <td>edits to source files the CLI copies into the project</td>
                            <td>the markup and controls of the toolbar, paginator, menus, panels</td>
                            <td>the copied files; upstream changes are merged by hand</td>
                        </tr>
                        <tr>
                            <td>4. Custom parts</td>
                            <td>elements with primitive directives, or components with context tokens</td>
                            <td>the markup of every part, and new behavior from the grid's state and actions</td>
                            <td>the components and their tests</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="overview-pick-a-level">Pick a level</h3>
            <ul>
                <li><strong>A new color, radius or spacing.</strong> Level 1, with the theme tokens (<i>--p-data-grid-*</i>). See <a [routerLink]="'/datagrid/reference'" fragment="theming" class="doc-link">Theming</a>.</li>
                <li>
                    <strong>An uppercase header, or tinted selected rows.</strong> Level 1: a rule on <i>[data-part='thead-cell']</i> and a rule on <i>[aria-selected='true']</i>. To tint rows by their data, use <i>rowClassName</i>, see
                    <a [routerLink]="'/datagrid/rows'" fragment="styling" class="doc-link">Row styling</a>.
                </li>
                <li>
                    <strong>A <i>data-testid</i> on each header cell, or utility classes on the rows.</strong> Level 2.
                </li>
                <li><strong>A different toolbar control or paginator layout in the PrimeOne or Tailwind look.</strong> Level 3: copy the part and edit it.</li>
                <li><strong>A custom sort icon component, or a sparkline in a cell.</strong> Level 4: inject a context token, or put a primitive directive on a custom element.</li>
                <li><strong>No default markup, everything in Tailwind classes.</strong> Level 4 with <i>[unstyled]="true"</i> and <i>[classes]</i>.</li>
            </ul>
            <p>If more than one level would work, choose the lower one.</p>
            <h3 id="overview-the-same-change-at-each-level">The same change at each level</h3>
            <p>The task: the Name header is uppercase and carries a test id.</p>
            <p><strong>CSS</strong> reaches the part by its <i>data-part</i> and lives in the stylesheet:</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><strong>Pass-through</strong> adds the attribute from the template:</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                <strong>A copied UI part</strong> is an edit in the copied preset, for example the template of <i>DataGridSortIconsUI</i> in <i>./src/app/components/primeui/datagrid/</i>; see
                <a [routerLink]="'/datagrid'" fragment="data-grid-ui" class="doc-link">Copy the parts</a>.
            </p>
            <p><strong>A custom part</strong> is a component that reads a part's state, here the sort:</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The first two change what exists. The last two replace or add markup, and so they are the ones to reach for when the layout or behavior has to differ.</p>
            <h3 id="overview-details">Details</h3>
            <ul>
                <li>CSS and pass-through rely on documented attributes, so they rarely need changes when the grid is upgraded.</li>
                <li>Copied parts and custom parts belong to the application, so changes to the grid do not reach them.</li>
                <li>At every level the grid keeps its roles, keyboard handling, virtual scrolling and live region.</li>
                <li>For how the parts fit together, see <a [routerLink]="'/datagrid'" fragment="architecture" class="doc-link">Architecture</a>.</li>
            </ul>
            <h3 id="overview-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/customization'" fragment="styles" class="doc-link">Custom styles</a></li>
                <li><a [routerLink]="'/datagrid/more'" fragment="motion" class="doc-link">Motion</a></li>
                <li><a [routerLink]="'/datagrid/customization'" fragment="pass-through" class="doc-link">Pass through</a></li>
                <li><a [routerLink]="'/datagrid/customization'" fragment="ui-parts" class="doc-link">UI parts</a></li>
                <li><a [routerLink]="'/datagrid/customization'" fragment="headless" class="doc-link">Headless parts</a></li>
                <li><a [routerLink]="'/datagrid/customization'" fragment="custom-parts" class="doc-link">Custom parts</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgCustomizationOverviewDoc {
    readonly code1: Code = {
        scss: `.ledger [data-part='thead-cell'][data-field='name'] {
    text-transform: uppercase;
}`
    };
    readonly code2: Code = {
        html: `<p-data-grid-thead-cell field="name" [pt]="{ root: { 'data-testid': 'name-header', class: 'upper' } }">
    <p-data-grid-thead-title>Name</p-data-grid-thead-title>
</p-data-grid-thead-cell>`
    };
    readonly code3: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DATA_GRID_SORT_CONTEXT } from '@primeui/angular-datagrid';

@Component({
    selector: 'app-sort-arrow',
    template: \`<span aria-hidden="true">{{ sort.order() === 1 ? 'up' : sort.order() === -1 ? 'down' : 'none' }}</span>\`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SortArrow {
    readonly sort = inject(DATA_GRID_SORT_CONTEXT);
}`
    };
}
