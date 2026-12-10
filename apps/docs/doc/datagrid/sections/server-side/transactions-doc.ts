import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesServerSideServerTransactionsDemo } from '../../demos-live/features-server-side-server-transactions-demo';

@Component({
    selector: 'dg-server-side-transactions-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, DgFeaturesServerSideServerTransactionsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The server owns which rows exist and in what order. When that changes, tell the grid with <i>applyTransaction</i>. It applies what it can place and asks the server for the rest, keeping the rows on screen until the new ones arrive.</p>
            <p>Delete a few selected rows and they leave at once. Add an order at the top and it appears with no request. Let someone else add three orders and the grid asks for the rows in view again.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-server-transactions-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="transactions-what-the-grid-does-with-each-change">What the grid does with each change</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>The transaction has</th>
                            <th>The grid</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>update</i> with a row whose key is loaded</td>
                            <td>Puts the new object in its place. No request.</td>
                        </tr>
                        <tr>
                            <td><i>remove</i> with a key that is loaded</td>
                            <td>Takes the row out and lowers the count. One request fills the gap at the end of the loaded rows.</td>
                        </tr>
                        <tr>
                            <td><i>add</i> with <i>addIndex</i></td>
                            <td>Puts the rows at that position and raises the count. No request.</td>
                        </tr>
                        <tr>
                            <td><i>remove</i> with a key that is not loaded</td>
                            <td>Asks the server for the rows in view again.</td>
                        </tr>
                        <tr>
                            <td><i>add</i> without <i>addIndex</i></td>
                            <td>Asks the server for the rows in view again.</td>
                        </tr>
                        <tr>
                            <td>An addition or removal in a group or a tree</td>
                            <td>Asks every open level again. Open groups and rows stay open.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>These are a delete the server confirmed, a newly created row whose place is known, and a change another user made.</p>
            <p>The result names what happened: <i>removed</i> and <i>added</i> hold the keys the grid placed itself, and <i>skipped</i> counts the entries it asked the server about. A removed row also leaves the selection.</p>
            <h3 id="transactions-asking-again-without-emptying-the-screen">Asking again without emptying the screen</h3>
            <p><i>reloadRows()</i> drops the loaded rows and shows loading rows until the answer. When the rows are only a little out of date, refresh through the server plugin.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>refresh()</i> asks for the blocks in view again and keeps their rows until each answer arrives. If it fails, the rows stay and <i>requestError</i> reports it.</p>
            <h3 id="transactions-details">Details</h3>
            <ul>
                <li><i>addIndex</i> is the row in the server's order, under the sort and filters in force.</li>
                <li>The grid does not sort or filter an added row. Leave <i>addIndex</i> out when the place is not known.</li>
                <li>In <i>dataMode="infinite"</i> the same rules hold for the rows loaded so far.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgServerSideTransactionsDoc {
    readonly code1: Code = {
        typescript: `grid.applyTransaction({ remove: [order.id] });

grid.applyTransaction({ add: [created], addIndex: 0 });

grid.applyTransaction({ add: [message.row] });`
    };
    readonly code2: Code = { typescript: `grid.engine.use('server')?.refresh();` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { type DataGridDataSource, DataGridParts, type DataGridRoot, type DataGridSelection, DataGridSelectionCheckboxUI, EMPTY_SELECTION, serverPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';

interface Order {
    id: number;
    customer: string;
    total: number;
}

const CUSTOMERS = ['Northwind', 'Alfa Freight', 'Blue Harbor', 'Cedar Labs', 'Delta Works', 'Eastgate', 'Fjord Supply', 'Granite Co', 'Helio Foods', 'Ivory Tools'];

function order(id: number): Order {
    return { id, customer: \`\${CUSTOMERS[id % CUSTOMERS.length]} \${1 + ((id * 7) % 90)}\`, total: 40 + ((id * 9973) % 240_000) / 100 };
}

@Component({
    selector: 'data-grid-server-transactions-demo',
    imports: [DataGridSelectionCheckboxUI, DataGridParts, ButtonDirective],
    standalone: true,
    template: \`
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
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ServerTransactionsDemo {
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
}`
    };
}
