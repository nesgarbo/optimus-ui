import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridUI } from '@openng/optimus-ui/datagrid';

@Component({
    selector: 'data-grid-first-grid-demo',
    imports: [DataGridUI],
    template: `<p-data-grid-ui [data]="products" dataKey="id" [columns]="columns" ariaLabel="Products" paginator filterable columnMenu editable />`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgGettingStartedFirstGridFirstGridDemo {
    readonly products = [
        { id: 1, name: 'Bamboo Watch', category: 'Accessories', price: 65, active: true },
        { id: 2, name: 'Black Watch', category: 'Accessories', price: 72, active: true },
        { id: 3, name: 'Blue Band', category: 'Fitness', price: 79, active: false },
        { id: 4, name: 'Blue T-Shirt', category: 'Clothing', price: 29, active: true },
        { id: 5, name: 'Bracelet', category: 'Accessories', price: 15, active: true },
        { id: 6, name: 'Brown Purse', category: 'Accessories', price: 120, active: false },
        { id: 7, name: 'Chakra Bracelet', category: 'Accessories', price: 32, active: true },
        { id: 8, name: 'Galaxy Earrings', category: 'Accessories', price: 34, active: true },
        { id: 9, name: 'Game Controller', category: 'Electronics', price: 99, active: true },
        { id: 10, name: 'Gaming Set', category: 'Electronics', price: 299, active: false },
        { id: 11, name: 'Gold Phone Case', category: 'Accessories', price: 24, active: true },
        { id: 12, name: 'Green Earbuds', category: 'Electronics', price: 89, active: true }
    ];
    readonly columns = ['name', 'price', 'active'];
}
