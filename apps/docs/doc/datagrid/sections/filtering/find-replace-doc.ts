import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesFilteringFindReplaceDemo } from '../../demos/features-filtering-find-replace-demo';
import { DgFeaturesFilteringFindPagingGroupsDemo } from '../../demos/features-filtering-find-paging-groups-demo';

@Component({
    selector: 'dg-filtering-find-replace-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesFilteringFindReplaceDemo, DgFeaturesFilteringFindPagingGroupsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Filtering removes rows; finding leaves them where they are. Use find when the position of a row matters, and replace to fix a misspelled brand in every cell with one action.</p>
            <h3 id="find-replace-usage">Usage</h3>
            <p>
                Add <i>searchPlugin()</i> from <i>&#64;primeui/angular-datagrid</i> to the root's <i>plugins</i>, then call the root's methods from a custom search box. The grid draws no search box. The demo's toolbar calls the methods from its own
                inputs and buttons.
            </p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-find-replace-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Type in Find and the matches are marked. Press Enter for the next match and Shift with Enter for the previous one. Type in Replace with, then press Replace or Replace all.</p>
            <h3 id="find-replace-methods">Methods</h3>
            <ul>
                <li>
                    <i>search(query, options)</i> finds the cells whose text contains <i>query</i> and returns how many. <i>caseSensitive</i>, <i>wholeCell</i> and <i>fields</i> narrow it, and in a tree <i>expand: true</i> opens the parents of every
                    match first. The query can be an expression, <i>(&#123; field, value, text, key &#125;) =&gt; boolean</i>.
                </li>
                <li><i>searchNext()</i> and <i>searchPrevious()</i> make the next or previous match current and scroll it into view.</li>
                <li><i>searchState()</i> is a signal with the <i>count</i> of matches and the <i>index</i> of the current one, for a counter such as "3 of 12".</li>
                <li><i>replaceMatch(text)</i> and <i>replaceAllMatches(text)</i> write the text in place of the matched part, in editable cells only. Both return <i>&#123; applied, skipped, rejected &#125;</i>.</li>
                <li><i>clearSearch()</i> takes the marks away.</li>
            </ul>
            <h3 id="find-replace-pages-and-groups">Pages and groups</h3>
            <p>Find looks at every row the view holds: rows on other pages and inside closed groups count as matches. Stepping to a match goes to its page and opens the group that holds it.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-find-paging-groups-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="find-replace-large-grids">Large grids</h3>
            <p>A search reads the formatted text of every cell it looks in. Past two million cells it reads a few milliseconds at a time, so typing and scrolling keep working and the count fills in as rows are read.</p>
            <p>On a very wide grid, pass <i>fields</i> to search fewer columns.</p>
            <h3 id="find-replace-highlights">Highlights</h3>
            <p>
                The grid paints the matched text through the CSS Custom Highlight API, as <i>::highlight(p-data-grid-search)</i> and <i>::highlight(p-data-grid-search-current)</i>. The colors are the <i>--p-data-grid-search-background</i> and
                <i>--p-data-grid-search-current-background</i> tokens.
            </p>
            <h3 id="find-replace-details">Details</h3>
            <ul>
                <li>The focus stays in the search box when <i>searchNext()</i> or <i>searchPrevious()</i> makes a cell active, so Enter can be pressed again.</li>
                <li>With a server data mode the search keeps reading the rows the grid holds and does not change the page or open groups.</li>
                <li>A new search or <i>clearSearch()</i> stops the one in progress, and <i>replaceAllMatches</i> writes nothing until every match is known.</li>
            </ul>
            <h3 id="find-replace-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="global-filter" class="doc-link">Global filter</a></li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="filter-row" class="doc-link">Filter row</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgFilteringFindReplaceDoc {
    readonly code1: Code = { typescript: `readonly plugins = [searchPlugin()];` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { applyCellChanges, type DataGridCellEditEvent, DataGridParts, type DataGridRoot, editingPlugin, historyPlugin, searchPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputText } from '@openng/optimus-ui/inputtext';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-find-replace-demo',
    imports: [DataGridParts, ButtonDirective, Checkbox, InputText, FormsModule],
    standalone: true,
    template: \`
        <div class="flex flex-col gap-2 mb-3" role="search" aria-label="Find and replace in the products">
            <div class="flex flex-wrap items-center gap-3">
                <input pInputText #find type="search" placeholder="Find" aria-label="Find" (input)="run(grid, find.value)" (keydown.enter)="step(grid, $event)" />
                <label class="flex items-center gap-1" for="find-replace-case"
                    ><p-checkbox inputId="find-replace-case" [binary]="true" [ngModel]="caseSensitive()" (ngModelChange)="caseSensitive.set($event); run(grid, find.value)" /> Match case</label
                >
                <button pButton type="button" severity="secondary" [outlined]="true" (click)="grid.searchPrevious()" [disabled]="!grid.searchState().count">Previous</button>
                <button pButton type="button" severity="secondary" [outlined]="true" (click)="grid.searchNext()" [disabled]="!grid.searchState().count">Next</button>
                <span aria-live="polite">{{ counter(grid) }}</span>
            </div>
            <div class="flex flex-wrap items-center gap-3">
                <input pInputText #replacement type="text" placeholder="Replace with" aria-label="Replace with" />
                <button pButton type="button" severity="secondary" [outlined]="true" (click)="replace(grid, replacement.value, false)" [disabled]="grid.searchState().index < 0">Replace</button>
                <button pButton type="button" severity="secondary" [outlined]="true" (click)="replace(grid, replacement.value, true)" [disabled]="!grid.searchState().count">Replace all</button>
                <button pButton type="button" severity="secondary" [outlined]="true" (click)="expensive(grid)">Prices over 500</button>
                <button pButton type="button" severity="secondary" [outlined]="true" (click)="grid.undo()">Undo</button>
            </div>
        </div>
        <p class="mb-3">{{ status() }}</p>
        <p-data-grid-root #grid="pDataGrid" [data]="rows()" dataKey="id" [plugins]="plugins" ariaLabel="Products to search" editMode="cell" editTrigger="dblclick" (cellEdit)="onCellEdit($event)">
            <p-data-grid-table-container [style.height.px]="360">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="150" [editable]="true">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="110">
                                <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="brand" [flex]="1" [minWidth]="110" [editable]="true">
                                <p-data-grid-thead-title>Brand</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="100" [editable]="true">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FindReplaceDemo {
    readonly plugins = [editingPlugin(), searchPlugin(), historyPlugin()];
    readonly rows = signal<Product[]>(createProducts(2_000));
    readonly caseSensitive = signal(false);
    readonly message = signal('');
    readonly status = computed(() => this.message() || 'Type to find; the rows stay as they are. Category is not editable, so Replace skips its matches.');

    run(grid: DataGridRoot<Product>, text: string): void {
        if (text) grid.search(text, { caseSensitive: this.caseSensitive() });
        else grid.clearSearch();

        this.message.set('');
    }

    step(grid: DataGridRoot<Product>, event: Event): void {
        if ((event as KeyboardEvent).shiftKey) grid.searchPrevious();
        else grid.searchNext();
    }

    expensive(grid: DataGridRoot<Product>): void {
        grid.search(({ field, value }) => field === 'price' && (value as number) > 500);
        grid.searchNext();
    }

    replace(grid: DataGridRoot<Product>, text: string, all: boolean): void {
        const result = all ? grid.replaceAllMatches(text) : grid.replaceMatch(text);

        this.message.set(\`Replaced \${result.applied}\${result.skipped ? \`, skipped \${result.skipped} that cannot be edited\` : ''}\${result.rejected ? \`, refused \${result.rejected}\` : ''}.\`);

        if (!all) grid.searchNext();
    }

    counter(grid: DataGridRoot<Product>): string {
        const { count, index } = grid.searchState();

        return count === 0 ? 'No matches' : index < 0 ? \`\${count} \${count === 1 ? 'match' : 'matches'}\` : \`\${index + 1} of \${count}\`;
    }

    onCellEdit(event: DataGridCellEditEvent): void {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
    }
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridGroupLabelUI, DataGridParts, type DataGridRoot, groupPlugin, paginationPlugin, searchPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';

interface Item {
    id: number;
    k: string;
    name: string;
}

@Component({
    selector: 'data-grid-find-paging-groups-demo',
    imports: [DataGridParts, DataGridGroupLabelUI, ButtonDirective, InputText],
    standalone: true,
    template: \`
        <div class="flex flex-wrap items-center gap-3 mb-2" role="search" aria-label="Find in the paged rows">
            <input pInputText #pagedFind type="search" placeholder="Find" aria-label="Find" (input)="run(paged, pagedFind.value)" (keydown.enter)="step(paged, $event)" />
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="paged.searchNext()" [disabled]="!paged.searchState().count">Next</button>
            <span aria-live="polite">{{ counter(paged) }}</span>
            <span>Page {{ page() + 1 }} of 4</span>
        </div>
        <p-data-grid-root #paged="pDataGrid" [data]="rows" dataKey="id" [plugins]="pagedPlugins" ariaLabel="Paged rows to search" [paginator]="true" [(page)]="page" [rows]="3">
            <p-data-grid-table-container [style.height.px]="200">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="k" [width]="80">
                                <p-data-grid-thead-title>Group</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="1" [minWidth]="140">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="k" />
                            <p-data-grid-cell field="name" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
        <div class="h-6"></div>
        <div class="flex flex-wrap items-center gap-3 mb-2" role="search" aria-label="Find in the grouped rows">
            <input pInputText #groupedFind type="search" placeholder="Find" aria-label="Find" (input)="run(grouped, groupedFind.value)" (keydown.enter)="step(grouped, $event)" />
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="grouped.searchNext()" [disabled]="!grouped.searchState().count">Next</button>
            <span aria-live="polite">{{ counter(grouped) }}</span>
            <span>{{ open().length }} of 2 groups open</span>
        </div>
        <p-data-grid-root #grouped="pDataGrid" [data]="rows" dataKey="id" [plugins]="groupedPlugins" ariaLabel="Grouped rows to search" [groupRowsBy]="['k']" [(expandedGroups)]="open">
            <p-data-grid-table-container [style.height.px]="280">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="k" [width]="120">
                                <p-data-grid-thead-title>Group</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="1" [minWidth]="140">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="k" />
                            <p-data-grid-cell field="name" />
                        </p-data-grid-row>
                        <ng-template pDataGridGroupRowDef>
                            <p-data-grid-group-row>
                                <p-data-grid-group-label-ui />
                            </p-data-grid-group-row>
                        </ng-template>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FindPagingGroupsDemo {
    readonly pagedPlugins = [paginationPlugin(), searchPlugin()];
    readonly groupedPlugins = [groupPlugin(), searchPlugin()];
    readonly rows = Array.from({ length: 12 }, (_, i) => ({ id: i + 1, k: i % 2 === 0 ? 'A' : 'B', name: i % 3 === 0 ? \`needle \${i}\` : \`hay \${i}\` }));
    readonly page = signal(0);
    readonly open = signal<readonly string[]>([]);

    run(grid: DataGridRoot<Item>, text: string): void {
        if (text) grid.search(text);
        else grid.clearSearch();
    }

    step(grid: DataGridRoot<Item>, event: Event): void {
        if (event instanceof KeyboardEvent && event.shiftKey) grid.searchPrevious();
        else grid.searchNext();
    }

    counter(grid: DataGridRoot<Item>): string {
        const { count, index } = grid.searchState();

        return count === 0 ? 'No matches' : index < 0 ? \`\${count} \${count === 1 ? 'match' : 'matches'}\` : \`\${index + 1} of \${count}\`;
    }
}`
    };
}
