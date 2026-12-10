import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesInternationalizationLocaleDemo } from '../../demos/features-internationalization-locale-demo';
import { DgFeaturesInternationalizationTimeZoneDemo } from '../../demos/features-internationalization-time-zone-demo';

@Component({
    selector: 'dg-internationalization-locale-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesInternationalizationLocaleDemo, DgFeaturesInternationalizationTimeZoneDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p><i>locale</i> on the root is a BCP 47 tag such as <i>de-DE</i>, <i>sv</i> or <i>ja-JP</i>. One value sets how numbers and dates look, how text sorts and how typed values are read.</p>
            <h3 id="locale-usage">Usage</h3>
            <p>Pick a locale and the same data changes: under Swedish, Å, Ä and Ö sort after Z, while under German Ä sorts with A. Search for <i>ozturk</i> finds Öztürk Ticaret in every locale.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-locale-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Area</th>
                            <th>Effect</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Number and date cells</td>
                            <td>Formatted for the locale</td>
                        </tr>
                        <tr>
                            <td>Sorting</td>
                            <td>The locale's collation: a German <i>ä</i> next to <i>a</i>, a Swedish <i>å</i> after <i>z</i></td>
                        </tr>
                        <tr>
                            <td>Text filters, search</td>
                            <td>Case and accent folding, including the dotted and dotless <i>i</i> of Turkish</td>
                        </tr>
                        <tr>
                            <td>Typed and pasted values</td>
                            <td>Read with the locale's separators: <i>1.234,5</i> is a number in <i>de</i></td>
                        </tr>
                        <tr>
                            <td>Announcements</td>
                            <td>Plural rules and number formats of the screen reader messages and the status bar</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="locale-numbers-and-dates">Numbers and dates</h3>
            <p><i>format</i> on the header cell takes <i>Intl.NumberFormat</i> or <i>Intl.DateTimeFormat</i> options.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>For text that depends on the row, use a <i>valueFormatter</i>; see <a [routerLink]="'/datagrid/columns'" fragment="formatting" class="doc-link">Formatting</a>.</p>
            <h3 id="locale-time-zone">Time zone</h3>
            <p><i>timeZone</i> on the root is an IANA name such as <i>UTC</i> or <i>Asia/Tokyo</i>. Dates are written in that zone, so a server and a browser in different zones agree. Switch between UTC and Tokyo: the orders move by nine hours.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-time-zone-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>provideDataGridDefaults(&#123; timeZone: 'UTC' &#125;)</i> sets the zone for every grid that does not set its own.</p>
            <h3 id="locale-set-it-for-the-whole-application">Set it for the whole application</h3>
            <p>
                <i>provideDataGridDefaults(&#123; locale: 'de' &#125;)</i> sets the locale for every grid that does not set its own. Labels go in the same call; see
                <a [routerLink]="'/datagrid/internationalization'" fragment="locale-text" class="doc-link">Labels</a>.
            </p>
            <h3 id="locale-exports">Exports</h3>
            <p>
                CSV and XLSX cells hold the raw values unless <i>formatted</i> is set, so a file does not depend on the locale of the person who made it. The totals row of an XLSX export is named by the <i>total</i> label or the
                <i>totalLabel</i> option. See <a [routerLink]="'/datagrid/export'" fragment="options" class="doc-link">Scope and columns</a>.
            </p>
            <h3 id="locale-locale-and-language">Locale and language</h3>
            <p>
                <i>locale</i> does not translate text. Set <i>localeText</i> too, as the <a [routerLink]="'/datagrid/internationalization'" fragment="overview" class="doc-link">overview</a> shows. Direction is separate as well: see
                <a [routerLink]="'/datagrid/internationalization'" fragment="rtl" class="doc-link">Right to left</a>.
            </p>
            <h3 id="locale-details">Details</h3>
            <ul>
                <li>Without <i>locale</i> every grid uses the <i>LOCALE_ID</i> of the application, also per request on the server; <i>en-US</i> leaves the browser's locale in place.</li>
                <li><i>en_US</i> reads as <i>en-US</i>; an invalid tag falls back to the browser's locale. <i>getLocale()</i> returns the tag in use.</li>
                <li>A <i>timeZone</i> in a column's <i>format</i> wins for that column. A date-only string such as <i>2025-03-14</i> is unaffected.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgInternationalizationLocaleDoc {
    readonly code1: Code = { html: `<p-data-grid-root [data]="invoices" dataKey="id" ariaLabel="Invoices" locale="sv-SE"> ... </p-data-grid-root>` };
    readonly code2: Code = {
        html: `<p-data-grid-thead-cell field="amount" dataType="number" [format]="{ style: 'currency', currency: 'EUR' }">
    <p-data-grid-thead-title>Amount</p-data-grid-thead-title>
</p-data-grid-thead-cell>
<p-data-grid-thead-cell field="issued" dataType="date" [format]="{ dateStyle: 'long' }">
    <p-data-grid-thead-title>Issued</p-data-grid-thead-title>
</p-data-grid-thead-cell>`
    };
    readonly code3: Code = { html: `<p-data-grid-root [data]="orders" dataKey="id" ariaLabel="Orders" timeZone="Asia/Tokyo"> ... </p-data-grid-root>` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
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
    template: \`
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
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class LocaleDemo {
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
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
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
    template: \`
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
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class TimeZoneDemo {
    readonly rows = ORDERS;
    readonly placedFormat = PLACED;
    readonly timeZone = signal('UTC');
    readonly zones = [
        { label: 'UTC', value: 'UTC' },
        { label: 'Asia/Tokyo', value: 'Asia/Tokyo' }
    ];
}`
    };
}
