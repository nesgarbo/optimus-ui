import { ChangeDetectionStrategy, Component, signal, type WritableSignal } from '@angular/core';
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
    template: `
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
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesRowReorderRowDragBetweenGridsDemo {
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
            this.last.set(`${tasks.length} task${tasks.length === 1 ? '' : 's'} added to ${board.label} from text.`);

            return;
        }

        const copy = event.source === 'grid' && event.dropEffect === 'copy';
        const tasks = copy ? (event.rows as Task[]).map((task) => ({ ...task, id: this.nextId++ })) : (event.rows as Task[]);

        if (event.source === 'self') board.rows.set(event.value);
        else board.rows.update((rows) => [...rows.slice(0, event.index), ...tasks, ...rows.slice(event.index)]);

        this.last.set(`${tasks.length} task${tasks.length === 1 ? '' : 's'} ${event.source === 'self' ? 'moved within' : copy ? 'copied to' : 'moved to'} ${board.label}.`);
    }

    move(from: Board, to: Board): void {
        const keys = from.selection().keys;
        const tasks = from.rows().filter((task) => keys.has(task.id));

        from.rows.update((rows) => rows.filter((task) => !keys.has(task.id)));
        from.selection.set(EMPTY_SELECTION);
        to.rows.update((rows) => [...rows, ...tasks]);
        this.last.set(`${tasks.length} task${tasks.length === 1 ? '' : 's'} moved to ${to.label}.`);
    }

    ended(board: Board, event: DataGridRowDragEndEvent<Task>): void {
        if (event.dropEffect !== 'move') return;

        board.rows.set(event.value);
        board.selection.set(EMPTY_SELECTION);
    }
}
