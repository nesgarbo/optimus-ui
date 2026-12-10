import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridParts, DataGridSortIconsUI, frozenPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts, type Product } from '../data/products';

const LIMIT = 3;

@Component({
    selector: 'data-grid-frozen-rows-demo',
    imports: [DataGridSortIconsUI, DataGridParts, ButtonDirective],
    standalone: true,
    template: `
        <p class="mb-3 text-sm text-muted-color" role="status">{{ locked().length }} of {{ limit }} rows frozen</p>
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="100,000 products with frozen rows" [frozenValue]="locked()">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="pin" [width]="130" [sortable]="false"><p-data-grid-thead-title>Freeze</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="code" [flex]="1" [minWidth]="130">
                                <p-data-grid-sort><p-data-grid-thead-title>Code</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200">
                                <p-data-grid-sort><p-data-grid-thead-title>Name</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="140">
                                <p-data-grid-sort><p-data-grid-thead-title>Category</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [format]="money" [flex]="1" [minWidth]="120">
                                <p-data-grid-sort><p-data-grid-thead-title>Price</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-frozen-tbody />
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows; let index = index">
                            <p-data-grid-cell field="pin">
                                <button
                                    pButton
                                    type="button"
                                    severity="secondary"
                                    [text]="true"
                                    size="small"
                                    tabindex="-1"
                                    [attr.aria-pressed]="isLocked(item)"
                                    [attr.aria-label]="(isLocked(item) ? 'Unfreeze ' : 'Freeze ') + item.name"
                                    [disabled]="!isLocked(item) && locked().length >= limit"
                                    (click)="toggle(item)"
                                >
                                    {{ isLocked(item) ? 'Unfreeze' : 'Freeze' }}
                                </button>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="code" />
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesFrozenRowsFrozenRowsDemo {
    readonly plugins = [frozenPlugin()];
    readonly rows: Product[] = createProducts(100_000);
    readonly limit = LIMIT;
    readonly money = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } as const;
    readonly locked = signal<Product[]>([this.rows[0], this.rows[1]]);

    isLocked(item: Product): boolean {
        return this.locked().includes(item);
    }

    toggle(item: Product): void {
        this.locked.update((list) => (list.includes(item) ? list.filter((entry) => entry !== item) : list.length < LIMIT ? [...list, item] : list));
    }
}
