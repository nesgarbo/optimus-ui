import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesColumnsStatePersistenceDemo } from '../../demos/features-columns-state-persistence-demo';
import { DgFeaturesStatePersistenceSavedViewsDemo } from '../../demos/features-state-persistence-saved-views-demo';

@Component({
    selector: 'dg-more-state-persistence-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesColumnsStatePersistenceDemo, DgFeaturesStatePersistenceSavedViewsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Set <i>stateKey</i> and the grid saves to browser storage and restores it on the next visit, with no other code. Use <i>getState()</i> and <i>applyState()</i> to send the same snapshot elsewhere, such as saved views, a shared link or
                a server profile.
            </p>
            <h3 id="state-persistence-remember-it-automatically">Remember it automatically</h3>
            <p>Add <i>statePlugin()</i> to <i>plugins</i> and a <i>stateKey</i>, any string that names this grid. The grid saves shortly after the last change and when it is destroyed, and restores the state as it starts.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                <i>statePlugin()</i> brings <i>stateKey</i>, <i>stateStorage</i>, <i>stateRestore</i>, <i>stateChange</i>, <i>applyState()</i> and <i>clearState()</i>; without it they are ignored. <i>getState()</i> and a bound <i>columnState</i> work
                without it.
            </p>
            <p>Resize a column, move another, hide Category or freeze Name, and sort. Reload the page and the layout comes back before the first rows are drawn. Reset forgets the saved state.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-state-persistence-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h4>When a write fails</h4>
            <p>If the storage refuses a write, the grid keeps working and emits <i>(stateSaveError)</i> with <i>&#123; key, error &#125;</i>, so the application can tell the user the layout will not survive a reload.</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h4>What is saved</h4>
            <p><i>stateSections</i> chooses what is saved. It defaults to <i>columns</i>, <i>sort</i> and <i>filters</i>.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Section</th>
                            <th>What it holds</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>columns</i></td>
                            <td>width, order, frozen edge and visibility of each column</td>
                        </tr>
                        <tr>
                            <td><i>sort</i></td>
                            <td>the sort columns and directions</td>
                        </tr>
                        <tr>
                            <td><i>filters</i></td>
                            <td>the column filters and the filter query across columns</td>
                        </tr>
                        <tr>
                            <td><i>globalFilter</i></td>
                            <td>the text of the global search</td>
                        </tr>
                        <tr>
                            <td><i>pagination</i></td>
                            <td>the page and the rows per page</td>
                        </tr>
                        <tr>
                            <td><i>selection</i></td>
                            <td>the selected rows and ranges</td>
                        </tr>
                        <tr>
                            <td><i>expansion</i></td>
                            <td>open tree nodes and open detail panels</td>
                        </tr>
                        <tr>
                            <td><i>grouping</i></td>
                            <td><i>groupRowsBy</i> and the open groups</td>
                        </tr>
                        <tr>
                            <td><i>density</i></td>
                            <td>compact, standard or comfortable</td>
                        </tr>
                        <tr>
                            <td><i>plugins</i></td>
                            <td>the state of plugins that keep one, see Plugin state</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>A section applies only when the grid has the feature for it: stored groups need the group plugin, stored filters the filter plugin.</p>
            <p>Selected rows are stored by their keys, so the <i>dataKey</i> must identify the same rows next time.</p>
            <h4>Where it is stored</h4>
            <p><i>stateStorage</i> is <i>'local'</i> (the default, which survives closing the browser), <i>'session'</i>, or an object with synchronous <i>get(key)</i> and <i>set(key, value)</i>, and optionally <i>remove(key)</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Storage that is missing, blocked or full is ignored, so the option is safe on the server and in private browsing. For a server profile use <i>stateChange</i> and <i>applyState</i>.</p>
            <h4>State on the server</h4>
            <p>
                The server draws the first render, so a state it should show must reach it first. Pass a snapshot as <i>[initialState]</i>, or a <i>stateStorage</i> whose <i>get</i> answers at once, such as one backed by the request's cookies; both
                need <i>statePlugin()</i>. <i>'local'</i>, <i>'session'</i> and a storage that answers later are read in the browser only.
            </p>
            <p>A model given a starting value, such as <i>[(sort)]</i> or <i>[(page)]</i>, sets that one value on the client; <i>[initialState]</i> restores a saved snapshot, works on the server and needs <i>statePlugin()</i>.</p>
            <h4>Personal data in saved state</h4>
            <p>
                With <i>stateKey</i>, the grid writes the sections of <i>stateSections</i> to storage as JSON. <i>filters</i> (on by default), <i>globalFilter</i>, <i>selection</i> and <i>expansion</i> can hold what a user typed or which records they
                worked with. With <i>'local'</i> storage that text stays in the browser after the tab closes and after sign-out, and the next user of the profile gets it restored.
            </p>
            <p>Where this can be personal or confidential:</p>
            <ul>
                <li>Keep the state for the tab only with <i>stateStorage="session"</i>, or pass a custom storage that keeps it in memory or with the signed-in user's profile.</li>
                <li>Leave the sections out: <i>[stateSections]="['columns', 'sort']"</i> writes no filter value.</li>
                <li>
                    On sign-out, call <i>clearState()</i> on the <i>p-data-grid-root</i> component, from <i>viewChild</i>, for every mounted grid with a key. It removes what the key stored; for a grid that is not mounted, remove the key from the
                    storage directly.
                </li>
            </ul>
            <h4>When stored state and the inputs disagree</h4>
            <p>A value the page binds itself wins over the stored one, and the stored state fills in only what the template leaves at its default. A stored sort on a field no column has any more is dropped.</p>
            <h4>Know when something was restored, and reset it</h4>
            <p>
                <i>stateRestore</i> is called once, after a stored state was read and applied, with the snapshot that was read; it is not called on a first visit. <i>clearState()</i> on the root forgets what is stored under the key, for a reset
                button. The grid keeps what it shows, so reset the columns as well if the button should change the screen, as the demo does with <i>applyState</i>.
            </p>
            <h3 id="state-persistence-handle-it-by-hand">Handle it by hand</h3>
            <p>
                <i>getState(sections?)</i> returns a snapshot, every section by default. <i>applyState(snapshot)</i> puts the sections a snapshot holds back, bound models included, without firing user events such as <i>sortEvent</i>.
                <i>applyState()</i> needs <i>statePlugin()</i>; <i>getState()</i> does not.
            </p>
            <p>Sort the grid, search for "watch", set the density to compact, clear Show Category and press Save this view. Change everything back, save another view, and press Open view 1.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-saved-views-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code5" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                A snapshot is JSON apart from dates, bigints and non-finite numbers. <i>serializeGridState</i> keeps them, and <i>parseGridState</i> returns a snapshot or <i>null</i> and drops malformed sections, so text from a URL or a server cannot
                break the grid.
            </p>
            <h4>Follow changes with stateChange</h4>
            <p>The root emits <i>stateChange</i> with the sections of <i>stateSections</i> once a change settles, with or without <i>stateKey</i>; it needs <i>statePlugin()</i>. Write them to a store or to the URL:</p>
        </app-docsectiontext>
        <app-code [code]="code6" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code7" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h4>Entries for fields the grid no longer has</h4>
            <p>
                A state restored with <i>applyState</i> leaves out entries that name a column the grid does not have, such as a sort, a filter, a group level or a pivot, and warns once. A state read from <i>stateKey</i> holds such entries back
                instead, and applies them when the column or the match function registers. <i>parseGridState(text, &#123; skipped &#125;)</i> reports the filter entries it dropped.
            </p>
            <h4>Versions</h4>
            <p>The snapshot has a <i>version</i>. State saved by an earlier version is read as its columns, sort and filters, so an upgrade does not break saved views, but a section added since will be missing.</p>
            <h3 id="state-persistence-the-column-layout-as-a-model">The column layout as a model</h3>
            <p>
                <i>[(columnState)]</i> is the layout alone as JSON: <i>&#123; field, width, frozen, hidden, position &#125;</i> for each column. <i>getState(['columns'])</i> and <i>applyState(&#123; version: 2, columns &#125;)</i> do the same without
                the model; see <a [routerLink]="'/datagrid/columns'" fragment="saving-layout" class="doc-link">Saving the column layout</a>.
            </p>
            <h3 id="state-persistence-plugin-state">Plugin state</h3>
            <p>
                A custom plugin keeps state across visits with <i>persistState(&#123; save, restore &#125;)</i>. It goes in the <i>plugins</i> section of <i>getState()</i> and <i>applyState()</i>, and of <i>stateKey</i> when
                <i>stateSections</i> lists <i>plugins</i>. <i>save</i> returns JSON data, <i>restore</i> must check what it gets, and <i>stateChanged()</i> tells the grid the state changed; see
                <a [routerLink]="'/datagrid/reference'" fragment="plugins" class="doc-link">Plugins</a>.
            </p>
            <p>The pivot plugin keeps its state this way: list <i>plugins</i> in <i>stateSections</i> to restore a pivot with the grid.</p>
            <h3 id="state-persistence-details">Details</h3>
            <ul>
                <li>Pinned rows are not saved: <i>frozenValue</i> rows come from the application, and <i>frozen.set</i> pins are released on reload.</li>
                <li>Columns that register after the first render are not restored; declare them up front or apply the layout with <i>applyState</i>.</li>
                <li>Values aggregated with a function are not saved with a pivot.</li>
                <li>What the grid starts with is not reported by the change callback.</li>
                <li><i>[initialState]</i> wins over a <i>stateStorage</i> read on the server.</li>
            </ul>
            <h3 id="state-persistence-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/columns'" fragment="overview" class="doc-link">Columns</a></li>
                <li><a [routerLink]="'/datagrid/toolbar'" fragment="toolbar" class="doc-link">Toolbar</a></li>
                <li><a [routerLink]="'/datagrid/reference'" fragment="events" class="doc-link">Events</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgMoreStatePersistenceDoc {
    readonly code1: Code = {
        typescript: `import { statePlugin } from '@primeui/angular-datagrid';

export class Products {
    readonly plugins = [statePlugin()];
}`
    };
    readonly code2: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products" [plugins]="plugins" stateKey="products-grid" [stateSections]="['columns', 'sort', 'filters']"> ... </p-data-grid-root>` };
    readonly code3: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" stateKey="products-grid" (stateSaveError)="notSaved($event)"> ... </p-data-grid-root>` };
    readonly code4: Code = {
        typescript: `readonly storage: DataGridStateStorage = {
    get: (key) => this.saved.get(key) ?? null,
    set: (key, value) => void this.saved.set(key, value),
    remove: (key) => void this.saved.delete(key)
};
private readonly saved = new Map<string, string>();`
    };
    readonly code5: Code = {
        typescript: `import { DataGridRoot, parseGridState, serializeGridState } from '@primeui/angular-datagrid';

export function saveView(grid: DataGridRoot): string {
    return serializeGridState(grid.getState(['columns', 'sort', 'filters', 'grouping']));
}

export function openView(grid: DataGridRoot, text: string): void {
    const state = parseGridState(text);

    if (state) grid.applyState(state);
}`
    };
    readonly code6: Code = {
        typescript: `export class Products {
    readonly plugins = [statePlugin()];

    onStateChange(state: DataGridStateSnapshot): void {
        history.replaceState(null, '', \`#\${encodeURIComponent(serializeGridState(state))}\`);
    }
}`
    };
    readonly code7: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products" [plugins]="plugins" [stateSections]="['sort', 'filters']" (stateChange)="onStateChange($event)"> ... </p-data-grid-root>` };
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
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { type DataGridDensity, DataGridParts, type DataGridRoot, DataGridSortIconsUI, parseGridState, serializeGridState, statePlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputText } from '@openng/optimus-ui/inputtext';
import { createProducts, type Product } from '../data/products';

interface SavedView {
    name: string;
    text: string;
}

@Component({
    selector: 'data-grid-saved-views-demo',
    imports: [DataGridParts, DataGridSortIconsUI, FormsModule, ButtonDirective, Checkbox, InputText],
    standalone: true,
    template: \`
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Products with saved views" [initialState]="startView" [globalFilterFields]="['name', 'category']">
            <p-data-grid-toolbar ariaLabel="View settings" class="flex flex-wrap items-center gap-3 mb-3">
                <ng-template pDataGridToolbarDef let-globalFilter="globalFilter" let-setGlobalFilter="setGlobalFilter" let-density="density" let-setDensity="setDensity" let-isVisible="isVisible" let-toggle="toggle">
                    <input pInputText type="search" placeholder="Search" aria-label="Search" [ngModel]="globalFilter" (ngModelChange)="setGlobalFilter($event)" />
                    <div role="group" aria-label="Density" class="flex gap-1">
                        @for (option of densities; track option) {
                            <button pButton type="button" severity="secondary" [outlined]="density !== option" [attr.aria-pressed]="density === option" (click)="setDensity(option)">{{ option }}</button>
                        }
                    </div>
                    <label class="flex items-center gap-2"><p-checkbox [binary]="true" [ngModel]="isVisible('category')" (onChange)="toggle($event.originalEvent, 'category')" /> Show Category</label>
                </ng-template>
            </p-data-grid-toolbar>
            <p-data-grid-table-container [style.height.px]="300">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="180">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="140">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="110" [format]="money">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
        <div class="flex flex-wrap items-center gap-2 mt-3">
            <button pButton type="button" (click)="save(grid)">Save this view</button>
            @for (view of views(); track view.name) {
                <button pButton type="button" severity="secondary" [outlined]="true" (click)="open(grid, view)">Open {{ view.name }}</button>
            }
        </div>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SavedViewsDemo {
    readonly plugins = [statePlugin()];
    readonly startView = { version: 2 as const, sort: [{ field: 'price', order: -1 as const }] };
    readonly rows: Product[] = createProducts(1_000);
    readonly densities: DataGridDensity[] = ['compact', 'standard', 'comfortable'];
    readonly money = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } as const;
    readonly views = signal<SavedView[]>([]);

    save(grid: DataGridRoot<Product>): void {
        const view = { name: \`view \${this.views().length + 1}\`, text: serializeGridState(grid.getState(['columns', 'sort', 'globalFilter', 'density'])) };

        this.views.update((views) => [...views, view]);
    }

    open(grid: DataGridRoot<Product>, view: SavedView): void {
        const state = parseGridState(view.text);

        if (state) grid.applyState(state);
    }
}`
    };
}
