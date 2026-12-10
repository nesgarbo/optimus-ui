import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { Select } from '@openng/optimus-ui/select';

interface Order {
    id: number;
    customer: string;
    placed: Date;
}

const ORDERS: Order[] = [
    { id: 1041, customer: 'Åkesson Logistik', placed: new Date(Date.UTC(2026, 2, 13, 14, 5)) },
    { id: 1042, customer: 'Sato Industries', placed: new Date(Date.UTC(2026, 2, 13, 15, 40)) },
    { id: 1043, customer: 'Zimmermann GmbH', placed: new Date(Date.UTC(2026, 2, 13, 18, 20)) },
    { id: 1044, customer: 'Yamada Trading', placed: new Date(Date.UTC(2026, 2, 13, 22, 55)) },
    { id: 1045, customer: 'Öztürk Ticaret', placed: new Date(Date.UTC(2026, 2, 14, 1, 10)) },
    { id: 1046, customer: 'Bäckerei Schulz', placed: new Date(Date.UTC(2026, 2, 14, 7, 30)) }
];

const PLACED: Intl.DateTimeFormatOptions = { dateStyle: 'medium', timeStyle: 'short' };

@Component({
    selector: 'data-grid-time-zone-demo',
    imports: [DataGridParts, FormsModule, Select],
    standalone: true,
    template: `
        <label class="flex items-center gap-2 mb-3"
            >Time zone
            <p-select ariaLabel="Time zone" [options]="zones" optionLabel="label" optionValue="value" [ngModel]="timeZone()" (ngModelChange)="timeZone.set($event)" />
        </label>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Orders with the time they were placed" locale="en-US" [timeZone]="timeZone()">
            <p-data-grid-table-container [style.height.px]="300">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="id" dataType="number" [width]="110">
                                <p-data-grid-thead-title>Order</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="customer" [flex]="2" [minWidth]="200">
                                <p-data-grid-thead-title>Customer</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="placed" dataType="date" [format]="placedFormat" [flex]="1" [minWidth]="200">
                                <p-data-grid-thead-title>Placed</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let order of rows">
                            <p-data-grid-cell field="id" />
                            <p-data-grid-cell field="customer">{{ order.customer }}</p-data-grid-cell>
                            <p-data-grid-cell field="placed" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesInternationalizationTimeZoneDemo {
    readonly rows = ORDERS;
    readonly placedFormat = PLACED;
    readonly timeZone = signal('UTC');
    readonly zones = [
        { label: 'UTC', value: 'UTC' },
        { label: 'Asia/Tokyo', value: 'Asia/Tokyo' }
    ];
}
