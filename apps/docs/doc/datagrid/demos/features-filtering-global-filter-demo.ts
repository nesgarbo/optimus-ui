import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { InputText } from '@openng/optimus-ui/inputtext';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-global-filter-demo',
    imports: [DataGridParts, InputText],
    standalone: true,
    template: `
        <label class="flex items-center gap-2 mb-3">
            Search
            <input #queryInput pInputText type="search" placeholder="Name, category, brand or country" [value]="query()" (input)="query.set(queryInput.value)" />
        </label>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products with one search box" [globalFilter]="query()" [globalFilterFields]="['name', 'category', 'brand', 'country']">
            <p-data-grid-table-container [style.height.px]="360">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [flex]="column.flex" [minWidth]="column.minWidth">
                                    <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                    <p-data-grid-empty-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesFilteringGlobalFilterDemo {
    readonly rows = createProducts(5000);
    readonly query = signal('');
    readonly columns = [
        { field: 'name', title: 'Name', flex: 2, minWidth: 140 },
        { field: 'category', title: 'Category', flex: 1, minWidth: 100 },
        { field: 'brand', title: 'Brand', flex: 1, minWidth: 90 },
        { field: 'country', title: 'Country', flex: 1, minWidth: 100 }
    ];
}
