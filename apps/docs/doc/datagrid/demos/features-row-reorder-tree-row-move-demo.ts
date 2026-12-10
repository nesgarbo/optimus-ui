import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type DataGridKey, DataGridParts, type DataGridRowMoveEvent, DataGridRowToggleIconsUI, moveTreeRow, treePlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';

interface Folder {
    id: number;
    parent: number | null;
    name: string;
    items: number;
}

const FOLDERS: Folder[] = [
    { id: 1, parent: null, name: 'Projects', items: 4 },
    { id: 2, parent: 1, name: 'Website', items: 12 },
    { id: 3, parent: 2, name: 'Assets', items: 48 },
    { id: 4, parent: 2, name: 'Drafts', items: 7 },
    { id: 5, parent: 1, name: 'Mobile app', items: 21 },
    { id: 6, parent: null, name: 'Finance', items: 3 },
    { id: 7, parent: 6, name: 'Invoices', items: 96 },
    { id: 8, parent: 6, name: 'Receipts', items: 140 },
    { id: 9, parent: null, name: 'Archive', items: 512 }
];

@Component({
    selector: 'data-grid-tree-row-move-demo',
    imports: [DataGridRowToggleIconsUI, DataGridParts, ButtonDirective],
    standalone: true,
    template: `
        <p class="status mt-0 mb-3" role="status">{{ last() }}</p>
        <p-data-grid-root #grid="pDataGrid" [data]="rows()" dataKey="id" [plugins]="plugins" ariaLabel="Folders that can be moved" [reorderableRows]="true" [(expandedKeys)]="expanded" (rowMove)="onMove($event)">
            <p-data-grid-table-container [style.height.px]="400">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="grip" [width]="56">
                                <p-data-grid-thead-title><span class="sr-only">Move</span></p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="1" [minWidth]="150">
                                <p-data-grid-thead-title>Folder</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="items" dataType="number" [width]="80">
                                <p-data-grid-thead-title>Items</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="move" [width]="150">
                                <p-data-grid-thead-title>Move</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows(); let index = index">
                            <p-data-grid-cell field="grip">
                                <p-data-grid-row-reorder />
                            </p-data-grid-cell>
                            <p-data-grid-cell field="name">
                                <div class="flex items-center gap-2">
                                    <p-data-grid-row-toggle>
                                        <p-data-grid-row-toggle-icons-ui />
                                    </p-data-grid-row-toggle>
                                    {{ item.name }}
                                </div>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="items" />
                            <p-data-grid-cell field="move">
                                <span class="flex h-full items-center gap-1">
                                    @for (step of steps; track step.direction) {
                                        <button
                                            pButton
                                            type="button"
                                            severity="secondary"
                                            [text]="true"
                                            size="small"
                                            [iconOnly]="true"
                                            tabindex="-1"
                                            [attr.aria-label]="step.label + ' ' + item.name"
                                            [attr.title]="step.label"
                                            (click)="grid.moveNode(index, step.direction, $event)"
                                        >
                                            @switch (step.direction) {
                                                @case ('up') {
                                                    <i class="pi pi-arrow-up" aria-hidden="true"></i>
                                                }
                                                @case ('down') {
                                                    <i class="pi pi-arrow-down" aria-hidden="true"></i>
                                                }
                                                @case ('in') {
                                                    <i class="pi pi-indent" aria-hidden="true"></i>
                                                }
                                                @case ('out') {
                                                    <i class="pi pi-outdent" aria-hidden="true"></i>
                                                }
                                            }
                                        </button>
                                    }
                                </span>
                            </p-data-grid-cell>
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesRowReorderTreeRowMoveDemo {
    readonly plugins = [treePlugin({ parentKey: 'parent' })];
    readonly rows = signal<Folder[]>(FOLDERS);
    readonly expanded = signal<readonly DataGridKey[]>([1, 2, 6]);
    readonly last = signal('Drag a folder by its handle, or use the buttons.');
    readonly steps = [
        { direction: 'up' as const, label: 'Move up' },
        { direction: 'down' as const, label: 'Move down' },
        { direction: 'in' as const, label: 'Move into the folder above' },
        { direction: 'out' as const, label: 'Move out of its folder' }
    ];

    onMove(event: DataGridRowMoveEvent<Folder>): void {
        const target = this.rows().find((row) => row.id === event.targetKey)?.name;

        this.rows.set(moveTreeRow(this.rows(), event, { dataKey: 'id', parentKey: 'parent' }));

        if (event.position === 'inside') this.expanded.update((keys) => (keys.includes(event.targetKey) ? keys : [...keys, event.targetKey]));

        this.last.set(`${event.data.name} moved ${event.position === 'inside' ? 'into' : event.position} ${target}.`);
    }
}
