import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { Select } from '@openng/optimus-ui/select';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-formatting-demo',
    imports: [DataGridParts, FormsModule, Select],
    standalone: true,
    template: `
        <label class="flex items-center gap-3 mb-3">
            Locale
            <p-select ariaLabel="Locale" [options]="locales" optionLabel="label" optionValue="value" [ngModel]="locale()" (ngModelChange)="locale.set($event)" />
        </label>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products with formatted numbers and dates" [locale]="locale()">
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="170">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [format]="money" [flex]="1" [minWidth]="120">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="margin" dataType="number" [valueGetter]="margin" [format]="percent" [flex]="1" [minWidth]="110">
                                <p-data-grid-thead-title>Margin</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="quantity" dataType="number" [valueFormatter]="stock" [flex]="1" [minWidth]="130">
                                <p-data-grid-thead-title>Stock</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="created" dataType="date" [format]="shortDate" [flex]="1" [minWidth]="140">
                                <p-data-grid-thead-title>Created</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="price" />
                            <p-data-grid-cell field="margin" />
                            <p-data-grid-cell field="quantity" />
                            <p-data-grid-cell field="created" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesColumnsFormattingDemo {
    readonly rows: Product[] = createProducts(2_000);
    readonly locales = [
        { label: 'English (United States)', value: 'en-US' },
        { label: 'German (Germany)', value: 'de-DE' },
        { label: 'Japanese (Japan)', value: 'ja-JP' }
    ];
    readonly locale = signal('en-US');
    readonly money = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } as const;
    readonly percent = { style: 'percent', maximumFractionDigits: 1 } as const;
    readonly shortDate = { dateStyle: 'medium' } as const;
    readonly margin = (row: Product) => (row.price - row.cost) / row.price;
    readonly stock = (value: number | null, row?: Product) => (row?.status === 'Out of Stock' ? 'Sold out' : value == null ? '' : `${value} units`);
}
