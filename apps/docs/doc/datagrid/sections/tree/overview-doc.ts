import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesTreeTreeDataDemo } from '../../demos/features-tree-tree-data-demo';

@Component({
    selector: 'dg-tree-overview-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesTreeTreeDataDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Every row, parent or child, has its own values, so a folder can show a size and a team a budget.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-tree-data-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="overview-add-the-tree-plugin">Add the tree plugin</h3>
            <p>Add <i>treePlugin()</i> to <i>plugins</i> and name the field that holds the parent's key. A row with no parent in the data is a root. Open a folder in the demo, or use Expand all.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                <i>p-data-grid-row-toggle</i> is the open and close button. Put it in the cell with the names; it indents itself by level. <i>defaultExpandedDepth: 1</i> opens the first level, <i>0</i> opens none and <i>-1</i> opens every level.
                Editing, selection and frozen columns work as usual; see <a [routerLink]="'/datagrid/tree'" fragment="with-features" class="doc-link">The rest of the grid in a tree</a>.
            </p>
            <h3 id="overview-open-and-close-from-code">Open and close from code</h3>
            <p><i>expandAllRows()</i> and <i>collapseAllRows()</i> on the root open and close every node. <i>expandTo(key)</i> opens the ancestors of a node, or of a list of keys, so it shows in the view.</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>expandedKeys</i> holds the keys of the open nodes, such as <i>['0', '0-1']</i>. The <i>[(expandedKeys)]</i> model holds them; set it to open nodes and read it to save them.</p>
            <h3 id="overview-accessibility-and-keyboard">Accessibility and keyboard</h3>
            <p>The root becomes a <i>treegrid</i>, and each row reports its level and whether it is open. The keys are those of <a [routerLink]="'/datagrid/grouping'" fragment="expand" class="doc-link">grouping</a>.</p>
            <h3 id="overview-tree-row-grouping-or-pivot">Tree, row grouping or pivot</h3>
            <p>Use a tree when each row names its parent. See <a [routerLink]="'/datagrid/grouping'" fragment="overview" class="doc-link">Row grouping</a> for the comparison.</p>
            <h3 id="overview-the-tree-pages">The tree pages</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/tree'" fragment="nested-children" class="doc-link">Nested children</a></li>
                <li><a [routerLink]="'/datagrid/tree'" fragment="lazy" class="doc-link">Loading children on demand</a></li>
                <li><a [routerLink]="'/datagrid/tree'" fragment="sort-filter" class="doc-link">Sorting and filtering</a></li>
                <li><a [routerLink]="'/datagrid/tree'" fragment="selection" class="doc-link">Pagination and selection</a></li>
                <li><a [routerLink]="'/datagrid/tree'" fragment="with-features" class="doc-link">The rest of the grid in a tree</a></li>
                <li><a [routerLink]="'/datagrid/row-reorder'" fragment="trees" class="doc-link">Moving nodes</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgTreeOverviewDoc {
    readonly code1: Code = {
        typescript: `readonly plugins = [treePlugin({ parentKey: 'parent', defaultExpandedDepth: 1 })];
readonly rows = [
    { id: 1, parent: null, name: 'src', kind: 'folder' },
    { id: 2, parent: 1, name: 'index.ts', kind: 'file' },
    { id: 3, parent: 1, name: 'utils', kind: 'folder' }
];`
    };
    readonly code2: Code = {
        html: `<p-data-grid-row *pDataGridRowDef="let item of rows">
    <p-data-grid-cell field="name"><p-data-grid-row-toggle />{{ item.name }}</p-data-grid-cell>
</p-data-grid-row>`
    };
    readonly code3: Code = { html: `<button type="button" (click)="grid.expandTo(selectedKey)">Show in tree</button>` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts, DataGridRowToggleIconsUI, treePlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createFileTree, formatSize, type FileNode } from '../data/files';

@Component({
    selector: 'data-grid-tree-data-demo',
    imports: [DataGridRowToggleIconsUI, DataGridParts, ButtonDirective],
    standalone: true,
    template: \`
        <div class="mb-3 flex gap-2">
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="grid.expandAllRows()"><i class="pi pi-chevron-down" aria-hidden="true"></i>Expand all</button>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="grid.collapseAllRows()"><i class="pi pi-chevron-right p-data-grid-icon-flip" aria-hidden="true"></i>Collapse all</button>
        </div>
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Files and folders">
            <p-data-grid-table-container [style.height.px]="400">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="170"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="kind" [width]="90"><p-data-grid-thead-title>Kind</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="size" dataType="number" [width]="90"><p-data-grid-thead-title>Size</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="modified" dataType="date" [format]="date" [flex]="1" [minWidth]="110"><p-data-grid-thead-title>Modified</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
                            <p-data-grid-cell field="name">
                                <p-data-grid-row-toggle><p-data-grid-row-toggle-icons-ui /></p-data-grid-row-toggle>
                                {{ item.name }}
                            </p-data-grid-cell>
                            <p-data-grid-cell field="kind" />
                            <p-data-grid-cell field="size">
                                @if (item.kind === 'file') {
                                    {{ size(item.size) }}
                                }
                            </p-data-grid-cell>
                            <p-data-grid-cell field="modified" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class TreeDataDemo {
    readonly plugins = [treePlugin({ parentKey: 'parent', defaultExpandedDepth: 1 })];
    readonly rows: FileNode[] = createFileTree(5_000);
    readonly date = { dateStyle: 'medium' } as const;
    readonly size = formatSize;
}`
    };
}
