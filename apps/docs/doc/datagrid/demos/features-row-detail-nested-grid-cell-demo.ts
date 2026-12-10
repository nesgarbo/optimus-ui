import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts } from '@openng/optimus-ui/datagrid';

interface Order {
    id: string;
    product: string;
    total: number;
}

interface Account {
    id: number;
    name: string;
    recent: Order[];
}

const NAMES = ['Norvale', 'Castellan', 'Farrowby', 'Tamsin', 'Wintrell', 'Lindholt', 'Aldmoor', 'Pembrey', 'Harlow', 'Brindle', 'Kestrel', 'Marlowe', 'Oakridge', 'Ravenscar', 'Sutton', 'Thornby', 'Ullswater', 'Vance', 'Whitlock', 'Yarrow'];
const SUFFIXES = ['Logistics', 'Foods', 'Labs', 'Partners', 'Systems', 'Studio', 'Energy', 'Textiles', 'Marine', 'Dental'];
const PRODUCTS = ['Desk', 'Chair', 'Lamp', 'Monitor', 'Keyboard', 'Headset'];

const accounts: Account[] = Array.from({ length: 200 }, (_, a) => ({
    id: a + 1,
    name: `${NAMES[a % NAMES.length]} ${SUFFIXES[Math.floor(a / NAMES.length) % SUFFIXES.length]}`,
    recent: Array.from({ length: 3 }, (_, o) => ({ id: `${a + 1}-${o + 1}`, product: PRODUCTS[(a + o) % PRODUCTS.length], total: 40 + ((a * 7 + o * 13) % 30) * 10 }))
}));

@Component({
    selector: 'data-grid-nested-grid-cell-demo',
    imports: [DataGridParts],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Accounts with their latest orders" [rowHeight]="132" [rowHover]="true">
            <p-data-grid-table-container [style.height.px]="440">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="1" [minWidth]="190">
                                <p-data-grid-thead-title>Account</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="recent" [flex]="2" [minWidth]="340">
                                <p-data-grid-thead-title>Latest orders</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="recent">
                                <p-data-grid-root class="w-full" [data]="item.recent" dataKey="id" [ariaLabel]="'Latest orders of ' + item.name" [rowHeight]="28">
                                    <p-data-grid-table-container [style.height.px]="116">
                                        <p-data-grid-table>
                                            <p-data-grid-thead>
                                                <p-data-grid-thead-row>
                                                    <p-data-grid-thead-cell field="id" [width]="90">
                                                        <p-data-grid-thead-title>Order</p-data-grid-thead-title>
                                                    </p-data-grid-thead-cell>
                                                    <p-data-grid-thead-cell field="product" [flex]="1" [minWidth]="130">
                                                        <p-data-grid-thead-title>Product</p-data-grid-thead-title>
                                                    </p-data-grid-thead-cell>
                                                    <p-data-grid-thead-cell field="total" dataType="number" [width]="110">
                                                        <p-data-grid-thead-title>Total</p-data-grid-thead-title>
                                                    </p-data-grid-thead-cell>
                                                </p-data-grid-thead-row>
                                            </p-data-grid-thead>
                                            <p-data-grid-tbody />
                                        </p-data-grid-table>
                                    </p-data-grid-table-container>
                                </p-data-grid-root>
                            </p-data-grid-cell>
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesRowDetailNestedGridCellDemo {
    readonly rows = accounts;
}
