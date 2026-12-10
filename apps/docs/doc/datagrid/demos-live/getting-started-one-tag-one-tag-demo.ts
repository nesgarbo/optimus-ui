import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridUI, type DataGridUIColumn } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-one-tag-demo',
    imports: [DataGridUI],
    standalone: true,
    template: `<p-data-grid-ui [data]="rows" dataKey="id" [columns]="columns" ariaLabel="Products in one tag" />`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgGettingStartedOneTagOneTagDemo {
    readonly rows: Product[] = createProducts(10_000);
    readonly columns: DataGridUIColumn<Product>[] = [
        'name',
        'category',
        { field: 'price', dataType: 'number', align: 'end', format: { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } },
        { field: 'quantity', dataType: 'number', align: 'end' }
    ];
}
