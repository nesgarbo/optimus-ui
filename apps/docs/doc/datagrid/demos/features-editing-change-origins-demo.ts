import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { applyCellChanges, changesPlugin, type DataGridCellEditEvent, DataGridParts, type DataGridRoot, editingPlugin, historyPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts, type Product } from '../data/products';

interface LogEntry {
    id: number;
    origin: string;
    text: string;
}

@Component({
    selector: 'data-grid-change-origins-demo',
    imports: [DataGridParts, ButtonDirective],
    standalone: true,
    template: `
        <div class="flex items-center gap-3 mb-3">
            <button pButton type="button" severity="secondary" (click)="raise(grid)">Raise first price 10%</button>
            <button pButton type="button" severity="secondary" [disabled]="!grid.canUndo()" (click)="grid.undo()">Undo</button>
            <button pButton type="button" severity="secondary" [disabled]="grid.pendingChanges().cells === 0" (click)="grid.revertChanges()">Revert all</button>
        </div>
        <p-data-grid-root #grid="pDataGrid" [data]="rows()" dataKey="id" [plugins]="plugins" editMode="cell" ariaLabel="Products whose changes are logged with their origin" (cellEdit)="onCellEdit($event)">
            <p-data-grid-table-container [style.height.px]="240">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="code" [width]="140">
                                <p-data-grid-thead-title>Code</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200" [editable]="true">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="120" [editable]="true">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="gross" dataType="number" [flex]="1" [minWidth]="180" [editable]="true" [valueGetter]="gross" [valueSetter]="setGross">
                                <p-data-grid-thead-title>Price with 20% tax</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="code" />
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="price" />
                            <p-data-grid-cell field="gross" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
        <ol class="mt-3" aria-label="Changes the grid emitted, newest first">
            @for (entry of log(); track entry.id) {
                <li>{{ entry.origin }}: {{ entry.text }}</li>
            } @empty {
                <li>Edit a cell, or use the buttons. Every change appears here with its origin.</li>
            }
        </ol>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesEditingChangeOriginsDemo {
    readonly plugins = [editingPlugin(), changesPlugin(), historyPlugin()];
    readonly rows = signal<Product[]>(createProducts(200));
    readonly log = signal<LogEntry[]>([]);
    readonly gross = (row: Product) => Math.round(row.price * 120) / 100;
    readonly setGross = (row: Product, value: unknown): void => {
        row.price = Math.round((Number(value) / 1.2) * 100) / 100;
    };
    private next = 1;

    onCellEdit(event: DataGridCellEditEvent<Product>): void {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));

        const entries = event.changes.map((change) => ({ id: this.next++, origin: event.origin, text: `${change.field} of product ${change.key}: ${change.oldValue} to ${change.value}` }));

        this.log.update((log) => [...entries.reverse(), ...log].slice(0, 5));
    }

    raise(grid: DataGridRoot<Product>): void {
        const first = this.rows()[0];

        grid.setCellValue(first.id, 'price', Math.round(first.price * 110) / 100);
    }
}
