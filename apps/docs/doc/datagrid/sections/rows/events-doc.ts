import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesRowsRowLinksDemo } from '../../demos/features-rows-row-links-demo';

@Component({
    selector: 'dg-rows-events-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesRowsRowLinksDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Run code when a user clicks a row: open an order, select it, show its details.</p>
            <h3 id="events-usage">Usage</h3>
            <p>Click a row, or the link in its order number, to open the order in place. A Ctrl or Cmd click on a row opens it in a new tab.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-row-links-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Output</th>
                            <th>Fires on</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>rowClick</i></td>
                            <td>A click on a data row</td>
                        </tr>
                        <tr>
                            <td><i>rowDoubleClick</i></td>
                            <td>A double click</td>
                        </tr>
                        <tr>
                            <td><i>rowContextMenu</i></td>
                            <td>A right click or the menu key</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Every event carries <i>&#123; originalEvent, data, index, key, field &#125;</i>. <i>field</i> names the column under the pointer, so one handler can tell a click on the name from a click on the price. A click on a control in the row,
                an editor, a group row, a detail panel or a loading row fires none of them.
            </p>
            <h3 id="events-expanding-and-collapsing">Expanding and collapsing</h3>
            <p>
                <i>rowExpand</i> and <i>rowCollapse</i> fire when a tree node or a detail panel opens or closes by the toggle, the keyboard or <i>toggleRow</i>, with <i>&#123; data, key, index, target &#125;</i>. <i>target</i> is <i>node</i> or
                <i>detail</i>; a change through <i>[(expandedKeys)]</i> or <i>expandAllRows()</i> fires neither.
            </p>
            <h3 id="events-rows-that-open-a-page">Rows that open a page</h3>
            <p>
                Put a real link in one cell, so a middle click, a Ctrl or Cmd click and "Open link in new tab" work as on any link. A click on the link is not a row click: <i>rowClick</i> covers the rest of the row and, with Ctrl or Cmd, opens the
                same address in a new tab. Give the link <i>tabindex="-1"</i>: Enter on its cell focuses it and a second Enter follows it.
            </p>
            <h3 id="events-details">Details</h3>
            <ul>
                <li><i>index</i> is the position in the view, on the page for a paged grid.</li>
                <li>Call <i>originalEvent.preventDefault()</i> in <i>rowContextMenu</i> to replace the browser's menu; the <a [routerLink]="'/datagrid/rows'" fragment="context-menu" class="doc-link">context menu</a> part does this automatically.</li>
                <li>On a columnar source <i>data</i> is a plain object; see <a [routerLink]="'/datagrid/data-binding'" fragment="reading-rows" class="doc-link">Reading a row back</a>.</li>
            </ul>
            <h3 id="events-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/rows'" fragment="overview" class="doc-link">Rows overview</a></li>
                <li><a [routerLink]="'/datagrid/selection'" fragment="single" class="doc-link">Single selection</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgRowsEventsDoc {
    readonly code1: Code = { html: `<p-data-grid-root [data]="orders" dataKey="id" ariaLabel="Orders" (rowClick)="open($event)">...</p-data-grid-root>` };
    readonly code2: Code = {
        typescript: `import type { DataGridRowEvent } from '@primeui/angular-datagrid';

interface Order {
    id: number;
    customer: string;
}

export class OrdersPage {
    open(event: DataGridRowEvent): void {
        const order = event.data as Order;

        console.log(\`Open order \${order.id} for \${order.customer}, clicked in \${event.field}\`);
    }
}`
    };
    readonly demo0: Code = {
        typescript: `import { DOCUMENT } from '@angular/common';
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
    template: \`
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
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class RowLinksDemo {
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
        return \`\${this.location?.pathname ?? ''}?order=\${order.id}\`;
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
}`
    };
}
