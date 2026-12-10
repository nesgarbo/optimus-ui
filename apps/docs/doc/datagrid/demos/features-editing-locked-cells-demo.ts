import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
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
    template: `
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
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesEditingLockedCellsDemo {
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
}
