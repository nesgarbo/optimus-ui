import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridUI, type DataGridUIColumn } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-ready-made-pagination-demo',
    imports: [DataGridUI],
    standalone: true,
    template: `<p-data-grid-ui [data]="rows" dataKey="id" [columns]="columns" ariaLabel="Products in pages of ten" paginator [rows]="10" [rowsPerPageOptions]="[10, 25, 50]" />`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesPaginationReadyMadePaginationDemo {
    readonly rows: Product[] = createProducts(230);
    readonly columns: DataGridUIColumn<Product>[] = [
        'name',
        'category',
        { field: 'price', dataType: 'number', align: 'end', format: { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } },
        { field: 'quantity', dataType: 'number', align: 'end' }
    ];
}
