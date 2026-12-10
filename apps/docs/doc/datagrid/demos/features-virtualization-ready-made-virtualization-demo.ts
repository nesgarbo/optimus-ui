import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridUI, type DataGridUIColumn } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-ready-made-virtualization-demo',
    imports: [DataGridUI],
    standalone: true,
    template: `<p-data-grid-ui [data]="rows" dataKey="id" [columns]="columns" ariaLabel="One hundred thousand products" height="400px" />`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesVirtualizationReadyMadeVirtualizationDemo {
    readonly rows: Product[] = createProducts(100_000);
    readonly columns: DataGridUIColumn<Product>[] = ['code', 'name', 'category', { field: 'price', dataType: 'number' }];
}
