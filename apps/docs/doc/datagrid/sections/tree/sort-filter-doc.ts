import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesTreeTreeFilterDemo } from '../../demos/features-tree-tree-filter-demo';

@Component({
    selector: 'dg-tree-sort-filter-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesTreeTreeFilterDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>A sort keeps each child under its parent, and a filter keeps the parents that lead to a match.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-tree-filter-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="sort-filter-sorting">Sorting</h3>
            <p>A sort orders each node's children among themselves, so a department stays above its teams. On a column with an <i>aggregate</i>, a parent sorts by the aggregate it shows. Everything else works as in a flat grid.</p>
            <h3 id="sort-filter-filtering">Filtering</h3>
            <p>
                A filter keeps the matching rows with their ancestors and opens the branches that lead to a match. Any filter works: the <a [routerLink]="'/datagrid/filtering'" fragment="global-filter" class="doc-link">global filter</a>, the filter
                row or <i>filters</i>. Type <i>src</i> in the demo.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>filterMode</i> decides what a matching node keeps. Choose "Only itself" in the demo to compare.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Mode</th>
                            <th>A matching node keeps</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>lenient</i> (default)</td>
                            <td>Everything under it as well, so searching for a folder's name still shows what the folder holds. The node stays open or closed as it was</td>
                        </tr>
                        <tr>
                            <td><i>strict</i></td>
                            <td>Only the rows that match, and their ancestors</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>The mode can change while a filter is on, with <i>configure(&#123; filterMode &#125;)</i> on the plugin's API.</p>
            <p>A filter also changes what a checkbox selects; see <a [routerLink]="'/datagrid/tree'" fragment="selection" class="doc-link">Pagination and selection</a>.</p>
        </app-docsectiontext>
    `
})
export class DgTreeSortFilterDoc {
    readonly code1: Code = { typescript: `readonly plugins = [treePlugin({ parentKey: 'parent', filterMode: 'lenient' })];` };
    readonly code2: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" [globalFilter]="search()" [globalFilterFields]="['name']">...</p-data-grid-root>` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts, DataGridRoot, DataGridRowToggleIconsUI, treePlugin } from '@openng/optimus-ui/datagrid';
import { InputText } from '@openng/optimus-ui/inputtext';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { createFileTree, formatSize, type FileNode } from '../data/files';

type FilterMode = 'lenient' | 'strict';

@Component({
    selector: 'data-grid-tree-filter-demo',
    imports: [DataGridRowToggleIconsUI, DataGridParts, FormsModule, InputText, SelectButton],
    standalone: true,
    template: \`
        <div class="flex flex-wrap items-center gap-3 mb-3">
            <label class="flex items-center gap-2">Search by name <input pInputText type="search" placeholder="for example src" [ngModel]="search()" (ngModelChange)="search.set($event)" /></label>
            <span id="tree-filter-mode">A match keeps</span>
            <p-selectbutton
                class="[--p-togglebutton-color:light-dark(var(--p-surface-600),var(--p-surface-300))]"
                [options]="modes"
                optionLabel="label"
                optionValue="value"
                [allowEmpty]="false"
                [ngModel]="mode()"
                (ngModelChange)="setMode($event)"
                ariaLabelledBy="tree-filter-mode"
            />
        </div>
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Files, filtered by name" [globalFilter]="search()" [globalFilterFields]="['name']">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="170"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="kind" [width]="90"><p-data-grid-thead-title>Kind</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="size" dataType="number" [width]="90"><p-data-grid-thead-title>Size</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
                            <p-data-grid-cell field="name">
                                <div class="flex items-center gap-2">
                                    <p-data-grid-row-toggle><p-data-grid-row-toggle-icons-ui /></p-data-grid-row-toggle>
                                    {{ item.name }}
                                </div>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="kind" />
                            <p-data-grid-cell field="size">{{ item.kind === 'file' ? size(item.size) : '' }}</p-data-grid-cell>
                        </p-data-grid-row>
                        <ng-template pDataGridEmptyDef>No file or folder has that name.</ng-template>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class TreeFilterDemo {
    readonly plugins = [treePlugin({ parentKey: 'parent', filterMode: 'lenient' })];
    readonly rows: FileNode[] = createFileTree(2_000);
    readonly modes: { label: string; value: FilterMode }[] = [
        { label: 'What is under it', value: 'lenient' },
        { label: 'Only itself', value: 'strict' }
    ];
    readonly search = signal('');
    readonly mode = signal<FilterMode>('lenient');
    readonly size = formatSize;
    private readonly root = viewChild.required(DataGridRoot);

    setMode(mode: FilterMode): void {
        this.mode.set(mode);
        this.root().engine.use('tree')?.configure({ filterMode: mode });
    }
}`
    };
}
