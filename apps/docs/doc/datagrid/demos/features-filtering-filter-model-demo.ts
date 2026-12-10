import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { type DataGridFilterMeta, DataGridParts } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createCustomers } from '../data/customers';

@Component({
    selector: 'data-grid-filter-model-demo',
    imports: [DataGridParts, ButtonDirective],
    standalone: true,
    template: `
        <div class="flex items-center gap-3 mb-3">
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="filters.set({ balance: { value: 900, matchMode: 'gte' } })">Large accounts</button>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="filters.set(newInSpain)">New customers in Spain</button>
            <button pButton type="button" severity="secondary" [outlined]="true" [disabled]="!hasFilters()" (click)="filters.set({})">Clear filters</button>
        </div>
        <p class="mb-3">
            Filter model: <code>{{ json() }}</code>
        </p>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Customers filtered by a model" [filters]="filters()" (filter)="filters.set($event.filters)">
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="180">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="country.name" [flex]="1" [minWidth]="140">
                                <p-data-grid-thead-title>Country</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="status" [flex]="1" [minWidth]="140">
                                <p-data-grid-thead-title>Status</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="balance" dataType="number" [flex]="1" [minWidth]="130">
                                <p-data-grid-thead-title>Balance</p-data-grid-thead-title>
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
export class DgFeaturesFilteringFilterModelDemo {
    readonly rows = createCustomers(500);
    readonly filters = signal<DataGridFilterMeta>({});
    readonly newInSpain: DataGridFilterMeta = {
        'country.name': { value: 'Spain', matchMode: 'equals' },
        status: { value: 'new', matchMode: 'equals' }
    };
    readonly hasFilters = computed(() => Object.keys(this.filters()).length > 0);
    readonly json = computed(() => (this.hasFilters() ? JSON.stringify(this.filters()) : '{}'));
}
