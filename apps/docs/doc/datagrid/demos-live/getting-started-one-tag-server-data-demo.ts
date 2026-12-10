import { ChangeDetectionStrategy, Component } from '@angular/core';
import type { DataGridDataSource } from '@openng/optimus-ui/datagrid';
import { DataGridUI, type DataGridUIColumn } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';
import { createMockServer } from '../data/server';

@Component({
    selector: 'data-grid-server-data-demo',
    imports: [DataGridUI],
    standalone: true,
    template: `<p-data-grid-ui [dataSource]="source" dataKey="id" [columns]="columns" ariaLabel="Products loaded from a server" paginator [rows]="20" [rowsPerPageOptions]="[20, 50]" filterable />`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgGettingStartedOneTagServerDataDemo {
    readonly source: DataGridDataSource<Product> = createMockServer<Product>(createProducts(1000)).dataSource;
    readonly columns: DataGridUIColumn<Product>[] = [
        'name',
        'category',
        { field: 'price', dataType: 'number', align: 'end', format: { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } },
        { field: 'quantity', dataType: 'number', align: 'end' }
    ];
}
