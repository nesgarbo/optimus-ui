import { ChangeDetectionStrategy, Component, computed, inject, Injector, untracked, viewChild } from '@angular/core';
import { DataGridParts, DataGridRoot, dataGridSliceSignal, DataGridSortIconsUI, viewRows } from '@openng/optimus-ui/datagrid';
import { InputText } from '@openng/optimus-ui/inputtext';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-row-numbers-demo',
    imports: [DataGridParts, DataGridSortIconsUI, InputText],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products with row numbers">
            <p-data-grid-toolbar ariaLabel="Filter">
                <p-data-grid-filter field="name" #filter="pDataGridFilter">
                    <input #filterInput pInputText type="search" placeholder="Name contains" aria-label="Name contains" [value]="filter.value() ?? ''" (input)="filter.set(filterInput.value)" />
                </p-data-grid-filter>
            </p-data-grid-toolbar>
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="no" [width]="64" align="end"><p-data-grid-thead-title>#</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="140">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [width]="140" align="end" [format]="money">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
                            <p-data-grid-cell field="no"><p-data-grid-row-number /></p-data-grid-cell>
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
        <p class="first-row mt-3 mb-0" role="status">{{ first() ? 'Row 1 is ' + first() : 'No product matches' }}</p>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesRowsRowNumbersDemo {
    readonly rows: Product[] = createProducts(2_000);
    readonly money = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } as const;
    private readonly root = viewChild(DataGridRoot);
    private readonly injector = inject(Injector);
    private readonly shown = computed(() => {
        const engine = this.root()?.engine;

        return engine ? untracked(() => dataGridSliceSignal(engine, 'order', () => viewRows<Product>(engine).next().value?.item?.name, { injector: this.injector })) : null;
    });
    protected readonly first = computed(() => this.shown()?.());
}
