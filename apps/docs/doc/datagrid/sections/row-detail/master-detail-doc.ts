import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesRowDetailMasterDetailDemo } from '../../demos/features-row-detail-master-detail-demo';
import { DgFeaturesRowDetailNestedGridCellDemo } from '../../demos/features-row-detail-nested-grid-cell-demo';

@Component({
    selector: 'dg-row-detail-master-detail-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesRowDetailMasterDetailDemo, DgFeaturesRowDetailNestedGridCellDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Use a grid in the panel when parent and child records have different columns.</p>
            <h3 id="master-detail-usage">Usage</h3>
            <p>Open a customer with Alt and Right or its toggle, then open an order in the inner grid. Tab enters the inner grid.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-master-detail-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="master-detail-nest-a-grid-in-a-panel">Nest a grid in a panel</h3>
            <p>
                The outer grid needs <i>detailPlugin()</i>, as on <a [routerLink]="'/datagrid/row-detail'" fragment="overview" class="doc-link">Row expansion</a>. Each inner grid is a DataGrid of its own, with its own sort, selection and keyboard,
                and gets its own <i>[plugins]</i>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Give each inner grid an <i>ariaLabel</i> that names its parent row, and the outer grid a <i>detailHeight</i> that fits the inner one.</p>
            <h3 id="master-detail-a-grid-in-a-cell">A grid in a cell</h3>
            <p>A cell can hold a grid too, for a short list that belongs to the row. Set <i>rowHeight</i> to fit it. A long list belongs in a detail panel.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-nested-grid-cell-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="master-detail-details">Details</h3>
            <ul>
                <li>Keys and clicks in an inner grid stay in that grid and do not reach the outer grid's row events.</li>
            </ul>
            <h3 id="master-detail-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/row-detail'" fragment="overview" class="doc-link">Row expansion</a></li>
                <li><a [routerLink]="'/datagrid/row-detail'" fragment="height-keys" class="doc-link">Height and keys</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgRowDetailMasterDetailDoc {
    readonly code1: Code = {
        html: `<ng-template pDataGridDetailRowDef let-item>
    <p-data-grid-root [data]="item.orders" dataKey="id" [plugins]="plugins" [ariaLabel]="'Orders of ' + item.name" [detailHeight]="150">...</p-data-grid-root>
</ng-template>`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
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
    name: \`\${NAMES[c % NAMES.length]} \${SUFFIXES[Math.floor(c / NAMES.length) % SUFFIXES.length]}\`,
    city: CITIES[c % CITIES.length],
    orders: Array.from({ length: 3 + (c % 4) }, (_, o) => {
        const lines = Array.from({ length: 2 + ((c + o) % 3) }, (_, l) => ({ id: \`\${c + 1}-\${o + 1}-\${l + 1}\`, product: PRODUCTS[(c + o + l) % PRODUCTS.length], quantity: 1 + ((c * o + l) % 5), price: 20 + ((c + o * 3 + l * 7) % 9) * 15 }));

        return { id: \`\${c + 1}-\${o + 1}\`, status: STATUSES[(c + o) % 3], total: lines.reduce((sum, line) => sum + line.quantity * line.price, 0), lines };
    })
}));

@Component({
    selector: 'data-grid-master-detail-demo',
    imports: [DataGridRowToggleIconsUI, DataGridParts],
    standalone: true,
    template: \`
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
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class MasterDetailDemo {
    readonly plugins = [detailPlugin()];
    readonly rows = customers;
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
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
    name: \`\${NAMES[a % NAMES.length]} \${SUFFIXES[Math.floor(a / NAMES.length) % SUFFIXES.length]}\`,
    recent: Array.from({ length: 3 }, (_, o) => ({ id: \`\${a + 1}-\${o + 1}\`, product: PRODUCTS[(a + o) % PRODUCTS.length], total: 40 + ((a * 7 + o * 13) % 30) * 10 }))
}));

@Component({
    selector: 'data-grid-nested-grid-cell-demo',
    imports: [DataGridParts],
    standalone: true,
    template: \`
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
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class NestedGridCellDemo {
    readonly rows = accounts;
}`
    };
}
