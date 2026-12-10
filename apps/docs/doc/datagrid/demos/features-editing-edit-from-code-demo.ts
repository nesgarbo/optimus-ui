import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { applyCellChanges, type DataGridCellEditEvent, DataGridParts, type DataGridRoot, editingPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-edit-from-code-demo',
    imports: [DataGridParts, ButtonDirective],
    standalone: true,
    template: `
        <div class="bar">
            <button pButton type="button" severity="secondary" (click)="start(grid)"><i class="pi pi-pencil" aria-hidden="true"></i> Edit the first price</button>
            <button pButton type="button" severity="secondary" (click)="commit(grid)"><i class="pi pi-check" aria-hidden="true"></i> Commit 19.99</button>
            <button pButton type="button" severity="secondary" (click)="grid.cancelEdit()"><i class="pi pi-times" aria-hidden="true"></i> Cancel the edit</button>
        </div>
        <p class="status" role="status">{{ status() }}</p>
        <p-data-grid-root
            #grid="pDataGrid"
            [data]="rows()"
            dataKey="id"
            [plugins]="plugins"
            editMode="cell"
            ariaLabel="Products whose edits are started and ended from code"
            (cellEdit)="onCellEdit($event)"
            (cellEditInit)="status.set('Edit open on ' + $event.field + ' of product ' + $event.key + '.')"
            (cellEditCancel)="status.set('Edit cancelled, nothing was written.')"
            [rowHover]="true"
        >
            <p-data-grid-table-container [style.height.px]="280">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="code" [width]="140"><p-data-grid-thead-title>Code</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="120" [editable]="true"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows()">
                            <p-data-grid-cell field="code" />
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    styles: `
        .bar {
            display: flex;
            flex-wrap: wrap;
            gap: 0.5rem;
        }
        .status {
            margin: 0.75rem 0;
            min-height: 1.5rem;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesEditingEditFromCodeDemo {
    readonly plugins = [editingPlugin()];
    readonly rows = signal<Product[]>(createProducts(100));
    readonly status = signal('No edit is open.');

    start(grid: DataGridRoot<Product>): void {
        const opened = grid.startEdit(this.rows()[0].id, 'price');

        if (!opened) this.status.set('The edit did not open.');
    }

    commit(grid: DataGridRoot<Product>): void {
        if (!grid.commitEdit(19.99)) this.status.set('There is no open edit to commit.');
    }

    onCellEdit(event: DataGridCellEditEvent<Product>): void {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
        this.status.set(`Committed: price of product ${event.changes[0].key} is now ${event.changes[0].value}.`);
    }
}
