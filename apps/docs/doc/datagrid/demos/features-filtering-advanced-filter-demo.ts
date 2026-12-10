import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridFilterMenuUI, DataGridParts, DataGridSortIconsUI } from '@openng/optimus-ui/datagrid';
import { createCustomers, customerStatuses } from '../data/customers';

@Component({
    selector: 'data-grid-advanced-filter-demo',
    imports: [DataGridParts, DataGridFilterMenuUI, DataGridSortIconsUI],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Customers with menu filters">
            <p-data-grid-toolbar ariaLabel="Filters">
                <span class="flex items-center gap-1">
                    Activity
                    <p-data-grid-filter-menu-ui field="activity" dataType="numeric" [showOperator]="false" />
                </span>
            </p-data-grid-toolbar>
            <p-data-grid-table-container [style.height.px]="440">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [width]="200">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                </p-data-grid-sort>
                                <p-data-grid-filter-menu-ui placeholder="Name" [maxConstraints]="3" />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="balance" dataType="number" [width]="140">
                                <p-data-grid-thead-title>Balance</p-data-grid-thead-title>
                                <p-data-grid-filter-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="date" dataType="date" [width]="150">
                                <p-data-grid-thead-title>Date</p-data-grid-thead-title>
                                <p-data-grid-filter-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="status" [width]="150">
                                <p-data-grid-thead-title>Status</p-data-grid-thead-title>
                                <p-data-grid-filter-menu-ui [options]="statuses" [matchModeOptions]="pickModes" />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="verified" dataType="boolean" [width]="120">
                                <p-data-grid-thead-title>Verified</p-data-grid-thead-title>
                                <p-data-grid-filter-menu-ui [maxConstraints]="1" />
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
export class DgFeaturesFilteringAdvancedFilterDemo {
    readonly rows = createCustomers(500);
    readonly statuses = customerStatuses.map((status) => ({ label: status, value: status }));
    readonly pickModes = [
        { label: 'Is', value: 'equals' as const },
        { label: 'Is not', value: 'notEquals' as const }
    ];
}
