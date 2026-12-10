import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridFilterBuilderUI, type DataGridFilterGroup, DataGridParts } from '@openng/optimus-ui/datagrid';
import { createCustomers, customerStatuses, representativeNames } from '../data/customers';

@Component({
    selector: 'data-grid-filter-query-demo',
    imports: [DataGridParts, DataGridFilterBuilderUI],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Customers filtered by a query" [(filterQuery)]="query">
            <p-data-grid-filter-builder-ui [options]="options" [maxDepth]="2" />
            <p-data-grid-table-container [style.height.px]="400">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [width]="200">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="representative.name" [width]="170">
                                <p-data-grid-thead-title>Agent</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="balance" dataType="number" [width]="140">
                                <p-data-grid-thead-title>Balance</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="status" [width]="140">
                                <p-data-grid-thead-title>Status</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesFilteringFilterQueryDemo {
    readonly rows = createCustomers(500);
    readonly options = {
        'representative.name': representativeNames.map((name) => ({ label: name, value: name })),
        status: customerStatuses.map((status) => ({ label: status, value: status }))
    };
    readonly query = signal<DataGridFilterGroup | null>({
        operator: 'or',
        conditions: [
            { field: 'status', matchMode: 'equals', value: 'new' },
            {
                operator: 'and',
                conditions: [
                    { field: 'representative.name', matchMode: 'equals', value: representativeNames[0] },
                    { field: 'balance', matchMode: 'gte', value: 500 }
                ]
            }
        ]
    });
}
