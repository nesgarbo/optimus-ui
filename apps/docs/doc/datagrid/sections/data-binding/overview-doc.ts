import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesLargeDataImmutableUpdateDemo } from '../../demos/features-large-data-immutable-update-demo';

@Component({
    selector: 'dg-data-binding-overview-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesLargeDataImmutableUpdateDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The grid does not change the row objects.</p>
            <p>Ship the next order sets a new array in which one order is a new object. Add an order appends a row the same way. A line next to the buttons counts how many objects were replaced.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-immutable-update-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>A column's <i>field</i> names the property its cells read. A cell with no content of its own prints that property, so <i>&lt;p-data-grid-cell field="customer" /&gt;</i> needs no template.</p>
            <h3 id="overview-the-row-key">The row key</h3>
            <p><i>dataKey</i> is a field name, or a function when the key is made from more than one field:</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Use a value that stays the same for the life of the row, such as a database id and not a row number.</p>
            <h3 id="overview-what-code-data-takes">What [data] takes</h3>
            <ul>
                <li>An array of objects, as above.</li>
                <li>A <i>ColumnarSource</i>, one typed array per column, for millions of rows: <a [routerLink]="'/datagrid/data-binding'" fragment="columnar-sources" class="doc-link">Columnar sources</a>.</li>
            </ul>
            <p>Rows on a server go to a <i>dataSource</i> and a <i>dataMode</i> instead: Server-side data and <a [routerLink]="'/datagrid/more'" fragment="infinite" class="doc-link">Infinite scroll</a>.</p>
            <h3 id="overview-details">Details</h3>
            <ul>
                <li>A key is a string, a number or a bigint, and comes back as the same type; <i>7n</i>, <i>7</i> and <i>'7'</i> are three keys.</li>
                <li>A row whose key another row also holds cannot be edited, pasted into or filled.</li>
                <li>Key functions, shared keys and bigint values are under <a [routerLink]="'/datagrid/reference'" fragment="data" class="doc-link">Data details</a>.</li>
            </ul>
            <h3 id="overview-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/data-binding'" fragment="updating-data" class="doc-link">Updating data</a></li>
                <li><a [routerLink]="'/datagrid/data-binding'" fragment="columnar-sources" class="doc-link">Columnar sources</a></li>
                <li><a [routerLink]="'/datagrid/data-binding'" fragment="reading-rows" class="doc-link">Reading rows</a></li>
                <li>Large data overview</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgDataBindingOverviewDoc {
    readonly code1: Code = {
        html: `<p-data-grid-root [data]="orders()" dataKey="id" ariaLabel="Orders">
    <p-data-grid-table-container [style.height.px]="320">
        <p-data-grid-table>
            <p-data-grid-thead>
                <p-data-grid-thead-row>
                    <p-data-grid-thead-cell field="id" dataType="number"><p-data-grid-thead-title>Order</p-data-grid-thead-title></p-data-grid-thead-cell>
                    <p-data-grid-thead-cell field="customer"><p-data-grid-thead-title>Customer</p-data-grid-thead-title></p-data-grid-thead-cell>
                </p-data-grid-thead-row>
            </p-data-grid-thead>
            <p-data-grid-tbody>
                <p-data-grid-row *pDataGridRowDef="let order of orders()">
                    <p-data-grid-cell field="id" />
                    <p-data-grid-cell field="customer" />
                </p-data-grid-row>
            </p-data-grid-tbody>
        </p-data-grid-table>
    </p-data-grid-table-container>
</p-data-grid-root>`
    };
    readonly code2: Code = { html: `<p-data-grid-root [data]="orders()" [dataKey]="orderKey" ariaLabel="Orders by region">...</p-data-grid-root>` };
    readonly code3: Code = { typescript: `readonly orderKey = (order: Order) => order.region + ':' + order.id;` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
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
    template: \`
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
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ImmutableUpdateDemo {
    readonly money = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } as const;
    readonly rows = signal<Order[]>(Array.from({ length: 12 }, (_, index) => createOrder(index)));
    readonly replaced = signal(0);
    readonly nextOpen = computed(() => this.rows().find((order) => order.status === 'Open'));
    readonly summary = computed(() => {
        const total = this.rows().length;
        const replaced = this.replaced();

        return replaced === 0 ? \`\${total} orders.\` : \`\${total} orders: \${replaced} new row object, \${total - replaced} are the same objects as before.\`;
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
}`
    };
}
