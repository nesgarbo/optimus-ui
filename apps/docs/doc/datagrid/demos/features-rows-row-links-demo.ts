import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { DataGridParts, type DataGridRowEvent } from '@openng/optimus-ui/datagrid';

interface Order {
    id: number;
    customer: string;
    total: number;
}

const CUSTOMERS = ['Amy Elsner', 'Anna Fali', 'Asiya Javayant', 'Bernardo Dominic', 'Elwin Sharvill', 'Ioni Bowcher', 'Ivan Magalhaes', 'Onyama Limba'];

@Component({
    selector: 'data-grid-row-links-demo',
    imports: [DataGridParts],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Orders that open a page" (rowClick)="onRowClick($event)">
            <p-data-grid-table-container [style.height.px]="280">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="id" dataType="number" [width]="130"><p-data-grid-thead-title>Order</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="customer" [flex]="2" [minWidth]="220"><p-data-grid-thead-title>Customer</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="total" dataType="number" [flex]="1" [minWidth]="120" [valueFormatter]="money"><p-data-grid-thead-title>Total</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows" class="cursor-pointer">
                            <p-data-grid-cell field="id">
                                <a [href]="href(item)" tabindex="-1" [attr.aria-label]="'Open order #' + item.id" (click)="onLinkClick($event, item)">#{{ item.id }}</a>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="customer" />
                            <p-data-grid-cell field="total" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
        <p class="status mt-3 mb-0" role="status">
            {{ opened() ? 'Opened order #' + opened() + (where() ? ' ' + where() : '') : 'Click a row to open its order, or press Enter twice on its order number. Ctrl or Cmd click opens it in a new tab.' }}
        </p>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesRowsRowLinksDemo {
    readonly rows: Order[] = Array.from({ length: 100 }, (_, i) => ({ id: i + 1, customer: CUSTOMERS[i % CUSTOMERS.length], total: Math.round(((i * 37) % 900) + 49.9) }));
    readonly money = (value: unknown) => Number(value).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
    readonly opened = signal<number | null>(null);
    readonly where = signal('');
    private readonly location = inject(DOCUMENT).location;

    constructor() {
        const id = Number(new URLSearchParams(this.location?.search ?? '').get('order'));

        if (this.rows.some((order) => order.id === id)) this.open(this.rows[id - 1], 'from its link');
    }

    href(order: Order): string {
        return `${this.location?.pathname ?? ''}?order=${order.id}`;
    }

    onLinkClick(event: MouseEvent, order: Order): void {
        if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

        event.preventDefault();
        this.open(order, '');
    }

    onRowClick(event: DataGridRowEvent<Order>): void {
        const click = event.originalEvent;

        if (click.ctrlKey || click.metaKey) {
            window.open(this.href(event.data), '_blank', 'noopener');
            this.open(event.data, 'in a new tab');

            return;
        }

        this.open(event.data, '');
    }

    private open(order: Order, where: string): void {
        this.opened.set(order.id);
        this.where.set(where);
    }
}
