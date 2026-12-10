import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesTreeNestedChildrenDemo } from '../../demos/features-tree-nested-children-demo';
import { DgFeaturesTreeTreeModeDemo } from '../../demos/features-tree-tree-mode-demo';

@Component({
    selector: 'dg-tree-nested-children-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesTreeNestedChildrenDemo, DgFeaturesTreeTreeModeDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-nested-children-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="nested-children-rows-that-hold-their-children">Rows that hold their children</h3>
            <p>Name the array field with <i>childrenKey</i>. The <a [routerLink]="'/datagrid/tree'" fragment="overview" class="doc-link">overview</a> covers the flat form.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Every nested row needs a <i>dataKey</i> value, unique across the whole tree. A row that is its own ancestor throws an error.</p>
            <h3 id="nested-children-tree-nodes">Tree nodes</h3>
            <p>Set <i>[treeMode]="true"</i> on the root to read the node shape PrimeNG's TreeTable uses, so existing data moves over unchanged.</p>
            <ul>
                <li>The fields of <i>data</i> become the row.</li>
                <li><i>key</i> identifies the row; use <i>dataKey="key"</i>.</li>
                <li><i>leaf: false</i> marks a node whose children load through <i>loadChildren</i>; see <a [routerLink]="'/datagrid/tree'" fragment="lazy" class="doc-link">Loading children on demand</a>.</li>
                <li><i>[(expandedKeys)]</i> is an array of keys, and <i>[(selection)]</i> holds the selected node keys in <i>keys</i>.</li>
            </ul>
            <p>In tree mode each row carries these fields, typed by <i>DataGridTreeRow&lt;TNode&gt;</i>:</p>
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
                            <td><i>_treeLevel</i></td>
                            <td>0 for a root, 1 for its children</td>
                        </tr>
                        <tr>
                            <td><i>_treeHasChildren</i></td>
                            <td>The row has children, or has children still to load</td>
                        </tr>
                        <tr>
                            <td><i>_treeLeaf</i></td>
                            <td>A leaf: no children, and none to load</td>
                        </tr>
                        <tr>
                            <td><i>_treeParentKey</i></td>
                            <td>The key of the parent, null for a root</td>
                        </tr>
                        <tr>
                            <td><i>_treePosInSet</i>, <i>_treeSetSize</i></td>
                            <td>The place among siblings and their count; they follow the sort and the filters</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Open a node and tick a checkbox in the demo: a node's checkbox takes its children with it. See <a [routerLink]="'/datagrid/tree'" fragment="selection" class="doc-link">Pagination and selection</a>.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-tree-mode-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class DgTreeNestedChildrenDoc {
    readonly code1: Code = {
        typescript: `readonly plugins = [treePlugin({ childrenKey: 'children', defaultExpandedDepth: 1 })];
readonly rows = [
    { id: 1, name: 'src', children: [{ id: 2, name: 'index.ts' }, { id: 3, name: 'utils', children: [{ id: 4, name: 'dates.ts' }] }] }
];`
    };
    readonly code2: Code = { typescript: `readonly plugins = [treePlugin({ childrenKey: 'children' })];` };
    readonly code3: Code = { html: `<p-data-grid-root [data]="nodes" dataKey="key" [plugins]="plugins" ariaLabel="Files" [treeMode]="true" selectionMode="multiple" [(expandedKeys)]="expanded" [(selection)]="selected">...</p-data-grid-root>` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts, DataGridRowToggleIconsUI, treePlugin } from '@openng/optimus-ui/datagrid';
import { createFileTree, type FileNode, formatSize, nestFileTree } from '../data/files';

@Component({
    selector: 'data-grid-nested-children-demo',
    imports: [DataGridRowToggleIconsUI, DataGridParts],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Files and folders with nested children">
            <p-data-grid-table-container [style.height.px]="340">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="320"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="size" dataType="number" [flex]="1" [minWidth]="120"><p-data-grid-thead-title>Size</p-data-grid-thead-title></p-data-grid-thead-cell>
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
                            <p-data-grid-cell field="size">{{ item.kind === 'file' ? size(item.size) : '' }}</p-data-grid-cell>
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class NestedChildrenDemo {
    readonly plugins = [treePlugin({ childrenKey: 'children', defaultExpandedDepth: 1 })];
    readonly rows: Array<FileNode & { children?: FileNode[] }> = nestFileTree(createFileTree(300));
    readonly size = formatSize;
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { type DataGridKey, DataGridParts, DataGridRowToggleIconsUI, type DataGridSelection, DataGridSelectionCheckboxUI, type DataGridTreeNode, EMPTY_SELECTION, treePlugin } from '@openng/optimus-ui/datagrid';

interface FileEntry {
    name: string;
    size: string;
    kind: string;
}

const nodes: DataGridTreeNode<FileEntry>[] = [
    {
        key: '0',
        data: { name: 'Documents', size: '75 kb', kind: 'Folder' },
        children: [
            {
                key: '0-0',
                data: { name: 'Work', size: '55 kb', kind: 'Folder' },
                children: [
                    { key: '0-0-0', data: { name: 'Expenses.doc', size: '30 kb', kind: 'Document' } },
                    { key: '0-0-1', data: { name: 'Resume.doc', size: '25 kb', kind: 'Resume' } }
                ]
            },
            { key: '0-1', data: { name: 'Home', size: '20 kb', kind: 'Folder' }, children: [{ key: '0-1-0', data: { name: 'Invoices.txt', size: '20 kb', kind: 'Text' } }] }
        ]
    },
    {
        key: '1',
        data: { name: 'Pictures', size: '150 kb', kind: 'Folder' },
        children: [
            { key: '1-0', data: { name: 'barcelona.jpg', size: '90 kb', kind: 'Picture' } },
            { key: '1-1', data: { name: 'primeng.png', size: '60 kb', kind: 'Picture' } }
        ]
    },
    { key: '2', data: { name: 'Movies', size: '10 mb', kind: 'Folder' }, children: [{ key: '2-0', data: { name: 'Pacino.mp4', size: '5 mb', kind: 'Movie' } }] },
    { key: '3', data: { name: 'Music', size: '12 mb', kind: 'Folder' } }
];

@Component({
    selector: 'data-grid-tree-mode-demo',
    imports: [DataGridRowToggleIconsUI, DataGridSelectionCheckboxUI, DataGridParts],
    standalone: true,
    template: \`
        <p class="status mt-0 mb-3" role="status">{{ openCount() }} {{ openCount() === 1 ? 'node' : 'nodes' }} open, {{ selected().keys.size }} selected.</p>
        <p-data-grid-root [data]="tree" dataKey="key" [plugins]="plugins" ariaLabel="Files as tree nodes" [treeMode]="true" selectionMode="multiple" [(expandedKeys)]="expanded" [(selection)]="selected">
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="260"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="size" [width]="110"><p-data-grid-thead-title>Size</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="kind" [flex]="1" [minWidth]="140"><p-data-grid-thead-title>Kind</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item; tree: tree">
                            <p-data-grid-cell field="name">
                                <div class="flex items-center gap-2">
                                    <p-data-grid-row-toggle><p-data-grid-row-toggle-icons-ui /></p-data-grid-row-toggle>
                                    <p-data-grid-selection-checkbox-ui />
                                    {{ item.name }}
                                </div>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="size" />
                            <p-data-grid-cell field="kind" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class TreeModeDemo {
    readonly plugins = [treePlugin({ childrenKey: 'children' })];
    readonly tree = nodes;
    readonly expanded = signal<readonly DataGridKey[]>(['0']);
    readonly selected = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly openCount = computed(() => this.expanded().length);
}`
    };
}
