import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-data-binding-updating-data-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The grid does not change the rows it is given and cannot see them change in place.</p>
            <h3 id="updating-data-set-a-new-array">Set a new array</h3>
            <p>Build a new array in which only the changed rows are new objects, and set it as <i>[data]</i>:</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The first demo on <a [routerLink]="'/datagrid/data-binding'" fragment="overview" class="doc-link">Data binding</a> shows how many objects were replaced after every change. A row that is the same object costs one comparison, so a small
                change stays cheap; see <a [routerLink]="'/datagrid/reference'" fragment="performance" class="doc-link">Performance</a>.
            </p>
            <h3 id="updating-data-what-the-grid-does-not-see">What the grid does not see</h3>
            <p>Rows changed in place are invisible, because the array and the objects are the ones the grid already holds:</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Neither function updates the grid. Prefer a new array and new row objects. When another library mutates the data, call <i>refresh()</i> on the root after the change.</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="updating-data-other-ways-to-change-rows">Other ways to change rows</h3>
            <ul>
                <li>
                    <strong>Edits from the grid.</strong> <i>(cellEdit)</i> reports the changes and does not write them. <i>applyCellChanges(rows, changes, dataKey)</i> returns the new array; see
                    <a [routerLink]="'/datagrid/editing'" fragment="apply" class="doc-link">Applying a change</a>.
                </li>
                <li><strong>Many small updates.</strong> Apply them as transactions: Transactions and Streaming updates.</li>
                <li><strong>Rows from a server.</strong> The server owns them: Server-side data.</li>
                <li><strong>Typed arrays.</strong> A columnar source replaces a whole column with <i>source.update(field, vector)</i>: <a [routerLink]="'/datagrid/data-binding'" fragment="columnar-sources" class="doc-link">Columnar sources</a>.</li>
            </ul>
            <h3 id="updating-data-details">Details</h3>
            <ul>
                <li><i>refresh()</i> reads every row again; it does nothing for server and infinite data.</li>
                <li>An array in another order or with other keys is set anew, which costs more.</li>
                <li>With <i>liveDataPlugin()</i>, rows dropped or appended are placed without a new sort; see Transactions.</li>
                <li>How a change is followed is under <a [routerLink]="'/datagrid/reference'" fragment="data" class="doc-link">Data details</a>.</li>
            </ul>
            <h3 id="updating-data-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/data-binding'" fragment="overview" class="doc-link">Data binding</a></li>
                <li>Transactions</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgDataBindingUpdatingDataDoc {
    readonly code1: Code = {
        typescript: `readonly orders = signal<Order[]>(loadOrders());

ship(shipped: Order): void {
    this.orders.update((orders) => orders.map((order) => (order === shipped ? { ...order, status: 'Shipped' } : order)));
}`
    };
    readonly code2: Code = {
        typescript: `export class Orders {
    readonly orders = signal<Order[]>(loadOrders());

    addInPlace(order: Order): void {
        this.orders().push(order);
    }

    shipInPlace(order: Order): void {
        order.status = 'Shipped';
    }
}`
    };
    readonly code3: Code = {
        typescript: `@Component({ selector: 'app-orders' })
export class Orders {
    private readonly grid = viewChild.required(DataGridRoot);

    afterExternalChange(): void {
        this.grid().refresh();
    }
}`
    };
}
