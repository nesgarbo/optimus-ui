import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesEditingLockedCellsDemo } from '../../demos/features-editing-locked-cells-demo';

@Component({
    selector: 'dg-editing-locked-cells-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesEditingLockedCellsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p><i>editable</i> on a header cell makes a whole column editable. <i>[cellEditable]</i> locks single cells by row, for a paid invoice or an approved record.</p>
            <h3 id="locked-cells-a-rule-per-row">A rule per row</h3>
            <p>Set <i>[cellEditable]</i> on the root to a function <i>(row, field) =&gt; boolean</i>. It runs for the cells of editable columns, and <i>false</i> keeps that cell read only.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>In the demo the rule locks the rows whose status is Paid. Type in a Customer cell of a draft invoice, then of a paid one.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-locked-cells-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="locked-cells-what-a-locked-cell-refuses">What a locked cell refuses</h3>
            <p>A locked cell is read only for every way in: typing, <i>F2</i>, row edit, paste, fill and replace. Paste and replace count it as skipped. The cell carries <i>aria-readonly="true"</i>, so a screen reader says it cannot be changed.</p>
            <p>Keep the rule a plain test of the row; it runs for each cell a block writes.</p>
            <h3 id="locked-cells-read-only-columns">Read-only columns</h3>
            <p>A column without <i>editable</i> is read only for every row. To refuse a value rather than a cell, use <a [routerLink]="'/datagrid/editing'" fragment="validation" class="doc-link">validation</a>.</p>
        </app-docsectiontext>
    `
})
export class DgEditingLockedCellsDoc {
    readonly code1: Code = { html: `<p-data-grid-root [data]="invoices()" dataKey="id" editMode="cell" [cellEditable]="open" (cellEdit)="apply($event)"></p-data-grid-root>` };
    readonly code2: Code = {
        typescript: `interface Invoice {
    id: number;
    status: 'draft' | 'sent' | 'paid';
}

const open = (row: Invoice) => row.status !== 'paid';`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { applyCellChanges, type DataGridCellEditEvent, DataGridParts, editingPlugin } from '@openng/optimus-ui/datagrid';

interface Invoice {
    id: number;
    customer: string;
    amount: number;
    status: 'draft' | 'sent' | 'paid';
}

const CUSTOMERS = ['Halden', 'Brightwell', 'Corvane', 'Tessaly', 'Wrenfield', 'Okura', 'Hartwell', 'Stannard'];
const STATUSES: Invoice['status'][] = ['draft', 'sent', 'paid'];

@Component({
    selector: 'data-grid-locked-cells-demo',
    imports: [DataGridParts],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows()" dataKey="id" [plugins]="plugins" ariaLabel="Invoices" editMode="cell" [cellEditable]="open" (cellEdit)="apply($event)">
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="id" dataType="number" [width]="80">
                                <p-data-grid-thead-title>Invoice</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="customer" [flex]="2" [minWidth]="180" [editable]="true">
                                <p-data-grid-thead-title>Customer</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="amount" dataType="number" [flex]="1" [minWidth]="130" [editable]="true">
                                <p-data-grid-thead-title>Amount</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="status" [width]="120" [valueFormatter]="titleCase">
                                <p-data-grid-thead-title>Status</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="id" />
                            <p-data-grid-cell field="customer">
                                <p-data-grid-cell-editor />
                            </p-data-grid-cell>
                            <p-data-grid-cell field="amount">
                                <p-data-grid-cell-editor />
                            </p-data-grid-cell>
                            <p-data-grid-cell field="status" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class LockedCellsDemo {
    readonly plugins = [editingPlugin()];
    readonly rows = signal<Invoice[]>(
        Array.from({ length: 24 }, (_, i) => ({
            id: i + 1,
            customer: CUSTOMERS[i % CUSTOMERS.length],
            amount: 120 + ((i * 97) % 900),
            status: STATUSES[i % STATUSES.length]
        }))
    );
    readonly open = (row: Invoice) => row.status !== 'paid';
    readonly titleCase = (value: unknown) => String(value).charAt(0).toUpperCase() + String(value).slice(1);

    apply(event: DataGridCellEditEvent): void {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
    }
}`
    };
}
