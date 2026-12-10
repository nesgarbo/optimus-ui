import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts, DataGridSortIconsUI } from '@openng/optimus-ui/datagrid';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { seededRandom } from '../data/random';

interface Invoice {
    id: number;
    customer: string;
    amount: number;
    issued: Date;
}
const CUSTOMERS = [
    'Åkesson Logistik',
    'Ärztebedarf Nord',
    'Zürich Transport',
    'Apfelhof Müller',
    'Östlund Frakt',
    'Zimmermann GmbH',
    'Andersson & Söner',
    'Bäckerei Schulz',
    'Çelik Metal',
    'Cemal Yapı',
    'Işık Tekstil',
    'İbrahim Nakliyat',
    'Öztürk Ticaret',
    'Zorlu Enerji',
    'Sato Industries',
    'Yamada Trading'
];

function createInvoices(): Invoice[] {
    const random = seededRandom(11);

    return CUSTOMERS.map((customer, index) => ({ id: index + 1, customer, amount: Math.round((1200 + random() * 98000) * 100) / 100, issued: new Date(2026, Math.floor(random() * 12), 1 + Math.floor(random() * 28)) }));
}

@Component({
    selector: 'data-grid-locale-demo',
    imports: [DataGridParts, DataGridSortIconsUI, FormsModule, InputText, Select],
    standalone: true,
    template: `
        <div class="flex flex-wrap items-center gap-3 mb-3">
            <p-select ariaLabel="Locale" [options]="locales" optionLabel="label" optionValue="value" [ngModel]="locale()" (ngModelChange)="locale.set($event)" />
            <input pInputText type="search" placeholder="Search" aria-label="Search" [ngModel]="query()" (ngModelChange)="query.set($event)" />
        </div>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Invoices formatted and sorted by locale" [locale]="locale()" [sort]="[{ field: 'customer', order: 1 }]" [globalFilter]="query()" [globalFilterFields]="['customer']">
            <p-data-grid-table-container [style.height.px]="360">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="customer" [flex]="2" [minWidth]="200">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Customer</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="amount" dataType="number" [format]="euros" [flex]="1" [minWidth]="150">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Amount</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="issued" dataType="date" [format]="longDate" [flex]="1" [minWidth]="170">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Issued</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="customer" />
                            <p-data-grid-cell field="amount" />
                            <p-data-grid-cell field="issued" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                    <p-data-grid-empty-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesInternationalizationLocaleDemo {
    readonly rows = createInvoices();
    readonly locale = signal('en-US');
    readonly query = signal('');
    readonly locales = [
        { label: 'English (United States)', value: 'en-US' },
        { label: 'German (Germany)', value: 'de-DE' },
        { label: 'Swedish (Sweden)', value: 'sv-SE' },
        { label: 'Turkish (Turkey)', value: 'tr-TR' },
        { label: 'Japanese (Japan)', value: 'ja-JP' }
    ];
    readonly euros = { style: 'currency', currency: 'EUR' } as const;
    readonly longDate = { dateStyle: 'long' } as const;
}
