import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesToolbarPresetUIDemo } from '../../demos/features-toolbar-preset-u-i-demo';

@Component({
    selector: 'dg-toolbar-overview-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesToolbarPresetUIDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The toolbar, column menu, column toggle, tool panel and status bar give users search, density, column choice and export, and a menu on every header.</p>
            <h3 id="overview-usage">Usage</h3>
            <p>
                The grid uses the ready-made parts <i>p-data-grid-toolbar-ui</i> above the table and <i>p-data-grid-column-menu-ui</i> in every header cell. Type in the search box, switch the density, open a column's menu with its three dots button,
                and hide a column in the chooser.
            </p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-preset-ui-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The export buttons need <i>exportPlugin()</i> in <i>plugins</i>. The ready-made parts are source files the CLI copies into the project, see <a [routerLink]="'/datagrid/customization'" fragment="ui-parts" class="doc-link">UI parts</a>;
                for custom markup use <i>p-data-grid-toolbar</i> and <i>p-data-grid-column-menu</i>, as the next pages show.
            </p>
            <h3 id="overview-keyboard-and-screen-readers">Keyboard and screen readers</h3>
            <p>
                The toolbar is a <i>role="group"</i> with a name, not a <i>role="toolbar"</i>, because every control is its own tab stop. Focus a header cell and press <i>Alt+ArrowDown</i> to open its column menu, which
                <i>aria-keyshortcuts</i> announces. In the PrimeOne preset the arrows, Home and End move between the items.
            </p>
            <h3 id="overview-details">Details</h3>
            <ul>
                <li>The search box searches <i>globalFilterFields</i>, or every visible column when unset.</li>
            </ul>
            <h3 id="overview-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/toolbar'" fragment="toolbar" class="doc-link">Toolbar</a></li>
                <li><a [routerLink]="'/datagrid/toolbar'" fragment="column-menu" class="doc-link">Column menu</a></li>
                <li><a [routerLink]="'/datagrid/toolbar'" fragment="column-toggle" class="doc-link">Column toggle</a></li>
                <li><a [routerLink]="'/datagrid/toolbar'" fragment="tool-panel" class="doc-link">Tool panel</a></li>
                <li><a [routerLink]="'/datagrid/more'" fragment="status-bar" class="doc-link">Status bar</a></li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="overview" class="doc-link">Filtering</a></li>
                <li><a [routerLink]="'/datagrid/export'" fragment="overview" class="doc-link">Export</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgToolbarOverviewDoc {
    readonly code1: Code = { typescript: `readonly plugins = [exportPlugin()];` };
    readonly code2: Code = {
        html: `<p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Products" [(density)]="density">
    <p-data-grid-toolbar-ui fileName="products" />
    <p-data-grid-table-container>
        <p-data-grid-table>
            <p-data-grid-thead>
                <p-data-grid-thead-row>
                    <p-data-grid-thead-cell field="name">
                        <p-data-grid-sort><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-sort>
                        <p-data-grid-column-menu-ui />
                    </p-data-grid-thead-cell>
                    ...
                </p-data-grid-thead-row>
            </p-data-grid-thead>
            ...
        </p-data-grid-table>
    </p-data-grid-table-container>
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
