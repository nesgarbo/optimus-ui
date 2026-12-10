import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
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
    template: `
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
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesTreeTreeModeDemo {
    readonly plugins = [treePlugin({ childrenKey: 'children' })];
    readonly tree = nodes;
    readonly expanded = signal<readonly DataGridKey[]>(['0']);
    readonly selected = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly openCount = computed(() => this.expanded().length);
}
