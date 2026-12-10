import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesClipboardCopyDemo } from '../../demos/features-clipboard-copy-demo';

@Component({
    selector: 'dg-clipboard-copy-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesClipboardCopyDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p><i>Ctrl</i> or <i>Cmd</i> with <i>C</i> copies the selection, ready to paste into a spreadsheet, a mail or another grid. Copy needs a selection, so set <i>selectionMode</i>.</p>
            <h3 id="copy-usage">Usage</h3>
            <p>Drag across some cells, copy them, then paste into the box under the grid.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-copy-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The clipboard gets tab separated text and an HTML table. The text is what the cells show, with the column formatters applied. Hidden columns are left out, and rows come in the order the user sees them.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Selection</th>
                            <th>What is copied</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Rows (<i>selectionUnit="row"</i>)</td>
                            <td>The selected rows, with every visible column</td>
                        </tr>
                        <tr>
                            <td>Cells or a range</td>
                            <td>The range as a rectangle</td>
                        </tr>
                        <tr>
                            <td>Select all (row unit)</td>
                            <td>Every row of the view, with every visible column</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="copy-copy-with-headers">Copy with headers</h3>
            <p>Set <i>copyHeaders</i> on the root and every copy starts with a line of column titles. Without it, <i>Ctrl</i> or <i>Cmd</i> with <i>Shift</i> and <i>C</i> adds the titles to that one copy.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Leave the titles out of a copy that will be pasted back into a grid, or they are pasted as a row.</p>
            <h3 id="copy-cut">Cut</h3>
            <p><i>Ctrl</i> or <i>Cmd</i> with <i>X</i> copies the selection, then clears its editable cells as one change that one undo brings back. Cut needs <i>editingPlugin()</i> and a cell or range selection.</p>
            <h3 id="copy-spreadsheet-formulas">Spreadsheet formulas</h3>
            <p>
                A spreadsheet runs a cell that starts with <i>=</i>, <i>+</i>, <i>-</i> or <i>&#64;</i> as a formula. The grid puts a single quote in front of such text so it stays text, and takes the quote off again when the text is pasted into a
                grid.
            </p>
            <h3 id="copy-large-copies">Large copies</h3>
            <p>A copy of more than 100,000 cells does not touch the clipboard. The grid emits <i>(copyRequest)</i> with the size of the selection instead, so the application can ask the user to narrow it or export on the server.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="copy-details">Details</h3>
            <ul>
                <li>With nothing selected, the key does nothing.</li>
                <li>A template inside a cell is not copied; <i>format</i>, <i>valueFormatter</i> and <i>valueGetter</i> are.</li>
                <li>Text marked with the mouse inside one cell is copied by the browser as plain text.</li>
                <li>Cut leaves locked cells as they are, and clears nothing with whole rows selected.</li>
                <li>Several ranges, cut and the formula guard follow the <a [routerLink]="'/datagrid/reference'" fragment="clipboard" class="doc-link">copy details</a>.</li>
            </ul>
            <h3 id="copy-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/clipboard'" fragment="paste" class="doc-link">Paste</a></li>
                <li><a [routerLink]="'/datagrid/export'" fragment="overview" class="doc-link">Export</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgClipboardCopyDoc {
    readonly code1: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" selectionMode="multiple" selectionUnit="range" copyHeaders>...</p-data-grid-root>` };
    readonly code2: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" selectionMode="multiple" (copyRequest)="tooMany.set($event)">...</p-data-grid-root>` };
    readonly code3: Code = { typescript: `readonly tooMany = signal<DataGridCopyRequest | null>(null);` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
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
    template: \`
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
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class CopyDemo {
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
}`
    };
}
