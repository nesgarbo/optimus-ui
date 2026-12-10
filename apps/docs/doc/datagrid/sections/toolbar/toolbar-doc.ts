import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesToolbarToolbarDemo } from '../../demos/features-toolbar-toolbar-demo';

@Component({
    selector: 'dg-toolbar-toolbar-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesToolbarToolbarDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>p-data-grid-toolbar</i> is the strip above the table for search, density, a column chooser and export buttons. It draws nothing itself: it gives its template the state and the actions, so the controls can look like anything.
                <a [routerLink]="'/datagrid/customization'" fragment="ui-parts" class="doc-link"><i>DataGridToolbarUI</i></a> is the same part with the controls filled in.
            </p>
            <h3 id="toolbar-usage">Usage</h3>
            <p>Type in Search to narrow the rows, switch the density, hide columns from the Columns menu, and press Export CSV.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-toolbar-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="toolbar-the-toolbar-template">The toolbar template</h3>
            <p>Put an <i>ng-template</i> with <i>pDataGridToolbarDef</i> inside the toolbar and declare the needed fields with <i>let-</i>. Everything is a plain value or a function, and <i>ariaLabel</i> names the landmark.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Field</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>globalFilter</i>, <i>setGlobalFilter(text)</i></td>
                            <td>the search text and its setter, over <i>globalFilterFields</i></td>
                        </tr>
                        <tr>
                            <td><i>density</i>, <i>setDensity(density)</i></td>
                            <td><i>compact</i>, <i>standard</i> or <i>comfortable</i></td>
                        </tr>
                        <tr>
                            <td><i>columns</i>, <i>visibleFields</i>, <i>isVisible</i>, <i>toggle(event, field)</i>, <i>showAll</i>, <i>hideAll</i></td>
                            <td>the column toggle's fields; see <a [routerLink]="'/datagrid/toolbar'" fragment="column-toggle" class="doc-link">Column toggle</a></td>
                        </tr>
                        <tr>
                            <td><i>rowCount</i>, <i>selectedRows</i></td>
                            <td>the rows of the view after filters, across all pages, and how many are selected</td>
                        </tr>
                        <tr>
                            <td><i>exportCSV(options)</i>, <i>exportXLSX(options)</i></td>
                            <td>the root's exports; they need <i>exportPlugin()</i> and resolve with the file or <i>null</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>Without a template the toolbar renders its content, so custom buttons can sit next to <i>p-data-grid-filter-input-ui</i> and <i>p-data-grid-density-ui</i>.</p>
            <h3 id="toolbar-density">Density</h3>
            <p>Density sets how tall rows are. It is <i>standard</i> by default; bind <i>[(density)]</i> to own it. <i>compact</i> is 32 px, <i>comfortable</i> 48 px, and <i>standard</i> keeps the root's <i>rowHeight</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="toolbar-ready-made-parts">Ready-made parts</h3>
            <p>
                The PrimeOne and Tailwind parts for the toolbar, the column menu and the other controls are on <a [routerLink]="'/datagrid/customization'" fragment="ui-parts" class="doc-link">UI parts</a>. Their texts come from <i>localeText</i>; see
                <a [routerLink]="'/datagrid/internationalization'" fragment="locale-text" class="doc-link">Texts and translations</a>.
            </p>
            <h3 id="toolbar-details">Details</h3>
            <ul>
                <li>A <i>compact</i> or <i>comfortable</i> density overrides <i>rowHeight</i>; use one of the two.</li>
                <li>Add <i>density</i> to <i>stateSections</i> to save it with the layout; see <a [routerLink]="'/datagrid/more'" fragment="state-persistence" class="doc-link">State persistence</a>.</li>
            </ul>
            <h3 id="toolbar-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="global-filter" class="doc-link">Global filter</a></li>
                <li><a [routerLink]="'/datagrid/export'" fragment="overview" class="doc-link">Export</a></li>
                <li><a [routerLink]="'/datagrid/more'" fragment="status-bar" class="doc-link">Status bar</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgToolbarToolbarDoc {
    readonly code1: Code = {
        html: `<p-data-grid-toolbar ariaLabel="Grid tools">
    <ng-template pDataGridToolbarDef let-globalFilter="globalFilter" let-setGlobalFilter="setGlobalFilter" let-rowCount="rowCount">
        <input type="search" aria-label="Search products" [value]="globalFilter" (input)="setGlobalFilter($any($event.target).value)" />
        <span>{{ rowCount }} rows</span>
    </ng-template>
</p-data-grid-toolbar>`
    };
    readonly code2: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products" [(density)]="density"> ... </p-data-grid-root>` };
    readonly code3: Code = { typescript: `readonly density = signal<DataGridDensity>('standard');` };
    readonly demo0: Code = {
        typescript: `import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { type DataGridDensity, DataGridParts, DataGridSelectionCheckboxUI, DataGridSortIconsUI, exportPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputText } from '@openng/optimus-ui/inputtext';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-toolbar-demo',
    imports: [DataGridSelectionCheckboxUI, DataGridParts, FormsModule, DecimalPipe, ButtonDirective, Checkbox, InputText, DataGridSortIconsUI],
    standalone: true,
    template: \`
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Products with a toolbar" selectionMode="multiple" [(density)]="density">
            <p-data-grid-toolbar ariaLabel="Grid tools">
                <ng-template
                    pDataGridToolbarDef
                    let-globalFilter="globalFilter"
                    let-setGlobalFilter="setGlobalFilter"
                    let-density="density"
                    let-setDensity="setDensity"
                    let-columns="columns"
                    let-isVisible="isVisible"
                    let-toggle="toggle"
                    let-rowCount="rowCount"
                    let-selectedRows="selectedRows"
                    let-exportCSV="exportCSV"
                >
                    <label class="flex items-center gap-2">
                        Search
                        <input pInputText type="search" [ngModel]="globalFilter" (ngModelChange)="setGlobalFilter($event)" />
                    </label>
                    <span class="text-sm text-muted-color">{{ rowCount | number }} {{ rowCount === 1 ? 'row' : 'rows' }}, {{ selectedRows | number }} selected</span>
                    <span class="flex-1"></span>
                    <div role="group" aria-label="Density" class="inline-flex flex-wrap gap-1">
                        @for (option of densities; track option) {
                            <button pButton type="button" severity="secondary" [outlined]="density !== option" [attr.aria-pressed]="density === option" (click)="setDensity(option)">{{ option }}</button>
                        }
                    </div>
                    <details class="relative">
                        <summary pButton severity="secondary" [outlined]="true">Columns</summary>
                        <div class="items">
                            @for (column of columns; track column.field) {
                                <label class="flex items-center gap-2"><p-checkbox [binary]="true" [ngModel]="isVisible(column.field)" (onChange)="toggle($event.originalEvent, column.field)" /> {{ column.header }}</label>
                            }
                        </div>
                    </details>
                    <button pButton type="button" severity="secondary" [outlined]="true" (click)="exportCSV({ fileName: 'products' }).then(done)">Export CSV</button>
                </ng-template>
            </p-data-grid-toolbar>
            <p-data-grid-table-container [style.height.px]="400">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="select" [width]="48"><p-data-grid-selection-checkbox-ui /></p-data-grid-thead-cell>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [width]="column.width" [flex]="column.flex" [minWidth]="column.minWidth">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            @for (field of grid.renderedColumns(); track $index) {
                                @if (field === 'select') {
                                    <p-data-grid-cell [field]="field"><p-data-grid-selection-checkbox-ui /></p-data-grid-cell>
                                } @else {
                                    <p-data-grid-cell [field]="field" />
                                }
                            }
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
        <p class="mt-3 text-sm" style="min-block-size: 1.5rem" role="status">{{ exported() }}</p>
    \`,
    styles: \`
        .items {
            position: absolute;
            z-index: 10;
            display: flex;
            flex-direction: column;
            gap: 0.25rem;
            min-width: 10rem;
            margin-block-start: 0.25rem;
            padding: 0.5rem;
            background: var(--p-data-grid-surface);
            border: 1px solid var(--p-data-grid-border-color);
            border-radius: var(--p-content-border-radius);
            box-shadow: var(--p-overlay-popover-shadow);
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ToolbarDemo {
    readonly plugins = [exportPlugin()];
    readonly rows: Product[] = createProducts(10_000);
    readonly density = signal<DataGridDensity>('standard');
    readonly densities: DataGridDensity[] = ['compact', 'standard', 'comfortable'];
    readonly exported = signal('');
    readonly columns = [
        { field: 'code', title: 'Code', width: 140, flex: undefined, minWidth: undefined, dataType: undefined },
        { field: 'name', title: 'Name', width: undefined, flex: 2, minWidth: 200, dataType: undefined },
        { field: 'category', title: 'Category', width: undefined, flex: 1, minWidth: 150, dataType: undefined },
        { field: 'price', title: 'Price', width: undefined, flex: 1, minWidth: 120, dataType: 'number' as const },
        { field: 'quantity', title: 'Quantity', width: undefined, flex: 1, minWidth: 120, dataType: 'number' as const }
    ];
    readonly done = (result: { fileName: string; rows: number } | null) => this.exported.set(result ? \`\${result.fileName} is ready with \${result.rows.toLocaleString('en-US')} rows.\` : 'No rows to export.');
}`
    };
}
