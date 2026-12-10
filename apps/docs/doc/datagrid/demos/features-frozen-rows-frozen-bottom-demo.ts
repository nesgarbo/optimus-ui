import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridParts, DataGridSortIconsUI, frozenPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts, type Product } from '../data/products';

const LIMIT = 3;

@Component({
    selector: 'data-grid-frozen-bottom-demo',
    imports: [DataGridSortIconsUI, DataGridParts, ButtonDirective],
    standalone: true,
    template: `
        <p class="mt-0 mb-3" role="status">{{ compared().length }} of {{ limit }} products kept at the bottom.</p>
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="100,000 products with rows kept at the bottom" [frozenBottomValue]="compared()">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="compare" [width]="130" [sortable]="false">
                                <p-data-grid-thead-title>Compare</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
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
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="120" [format]="money">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
                            <p-data-grid-cell field="compare">
                                <button
                                    pButton
                                    type="button"
                                    severity="secondary"
                                    [text]="true"
                                    size="small"
                                    tabindex="-1"
                                    [attr.aria-pressed]="isCompared(item)"
                                    [attr.aria-label]="isCompared(item) ? 'Remove ' + item.name + ' from comparison' : 'Compare ' + item.name"
                                    [disabled]="!isCompared(item) && compared().length >= limit"
                                    (click)="toggle(item)"
                                >
                                    {{ isCompared(item) ? 'Remove' : 'Compare' }}
                                </button>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                    <p-data-grid-frozen-bottom-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesFrozenRowsFrozenBottomDemo {
    readonly plugins = [frozenPlugin()];
    readonly rows: Product[] = createProducts(100_000);
    readonly limit = LIMIT;
    readonly money = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } as const;
    readonly compared = signal<Product[]>([this.rows[4], this.rows[11]]);

    isCompared(item: Product): boolean {
        return this.compared().includes(item);
    }

    toggle(item: Product): void {
        this.compared.update((list) => (list.includes(item) ? list.filter((entry) => entry !== item) : list.length < LIMIT ? [...list, item] : list));
    }
}
