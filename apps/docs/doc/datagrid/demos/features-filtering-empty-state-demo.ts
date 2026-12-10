import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-empty-state-demo',
    imports: [DataGridParts, ButtonDirective, InputText],
    standalone: true,
    template: `
        <div class="flex items-center gap-3 mb-3">
            <label class="flex items-center gap-2">
                Search
                <input #queryInput pInputText type="search" [value]="query()" (input)="query.set(queryInput.value)" />
            </label>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="rows.set(rows().length ? [] : products)">
                {{ rows().length ? 'Remove the data' : 'Restore the data' }}
            </button>
        </div>
        <p-data-grid-root [data]="rows()" dataKey="id" ariaLabel="Products with an empty state" [globalFilter]="query()" [globalFilterFields]="['name', 'category']">
            <p-data-grid-table-container [style.height.px]="300">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [flex]="column.flex" [minWidth]="column.minWidth">
                                    <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                    <p-data-grid-empty-tbody>
                        <ng-template pDataGridEmptyDef let-filtered="filtered">
                            @if (filtered) {
                                <div class="flex flex-col items-center gap-3">
                                    <span>No product matches "{{ query() }}".</span>
                                    <button pButton type="button" severity="secondary" [outlined]="true" (click)="query.set('')">Clear the search</button>
                                </div>
                            } @else {
                                <span>There are no products yet.</span>
                            }
                        </ng-template>
                    </p-data-grid-empty-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesFilteringEmptyStateDemo {
    readonly products = createProducts(200);
    readonly rows = signal(this.products);
    readonly query = signal('');
    readonly columns = [
        { field: 'name', title: 'Name', flex: 2, minWidth: 160, dataType: undefined },
        { field: 'category', title: 'Category', flex: 1, minWidth: 110, dataType: undefined },
        { field: 'price', title: 'Price', flex: 1, minWidth: 100, dataType: 'number' as const }
    ];
}
