import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgGettingStartedBasicBasicDemo } from '../../demos/getting-started-basic-basic-demo';

@Component({
    selector: 'dg-getting-started-architecture-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgGettingStartedBasicBasicDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="architecture-a-sorted-grid-in-one-block">A sorted grid in one block</h3>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The root holds the grid's state. A grid needs three inputs: the rows, a key for each row and a field for each column. A real page writes the root, table container, table, head and body, and adds the other parts as it needs them.</p>
            <h3 id="architecture-engine-parts-and-custom-ui">Engine, parts and custom UI</h3>
            <p>
                DataGrid has three layers. The engine owns row order, sorting, filtering, selection, edits, the visible rows and announcements. The parts are the elements with their roles, classes and contexts. The UI is icons, menus, the paginator
                and toolbar buttons, written by hand or taken from the <a [routerLink]="'/datagrid/customization'" fragment="ui-parts" class="doc-link">UI parts</a>. The engine does not depend on Angular. The grid draws no icon or form control.
            </p>
            <p>
                Every part renders <i>data-scope="datagrid"</i>, its <i>data-part</i> and state attributes such as <i>data-selected</i>. Style with these; they are the public DOM contract. See
                <a [routerLink]="'/datagrid/reference'" fragment="data-attributes" class="doc-link">Data Attributes</a>.
            </p>
            <h3 id="architecture-the-anatomy-of-a-grid">The anatomy of a grid</h3>
            <ul>
                <li><strong>Authoring.</strong> A header cell registers its column by <i>field</i>, and the header cells set the column order. The root's <i>columns</i> input is for grids with thousands of columns.</li>
                <li><strong>Templates.</strong> <i>*pDataGridRowDef</i> and slot directives such as <i>pDataGridSortDef</i> hold a template that a part renders with a typed context.</li>
                <li>
                    <strong>Context tokens.</strong> Each part provides a token such as <i>DATA_GRID_ROW_CONTEXT</i>. Inject one to write a custom part; see
                    <a [routerLink]="'/datagrid/customization'" fragment="custom-parts" class="doc-link">Custom parts</a>.
                </li>
            </ul>
            <h4>Standalone imports</h4>
            <p><i>DataGridParts</i> is every part as one array for the <i>imports</i> of a standalone component. Plugins are imported by name, so a plugin that is never named is never bundled.</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                See <a [routerLink]="'/datagrid/reference'" fragment="imports" class="doc-link">Imports</a> for the entry points and <a [routerLink]="'/datagrid'" fragment="parts-and-directives" class="doc-link">Composition</a> for the directive
                form.
            </p>
            <h3 id="architecture-building-the-first-grid">Building the first grid</h3>
        </app-docsectiontext>
        <div class="card">
            <data-grid-basic-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><a [routerLink]="'/datagrid'" fragment="first-grid" class="doc-link">Quick Start</a> writes this grid part by part.</p>
            <h3 id="architecture-rows-keys-and-columnar-sources">Rows, keys and columnar sources</h3>
            <p>
                <i>data</i> takes an array or a <a [routerLink]="'/datagrid/data-binding'" fragment="columnar-sources" class="doc-link">columnar source</a> of typed arrays, and <i>dataKey</i> is the field, or a function, that gives each row a stable
                key. The grid never changes the rows: an edit is emitted as an event, and the application applies it.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Input</th>
                            <th>Holds</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>data</i></td>
                            <td>The rows: an array, a columnar source, or nothing when a <i>dataSource</i> loads them from a server.</td>
                        </tr>
                        <tr>
                            <td><i>dataKey</i></td>
                            <td>The field, or a function, that gives each row a stable key. Selection, edits and focus use it.</td>
                        </tr>
                        <tr>
                            <td><i>plugins</i></td>
                            <td>The features added to sorting, filtering and selection.</td>
                        </tr>
                        <tr>
                            <td><i>dataSource</i></td>
                            <td>A block source for server and infinite data, with <i>serverPlugin()</i>.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>State the application may want to own, such as the sort, filters, selection and page, is a two-way binding on the root. Leave a binding out and the grid keeps that state itself.</p>
            <h3 id="architecture-every-feature-is-a-plugin">Every feature is a plugin</h3>
            <p>Sorting, filtering and selection come with every grid. Every other feature is a plugin on the root, so a grid that never groups never loads the group code.</p>
        </app-docsectiontext>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>A plugin combination that cannot work fails at creation with a message that names both.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Plugin</th>
                            <th>Adds</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Built in: sort, filter, selection</td>
                            <td>Sorting, column and global filters, selection</td>
                        </tr>
                        <tr>
                            <td><i>editingPlugin</i></td>
                            <td>Cell and row edits, validation, paste and fill</td>
                        </tr>
                        <tr>
                            <td><i>historyPlugin</i></td>
                            <td>Undo and redo</td>
                        </tr>
                        <tr>
                            <td><i>groupPlugin</i>, <i>treePlugin</i>, <i>detailPlugin</i></td>
                            <td>Row groups with aggregates, tree data, master and detail rows</td>
                        </tr>
                        <tr>
                            <td><i>paginationPlugin</i></td>
                            <td>Pages</td>
                        </tr>
                        <tr>
                            <td><i>frozenPlugin</i></td>
                            <td>Frozen rows</td>
                        </tr>
                        <tr>
                            <td><i>serverPlugin</i></td>
                            <td>Server and infinite data, with a block cache</td>
                        </tr>
                        <tr>
                            <td><i>liveDataPlugin</i>, <i>flashPlugin</i></td>
                            <td>Transactions, live sort modes, cell flashes</td>
                        </tr>
                        <tr>
                            <td><i>exportPlugin</i></td>
                            <td>CSV and Excel export</td>
                        </tr>
                        <tr>
                            <td><i>workerPlugin</i> (through <i>dataGridWorker</i>)</td>
                            <td>Sort, filter and group in a worker from 200,000 rows</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>The <a [routerLink]="'/datagrid/reference'" fragment="plugins" class="doc-link">plugins reference</a> lists all plugins and their options.</p>
            <h3 id="architecture-adding-features">Adding features</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Feature</th>
                            <th>Solves</th>
                            <th>Documentation</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Sorting and filters</td>
                            <td>Column sort, filter menus, set filters and a search box.</td>
                            <td><a [routerLink]="'/datagrid/filtering'" fragment="overview" class="doc-link">Filtering</a></td>
                        </tr>
                        <tr>
                            <td>Selection</td>
                            <td>Rows, cells and ranges, with checkboxes or the keyboard.</td>
                            <td><a [routerLink]="'/datagrid/selection'" fragment="overview" class="doc-link">Selection</a></td>
                        </tr>
                        <tr>
                            <td>Editing</td>
                            <td>Cell and row edits, validation, paste, fill, undo and redo.</td>
                            <td><a [routerLink]="'/datagrid/editing'" fragment="overview" class="doc-link">Editing</a></td>
                        </tr>
                        <tr>
                            <td>Groups and trees</td>
                            <td>Row groups with aggregates, tree data, pivots and detail rows.</td>
                            <td><a [routerLink]="'/datagrid/tree'" fragment="overview" class="doc-link">Tree</a></td>
                        </tr>
                        <tr>
                            <td>Large and live data</td>
                            <td>A million rows, typed arrays, a worker and streaming updates.</td>
                            <td>Large Data</td>
                        </tr>
                        <tr>
                            <td>Server data</td>
                            <td>Server-side rows, infinite scroll and lazy children.</td>
                            <td>Server-side Data</td>
                        </tr>
                        <tr>
                            <td>Export</td>
                            <td>CSV, Excel and print.</td>
                            <td><a [routerLink]="'/datagrid/export'" fragment="excel" class="doc-link">Excel</a></td>
                        </tr>
                        <tr>
                            <td>A custom look</td>
                            <td>Tokens, pass through, UI parts and custom parts.</td>
                            <td><a [routerLink]="'/datagrid/customization'" fragment="overview" class="doc-link">Customization</a></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="architecture-a-custom-plugin-part-or-look">A custom plugin, part or look</h3>
            <ul>
                <li>A plugin is <i>defineDataGridPlugin(name, install, &#123; requires, conflicts, modes, ... &#125;)</i>; see the <a [routerLink]="'/datagrid/reference'" fragment="plugins" class="doc-link">plugins reference</a>.</li>
                <li>A part is a component that injects a context token; see <a [routerLink]="'/datagrid/customization'" fragment="custom-parts" class="doc-link">Custom parts</a>.</li>
                <li>A look is a set of <i>--p-data-grid-*</i> tokens or a <i>pt</i> input; see <a [routerLink]="'/datagrid/reference'" fragment="theming" class="doc-link">Theming</a>.</li>
            </ul>
            <h3 id="architecture-details">Details</h3>
            <ul>
                <li>The table is a <i>div</i> with <i>role="grid"</i> (<i>treegrid</i> for grouped, pivoted, nested or detail rows). That gives the same accessibility tree as a native <i>table</i> and keeps column recycling and row containment.</li>
            </ul>
            <h3 id="architecture-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid'" fragment="setup" class="doc-link">Setup</a></li>
                <li><a [routerLink]="'/datagrid'" fragment="llms" class="doc-link">LLMs</a></li>
                <li><a [routerLink]="'/datagrid'" fragment="first-grid" class="doc-link">Quick Start</a></li>
                <li><a [routerLink]="'/datagrid/reference'" fragment="plugins" class="doc-link">Plugins</a></li>
                <li>API</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgGettingStartedArchitectureDoc {
    readonly code1: Code = { typescript: `import { DataGridParts } from '@primeui/angular-datagrid';` };
    readonly code2: Code = {
        html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products">
    <p-data-grid-toolbar />

    <p-data-grid-table-container>
        <p-data-grid-table>
            <p-data-grid-thead>
                <p-data-grid-thead-row>
                    <p-data-grid-thead-cell field="name">
                        <p-data-grid-sort>
                            <p-data-grid-thead-title />
                            <p-data-grid-sort-indicator />
                        </p-data-grid-sort>
                        <p-data-grid-filter />
                    </p-data-grid-thead-cell>
                </p-data-grid-thead-row>
            </p-data-grid-thead>

            <p-data-grid-tbody>
                <p-data-grid-row *pDataGridRowDef>
                    <p-data-grid-cell field="name">
                        <p-data-grid-cell-editor />
                    </p-data-grid-cell>
                </p-data-grid-row>
            </p-data-grid-tbody>

            <p-data-grid-footer-row />
        </p-data-grid-table>
    </p-data-grid-table-container>

    <p-data-grid-pagination />
</p-data-grid-root>`
    };
    readonly code3: Code = {
        typescript: `import { DataGridParts, groupPlugin, paginationPlugin } from '@primeui/angular-datagrid';

@Component({
    imports: [DataGridParts],
    template: \`...\`
})
export class Orders {
    readonly plugins = [groupPlugin(), paginationPlugin()];
}`
    };
    readonly code4: Code = {
        typescript: `import { groupPlugin, paginationPlugin } from '@primeui/angular-datagrid';

export class Orders {
    readonly plugins = [groupPlugin(), paginationPlugin()];
}`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts, DataGridSortIconsUI } from '@openng/optimus-ui/datagrid';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-basic-demo',
    imports: [DataGridParts, DataGridSortIconsUI],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products">
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="150">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [width]="140">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [width]="120">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class BasicDemo {
    readonly rows = createProducts(20);
}`
    };
}
