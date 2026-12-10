import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgExamplesOrdersErpOrdersDemo } from '../../demos/examples-orders-erp-orders-demo';

@Component({
    selector: 'dg-examples-erp-orders-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgExamplesOrdersErpOrdersDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-erp-orders-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="erp-orders-try-it">Try it</h3>
            <ol>
                <li>Open an order with the arrow beside its number to see its lines.</li>
                <li>Change a quantity; the line total and the order total follow.</li>
                <li>Enter 0 as a quantity: the cell stays open with the message.</li>
                <li>Press Ctrl or Cmd with Z inside the lines to undo.</li>
            </ol>
            <h3 id="erp-orders-how-it-is-built">How it is built</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/row-detail'" fragment="overview" class="doc-link">Row detail</a> for the lines grid.</li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="cell" class="doc-link">Editing</a> with <a [routerLink]="'/datagrid/editing'" fragment="validation" class="doc-link">validation</a> for the quantity and the discount.</li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="undo-redo" class="doc-link">Undo and redo</a> for the edits.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExamplesErpOrdersDoc {
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { applyCellChanges, type DataGridCellEditEvent, DataGridParts, DataGridRowToggleIconsUI, detailPlugin, editingPlugin, historyPlugin } from '@openng/optimus-ui/datagrid';
import { Tag } from '@openng/optimus-ui/tag';

interface Line {
    id: string;
    product: string;
    quantity: number;
    price: number;
    discount: number;
    tax: number;
}

interface Order {
    id: number;
    number: string;
    customer: string;
    date: Date;
    status: 'Draft' | 'Confirmed' | 'Shipped';
    lines: Line[];
    total: number;
}

const CUSTOMERS = ['Norvale Logistics', 'Castellan Foods', 'Farrowby Labs', 'Tamsin Partners', 'Wintrell Retail', 'Lindholt Medical', 'Aldmoor Energy', 'Pembrey Hotels'];
const PRODUCTS: readonly (readonly [string, number])[] = [
    ['Steel bracket M8', 4.2],
    ['Hydraulic hose 2 m', 38.5],
    ['Bearing 6204-2RS', 6.9],
    ['Pallet wrap 500 m', 21],
    ['Safety gloves, pair', 3.4],
    ['Cable tie pack', 2.1],
    ['Drive belt A42', 14.75],
    ['Pressure gauge 0-10 bar', 27.3],
    ['Valve 1/2 inch', 18.6],
    ['Filter cartridge', 11.8]
];
const STATUSES: readonly Order['status'][] = ['Draft', 'Confirmed', 'Shipped'];
const SEVERITY = { Draft: 'secondary', Confirmed: 'info', Shipped: 'success' } as const;
const TAX = [0.08, 0.2];

const lineTotal = (line: Line) => line.quantity * line.price * (1 - line.discount / 100) * (1 + line.tax);
const totalOf = (lines: readonly Line[]) => Math.round(lines.reduce((sum, line) => sum + lineTotal(line), 0) * 100) / 100;

function makeOrders(count: number): Order[] {
    return Array.from({ length: count }, (_, o) => {
        const lines = Array.from({ length: 1 + ((o * 7) % 40) }, (_, l): Line => {
            const [product, price] = PRODUCTS[(o * 3 + l * 5) % PRODUCTS.length];

            return { id: \`\${o + 1}-\${l + 1}\`, product, quantity: 1 + ((o + l * 13) % 60), price, discount: ((o + l) % 4) * 5, tax: TAX[(o + l) % 2] };
        });

        return { id: o + 1, number: \`SO-\${String(70000 + o)}\`, customer: CUSTOMERS[(o * 5) % CUSTOMERS.length], date: new Date(Date.UTC(2026, 10, 20) - (o % 120) * 86_400_000), status: STATUSES[o % 3], lines, total: totalOf(lines) };
    });
}

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' });
const day = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });

@Component({
    selector: 'data-grid-erp-orders-demo',
    imports: [DataGridParts, DataGridRowToggleIconsUI, Tag],
    standalone: true,
    template: \`
        <div class="erp-orders-demo">
            <p class="hint">Open an order and edit a quantity or a discount: the order total follows. Ctrl or Cmd with Z undoes an edit inside the lines.</p>
            <p-data-grid-root [data]="orders()" dataKey="id" [plugins]="outer" ariaLabel="Sales orders" [detailHeight]="250" [rowHeight]="44">
                <p-data-grid-table-container style="height: var(--demo-grid-height, 520px)">
                    <p-data-grid-table>
                        <p-data-grid-thead>
                            <p-data-grid-thead-row>
                                <p-data-grid-thead-cell field="number" [width]="150"><p-data-grid-thead-title>Order</p-data-grid-thead-title></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="customer" [flex]="2" [minWidth]="200"><p-data-grid-thead-title>Customer</p-data-grid-thead-title></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="date" dataType="date" [width]="130"><p-data-grid-thead-title>Date</p-data-grid-thead-title></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="status" [width]="120"><p-data-grid-thead-title>Status</p-data-grid-thead-title></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="lineCount" dataType="number" [width]="90" [valueGetter]="lineCount"><p-data-grid-thead-title>Lines</p-data-grid-thead-title></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="total" dataType="number" [width]="140"><p-data-grid-thead-title>Total</p-data-grid-thead-title></p-data-grid-thead-cell>
                            </p-data-grid-thead-row>
                        </p-data-grid-thead>
                        <p-data-grid-tbody>
                            <p-data-grid-row *pDataGridRowDef="let order of orders()">
                                <p-data-grid-cell field="number">
                                    <span class="number">
                                        <p-data-grid-row-toggle target="detail"><p-data-grid-row-toggle-icons-ui /></p-data-grid-row-toggle>{{ order.number }}</span
                                    >
                                </p-data-grid-cell>
                                <p-data-grid-cell field="customer" />
                                <p-data-grid-cell field="date">{{ formatDay(order.date) }}</p-data-grid-cell>
                                <p-data-grid-cell field="status"><p-tag [severity]="severity[order.status]" [value]="order.status" /></p-data-grid-cell>
                                <p-data-grid-cell field="lineCount" />
                                <p-data-grid-cell field="total">
                                    <span class="total">{{ formatMoney(order.total) }}</span>
                                </p-data-grid-cell>
                            </p-data-grid-row>
                            <ng-template pDataGridDetailRowDef let-order>
                                <div class="lines">
                                    <p-data-grid-root [data]="order.lines" dataKey="id" [plugins]="inner" [ariaLabel]="'Lines of order ' + order.number" editMode="cell" [validate]="validate" density="compact" (cellEdit)="edit(order, $event)">
                                        <p-data-grid-table-container [style.height.px]="220">
                                            <p-data-grid-table>
                                                <p-data-grid-thead>
                                                    <p-data-grid-thead-row>
                                                        <p-data-grid-thead-cell field="product" [flex]="2" [minWidth]="200"><p-data-grid-thead-title>Product</p-data-grid-thead-title></p-data-grid-thead-cell>
                                                        <p-data-grid-thead-cell field="quantity" dataType="number" [width]="100" [editable]="true"><p-data-grid-thead-title>Quantity</p-data-grid-thead-title></p-data-grid-thead-cell>
                                                        <p-data-grid-thead-cell field="price" dataType="number" [width]="110" [valueFormatter]="formatMoney"><p-data-grid-thead-title>Unit price</p-data-grid-thead-title></p-data-grid-thead-cell>
                                                        <p-data-grid-thead-cell field="discount" dataType="number" [width]="100" [editable]="true" [valueFormatter]="formatPercent">
                                                            <p-data-grid-thead-title>Discount</p-data-grid-thead-title>
                                                        </p-data-grid-thead-cell>
                                                        <p-data-grid-thead-cell field="tax" dataType="number" [width]="80" [valueFormatter]="formatTax"><p-data-grid-thead-title>Tax</p-data-grid-thead-title></p-data-grid-thead-cell>
                                                        <p-data-grid-thead-cell field="lineTotal" dataType="number" [width]="130" [valueGetter]="lineTotalOf" [valueFormatter]="formatMoney">
                                                            <p-data-grid-thead-title>Line total</p-data-grid-thead-title>
                                                        </p-data-grid-thead-cell>
                                                    </p-data-grid-thead-row>
                                                </p-data-grid-thead>
                                                <p-data-grid-tbody>
                                                    <p-data-grid-row *pDataGridRowDef="let line of order.lines">
                                                        <p-data-grid-cell field="product" />
                                                        <p-data-grid-cell field="quantity" />
                                                        <p-data-grid-cell field="price" />
                                                        <p-data-grid-cell field="discount" />
                                                        <p-data-grid-cell field="tax" />
                                                        <p-data-grid-cell field="lineTotal" />
                                                    </p-data-grid-row>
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
        </div>
    \`,
    styles: \`
        .erp-orders-demo {
            font-variant-numeric: tabular-nums;
        }

        .hint {
            margin: 0 0 0.75rem;
            color: var(--p-text-muted-color);
        }

        .lines {
            padding-block: 0.5rem 0.75rem;
            padding-inline: 2.5rem 0.75rem;
        }

        .number {
            display: inline-flex;
            align-items: center;
            gap: 0.375rem;
            font-weight: 500;
        }

        .total {
            inline-size: 100%;
            text-align: end;
            font-weight: 600;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ErpOrdersDemo {
    readonly outer = [detailPlugin()];
    readonly inner = [editingPlugin(), historyPlugin()];
    readonly orders = signal(makeOrders(5000));
    readonly severity = SEVERITY;
    readonly formatMoney = (value: unknown) => money.format(Number(value));
    readonly formatDay = (value: Date) => day.format(value);
    readonly formatPercent = (value: unknown) => \`\${Number(value)}%\`;
    readonly formatTax = (value: unknown) => \`\${Math.round(Number(value) * 100)}%\`;
    readonly lineTotalOf = (row: unknown) => lineTotal(row as Line);
    readonly lineCount = (row: unknown) => (row as Order).lines.length;
    readonly validate = (value: unknown, _row: unknown, field: string): string | null => {
        const number = Number(value);

        if (field === 'quantity' && (!Number.isInteger(number) || number < 1 || number > 999)) return 'Quantity is a whole number from 1 to 999';

        if (field === 'discount' && (!Number.isFinite(number) || number < 0 || number > 50)) return 'Discount is from 0 to 50 percent';

        return null;
    };

    edit(order: Order, event: DataGridCellEditEvent): void {
        this.orders.update((current) =>
            current.map((candidate) => {
                if (candidate.id !== order.id) return candidate;

                const lines = applyCellChanges(candidate.lines, event.changes, 'id');

                return { ...candidate, lines, total: totalOf(lines) };
            })
        );
    }
}`
    };
}
