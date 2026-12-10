import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts, type DataGridSelection, EMPTY_SELECTION } from '@openng/optimus-ui/datagrid';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Textarea } from '@openng/optimus-ui/textarea';

interface Account {
    id: number;
    company: string;
    contact: string;
    phone: string;
    balance: number;
}

@Component({
    selector: 'data-grid-copy-demo',
    imports: [DataGridParts, FormsModule, Checkbox, Textarea],
    standalone: true,
    template: `
        <div class="flex items-center gap-2 mb-3">
            <p-checkbox inputId="copy-demo-headers" [binary]="true" [ngModel]="headers()" (ngModelChange)="headers.set($event)" />
            <label for="copy-demo-headers">Start every copy with the column titles</label>
        </div>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Accounts whose cells can be copied" selectionMode="multiple" selectionUnit="range" [(selection)]="selection" [copyHeaders]="headers()" [rowHeight]="40">
            <p-data-grid-table-container [style.height.px]="300">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="company" [flex]="2" [minWidth]="130">
                                <p-data-grid-thead-title>Company</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="contact" [flex]="1" [minWidth]="110">
                                <p-data-grid-thead-title>Contact</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="phone" [flex]="1" [minWidth]="160">
                                <p-data-grid-thead-title>Phone</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="balance" dataType="number" [flex]="1" [minWidth]="110" [format]="money">
                                <p-data-grid-thead-title>Balance</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            <p-data-grid-cell field="company" />
                            <p-data-grid-cell field="contact" />
                            <p-data-grid-cell field="phone" />
                            <p-data-grid-cell field="balance" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
        <label class="block mt-3 mb-2" for="copy-demo-target">Paste here to see the text the grid copied</label>
        <textarea pTextarea id="copy-demo-target" class="w-full font-mono" rows="5" [ngModel]="text()" (ngModelChange)="text.set($event)"></textarea>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesClipboardCopyDemo {
    readonly money = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } as const;
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly text = signal('');
    readonly headers = signal(false);
    readonly rows: Account[] = [
        { id: 1, company: 'Norvale Traders', contact: 'Elena Marsh', phone: '+44 20 7946 0958', balance: 12480.5 },
        { id: 2, company: 'Castellan Logistics', contact: 'Daniel Okafor', phone: '+49 30 901820', balance: 3290 },
        { id: 3, company: 'Farrowby Systems', contact: 'Priya Raman', phone: '020 7946 0321', balance: 87215.75 },
        { id: 4, company: 'Tamsin Foods', contact: 'Tomás Ruiz', phone: '+34 91 123 4567', balance: 560.25 },
        { id: 5, company: 'Wintrell Energy', contact: 'Hannah Becker', phone: '+1 415 555 0134', balance: 45100 },
        { id: 6, company: 'Aldmoor Health', contact: 'Marcus Lee', phone: '+81 3 5555 0101', balance: 9875.9 },
        { id: 7, company: 'Lindholt Media', contact: 'Sofia Rossi', phone: '030 1234 5678', balance: 150 },
        { id: 8, company: 'Pembrey Partners', contact: 'Kenji Watanabe', phone: '+33 1 40 20 50 50', balance: 23000 }
    ];
}
