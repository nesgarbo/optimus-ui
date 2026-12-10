import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { type DataGridDataSource, DataGridParts, type DataGridRoot, type DataGridSelection, DataGridSelectionCheckboxUI, EMPTY_SELECTION, serverPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';

interface Order {
    id: number;
    customer: string;
    total: number;
}

const CUSTOMERS = ['Northwind', 'Alfa Freight', 'Blue Harbor', 'Cedar Labs', 'Delta Works', 'Eastgate', 'Fjord Supply', 'Granite Co', 'Helio Foods', 'Ivory Tools'];

function order(id: number): Order {
    return { id, customer: `${CUSTOMERS[id % CUSTOMERS.length]} ${1 + ((id * 7) % 90)}`, total: 40 + ((id * 9973) % 240_000) / 100 };
}

@Component({
    selector: 'data-grid-server-transactions-demo',
    imports: [DataGridSelectionCheckboxUI, DataGridParts, ButtonDirective],
    standalone: true,
    template: `
        <div class="flex flex-wrap items-center gap-3 mb-3">
            <button pButton type="button" severity="contrast" (click)="create(grid)">New order at the top</button>
            <button pButton type="button" severity="danger" [outlined]="true" [disabled]="picked() === 0" (click)="remove(grid)">Delete {{ picked() || '' }} selected</button>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="elsewhere(grid)">Someone else adds three orders</button>
            <span class="stats" role="status">{{ requests() }} {{ requests() === 1 ? 'request' : 'requests' }}</span>
        </div>
        <p-data-grid-root #grid="pDataGrid" dataMode="server" [dataSource]="source" dataKey="id" [plugins]="plugins" ariaLabel="Orders on a server" selectionMode="multiple" [(selection)]="selection" [blockSize]="100">
            <p-data-grid-table-container [style.height.px]="400">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="select" [width]="52"><p-data-grid-selection-checkbox-ui /></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="id" dataType="number" [width]="120"><p-data-grid-thead-title>Order</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="customer" [flex]="2" [minWidth]="220"><p-data-grid-thead-title>Customer</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="total" dataType="number" [flex]="1" [minWidth]="140" [valueFormatter]="money"><p-data-grid-thead-title>Total</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of source">
                            <p-data-grid-cell field="select"><p-data-grid-selection-checkbox-ui /></p-data-grid-cell>
                            <p-data-grid-cell field="id" />
                            <p-data-grid-cell field="customer" />
                            <p-data-grid-cell field="total" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesServerSideServerTransactionsDemo {
    readonly plugins = [serverPlugin()];
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly picked = computed(() => (this.selection().all ? 0 : this.selection().keys.size));
    readonly requests = signal(0);
    readonly money = (value: unknown) => Number(value).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
    private orders = Array.from({ length: 20_000 }, (_, index) => order(20_000 - index));
    private next = 20_001;
    readonly source: DataGridDataSource<Order> = {
        getRows: ({ start, end }) => {
            this.requests.update((count) => count + 1);

            const rows = this.orders.slice(start, end);
            const rowCount = this.orders.length;

            return new Promise((resolve) => setTimeout(() => resolve({ rows, rowCount }), 250));
        }
    };

    create(grid: DataGridRoot<Order>): void {
        const row = order(this.next++);

        this.orders = [row, ...this.orders];
        grid.applyTransaction({ add: [row], addIndex: 0 });
    }

    remove(grid: DataGridRoot<Order>): void {
        const keys = [...this.selection().keys];
        const gone = new Set(keys);

        this.orders = this.orders.filter((row) => !gone.has(row.id));
        grid.applyTransaction({ remove: keys });
    }

    elsewhere(grid: DataGridRoot<Order>): void {
        const rows = [order(this.next++), order(this.next++), order(this.next++)];
        const orders = [...this.orders];

        rows.forEach((row, index) => orders.splice(3 + index * 4, 0, row));
        this.orders = orders;
        grid.applyTransaction({ add: rows });
    }
}
