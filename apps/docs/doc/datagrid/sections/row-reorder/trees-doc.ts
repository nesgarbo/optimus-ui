import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesRowReorderTreeRowMoveDemo } from '../../demos/features-row-reorder-tree-row-move-demo';

@Component({
    selector: 'dg-row-reorder-trees-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesRowReorderTreeRowMoveDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The grid emits <i>rowMove</i> with the details.</p>
            <h3 id="trees-usage">Usage</h3>
            <p>Drag a folder by its handle onto the middle of another to put it inside, or near the top or bottom edge to put it before or after.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-tree-row-move-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="trees-how-a-move-is-described">How a move is described</h3>
            <p>
                <i>rowMove</i> receives <i>&#123; originalEvent, key, keys, targetKey, position, parentKey, data &#125;</i>, with <i>position</i> <i>before</i>, <i>after</i> or <i>inside</i>. The top quarter of a row drops before it, the bottom
                quarter after it and the middle into it as its last child. A drop onto the node itself or one of its descendants is refused.
            </p>
            <h3 id="trees-keyboard-and-screen-readers">Keyboard and screen readers</h3>
            <p>
                Ctrl or Cmd with Shift and Up or Down move the node before the sibling above or after the one below. Right puts it into the sibling above, Left moves it out after its parent, and the move is announced.
                <i>moveNode(index, direction, event)</i> on the root does the same for buttons, with <i>direction</i> <i>up</i>, <i>down</i>, <i>in</i> or <i>out</i>.
            </p>
            <h3 id="trees-applying-the-move">Applying the move</h3>
            <p>
                The grid does not change the data. <i>moveTreeRow(rows, event, shape)</i> returns the rows with the node moved, for rows with a parent key (<i>&#123; dataKey: 'id', parentKey: 'parent' &#125;</i>) or with children (<i
                    >&#123; dataKey: 'key', childrenKey: 'children' &#125;</i
                >).
            </p>
            <h3 id="trees-moving-several-rows">Moving several rows</h3>
            <p>A drag that starts on a selected row moves every selected row as one block. <i>keys</i> on the event lists them, and <i>moveTreeRow</i> reads it.</p>
            <h3 id="trees-details">Details</h3>
            <ul>
                <li>A sort or a filter blocks the move, as in a flat grid.</li>
                <li>In a right to left grid, Left and Right swap.</li>
                <li>A move the node cannot make is announced with <i>rowCannotMove</i>.</li>
            </ul>
            <h3 id="trees-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/tree'" fragment="overview" class="doc-link">Tree data</a></li>
                <li><a [routerLink]="'/datagrid/row-reorder'" fragment="overview" class="doc-link">Row reorder</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgRowReorderTreesDoc {
    readonly code1: Code = {
        html: `<p-data-grid-root [data]="rows()" dataKey="id" [plugins]="plugins" ariaLabel="Folders" reorderableRows (rowMove)="onMove($event)">
    ...
    <p-data-grid-cell field="grip"><p-data-grid-row-reorder /></p-data-grid-cell>
</p-data-grid-root>`
    };
    readonly code2: Code = {
        typescript: `interface Folder {
    id: number;
    parent: number | null;
    name: string;
}

export class Folders {
    readonly plugins = [treePlugin({ parentKey: 'parent' })];
    readonly rows = signal<Folder[]>([]);

    onMove(event: DataGridRowMoveEvent<Folder>): void {
        this.rows.set(moveTreeRow(this.rows(), event, { dataKey: 'id', parentKey: 'parent' }));
    }
}`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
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
    template: \`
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
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class TreeRowMoveDemo {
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

        this.last.set(\`\${event.data.name} moved \${event.position === 'inside' ? 'into' : event.position} \${target}.\`);
    }
}`
    };
}
