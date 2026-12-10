import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesRowReorderRowDragBetweenGridsDemo } from '../../demos/features-row-reorder-row-drag-between-grids-demo';

@Component({
    selector: 'dg-row-reorder-between-grids-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesRowReorderRowDragBetweenGridsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Drag rows from one grid into another, such as tickets from a backlog into a sprint.</p>
            <h3 id="between-grids-usage">Usage</h3>
            <p>Drag a row by its grip to the other board. Without a pointer, select rows with Space and press Move selected.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-row-drag-between-grids-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                <i>p-data-grid-row-drag-source</i> is the grip. A grid with <i>acceptDrop</i> and <i>rowDropPlugin()</i> takes the drop and emits <i>rowDrop</i> with the rows, the row they landed by, <i>position</i> and <i>index</i>. The grid they
                came from emits <i>rowDragEnd</i>; neither grid writes <i>data</i>.
            </p>
            <h3 id="between-grids-moving-and-copying">Moving and copying</h3>
            <p>
                <i>source</i> is <i>grid</i> for another grid, <i>self</i> for the grid's own rows and <i>text</i> for plain text from outside. A drop moves the rows; holding Alt on macOS or Ctrl elsewhere copies them, which
                <i>dropEffect</i> reports. Give copied rows new keys.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="between-grids-keyboard-and-screen-readers">Keyboard and screen readers</h3>
            <p>Drag and drop has no keyboard path, so the grip is hidden from assistive technology. Offer a button that does what a drop does, as the demo does with Move selected.</p>
            <h3 id="between-grids-details">Details</h3>
            <ul>
                <li>The drag carries the rows as JSON and as tab separated text.</li>
                <li>Only the key and the visible columns leave the page.</li>
                <li>Rows from another window have <i>external</i> set; check them like any input.</li>
            </ul>
            <h3 id="between-grids-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/row-reorder'" fragment="overview" class="doc-link">Row reorder</a></li>
                <li><a [routerLink]="'/datagrid/row-reorder'" fragment="trees" class="doc-link">Trees</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgRowReorderBetweenGridsDoc {
    readonly code1: Code = { typescript: `readonly plugins = [rowDropPlugin()];` };
    readonly code2: Code = {
        html: `<p-data-grid-root [data]="backlog()" dataKey="id" [plugins]="plugins" selectionMode="multiple" [acceptDrop]="true" (rowDrop)="add($event)" (rowDragEnd)="moved($event)">
    ...
    <p-data-grid-cell field="grip"><p-data-grid-row-drag-source /></p-data-grid-cell
></p-data-grid-root>`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal, type WritableSignal } from '@angular/core';
import { DataGridParts, type DataGridRowDragEndEvent, type DataGridRowDropEvent, type DataGridSelection, EMPTY_SELECTION, rowDropPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';

interface Task {
    id: number;
    title: string;
    points: number;
}

const TITLES = ['Login page', 'Password reset', 'Audit log', 'Export to PDF', 'Dark theme', 'Billing email', 'Search index', 'Rate limits', 'Team invites', 'Webhooks'];

interface Board {
    label: string;
    rows: WritableSignal<Task[]>;
    selection: WritableSignal<DataGridSelection>;
}

@Component({
    selector: 'data-grid-row-drag-between-grids-demo',
    imports: [DataGridParts, ButtonDirective],
    standalone: true,
    template: \`
        <p class="status mt-0 mb-3" role="status">{{ last() }}</p>
        <div class="grid grid-cols-2 gap-4">
            @for (board of boards; track board.label; let side = $index) {
                <div class="flex flex-col gap-2 min-w-0">
                    <p-data-grid-root
                        [data]="board.rows()"
                        dataKey="id"
                        [plugins]="plugins"
                        [ariaLabel]="board.label"
                        selectionMode="multiple"
                        [(selection)]="board.selection"
                        [acceptDrop]="true"
                        (rowDrop)="dropped(board, $event)"
                        (rowDragEnd)="ended(board, $event)"
                    >
                        <p-data-grid-table-container [style.height.px]="300">
                            <p-data-grid-table>
                                <p-data-grid-thead>
                                    <p-data-grid-thead-row>
                                        <p-data-grid-thead-cell field="grip" [width]="48">
                                            <p-data-grid-thead-title>
                                                <span class="sr-only">Drag</span>
                                            </p-data-grid-thead-title>
                                        </p-data-grid-thead-cell>
                                        <p-data-grid-thead-cell field="title" [flex]="1" [minWidth]="150">
                                            <p-data-grid-thead-title>{{ board.label }}</p-data-grid-thead-title>
                                        </p-data-grid-thead-cell>
                                        <p-data-grid-thead-cell field="points" dataType="number" [width]="80">
                                            <p-data-grid-thead-title>Points</p-data-grid-thead-title>
                                        </p-data-grid-thead-cell>
                                    </p-data-grid-thead-row>
                                </p-data-grid-thead>
                                <p-data-grid-tbody>
                                    <p-data-grid-row *pDataGridRowDef="let row of board.rows()">
                                        <p-data-grid-cell field="grip">
                                            <p-data-grid-row-drag-source />
                                        </p-data-grid-cell>
                                        <p-data-grid-cell field="title" />
                                        <p-data-grid-cell field="points" />
                                    </p-data-grid-row>
                                </p-data-grid-tbody>
                                <p-data-grid-empty-tbody>
                                    <ng-template pDataGridEmptyDef> Drop rows here </ng-template>
                                </p-data-grid-empty-tbody>
                            </p-data-grid-table>
                        </p-data-grid-table-container>
                    </p-data-grid-root>
                    <button pButton type="button" severity="secondary" [outlined]="true" class="self-start" [disabled]="board.selection().keys.size === 0" (click)="move(board, boards[1 - side])">Move selected to {{ boards[1 - side].label }}</button>
                </div>
            }
        </div>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class RowDragBetweenGridsDemo {
    readonly plugins = [rowDropPlugin()];
    private nextId = 100;
    readonly last = signal('Drag a grip to move a row to the other grid.');
    readonly boards: Board[] = ['Backlog', 'Sprint'].map((label, side) => ({
        label,
        rows: signal<Task[]>(
            TITLES.filter((_, i) => i % 2 === side).map((title, i) => ({
                id: side * 50 + i + 1,
                title,
                points: 1 + ((i * 3 + side) % 8)
            }))
        ),
        selection: signal<DataGridSelection>(EMPTY_SELECTION)
    }));

    dropped(board: Board, event: DataGridRowDropEvent<Task>): void {
        if (event.source === 'text') {
            const tasks = (event.rows as string[][]).filter((cells) => cells[0]?.trim()).map((cells) => ({ id: this.nextId++, title: cells[0].trim(), points: Number(cells[1]) || 1 }));

            board.rows.update((rows) => [...rows.slice(0, event.index), ...tasks, ...rows.slice(event.index)]);
            this.last.set(\`\${tasks.length} task\${tasks.length === 1 ? '' : 's'} added to \${board.label} from text.\`);

            return;
        }

        const copy = event.source === 'grid' && event.dropEffect === 'copy';
        const tasks = copy ? (event.rows as Task[]).map((task) => ({ ...task, id: this.nextId++ })) : (event.rows as Task[]);

        if (event.source === 'self') board.rows.set(event.value);
        else board.rows.update((rows) => [...rows.slice(0, event.index), ...tasks, ...rows.slice(event.index)]);

        this.last.set(\`\${tasks.length} task\${tasks.length === 1 ? '' : 's'} \${event.source === 'self' ? 'moved within' : copy ? 'copied to' : 'moved to'} \${board.label}.\`);
    }

    move(from: Board, to: Board): void {
        const keys = from.selection().keys;
        const tasks = from.rows().filter((task) => keys.has(task.id));

        from.rows.update((rows) => rows.filter((task) => !keys.has(task.id)));
        from.selection.set(EMPTY_SELECTION);
        to.rows.update((rows) => [...rows, ...tasks]);
        this.last.set(\`\${tasks.length} task\${tasks.length === 1 ? '' : 's'} moved to \${to.label}.\`);
    }

    ended(board: Board, event: DataGridRowDragEndEvent<Task>): void {
        if (event.dropEffect !== 'move') return;

        board.rows.set(event.value);
        board.selection.set(EMPTY_SELECTION);
    }
}`
    };
}
