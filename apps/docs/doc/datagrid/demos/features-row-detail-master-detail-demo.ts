import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts, DataGridRowToggleIconsUI, detailPlugin } from '@openng/optimus-ui/datagrid';

interface Line {
    id: string;
    product: string;
    quantity: number;
    price: number;
}

interface Order {
    id: string;
    status: string;
    total: number;
    lines: Line[];
}

interface Customer {
    id: number;
    name: string;
    city: string;
    orders: Order[];
}

const NAMES = ['Norvale', 'Castellan', 'Farrowby', 'Tamsin', 'Wintrell', 'Lindholt', 'Aldmoor', 'Pembrey', 'Larkhill', 'Marlow'];
const SUFFIXES = ['Logistics', 'Foods', 'Labs', 'Partners'];
const CITIES = ['Amsterdam', 'Berlin', 'Chicago', 'London', 'Lyon', 'Osaka'];
const PRODUCTS = ['Desk', 'Chair', 'Lamp', 'Monitor', 'Keyboard', 'Headset', 'Cable', 'Dock'];
const STATUSES = ['Open', 'Shipped', 'Delivered'];

const customers: Customer[] = Array.from({ length: 40 }, (_, c) => ({
    id: c + 1,
    name: `${NAMES[c % NAMES.length]} ${SUFFIXES[Math.floor(c / NAMES.length) % SUFFIXES.length]}`,
    city: CITIES[c % CITIES.length],
    orders: Array.from({ length: 3 + (c % 4) }, (_, o) => {
        const lines = Array.from({ length: 2 + ((c + o) % 3) }, (_, l) => ({ id: `${c + 1}-${o + 1}-${l + 1}`, product: PRODUCTS[(c + o + l) % PRODUCTS.length], quantity: 1 + ((c * o + l) % 5), price: 20 + ((c + o * 3 + l * 7) % 9) * 15 }));

        return { id: `${c + 1}-${o + 1}`, status: STATUSES[(c + o) % 3], total: lines.reduce((sum, line) => sum + line.quantity * line.price, 0), lines };
    })
}));

@Component({
    selector: 'data-grid-master-detail-demo',
    imports: [DataGridRowToggleIconsUI, DataGridParts],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Customers" [detailHeight]="280" [rowHover]="true">
            <p-data-grid-table-container [style.height.px]="460">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="240">
                                <p-data-grid-thead-title>Customer</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="city" [flex]="1" [minWidth]="140">
                                <p-data-grid-thead-title>City</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
                            <p-data-grid-cell field="name">
                                <div class="flex items-center gap-2">
                                    <p-data-grid-row-toggle target="detail">
                                        <p-data-grid-row-toggle-icons-ui />
                                    </p-data-grid-row-toggle>
                                    {{ item.name }}
                                </div>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="city" />
                        </p-data-grid-row>
                        <ng-template pDataGridDetailRowDef let-item>
                            <div class="p-3">
                                <p-data-grid-root [data]="item.orders" dataKey="id" [plugins]="plugins" [ariaLabel]="'Orders of ' + item.name" [detailHeight]="150" [rowHover]="true">
                                    <p-data-grid-table-container [style.height.px]="260">
                                        <p-data-grid-table>
                                            <p-data-grid-thead>
                                                <p-data-grid-thead-row>
                                                    <p-data-grid-thead-cell field="id" [flex]="1" [minWidth]="150">
                                                        <p-data-grid-thead-title>Order</p-data-grid-thead-title>
                                                    </p-data-grid-thead-cell>
                                                    <p-data-grid-thead-cell field="status" [width]="120">
                                                        <p-data-grid-thead-title>Status</p-data-grid-thead-title>
                                                    </p-data-grid-thead-cell>
                                                    <p-data-grid-thead-cell field="total" dataType="number" [width]="120">
                                                        <p-data-grid-thead-title>Total</p-data-grid-thead-title>
                                                    </p-data-grid-thead-cell>
                                                </p-data-grid-thead-row>
                                            </p-data-grid-thead>
                                            <p-data-grid-tbody>
                                                <p-data-grid-row *pDataGridRowDef="let order of item.orders">
                                                    <p-data-grid-cell field="id">
                                                        <div class="flex items-center gap-2">
                                                            <p-data-grid-row-toggle target="detail">
                                                                <p-data-grid-row-toggle-icons-ui />
                                                            </p-data-grid-row-toggle>
                                                            #{{ order.id }}
                                                        </div>
                                                    </p-data-grid-cell>
                                                    <p-data-grid-cell field="status" />
                                                    <p-data-grid-cell field="total" />
                                                </p-data-grid-row>
                                                <ng-template pDataGridDetailRowDef let-order>
                                                    <div class="p-3">
                                                        <p-data-grid-root [data]="order.lines" dataKey="id" [ariaLabel]="'Lines of order ' + order.id">
                                                            <p-data-grid-table-container [style.height.px]="130">
                                                                <p-data-grid-table>
                                                                    <p-data-grid-thead>
                                                                        <p-data-grid-thead-row>
                                                                            <p-data-grid-thead-cell field="product" [flex]="1" [minWidth]="160">
                                                                                <p-data-grid-thead-title>Product</p-data-grid-thead-title>
                                                                            </p-data-grid-thead-cell>
                                                                            <p-data-grid-thead-cell field="quantity" dataType="number" [width]="100">
                                                                                <p-data-grid-thead-title>Quantity</p-data-grid-thead-title>
                                                                            </p-data-grid-thead-cell>
                                                                            <p-data-grid-thead-cell field="price" dataType="number" [width]="100">
                                                                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                                                                            </p-data-grid-thead-cell>
                                                                        </p-data-grid-thead-row>
                                                                    </p-data-grid-thead>
                                                                    <p-data-grid-tbody />
                                                                </p-data-grid-table>
                                                            </p-data-grid-table-container>
                                                        </p-data-grid-root>
                                                    </div>
                                                </ng-template>
                                            </p-data-grid-tbody>
                                        </p-data-grid-table>
                                    </p-data-grid-table-container>
                                </p-data-grid-root>
                            </div>
                        </ng-template>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesRowDetailMasterDetailDemo {
    readonly plugins = [detailPlugin()];
    readonly rows = customers;
}
