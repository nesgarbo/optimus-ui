import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type DataGridContextMenuSlotProps, DataGridParts } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-row-context-menu-demo',
    imports: [DataGridParts],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows()" dataKey="id" ariaLabel="Products with a context menu">
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="140"><p-data-grid-thead-title>Category</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [width]="140" align="end" [format]="money"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows()">
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-context-menu ariaLabel="Product actions">
                <ng-template pDataGridContextMenuDef [pDataGridContextMenuDefOf]="rows()" let-menu>
                    <button type="button" role="menuitem" (click)="copy(menu)">Copy "{{ menu.text }}"</button>
                    <button type="button" role="menuitem" (click)="duplicate(menu.item)">Duplicate row</button>
                    <button type="button" role="menuitem" [disabled]="rows().length <= 1" (click)="remove(menu.item)">Remove row</button>
                </ng-template>
            </p-data-grid-context-menu>
        </p-data-grid-root>
        <p class="last-action mt-3 mb-0" role="status">{{ last() }}</p>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesRowsRowContextMenuDemo {
    readonly rows = signal<Product[]>(createProducts(200));
    readonly money = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } as const;
    readonly last = signal('Right click a cell, or press the context menu key on it.');
    private nextId = 100_000;

    copy(menu: DataGridContextMenuSlotProps): void {
        void navigator.clipboard?.writeText(menu.text).catch(() => undefined);
        this.last.set(`Copied "${menu.text}" from ${menu.field}`);
    }

    duplicate(item: Product | undefined): void {
        if (!item) return;

        const copy = { ...item, id: this.nextId++ };

        this.rows.update((rows) => rows.flatMap((row) => (row === item ? [row, copy] : [row])));
        this.last.set(`Duplicated ${item.name}`);
    }

    remove(item: Product | undefined): void {
        if (!item) return;

        this.rows.update((rows) => rows.filter((row) => row !== item));
        this.last.set(`Removed ${item.name}`);
    }
}
