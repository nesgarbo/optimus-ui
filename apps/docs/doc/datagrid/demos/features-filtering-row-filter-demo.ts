import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { DataGridParts, rowFilterPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';

interface Order {
    id: number;
    customer: string;
    price: number;
    quantity: number;
    owner: string | null;
}

const OWNERS = ['Maria', null, 'Jon', 'Maria', null, 'Lena'];
const ORDERS: Order[] = Array.from({ length: 40 }, (_, index) => ({
    id: index + 1,
    customer: ['Harbor Trading', 'Maple Retail', 'Larch Foods', 'Cedar Toys'][index % 4],
    price: 20 + ((index * 37) % 180),
    quantity: 1 + ((index * 7) % 15),
    owner: OWNERS[index % OWNERS.length]
}));
const TESTS = {
    all: undefined,
    large: (order: Order) => order.price * order.quantity > 1000,
    mine: (order: Order) => order.owner === 'Maria' || order.owner === null
};

@Component({
    selector: 'data-grid-row-filter-demo',
    imports: [DataGridParts, ButtonDirective],
    standalone: true,
    template: `
        <div class="flex items-center gap-3 mb-3">
            <button pButton type="button" severity="secondary" [outlined]="kind() !== 'all'" (click)="kind.set('all')">All orders</button>
            <button pButton type="button" severity="secondary" [outlined]="kind() !== 'large'" (click)="kind.set('large')">Price times quantity above 1,000</button>
            <button pButton type="button" severity="secondary" [outlined]="kind() !== 'mine'" (click)="kind.set('mine')">Maria's or nobody's</button>
        </div>
        <p-data-grid-root [data]="orders" dataKey="id" ariaLabel="Orders filtered by a test of the whole row" [plugins]="plugins" [rowFilter]="test()">
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="id" dataType="number" [width]="80">
                                <p-data-grid-thead-title>Order</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="customer" [flex]="1" [minWidth]="160">
                                <p-data-grid-thead-title>Customer</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [width]="100">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="quantity" dataType="number" [width]="110">
                                <p-data-grid-thead-title>Quantity</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="owner" [width]="110">
                                <p-data-grid-thead-title>Owner</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesFilteringRowFilterDemo {
    readonly orders = ORDERS;
    readonly plugins = [rowFilterPlugin()];
    readonly kind = signal<keyof typeof TESTS>('all');
    readonly test = computed(() => TESTS[this.kind()]);
}
