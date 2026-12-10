import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgExamplesRetailBrandedInvoicesDemo } from '../../demos/examples-retail-branded-invoices-demo';

@Component({
    selector: 'dg-examples-branded-invoices-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgExamplesRetailBrandedInvoicesDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-branded-invoices-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="branded-invoices-try-it">Try it</h3>
            <ol>
                <li>Switch between العربية and Deutsch: titles, dates and amounts change, and so does the direction.</li>
                <li>Sort by the amount, then hold Shift and sort by the due date to sort by both.</li>
                <li>Search for a customer or an invoice number; the status bar shows the count.</li>
                <li>Tab into the grid and move with the arrow keys to see the brand-colored focus ring.</li>
            </ol>
            <h3 id="branded-invoices-how-it-is-built">How it is built</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/internationalization'" fragment="overview" class="doc-link">Internationalization</a> for the language and the formats.</li>
                <li><a [routerLink]="'/datagrid/internationalization'" fragment="rtl" class="doc-link">Right to left</a> for the direction.</li>
                <li><a [routerLink]="'/datagrid/customization'" fragment="unstyled" class="doc-link">Unstyled</a> for the page's own styling.</li>
                <li><a [routerLink]="'/datagrid/sorting'" fragment="multiple" class="doc-link">Multiple column sorting</a> for the second sort.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExamplesBrandedInvoicesDoc {
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { type DataGridLocaleText, DataGridParts } from '@openng/optimus-ui/datagrid';
import { InputText } from '@openng/optimus-ui/inputtext';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { localeTextAr } from '../data/locale-text.ar';
import { localeTextDe } from '../data/locale-text.de';

type Status = 'paid' | 'open' | 'overdue';
type Language = 'ar' | 'de';

interface Invoice {
    id: number;
    number: string;
    customer: number;
    issued: Date;
    due: Date;
    amount: number;
    status: Status;
}

interface Row extends Invoice {
    customerName: string;
}

interface Copy {
    readonly dir: 'rtl' | 'ltr';
    readonly locale: string;
    readonly currency: string;
    readonly localeText: DataGridLocaleText;
    readonly label: string;
    readonly search: string;
    readonly columns: Readonly<Record<'number' | 'customer' | 'issued' | 'due' | 'amount' | 'status', string>>;
    readonly status: Readonly<Record<Status, string>>;
    readonly customers: readonly string[];
}

const COPY: Readonly<Record<Language, Copy>> = {
    ar: {
        dir: 'rtl',
        locale: 'ar-EG',
        currency: 'EGP',
        localeText: localeTextAr,
        label: 'الفواتير',
        search: 'بحث في الفواتير',
        columns: { number: 'رقم الفاتورة', customer: 'العميل', issued: 'تاريخ الإصدار', due: 'تاريخ الاستحقاق', amount: 'المبلغ', status: 'الحالة' },
        status: { paid: 'مدفوعة', open: 'مفتوحة', overdue: 'متأخرة' },
        customers: ['شركة النيل للتجارة', 'مؤسسة الأهرام', 'مكتبة الإسكندرية الحديثة', 'دار الشروق للنشر', 'مطاعم الفيروز', 'صيدلية الشفاء', 'مصنع الدلتا للنسيج', 'فندق القاهرة الكبير']
    },
    de: {
        dir: 'ltr',
        locale: 'de-DE',
        currency: 'EUR',
        localeText: localeTextDe,
        label: 'Rechnungen',
        search: 'Rechnungen durchsuchen',
        columns: { number: 'Rechnungsnummer', customer: 'Kunde', issued: 'Ausgestellt', due: 'Fällig', amount: 'Betrag', status: 'Status' },
        status: { paid: 'Bezahlt', open: 'Offen', overdue: 'Überfällig' },
        customers: ['Nordlicht Handel GmbH', 'Bäckerei Sommer', 'Rheinwerk Logistik AG', 'Buchhandlung am Markt', 'Café Lindenhof', 'Apotheke zum Stern', 'Weberei Kessler', 'Hotel Alpenblick']
    }
};

const DAY = 86_400_000;
const TODAY = Date.UTC(2026, 10, 20);

const invoices: Invoice[] = Array.from({ length: 2000 }, (_, id) => {
    const issued = TODAY - ((id * 7919) % 240) * DAY;
    const due = issued + 30 * DAY;
    const paid = (id * 31) % 5 !== 0;

    return {
        id,
        number: \`INV-\${String(26000 + id)}\`,
        customer: (id * 13) % 8,
        issued: new Date(issued),
        due: new Date(due),
        amount: Math.round(((id * 104729) % 900000) + 5000) / 100,
        status: paid ? 'paid' : due < TODAY ? 'overdue' : 'open'
    };
});

@Component({
    selector: 'data-grid-branded-invoices-demo',
    imports: [DataGridParts, FormsModule, InputText, SelectButton],
    standalone: true,
    template: \`
        <div class="branded-invoices" [attr.dir]="copy().dir" [attr.lang]="language()">
            <div class="bar">
                <p-selectbutton [options]="languages" optionLabel="label" optionValue="value" [allowEmpty]="false" [ngModel]="language()" (ngModelChange)="language.set($event)" ariaLabel="Language" />
                <label class="find">
                    <i class="pi pi-search" aria-hidden="true"></i>
                    <input pInputText type="search" [attr.aria-label]="copy().search" [placeholder]="copy().search" [ngModel]="query()" (ngModelChange)="query.set($event)" />
                </label>
            </div>
            <p-data-grid-root [data]="rows()" dataKey="id" [ariaLabel]="copy().label" [locale]="copy().locale" [localeText]="copy().localeText" unstyled [globalFilter]="query()" [globalFilterFields]="fields" sortMode="multiple" [rowHeight]="44">
                <p-data-grid-table-container style="height: var(--demo-grid-height, 480px)">
                    <p-data-grid-table>
                        <p-data-grid-thead>
                            <p-data-grid-thead-row>
                                @for (column of columns(); track column.field) {
                                    <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [width]="column.width" [flex]="column.flex" [minWidth]="column.minWidth" [frozen]="column.frozen">
                                        <p-data-grid-sort>
                                            <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                            <p-data-grid-sort-indicator match="asc"><i class="pi pi-sort-up" aria-hidden="true"></i></p-data-grid-sort-indicator>
                                            <p-data-grid-sort-indicator match="desc"><i class="pi pi-sort-down" aria-hidden="true"></i></p-data-grid-sort-indicator>
                                            <p-data-grid-sort-indicator match="unsorted"><i class="pi pi-sort-alt" aria-hidden="true"></i></p-data-grid-sort-indicator>
                                        </p-data-grid-sort>
                                    </p-data-grid-thead-cell>
                                }
                            </p-data-grid-thead-row>
                        </p-data-grid-thead>
                        <p-data-grid-tbody>
                            <p-data-grid-row *pDataGridRowDef="let row of rows()">
                                <p-data-grid-cell field="number" />
                                <p-data-grid-cell field="customerName" />
                                <p-data-grid-cell field="issued">{{ formats().date.format(row.issued) }}</p-data-grid-cell>
                                <p-data-grid-cell field="due">{{ formats().date.format(row.due) }}</p-data-grid-cell>
                                <p-data-grid-cell field="amount">
                                    <span class="amount">{{ formats().money.format(row.amount) }}</span>
                                </p-data-grid-cell>
                                <p-data-grid-cell field="status">
                                    <span class="status" [class]="row.status">{{ copy().status[row.status] }}</span>
                                </p-data-grid-cell>
                            </p-data-grid-row>
                        </p-data-grid-tbody>
                        <p-data-grid-empty-tbody />
                    </p-data-grid-table>
                </p-data-grid-table-container>
                <p-data-grid-status-bar />
            </p-data-grid-root>
        </div>
    \`,
    styles: \`
        .branded-invoices {
            --brand-ink: #1d2b3a;
            --brand-muted: #5b6b7c;
            --brand-line: #d9e1e8;
            --brand-head: #f2f6f9;
            --brand-accent: #0b6e4f;
            --brand-row-hover: #eef6f2;
            --brand-focus: #0b6e4f;
            color: var(--brand-ink);
            font-variant-numeric: tabular-nums;
        }

        :host-context(.p-dark) .branded-invoices {
            --brand-ink: #e6edf3;
            --brand-muted: #9fb0c0;
            --brand-line: #2c3a48;
            --brand-head: #17212b;
            --brand-accent: #3fb68b;
            --brand-row-hover: #1b2a24;
            --brand-focus: #3fb68b;
        }

        .bar {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.75rem;
            margin-block-end: 0.75rem;
        }

        .find {
            display: inline-flex;
            align-items: center;
            gap: 0.5rem;
            flex: 1 1 16rem;
        }

        :host ::ng-deep [data-part='table-container'] {
            border: 1px solid var(--brand-line);
            border-radius: 12px;
        }

        :host ::ng-deep [data-part='thead-cell'] {
            display: flex;
            align-items: center;
            padding-inline: 0.75rem;
            background: var(--brand-head);
            border-block-end: 2px solid var(--brand-accent);
            font-weight: 600;
        }

        :host ::ng-deep [data-part='sort-button'] {
            display: inline-flex;
            align-items: center;
            gap: 0.375rem;
            border: 0;
            background: none;
            color: inherit;
            font: inherit;
            cursor: pointer;
        }

        :host ::ng-deep [data-part='row'] {
            border-block-end: 1px solid var(--brand-line);
        }

        :host ::ng-deep [data-part='row']:hover,
        :host ::ng-deep [data-part='row'][aria-selected='true'] {
            background: var(--brand-row-hover);
        }

        :host ::ng-deep [data-part='cell'] {
            display: flex;
            align-items: center;
            padding-inline: 0.75rem;
        }

        :host ::ng-deep [data-part='cell'][data-frozen],
        :host ::ng-deep [data-part='thead-cell'][data-frozen] {
            background: var(--brand-head);
        }

        :host ::ng-deep [data-part='cell']:focus-visible,
        :host ::ng-deep [data-part='thead-cell']:focus-visible {
            outline: 2px solid var(--brand-focus);
            outline-offset: -2px;
        }

        :host ::ng-deep [data-part='status-bar'] {
            padding: 0.5rem 0.75rem;
            color: var(--brand-muted);
        }

        .amount {
            inline-size: 100%;
            text-align: end;
        }

        .status {
            display: inline-flex;
            align-items: center;
            gap: 0.375rem;
            padding: 0.125rem 0.5rem;
            border-radius: 999px;
            font-size: 0.8125rem;
            font-weight: 600;
        }

        .status::before {
            content: '';
            inline-size: 0.5rem;
            block-size: 0.5rem;
            border-radius: 50%;
            background: currentColor;
        }

        .status.paid {
            color: #0b6e4f;
            background: #e3f4ec;
        }

        .status.open {
            color: #7a5200;
            background: #fdf1d6;
        }

        .status.overdue {
            color: #a1262c;
            background: #fbe4e5;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class BrandedInvoicesDemo {
    protected readonly languages = [
        { label: 'العربية', value: 'ar' },
        { label: 'Deutsch', value: 'de' }
    ];
    protected readonly fields = ['number', 'customerName'];
    protected readonly language = signal<Language>('ar');
    protected readonly query = signal('');
    protected readonly copy = computed(() => COPY[this.language()]);
    protected readonly formats = computed(() => ({
        date: new Intl.DateTimeFormat(this.copy().locale, { dateStyle: 'medium', timeZone: 'UTC' }),
        money: new Intl.NumberFormat(this.copy().locale, { style: 'currency', currency: this.copy().currency })
    }));
    protected readonly rows = computed<Row[]>(() => invoices.map((invoice) => ({ ...invoice, customerName: this.copy().customers[invoice.customer] })));
    protected readonly columns = computed(() => [
        { field: 'number', title: this.copy().columns.number, width: 150, flex: undefined, minWidth: undefined, dataType: undefined, frozen: 'start' as const },
        { field: 'customerName', title: this.copy().columns.customer, width: undefined, flex: 2, minWidth: 220, dataType: undefined, frozen: undefined },
        { field: 'issued', title: this.copy().columns.issued, width: 150, flex: undefined, minWidth: undefined, dataType: 'date' as const, frozen: undefined },
        { field: 'due', title: this.copy().columns.due, width: 150, flex: undefined, minWidth: undefined, dataType: 'date' as const, frozen: undefined },
        { field: 'amount', title: this.copy().columns.amount, width: 160, flex: undefined, minWidth: undefined, dataType: 'number' as const, frozen: undefined },
        { field: 'status', title: this.copy().columns.status, width: 140, flex: undefined, minWidth: undefined, dataType: undefined, frozen: undefined }
    ]);
}`
    };
}
