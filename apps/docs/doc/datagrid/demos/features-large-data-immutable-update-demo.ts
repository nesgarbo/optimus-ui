import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';

interface Order {
    id: number;
    customer: string;
    status: string;
    total: number;
}

const CUSTOMERS = ['Harbor Trading', 'Maple Retail', 'Larch Foods', 'Cedar Toys', 'Summit Outfitters', 'Linden Works', 'Alder Supply', 'Birch Supply'];

function createOrder(index: number): Order {
    return { id: index + 1, customer: CUSTOMERS[index % CUSTOMERS.length], status: 'Open', total: 120 + ((index * 73) % 900) };
}

@Component({
    selector: 'data-grid-immutable-update-demo',
    imports: [DataGridParts, ButtonDirective],
    standalone: true,
    template: `
        <div class="flex flex-wrap items-center gap-3 mb-3">
            <button pButton type="button" severity="contrast" (click)="ship()" [disabled]="nextOpen() === undefined">Ship the next order</button>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="add()">Add an order</button>
            <span class="text-sm text-muted-color" role="status">{{ summary() }}</span>
        </div>
        <p-data-grid-root [data]="rows()" dataKey="id" ariaLabel="Orders bound to an array">
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="id" dataType="number" [width]="90">
                                <p-data-grid-thead-title>Order</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="customer" [flex]="1" [minWidth]="180">
                                <p-data-grid-thead-title>Customer</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="status" [width]="120">
                                <p-data-grid-thead-title>Status</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="total" dataType="number" [format]="money" [width]="120">
                                <p-data-grid-thead-title>Total</p-data-grid-thead-title>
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
export class DgFeaturesLargeDataImmutableUpdateDemo {
    readonly money = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } as const;
    readonly rows = signal<Order[]>(Array.from({ length: 12 }, (_, index) => createOrder(index)));
    readonly replaced = signal(0);
    readonly nextOpen = computed(() => this.rows().find((order) => order.status === 'Open'));
    readonly summary = computed(() => {
        const total = this.rows().length;
        const replaced = this.replaced();

        return replaced === 0 ? `${total} orders.` : `${total} orders: ${replaced} new row object, ${total - replaced} are the same objects as before.`;
    });

    ship(): void {
        const open = this.nextOpen();

        this.rows.update((rows) => rows.map((order) => (order === open ? { ...order, status: 'Shipped' } : order)));
        this.replaced.set(1);
    }

    add(): void {
        this.rows.update((rows) => [...rows, createOrder(rows.length)]);
        this.replaced.set(1);
    }
}
