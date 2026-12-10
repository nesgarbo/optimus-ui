import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridFilterMenuUI, DataGridParts, DataGridSortIconsUI, DataGridStatusBarUI } from '@openng/optimus-ui/datagrid';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Tag } from '@openng/optimus-ui/tag';
import { createCustomers, type Customer, customerStatuses } from '../data/customers';

@Component({
    selector: 'data-grid-filter-overview-demo',
    imports: [DataGridParts, DataGridFilterMenuUI, DataGridSortIconsUI, DataGridStatusBarUI, CurrencyPipe, Tag, IconField, InputIcon, InputText],
    standalone: true,
    template: `
        <div class="mb-3 search">
            <label>
                Search customers
                <p-iconfield>
                    <p-inputicon><i class="pi pi-search" aria-hidden="true"></i></p-inputicon>
                    <input #queryInput pInputText type="search" placeholder="Name, country or agent" [value]="query()" (input)="query.set(queryInput.value)" />
                </p-iconfield>
            </label>
        </div>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Customers with a search box and column filters" [globalFilter]="query()" [globalFilterFields]="['name', 'country.name', 'representative.name']" [rowHeight]="44" [rowHover]="true">
            <p-data-grid-table-container [style.height.px]="360">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="140">
                                <p-data-grid-sort><p-data-grid-thead-title>Name</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="country.name" [flex]="1" [minWidth]="110">
                                <p-data-grid-sort><p-data-grid-thead-title>Country</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="status" [flex]="1" [minWidth]="140">
                                <p-data-grid-sort><p-data-grid-thead-title>Status</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                <p-data-grid-filter-menu-ui [options]="statuses" [matchModeOptions]="pickModes" />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="balance" dataType="number" align="end" [flex]="1" [minWidth]="150">
                                <p-data-grid-sort><p-data-grid-thead-title>Balance</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                <p-data-grid-filter-menu-ui />
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="country.name" />
                            <p-data-grid-cell field="status"><p-tag [value]="item.status" severity="secondary" /></p-data-grid-cell>
                            <p-data-grid-cell field="balance">{{ item.balance | currency: 'USD' : 'symbol' : '1.0-0' }}</p-data-grid-cell>
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                    <p-data-grid-empty-tbody>No customer matches the filters.</p-data-grid-empty-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-status-bar-ui />
        </p-data-grid-root>
    `,
    styles: `
        .search {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
        }
        label {
            display: inline-flex;
            align-items: center;
            gap: 0.5rem;
            max-width: 100%;
            font-weight: 500;
        }
        p-iconfield {
            flex: 1;
            min-width: 0;
        }
        input {
            width: 18rem;
            max-width: 100%;
            min-width: 0;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesFilteringFilterOverviewDemo {
    readonly rows: Customer[] = createCustomers(500);
    readonly query = signal('');
    readonly statuses = customerStatuses.map((status) => ({ label: status, value: status }));
    readonly pickModes = [
        { label: 'Is', value: 'equals' as const },
        { label: 'Is not', value: 'notEquals' as const }
    ];
}
