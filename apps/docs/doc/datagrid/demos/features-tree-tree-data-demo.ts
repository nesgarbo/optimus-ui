import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts, DataGridRowToggleIconsUI, treePlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createFileTree, formatSize, type FileNode } from '../data/files';

@Component({
    selector: 'data-grid-tree-data-demo',
    imports: [DataGridRowToggleIconsUI, DataGridParts, ButtonDirective],
    standalone: true,
    template: `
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
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesTreeTreeDataDemo {
    readonly plugins = [treePlugin({ parentKey: 'parent', defaultExpandedDepth: 1 })];
    readonly rows: FileNode[] = createFileTree(5_000);
    readonly date = { dateStyle: 'medium' } as const;
    readonly size = formatSize;
}
