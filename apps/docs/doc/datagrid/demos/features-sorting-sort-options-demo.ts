import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts, DataGridSortIconsUI } from '@openng/optimus-ui/datagrid';
import { Select } from '@openng/optimus-ui/select';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-sort-options-demo',
    imports: [DataGridSortIconsUI, DataGridParts, FormsModule, Select],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products with null ratings" [nullOrder]="nullOrder()" [locale]="locale()" [removableSort]="true">
            <p-data-grid-toolbar ariaLabel="Sort options">
                <label class="flex flex-wrap items-center gap-2">
                    Rows without a rating
                    <p-select appendTo="body" ariaLabel="Rows without a rating" [options]="nullSortOptions" optionLabel="label" optionValue="value" [ngModel]="nullOrder()" (ngModelChange)="nullOrder.set($event)" />
                </label>
                <label class="flex flex-wrap items-center gap-2">
                    Sort texts as
                    <p-select appendTo="body" ariaLabel="Sort texts as" [options]="localeOptions" optionLabel="label" optionValue="value" [ngModel]="locale()" (ngModelChange)="locale.set($event)" />
                </label>
                <p-data-grid-sort field="rating">
                    Sort by rating from here
                    <p-data-grid-sort-icons-ui />
                </p-data-grid-sort>
            </p-data-grid-toolbar>
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="220">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="rating" dataType="number" [flex]="1" [minWidth]="160" [valueFormatter]="rate">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Rating</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                </p-data-grid-sort>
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
export class DgFeaturesSortingSortOptionsDemo {
    readonly rows = createProducts(500).map((product, i) => ({ id: product.id, name: i % 7 === 0 ? `Åke ${product.name}` : product.name, rating: i % 4 === 0 ? null : product.rating }));
    readonly nullOrder = signal<'first' | 'last'>('last');
    readonly locale = signal('en');
    readonly nullSortOptions = [
        { label: 'Last', value: 'last' },
        { label: 'First when ascending', value: 'first' }
    ];
    readonly localeOptions = [
        { label: 'English', value: 'en' },
        { label: 'Swedish', value: 'sv' }
    ];
    readonly rate = (value: unknown) => (value === null ? 'No rating' : (value as number).toFixed(1));
}
