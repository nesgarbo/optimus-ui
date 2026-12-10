import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { applyCellChanges, type DataGridCellChange, type DataGridCellEditEvent, DataGridParts, type DataGridPluginEntry, editingPlugin, historyPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts, type Product } from '../data/products';

type Editable = 'name' | 'price' | 'quantity';

@Component({
    selector: 'data-grid-undo-redo-demo',
    imports: [DataGridParts, ButtonDirective],
    standalone: true,
    template: `
        <div class="flex items-center gap-3 mb-3">
            <button pButton type="button" severity="secondary" [outlined]="true" [disabled]="!grid.canUndo()" (click)="grid.undo()">Undo</button>
            <button pButton type="button" severity="secondary" [outlined]="true" [disabled]="!grid.canRedo()" (click)="grid.redo()">Redo</button>
            <button pButton type="button" severity="secondary" [outlined]="true" [disabled]="!last()" (click)="changeElsewhere()">Change outside the grid</button>
        </div>
        <p class="mb-3" role="status">{{ status() }}</p>
        <p-data-grid-root
            #grid="pDataGrid"
            [data]="rows()"
            dataKey="id"
            [plugins]="plugins"
            editMode="cell"
            editTrigger="dblclick"
            ariaLabel="Products with undo and redo"
            selectionMode="multiple"
            selectionUnit="range"
            (cellEdit)="onCellEdit($event)"
        >
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [width]="column.flex ? undefined : column.width" [flex]="column.flex" [minWidth]="column.width" [editable]="column.editable">
                                    <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="code" />
                            <p-data-grid-cell field="name">
                                <p-data-grid-cell-editor />
                            </p-data-grid-cell>
                            <p-data-grid-cell field="price">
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
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesEditingUndoRedoDemo {
    readonly status = signal('');
    readonly last = signal<{ key: number; field: Editable } | null>(null);
    readonly rows = signal<Product[]>(createProducts(1000));
    readonly plugins: DataGridPluginEntry[] = [
        editingPlugin(),
        [historyPlugin(), { historyLimit: 200, conflicts: 'skip', onConflict: (changes: readonly DataGridCellChange[], direction: 'undo' | 'redo') => this.status.set(this.skipped(changes, direction)) }]
    ];

    onCellEdit(event: DataGridCellEditEvent) {
        const change = event.changes.at(-1);

        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));

        if (!change || event.origin === 'undo' || event.origin === 'redo') return;

        this.last.set({ key: change.key as number, field: change.field as Editable });
        this.status.set('');
    }

    changeElsewhere() {
        const last = this.last();

        if (!last) return;

        this.rows.update((rows) => rows.map((row) => (row.id === last.key ? { ...row, [last.field]: last.field === 'name' ? `${row.name} (changed)` : row[last.field] + 1 } : row)));
        this.status.set(`${this.titleOf(last.field)} of ${this.codeOf(last.key)} changed outside the grid after the edit. Press Undo to see what the grid does.`);
    }

    private skipped(changes: readonly DataGridCellChange[], direction: 'undo' | 'redo'): string {
        const step = direction === 'undo' ? 'Undo' : 'Redo';
        const [first] = changes;

        return changes.length === 1 ? `${step} skipped ${this.titleOf(first.field)} of ${this.codeOf(first.key as number)} because it changed after the edit.` : `${step} skipped ${changes.length} cells because they changed after the edit.`;
    }

    private titleOf(field: string): string {
        return this.columns.find((column) => column.field === field)?.title ?? field;
    }

    private codeOf(key: number): string {
        return this.rows().find((row) => row.id === key)?.code ?? String(key);
    }

    readonly columns = [
        { field: 'code', title: 'Code', width: 90, flex: undefined, dataType: undefined, editable: false },
        { field: 'name', title: 'Name', width: 150, flex: 2, dataType: undefined, editable: true },
        { field: 'price', title: 'Price', width: 110, flex: 1, dataType: 'number' as const, editable: true },
        { field: 'quantity', title: 'Quantity', width: 100, flex: undefined, dataType: 'number' as const, editable: true }
    ];
}
