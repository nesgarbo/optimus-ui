import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesToolbarPresetUIDemo } from '../../demos/features-toolbar-preset-u-i-demo';

@Component({
    selector: 'dg-customization-ui-parts-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesToolbarPresetUIDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The UI parts are components written on top of the grid's parts. They add the controls the parts leave out, in two styles: PrimeOne with PrimeNG controls and Tailwind with native controls. The CLI copies their source into the
                application, so they can be edited like any other file.
            </p>
            <p>This is level 3 of <a [routerLink]="'/datagrid/customization'" fragment="overview" class="doc-link">Customization</a>.</p>
            <p>Search, change the density, open a column menu, and hide a column in the chooser.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-preset-ui-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="ui-parts-copy-the-parts">Copy the parts</h3>
            <p><a [routerLink]="'/datagrid'" fragment="data-grid-ui" class="doc-link">Copy the parts</a> has the command, the stylesheet and the <i>&#64;ui/datagrid</i> alias.</p>
            <h3 id="ui-parts-the-parts">The parts</h3>
            <p>The PrimeOne and Tailwind presets ship the same parts under <i>&#64;ui/datagrid</i>, each wrapping a part:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Part</th>
                            <th>Selector</th>
                            <th>Renders</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>DataGridPaginatorUI</i></td>
                            <td><i>p-data-grid-paginator-ui</i></td>
                            <td>first, previous, next, last, the page report and the rows per page; the PrimeOne preset wraps the PrimeNG paginator, and the Tailwind preset draws its own buttons</td>
                        </tr>
                        <tr>
                            <td><i>DataGridStatusBarUI</i></td>
                            <td><i>p-data-grid-status-bar-ui</i></td>
                            <td>the row counts, the selection and the five statistics</td>
                        </tr>
                        <tr>
                            <td><i>DataGridColumnMenuUI</i></td>
                            <td><i>p-data-grid-column-menu-ui</i></td>
                            <td>a menu button in a header cell with the column actions in a popover</td>
                        </tr>
                        <tr>
                            <td><i>DataGridToolbarUI</i></td>
                            <td><i>p-data-grid-toolbar-ui</i></td>
                            <td>the parts below in a toolbar, with room for custom buttons</td>
                        </tr>
                        <tr>
                            <td><i>DataGridFilterInputUI</i></td>
                            <td><i>p-data-grid-filter-input-ui</i></td>
                            <td>the global search box</td>
                        </tr>
                        <tr>
                            <td><i>DataGridDensityUI</i></td>
                            <td><i>p-data-grid-density-ui</i></td>
                            <td>compact, standard, comfortable</td>
                        </tr>
                        <tr>
                            <td><i>DataGridExportUI</i></td>
                            <td><i>p-data-grid-export-ui</i></td>
                            <td>a CSV button and an Excel button that save the file</td>
                        </tr>
                        <tr>
                            <td><i>DataGridColumnChooserUI</i></td>
                            <td><i>p-data-grid-column-chooser-ui</i></td>
                            <td>the column list with a checkbox per column, show all and hide all</td>
                        </tr>
                        <tr>
                            <td><i>DataGridSelectionCheckboxUI</i></td>
                            <td><i>p-data-grid-selection-checkbox-ui</i></td>
                            <td>a checkbox for the selection of a row, or in a header cell for every row; a radio button in single mode</td>
                        </tr>
                        <tr>
                            <td><i>DataGridSortIconsUI</i></td>
                            <td><i>p-data-grid-sort-icons-ui</i></td>
                            <td>the icons of the unsorted, ascending and descending states in a sort button</td>
                        </tr>
                        <tr>
                            <td><i>DataGridRowMoveUI</i></td>
                            <td><i>p-data-grid-row-move-ui</i></td>
                            <td>move up and move down buttons beside the drag handle; click one to move its row one place</td>
                        </tr>
                        <tr>
                            <td><i>DataGridRowToggleIconsUI</i></td>
                            <td><i>p-data-grid-row-toggle-icons-ui</i></td>
                            <td>the open and closed icons inside a <i>p-data-grid-row-toggle</i></td>
                        </tr>
                        <tr>
                            <td><i>DataGridGroupLabelUI</i></td>
                            <td><i>p-data-grid-group-label-ui</i></td>
                            <td>the label of a group row: its toggle, the value and the count</td>
                        </tr>
                        <tr>
                            <td><i>DataGridPivotPanelUI</i></td>
                            <td><i>p-data-grid-pivot-panel-ui</i></td>
                            <td>the pivot mode switch, and the fields, rows, columns and values lists with their selects and buttons</td>
                        </tr>
                        <tr>
                            <td><i>DataGridGroupPanelUI</i></td>
                            <td><i>p-data-grid-group-panel-ui</i></td>
                            <td>the levels of the grouping as chips with move and remove buttons, and a control that adds a level</td>
                        </tr>
                        <tr>
                            <td><i>DataGridToolPanelUI</i></td>
                            <td><i>p-data-grid-tool-panel-ui</i></td>
                            <td>the side panel beside the table: the list of columns with show, hide and move, and the list of filters</td>
                        </tr>
                        <tr>
                            <td><i>DataGridSetFilterUI</i></td>
                            <td><i>p-data-grid-set-filter-ui</i></td>
                            <td>the search field, select all, the list of a column's values with their counts, and Apply and Clear</td>
                        </tr>
                        <tr>
                            <td><i>DataGridFilterMenuUI</i></td>
                            <td><i>p-data-grid-filter-menu-ui</i></td>
                            <td>a filter button in a header cell and a panel of rules, with Add rule, Clear and Apply</td>
                        </tr>
                        <tr>
                            <td><i>DataGridFilterBuilderUI</i></td>
                            <td><i>p-data-grid-filter-builder-ui</i></td>
                            <td>the filter query as a tree: AND and OR per group, conditions on any column, nested groups</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>Some parts take inputs:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Part</th>
                            <th>Input</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>DataGridToolbarUI</i></td>
                            <td><i>fileName</i></td>
                            <td>the name of the files its export buttons make; <i>export</i> by default</td>
                        </tr>
                        <tr>
                            <td><i>DataGridToolbarUI</i>, <i>DataGridPaginatorUI</i></td>
                            <td><i>ariaLabel</i></td>
                            <td>the name of the landmark. Without it, the landmark is the label text followed by the grid's name, such as "Grid tools, Products", so two grids on a page have names of their own</td>
                        </tr>
                        <tr>
                            <td><i>DataGridPaginatorUI</i></td>
                            <td><i>alwaysShow</i></td>
                            <td><i>false</i> hides the paginator while every row fits one page</td>
                        </tr>
                        <tr>
                            <td><i>DataGridFilterInputUI</i></td>
                            <td><i>debounce</i></td>
                            <td>milliseconds the search waits after the last key</td>
                        </tr>
                        <tr>
                            <td><i>DataGridFilterInputUI</i></td>
                            <td><i>minLength</i></td>
                            <td>the number of characters below which it searches for nothing; clearing the box shows every row at once</td>
                        </tr>
                        <tr>
                            <td><i>DataGridExportUI</i></td>
                            <td><i>scope</i>, <i>fileName</i>, <i>totals</i></td>
                            <td><i>view</i> by default; <i>export</i> by default; a totals row in the workbook, on by default in both presets, where <i>p-data-grid-export</i> leaves it off</td>
                        </tr>
                        <tr>
                            <td><i>DataGridPopoverUI</i></td>
                            <td><i>label</i></td>
                            <td>the name of the panel; Tailwind only, used by its column menu and column chooser</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>To build a toolbar from some of these, put them inside <i>p-data-grid-toolbar</i>, as the inventory example does.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Their texts come from <i>localeText</i>; see <a [routerLink]="'/datagrid/internationalization'" fragment="locale-text" class="doc-link">Texts and translations</a>.</p>
            <h3 id="ui-parts-the-ready-made-grid">The ready-made grid</h3>
            <p>
                <i>DataGridUI</i> (<i>p-data-grid-ui</i>) writes the root, the table, the header with its sort buttons and the row. It takes <i>paginator</i>, <i>filterable</i>, <i>columnMenu</i> and <i>editable</i> as inputs. Its template is the one
                to copy when a grid needs markup of its own, and <a [routerLink]="'/datagrid'" fragment="data-grid-ui" class="doc-link">Ready-made grid</a> has every prop.
            </p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="ui-parts-selection-and-sort-parts">Selection and sort parts</h3>
            <p><i>DataGridSelectionCheckboxUI</i> goes in a header cell for the selection of every row, and in the row's cell for that row. <i>DataGridSortIconsUI</i> goes after the title inside a <i>DataGridSort</i> button.</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="ui-parts-pivot-group-and-filter-panels">Pivot, group and filter panels</h3>
            <p>
                <i>DataGridPivotPanelUI</i>, <i>DataGridGroupPanelUI</i> and <i>DataGridFilterBuilderUI</i> go in the root above the table container. <i>DataGridToolPanelUI</i> goes after the table container. See
                <a [routerLink]="'/datagrid/pivot'" fragment="panel" class="doc-link">Pivot</a>, <a [routerLink]="'/datagrid/grouping'" fragment="group-panel" class="doc-link">Grouping</a> and
                <a [routerLink]="'/datagrid/filtering'" fragment="set-filter" class="doc-link">Filtering</a>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="ui-parts-details">Details</h3>
            <ul>
                <li>The copied files belong to the project; edit them for markup the inputs cannot give.</li>
                <li><i>DataGridUIModule</i> exports every part.</li>
                <li>
                    To start from nothing, use <a [routerLink]="'/datagrid/customization'" fragment="headless" class="doc-link">Headless parts</a> or a
                    <a [routerLink]="'/datagrid/customization'" fragment="custom-parts" class="doc-link">custom component</a>.
                </li>
                <li>What each preset draws with is under <a [routerLink]="'/datagrid/reference'" fragment="customization" class="doc-link">UI parts details</a>.</li>
            </ul>
            <h3 id="ui-parts-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/customization'" fragment="overview" class="doc-link">Customization</a></li>
                <li><a [routerLink]="'/datagrid'" fragment="data-grid-ui" class="doc-link">Ready-made grid</a></li>
                <li><a [routerLink]="'/datagrid/customization'" fragment="headless" class="doc-link">Headless parts</a></li>
                <li><a [routerLink]="'/datagrid/customization'" fragment="custom-parts" class="doc-link">Custom parts</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgCustomizationUiPartsDoc {
    readonly code1: Code = {
        typescript: `import { DataGridParts } from '@primeui/angular-datagrid';
import { DataGridUIModule } from '@ui/datagrid';`
    };
    readonly code2: Code = { html: `<p-data-grid-ui [data]="products" dataKey="id" [columns]="['code', 'name', { field: 'price', dataType: 'number' }]" ariaLabel="Products" paginator filterable />` };
    readonly code3: Code = {
        html: `<p-data-grid-thead-cell field="price" dataType="number">
    <p-data-grid-sort>
        <p-data-grid-thead-title>Price</p-data-grid-thead-title>
        <p-data-grid-sort-icons-ui />
    </p-data-grid-sort>
</p-data-grid-thead-cell>`
    };
    readonly code4: Code = {
        html: `<p-data-grid-root [data]="sales" dataKey="id" ariaLabel="Sales" [(pivotMode)]="pivot" [(groupRowsBy)]="by">
    <p-data-grid-pivot-panel-ui />
    <p-data-grid-group-panel-ui />
    <p-data-grid-table-container>...</p-data-grid-table-container>
</p-data-grid-root>`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type DataGridDensity, DataGridParts, DataGridSortIconsUI, DataGridUIModule, exportPlugin, paginationPlugin } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-preset-ui-demo',
    imports: [DataGridParts, DataGridUIModule, DataGridSortIconsUI],
    standalone: true,
    template: \`
        <p-data-grid-root
            [data]="rows"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="Products with the preset parts"
            selectionMode="multiple"
            selectionUnit="range"
            [(density)]="density"
            [paginator]="true"
            [rows]="25"
            [rowsPerPageOptions]="[25, 50, 100]"
        >
            <p-data-grid-toolbar-ui fileName="products" />
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [width]="column.width">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-status-bar-ui />
            <p-data-grid-paginator-ui />
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PresetUIDemo {
    readonly plugins = [paginationPlugin(), exportPlugin()];
    readonly rows = createProducts(20_000);
    readonly density = signal<DataGridDensity>('standard');
    readonly columns: { field: keyof Product; title: string; width: number; dataType?: 'number' | 'date' }[] = [
        { field: 'code', title: 'Code', width: 140 },
        { field: 'name', title: 'Name', width: 200 },
        { field: 'category', title: 'Category', width: 160 },
        { field: 'brand', title: 'Brand', width: 140 },
        { field: 'price', title: 'Price', width: 130, dataType: 'number' },
        { field: 'quantity', title: 'Quantity', width: 160, dataType: 'number' },
        { field: 'rating', title: 'Rating', width: 110, dataType: 'number' },
        { field: 'created', title: 'Created', width: 130, dataType: 'date' }
    ];
}`
    };
}
