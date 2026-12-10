import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesTreeLazyTreeDemo } from '../../demos/features-tree-lazy-tree-demo';

@Component({
    selector: 'dg-tree-lazy-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, DgFeaturesTreeLazyTreeDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-lazy-tree-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="lazy-usage">Usage</h3>
            <p>
                Name a field that is truthy on rows whose children are not loaded in <i>hasChildrenKey</i>, and give the root <i>loadChildren</i>. The first time such a node opens, the grid shows a loading row and calls <i>loadChildren(key)</i>. Add
                the children to <i>data</i> and resolve the promise.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Each child names its parent with the same <i>parentKey</i>. The grid does not write <i>data</i>; the application does.</p>
            <h3 id="lazy-what-the-user-sees">What the user sees</h3>
            <ul>
                <li>A loading row shows the <i>loadingRows</i> label while the promise is pending.</li>
                <li>The children replace it when the promise resolves.</li>
                <li>A node that loaded nothing stops offering the toggle.</li>
                <li>If the promise rejects, the node closes so the user can try again.</li>
            </ul>
            <h3 id="lazy-details">Details</h3>
            <ul>
                <li>The loader runs once per node; opening it again shows the rows already in <i>data</i>.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgTreeLazyDoc {
    readonly code1: Code = {
        typescript: `type Row = Record<string, unknown>;

export class Folders {
    readonly plugins = [treePlugin({ parentKey: 'parent', hasChildrenKey: 'lazy' })];
    readonly rows = signal<Row[]>([{ id: 1, parent: null, name: 'src', kind: 'folder', lazy: true }]);

    readonly load = (key: DataGridKey) =>
        fetch(\`/api/folders/\${key}/children\`)
            .then((response) => response.json() as Promise<Row[]>)
            .then((children) => this.rows.update((rows) => [...rows, ...children]));
}`
    };
    readonly code2: Code = { html: `<p-data-grid-root [data]="rows()" dataKey="id" [plugins]="plugins" [loadChildren]="load" ariaLabel="Folders">...</p-data-grid-root>` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type DataGridKey, DataGridParts, DataGridRowToggleIconsUI, treePlugin } from '@openng/optimus-ui/datagrid';
import { formatSize, type FileNode } from '../data/files';

const ROOTS: FileNode[] = ['Documents', 'Pictures', 'Music'].map((name, i) => ({ id: i + 1, parent: null, name, kind: 'folder', size: 0, modified: new Date(2025, 0, 1), lazy: true }));

@Component({
    selector: 'data-grid-lazy-tree-demo',
    imports: [DataGridRowToggleIconsUI, DataGridParts],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows()" dataKey="id" [plugins]="plugins" ariaLabel="Folders that load their children" [loadChildren]="load">
            <p-data-grid-table-container [style.height.px]="300">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="320"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="size" dataType="number" [flex]="1" [minWidth]="140"><p-data-grid-thead-title>Size</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows()">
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
export class LazyTreeDemo {
    readonly plugins = [treePlugin({ parentKey: 'parent', hasChildrenKey: 'lazy' })];
    readonly rows = signal<FileNode[]>(ROOTS);
    readonly size = formatSize;
    private nextId = 100;
    readonly load = (key: DataGridKey) =>
        new Promise<void>((resolve) => {
            setTimeout(() => {
                const children: FileNode[] = Array.from({ length: 4 }, () => ({ id: ++this.nextId, parent: key as number, name: \`item-\${this.nextId}.txt\`, kind: 'file', size: this.nextId * 3, modified: new Date(2025, 5, 1) }));

                this.rows.update((rows) => [...rows, ...children]);
                resolve();
            }, 700);
        });
}`
    };
}
