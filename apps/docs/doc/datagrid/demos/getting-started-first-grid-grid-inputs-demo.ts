import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type DataGridCellEditEvent, DataGridUI } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-grid-inputs-demo',
    imports: [DataGridUI],
    standalone: true,
    template: `
        <p-data-grid-ui [(data)]="rows" dataKey="id" [columns]="columns" ariaLabel="Products, five a page" height="15rem" paginator [rows]="5" [rowsPerPageOptions]="[5, 10, 25]" filterable columnMenu editable (cellEdit)="saved($event)" />
        <p aria-live="polite">{{ last() }}</p>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgGettingStartedFirstGridGridInputsDemo {
    rows: readonly Product[] = createProducts(60);
    readonly columns = ['name', { field: 'price', header: 'Unit price', format: { style: 'currency' as const, currency: 'USD', currencyDisplay: 'narrowSymbol' as const } }, 'quantity'];
    readonly last = signal('Edit a cell to see the change reported here.');

    saved(event: DataGridCellEditEvent<Product>): void {
        const change = event.changes[0];

        this.last.set(`Saved ${change.field} of row ${change.key}: ${String(change.oldValue)} to ${String(change.value)}.`);
    }
}
