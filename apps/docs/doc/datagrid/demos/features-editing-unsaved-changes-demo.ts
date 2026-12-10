import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { applyCellChanges, changesPlugin, type DataGridCellEditEvent, DataGridParts, type DataGridRoot, editingPlugin, historyPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-unsaved-changes-demo',
    imports: [DataGridParts, ButtonDirective],
    standalone: true,
    template: `
        <div class="flex items-center gap-3 mb-3">
            <button pButton severity="contrast" type="button" [disabled]="grid.pendingChanges().cells === 0 || saving()" (click)="save(grid)">{{ saving() ? 'Saving' : 'Save' }}</button>
            <button pButton type="button" severity="secondary" [outlined]="true" [disabled]="grid.pendingChanges().cells === 0 || saving()" (click)="grid.revertChanges()">Revert all</button>
            <button pButton type="button" severity="secondary" [outlined]="true" [disabled]="!grid.canUndo()" (click)="grid.undo()">Undo</button>
        </div>
        <p class="mb-3" aria-live="polite">
            @if (grid.pendingChanges().cells === 0) {
                {{ saved() ? 'All changes saved.' : '' }}
            } @else {
                {{ grid.pendingChanges().cells }} changed {{ grid.pendingChanges().cells === 1 ? 'cell' : 'cells' }} in {{ grid.pendingChanges().rows }} {{ grid.pendingChanges().rows === 1 ? 'row' : 'rows' }}.
            }
        </p>
        <p-data-grid-root
            #grid="pDataGrid"
            [data]="rows()"
            dataKey="id"
            [plugins]="plugins"
            editMode="cell"
            editTrigger="dblclick"
            ariaLabel="Products with unsaved changes"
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
export class DgFeaturesEditingUnsavedChangesDemo {
    readonly plugins = [editingPlugin(), changesPlugin(), historyPlugin()];
    readonly rows = signal<Product[]>(createProducts(1000));
    readonly saving = signal(false);
    readonly saved = signal(false);

    onCellEdit(event: DataGridCellEditEvent) {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
        this.saved.set(false);
    }

    async save(grid: DataGridRoot<Product>) {
        const changes = grid.getChanges();
        const keys = new Set(changes.map((change) => change.key));

        this.saving.set(true);
        await this.send(this.rows().filter((row) => keys.has(row.id)));
        grid.acceptChanges(changes.map(({ key, field }) => ({ key, field })));
        this.saving.set(false);
        this.saved.set(true);
    }

    private send(rows: Product[]): Promise<number> {
        return new Promise((resolve) => setTimeout(() => resolve(rows.length), 600));
    }

    readonly columns = [
        { field: 'code', title: 'Code', width: 90, flex: undefined, dataType: undefined, editable: false },
        { field: 'name', title: 'Name', width: 150, flex: 2, dataType: undefined, editable: true },
        { field: 'price', title: 'Price', width: 110, flex: 1, dataType: 'number' as const, editable: true },
        { field: 'quantity', title: 'Quantity', width: 100, flex: undefined, dataType: 'number' as const, editable: true }
    ];
}
