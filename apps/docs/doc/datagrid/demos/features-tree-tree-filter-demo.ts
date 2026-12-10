import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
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
    template: `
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
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesTreeTreeFilterDemo {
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
}
