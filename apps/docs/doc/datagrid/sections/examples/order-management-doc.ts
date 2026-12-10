import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgExamplesOrdersOrderManagementDemo } from '../../demos/examples-orders-order-management-demo';

@Component({
    selector: 'dg-examples-order-management-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgExamplesOrdersOrderManagementDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-order-management-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="order-management-try-it">Try it</h3>
            <ol>
                <li>Scroll quickly through the list; the toolbar counts the requests and the cancellations.</li>
                <li>Filter by status, customer, country or a minimum total.</li>
                <li>Select orders with the checkboxes, then scroll on; the selection stays.</li>
                <li>Export the view.</li>
            </ol>
            <h3 id="order-management-how-it-is-built">How it is built</h3>
            <ul>
                <li>Server-side data for the requests.</li>
                <li>Caching for the blocks already loaded.</li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="overview" class="doc-link">Filtering</a> and <a [routerLink]="'/datagrid/selection'" fragment="overview" class="doc-link">selection</a>.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExamplesOrderManagementDoc {
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { columnResizePlugin, type DataGridFilterMeta, DataGridParts, type DataGridSelection, DataGridSelectionCheckboxUI, DataGridSortIconsUI, DataGridUIModule, EMPTY_SELECTION, exportPlugin, serverPlugin } from '@openng/optimus-ui/datagrid';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { CITIES, COMPANIES, COUNTRIES, personName, pick } from '../data/people';
import { seededRandom } from '../data/random';
import { createMockServer } from '../data/server';

type Status = 'New' | 'Paid' | 'Packed' | 'Shipped' | 'Delivered' | 'Returned';

interface Order {
    id: number;
    number: string;
    placed: Date;
    customer: string;
    company: string;
    country: string;
    city: string;
    channel: string;
    items: number;
    subtotal: number;
    shipping: number;
    total: number;
    status: Status;
    carrier: string;
    promised: Date;
}

const ORDERS = 1_000_000;
const STATUSES: readonly Status[] = ['New', 'Paid', 'Packed', 'Shipped', 'Delivered', 'Returned'];
const CHANNELS = ['Web', 'App', 'Marketplace', 'Phone', 'Store'];
const CARRIERS = ['Swiftpost', 'Parcelline', 'Northbound Express', 'Cityrunner'];
const START = new Date(2025, 10, 1).getTime();

function createOrders(count: number): Order[] {
    const random = seededRandom(3);
    const rows = new Array<Order>(count);

    for (let i = 0; i < count; i++) {
        const placed = START + Math.floor(random() * 365 * 24) * 3_600_000;
        const items = 1 + Math.floor(random() * 8);
        const subtotal = Math.round(items * (12 + random() * 180) * 100) / 100;
        const shipping = subtotal > 150 ? 0 : Math.round((4.9 + random() * 12) * 100) / 100;
        const status = STATUSES[Math.min(STATUSES.length - 1, Math.floor(random() * 6.4))];

        rows[i] = {
            id: i + 1,
            number: \`SO-\${String(i + 1).padStart(7, '0')}\`,
            placed: new Date(placed),
            customer: personName(random),
            company: random() < 0.3 ? pick(random, COMPANIES) : '',
            country: pick(random, COUNTRIES),
            city: pick(random, CITIES),
            channel: pick(random, CHANNELS),
            items,
            subtotal,
            shipping,
            total: Math.round((subtotal + shipping) * 100) / 100,
            status,
            carrier: status === 'New' || status === 'Paid' ? '' : pick(random, CARRIERS),
            promised: new Date(placed + (2 + Math.floor(random() * 5)) * 86_400_000)
        };
    }

    return rows;
}

@Component({
    selector: 'data-grid-order-management-demo',
    imports: [DataGridSelectionCheckboxUI, DataGridSortIconsUI, DataGridParts, DataGridUIModule, InputNumber, InputText, Select, FormsModule],
    standalone: true,
    template: \`
        <p-data-grid-root
            #grid="pDataGrid"
            dataMode="server"
            [dataSource]="server.dataSource"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="One million orders on a server"
            [blockSize]="200"
            [maxBlocks]="30"
            [requestDelay]="120"
            [(filters)]="filters"
            selectionMode="multiple"
            [(selection)]="selection"
            [rowClassName]="rowClass"
            [resizableColumns]="true"
            (loadStart)="waiting.set(true)"
            (loadEnd)="waiting.set(false)"
        >
            <p-data-grid-toolbar-ui fileName="orders">
                <div class="filters">
                    <span class="waiting" aria-hidden="true">{{ waiting() ? 'Loading...' : 'Ready' }}</span>

                    <p-data-grid-filter field="number">
                        <ng-template pDataGridFilterDef let-value="value" let-set="set">
                            <input #orderInput pInputText type="search" class="filter-control" aria-label="Filter orders by number" placeholder="Order" [value]="value ?? ''" (input)="set(orderInput.value)"
                        /></ng-template>
                    </p-data-grid-filter>
                    <p-data-grid-filter field="status">
                        <ng-template pDataGridFilterDef let-value="value" let-set="set">
                            <p-select class="filter-control" [options]="statuses" placeholder="Any" [showClear]="true" ariaLabel="Filter orders by status" [ngModel]="value ?? null" (ngModelChange)="set($event || null, 'equals')" appendTo="body" />
                        </ng-template>
                    </p-data-grid-filter>
                    <p-data-grid-filter field="customer">
                        <ng-template pDataGridFilterDef let-value="value" let-set="set">
                            <input #customerInput pInputText type="search" class="filter-control" aria-label="Filter orders by customer" placeholder="Customer" [value]="value ?? ''" (input)="set(customerInput.value)"
                        /></ng-template>
                    </p-data-grid-filter>
                    <p-data-grid-filter field="country">
                        <ng-template pDataGridFilterDef let-value="value" let-set="set">
                            <input #countryInput pInputText type="search" class="filter-control" aria-label="Filter orders by country" placeholder="Country" [value]="value ?? ''" (input)="set(countryInput.value)"
                        /></ng-template>
                    </p-data-grid-filter>
                    <p-data-grid-filter field="total">
                        <ng-template pDataGridFilterDef let-value="value" let-set="set">
                            <p-inputnumber
                                #box
                                ariaLabel="Filter orders by a minimum total"
                                placeholder="At least"
                                [ngModel]="value ?? null"
                                (onBlur)="set(box.value(), 'gte')"
                                (onKeyDown)="$event.key === 'Enter' && set(box.value(), 'gte')"
                                [inputStyle]="{ width: '7rem' }"
                        /></ng-template>
                    </p-data-grid-filter>
                    <span class="stats">{{ stats().received }} {{ stats().received === 1 ? 'request' : 'requests' }}, {{ stats().cancelled }} cancelled; last {{ stats().last }}</span>
                </div>
            </p-data-grid-toolbar-ui>
            <p-data-grid-table-container [style.height]="'var(--demo-grid-height, 540px)'">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="select" [width]="56" frozen="start" [resizable]="false"><p-data-grid-selection-checkbox-ui /></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="number" [width]="130" frozen="start">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Order</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="placed" dataType="date" [width]="150">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Placed</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="status" [width]="140">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Status</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="customer" [width]="170">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Customer</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="company" [width]="160">
                                <p-data-grid-sort><p-data-grid-thead-title>Company</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="country" [width]="150">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Country</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="city" [width]="110"><p-data-grid-thead-title>City</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="channel" [width]="110">
                                <p-data-grid-sort><p-data-grid-thead-title>Channel</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="items" dataType="number" [width]="70">
                                <p-data-grid-sort><p-data-grid-thead-title>Items</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="subtotal" dataType="number" [width]="110" [valueFormatter]="money" align="end">
                                <p-data-grid-sort><p-data-grid-thead-title>Subtotal</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="shipping" dataType="number" [width]="100" [valueFormatter]="money" align="end"><p-data-grid-thead-title>Shipping</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="total" dataType="number" [width]="110" [valueFormatter]="money" align="end">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Total</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="carrier" [width]="150"><p-data-grid-thead-title>Carrier</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="promised" dataType="date" [width]="120">
                                <p-data-grid-sort><p-data-grid-thead-title>Promised</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of server.dataSource">
                            @for (field of grid.renderedColumns(); track $index) {
                                @switch (field) {
                                    @case ('select') {
                                        <p-data-grid-cell [field]="field"><p-data-grid-selection-checkbox-ui /></p-data-grid-cell>
                                    }
                                    @case ('status') {
                                        <p-data-grid-cell [field]="field">
                                            <span class="chip" [attr.data-status]="item.status">{{ item.status }}</span>
                                        </p-data-grid-cell>
                                    }
                                    @default {
                                        <p-data-grid-cell [field]="field" />
                                    }
                                }
                            }
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                    <p-data-grid-empty-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-status-bar-ui />
        </p-data-grid-root>
    \`,
    styles: \`
        .filters {
            display: flex;
            flex: 1 1 24rem;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.5rem;
            min-width: 0;
        }
        .waiting {
            color: var(--p-data-grid-muted-text-color);
            min-width: 4.5rem;
        }
        .stats {
            flex: 1 1 14rem;
            min-inline-size: 0;
            color: var(--p-data-grid-muted-text-color);
            text-align: end;
        }
        p-data-grid-filter {
            display: inline-flex;
        }
        .filter-control {
            width: 7rem;
            min-width: 0;
        }
        .chip {
            display: inline-flex;
            align-items: center;
            height: 1.375rem;
            padding: 0 0.625rem;
            line-height: 1;
            vertical-align: middle;
            border-radius: 999px;
            font-size: 0.75rem;
            font-weight: 600;
            background: color-mix(in srgb, var(--p-data-grid-text-color) 10%, transparent);
        }
        .chip[data-status='Delivered'] {
            background: light-dark(#dcfce7, #14532d);
            color: light-dark(#166534, #bbf7d0);
        }
        .chip[data-status='Shipped'],
        .chip[data-status='Packed'] {
            background: light-dark(#dbeafe, #1e3a8a);
            color: light-dark(#1e40af, #bfdbfe);
        }
        .chip[data-status='Returned'] {
            background: light-dark(#fee2e2, #7f1d1d);
            color: light-dark(#991b1b, #fecaca);
        }
        :host ::ng-deep .returned [data-part='cell'][data-field='number'] {
            box-shadow: inset 3px 0 0 light-dark(#dc2626, #f87171);
        }
        :host {
            --p-data-grid-skeleton-background: color-mix(in srgb, var(--p-data-grid-text-color) 14%, transparent);
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class OrderManagementDemo {
    readonly plugins = [columnResizePlugin(), serverPlugin(), exportPlugin()];
    readonly server = createMockServer<Order>(createOrders(ORDERS), { latency: [80, 240], countRows: true });
    readonly stats = this.server.stats;
    readonly statuses = [...STATUSES];
    readonly filters = signal<DataGridFilterMeta>({});
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly waiting = signal(false);
    private readonly dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' });
    readonly money = (value: unknown) => (value == null ? '' : this.dollars.format(Number(value)));
    readonly rowClass = (data: unknown) => ((data as Order).status === 'Returned' ? 'returned' : undefined);
}`
    };
}
