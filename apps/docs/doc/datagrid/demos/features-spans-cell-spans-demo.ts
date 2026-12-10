import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { seededRandom } from '../data/random';

interface Sale {
    id: number;
    name: string;
    units: number;
    revenue: number;
    cost: number;
    profit: number;
}

const NAMES = ['Bamboo Watch', 'Blue Band', 'Blue T-Shirt', 'Brown Purse', 'Game Controller', 'Gold Phone Case', 'Headphones'];

function createSales(count: number): Sale[] {
    const random = seededRandom(5);

    return Array.from({ length: count }, (_, id) => {
        const units = Math.floor(random() * 400);
        const revenue = Math.round(units * (20 + random() * 80));
        const cost = Math.round(revenue * (id % 5 === 4 ? 1.05 + random() * 0.2 : 0.6 + random() * 0.35));

        return { id: id + 1, name: NAMES[id % NAMES.length], units, revenue, cost, profit: revenue - cost };
    });
}

@Component({
    selector: 'data-grid-cell-spans-demo',
    imports: [DataGridParts, CurrencyPipe],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Sales with spanning header cells">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [width]="140" [rowSpan]="2" [colSpan]="1" frozen="start"><p-data-grid-thead-title>Product</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-column-group-cell [colSpan]="2">Sales</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="2">Result</p-data-grid-column-group-cell>
                        </p-data-grid-thead-row>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="units" dataType="number" [flex]="1" [minWidth]="90"><p-data-grid-thead-title>Units</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="revenue" dataType="number" [format]="money" [flex]="1" [minWidth]="100"><p-data-grid-thead-title>Revenue</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="cost" dataType="number" [format]="money" [flex]="1" [minWidth]="100"><p-data-grid-thead-title>Cost</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="profit" dataType="number" [format]="money" [flex]="1" [minWidth]="100"><p-data-grid-thead-title>Profit</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="units" />
                            @if (item.profit < 0) {
                                <p-data-grid-cell field="revenue" [colSpan]="3">Loss of {{ -item.profit | currency: 'USD' : 'symbol' : '1.0-0' }} on {{ item.units }} units</p-data-grid-cell>
                            } @else {
                                <p-data-grid-cell field="revenue" />
                                <p-data-grid-cell field="cost" />
                                <p-data-grid-cell field="profit" />
                            }
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesSpansCellSpansDemo {
    readonly money = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 } as const;
    readonly rows = createSales(500);
}
