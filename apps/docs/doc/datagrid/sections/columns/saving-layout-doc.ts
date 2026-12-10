import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesColumnsStatePersistenceDemo } from '../../demos/features-columns-state-persistence-demo';

@Component({
    selector: 'dg-columns-saving-layout-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesColumnsStatePersistenceDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="saving-layout-usage">Usage</h3>
            <p>Add <i>statePlugin()</i> to the grid's plugins and <i>stateKey</i> to the root. The grid saves the layout under that key and restores it when the grid starts.</p>
            <p>Resize, move, hide or freeze a column in the demo, then reload the page. Reset clears the stored layout.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-state-persistence-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="saving-layout-holding-the-layout-as-data">Holding the layout as data</h3>
            <p>To own the storage, bind <i>[(columnState)]</i>. Setting it applies the layout to the columns that exist, and every change a user makes writes it back.</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Without the model, <i>getState(['columns']).columns</i> on the root reads the layout and <i>applyState(&#123; version: 2, columns &#125;)</i> applies one; <i>applyState</i> needs <i>statePlugin()</i>.</p>
            <h3 id="saving-layout-saving-more-than-the-columns">Saving more than the columns</h3>
            <p>
                The same key also saves the sort, the filters, the grouping, the selection and more. See <a [routerLink]="'/datagrid/more'" fragment="state-persistence" class="doc-link">State persistence</a> for <i>stateSections</i>,
                <i>stateRestore</i>, <i>clearState()</i> and saved views.
            </p>
            <h3 id="saving-layout-details">Details</h3>
            <ul>
                <li>A change is saved about 250 ms later.</li>
                <li><i>columnState</i> wins over a stored layout, and so does any value the page gives itself.</li>
                <li>A column whose header cell registers after the first render is not restored.</li>
                <li>The rest is in <a [routerLink]="'/datagrid/reference'" fragment="columns" class="doc-link">Layout details</a>.</li>
            </ul>
            <h3 id="saving-layout-api">API</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Where</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>stateKey</i></td>
                            <td>Root input</td>
                            <td>The key the layout is saved under; needs <i>statePlugin()</i></td>
                        </tr>
                        <tr>
                            <td><i>stateStorage</i></td>
                            <td>Root input</td>
                            <td><i>'local'</i> (default), <i>'session'</i>, or an object with <i>get</i> and <i>set</i></td>
                        </tr>
                        <tr>
                            <td><i>columnState</i></td>
                            <td>Root model</td>
                            <td>The layout as data: one <i>&#123; field, width, frozen, hidden, position &#125;</i> per column, with no functions; bind it with <i>[(columnState)]</i></td>
                        </tr>
                        <tr>
                            <td><i>getState()</i></td>
                            <td>Root</td>
                            <td><i>(['columns'])</i> returns a snapshot whose <i>columns</i> is the current layout</td>
                        </tr>
                        <tr>
                            <td><i>applyState()</i></td>
                            <td>Root</td>
                            <td><i>(&#123; version: 2, columns &#125;)</i> applies a layout; needs <i>statePlugin()</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="saving-layout-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/more'" fragment="state-persistence" class="doc-link">State Persistence</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="toggle" class="doc-link">Show and Hide</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="frozen" class="doc-link">Frozen Columns</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgColumnsSavingLayoutDoc {
    readonly code1: Code = {
        typescript: `import { statePlugin } from '@primeui/angular-datagrid';

export class Products {
    readonly plugins = [statePlugin()];
}`
    };
    readonly code2: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products" [plugins]="plugins" stateKey="products-grid">...</p-data-grid-root>` };
    readonly code3: Code = {
        typescript: `export class ProductsPage {
    readonly layout = signal<readonly DataGridColumnState[] | undefined>(undefined);
}`
    };
    readonly code4: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products" [(columnState)]="layout">...</p-data-grid-root>` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { columnReorderPlugin, columnResizePlugin, DataGridParts, DataGridSortIconsUI, type DataGridStateSection, type DataGridStateSnapshot, statePlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-state-persistence-demo',
    imports: [DataGridParts, ButtonDirective, DataGridSortIconsUI],
    standalone: true,
    template: \`
        <div class="flex flex-wrap items-center gap-2 mb-3">
            <span class="basis-full text-sm text-muted-color">Resize, move, hide or freeze a column and sort, then reload the page: the layout is restored before the first render.</span>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="grid.setColumnFrozen('name', 'start')">Freeze Name</button>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="grid.setColumnsHidden(['category'], true)">Hide Category</button>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="reset(grid)">Reset</button>
        </div>
        <p class="saved mb-3 text-sm" role="status">{{ saved() }}</p>
        <p-data-grid-root
            #grid="pDataGrid"
            [data]="rows"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="Products with a layout that is saved"
            [reorderableColumns]="true"
            [resizableColumns]="true"
            stateKey="primeui-datagrid-demo-columns"
            stateStorage="local"
            [stateSections]="sections"
            [(sort)]="sort"
            (stateChange)="saved.set(describe($event))"
            (stateRestore)="saved.set('Restored from the last visit: ' + describe($event))"
            (stateSaveError)="saved.set('Not saved: the browser refused the write. The layout stays as it is until the page is reloaded.')"
        >
            <p-data-grid-table-container [style.height.px]="340">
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
                                    <p-data-grid-column-resizer />
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class StatePersistenceDemo {
    readonly plugins = [columnResizePlugin(), columnReorderPlugin(), statePlugin()];
    readonly rows: Product[] = createProducts(10_000);
    readonly sections: readonly DataGridStateSection[] = ['columns', 'sort', 'filters'];
    readonly sort = signal<readonly { field: string; order: 1 | -1 }[]>([]);
    readonly saved = signal('Nothing changed yet.');
    readonly columns = [
        { field: 'code', title: 'Code', width: 130, dataType: undefined },
        { field: 'name', title: 'Name', width: 200, dataType: undefined },
        { field: 'category', title: 'Category', width: 150, dataType: undefined },
        { field: 'price', title: 'Price', width: 120, dataType: 'number' as const },
        { field: 'quantity', title: 'Quantity', width: 120, dataType: 'number' as const },
        { field: 'status', title: 'Status', width: 140, dataType: undefined }
    ];

    describe(state: DataGridStateSnapshot): string {
        const hidden = (state.columns ?? []).filter((column) => column.hidden).length;
        const sort = (state.sort ?? []).map((rule) => \`\${rule.field} \${rule.order > 0 ? 'up' : 'down'}\`).join(', ');

        return \`Saved: \${state.columns?.length ?? 0} columns, \${hidden} hidden, sort \${sort || 'none'}.\`;
    }

    reset(grid: { applyState(snapshot: DataGridStateSnapshot): void; clearState(): void }): void {
        grid.clearState();
        grid.applyState({ version: 2, columns: this.columns.map((column, position) => ({ field: column.field, width: column.width, frozen: false, hidden: false, position })) });
        this.sort.set([]);
    }
}`
    };
}
