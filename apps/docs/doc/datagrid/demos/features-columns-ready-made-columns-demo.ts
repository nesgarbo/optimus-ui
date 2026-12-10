import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridUI, type DataGridUIColumn } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-ready-made-columns-demo',
    imports: [DataGridUI],
    standalone: true,
    template: `<p-data-grid-ui [data]="rows" dataKey="id" [columns]="columns" ariaLabel="Products with sized, frozen and formatted columns" />`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesColumnsReadyMadeColumnsDemo {
    readonly rows: Product[] = createProducts(1000);
    readonly columns: DataGridUIColumn<Product>[] = [
        { field: 'name', width: 200, frozen: 'start' },
        { field: 'category', flex: 1, minWidth: 140 },
        { field: 'price', width: 130, format: { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } },
        { field: 'created', width: 150, format: { dateStyle: 'medium' } }
    ];
}
