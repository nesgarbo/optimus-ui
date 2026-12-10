import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type DataGridKey, DataGridParts, DataGridRowToggleIconsUI, treePlugin } from '@openng/optimus-ui/datagrid';
import { formatSize, type FileNode } from '../data/files';

const ROOTS: FileNode[] = ['Documents', 'Pictures', 'Music'].map((name, i) => ({ id: i + 1, parent: null, name, kind: 'folder', size: 0, modified: new Date(2025, 0, 1), lazy: true }));

@Component({
    selector: 'data-grid-lazy-tree-demo',
    imports: [DataGridRowToggleIconsUI, DataGridParts],
    standalone: true,
    template: `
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
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesTreeLazyTreeDemo {
    readonly plugins = [treePlugin({ parentKey: 'parent', hasChildrenKey: 'lazy' })];
    readonly rows = signal<FileNode[]>(ROOTS);
    readonly size = formatSize;
    private nextId = 100;
    readonly load = (key: DataGridKey) =>
        new Promise<void>((resolve) => {
            setTimeout(() => {
                const children: FileNode[] = Array.from({ length: 4 }, () => ({ id: ++this.nextId, parent: key as number, name: `item-${this.nextId}.txt`, kind: 'file', size: this.nextId * 3, modified: new Date(2025, 5, 1) }));

                this.rows.update((rows) => [...rows, ...children]);
                resolve();
            }, 700);
        });
}
