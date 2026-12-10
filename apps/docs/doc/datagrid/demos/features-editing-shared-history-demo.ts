import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { applyCellChanges, type DataGridCellEditEvent, DataGridHistory, DataGridParts, DataGridSortIconsUI, editingPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';

interface Line {
    id: number;
    item: string;
    quantity: number;
}

const ITEMS = ['Desk', 'Chair', 'Lamp', 'Monitor', 'Keyboard', 'Headset'];

@Component({
    selector: 'data-grid-shared-history-demo',
    imports: [DataGridSortIconsUI, DataGridParts, ButtonDirective],
    standalone: true,
    template: `
        <div class="flex items-center gap-3 mb-3">
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="history.undo()" [disabled]="!history.state().undo">Undo ({{ history.state().undo }})</button>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="history.redo()" [disabled]="!history.state().redo">Redo ({{ history.state().redo }})</button>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            @for (side of sides; track side.label) {
                <p-data-grid-root [data]="side.rows()" dataKey="id" [plugins]="plugins" [ariaLabel]="side.label" editMode="cell" editTrigger="dblclick" [history]="history" (cellEdit)="apply(side.rows, $event)">
                    <p-data-grid-table-container [style.height.px]="240">
                        <p-data-grid-table>
                            <p-data-grid-thead>
                                <p-data-grid-thead-row>
                                    <p-data-grid-thead-cell field="item" [flex]="1" [minWidth]="90" [editable]="true">
                                        <p-data-grid-sort>
                                            <p-data-grid-thead-title>{{ side.label }}</p-data-grid-thead-title>
                                            <p-data-grid-sort-icons-ui />
                                        </p-data-grid-sort>
                                    </p-data-grid-thead-cell>
                                    <p-data-grid-thead-cell field="quantity" dataType="number" [width]="130" [editable]="true">
                                        <p-data-grid-sort>
                                            <p-data-grid-thead-title>Quantity</p-data-grid-thead-title>
                                            <p-data-grid-sort-icons-ui />
                                        </p-data-grid-sort>
                                    </p-data-grid-thead-cell>
                                </p-data-grid-thead-row>
                            </p-data-grid-thead>
                            <p-data-grid-tbody>
                                <p-data-grid-row *pDataGridRowDef>
                                    <p-data-grid-cell field="item">
                                        <p-data-grid-cell-editor />
                                    </p-data-grid-cell>
                                    <p-data-grid-cell field="quantity">
                                        <p-data-grid-cell-editor />
                                    </p-data-grid-cell>
                                </p-data-grid-row>
                            </p-data-grid-tbody>
                        </p-data-grid-table>
                    </p-data-grid-table-container>
                </p-data-grid-root>
            }
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesEditingSharedHistoryDemo {
    readonly plugins = [editingPlugin()];
    readonly history = new DataGridHistory();
    readonly sides = ['Order', 'Return'].map((label, side) => ({
        label,
        rows: signal<Line[]>(Array.from({ length: 6 }, (_, i) => ({ id: i + 1, item: ITEMS[(i + side * 2) % ITEMS.length], quantity: 1 + ((i * 3 + side) % 7) })))
    }));

    apply(rows: ReturnType<typeof signal<Line[]>>, event: DataGridCellEditEvent): void {
        rows.update((current) => applyCellChanges(current, event.changes, 'id'));
    }
}
