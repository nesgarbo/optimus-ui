import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridParts, frozenPlugin, groupPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-frozen-grouped-demo',
    imports: [DataGridParts, ButtonDirective],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Products by category with frozen rows" [groupRowsBy]="['category']" [frozenValue]="locked()">
            <p-data-grid-table-container [style.height.px]="400">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="240">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="pin" [width]="130">
                                <p-data-grid-thead-title>Freeze</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="brand" [flex]="1" [minWidth]="140">
                                <p-data-grid-thead-title>Brand</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="120" [format]="money">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-frozen-tbody />
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
                            <p-data-grid-cell field="name" />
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
                                    (click)="toggle(item)"
                                >
                                    {{ isLocked(item) ? 'Unfreeze' : 'Freeze' }}
                                </button>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="brand" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesFrozenRowsFrozenGroupedDemo {
    readonly plugins = [groupPlugin({ defaultExpandedDepth: -1 }), frozenPlugin()];
    readonly rows: Product[] = createProducts(400);
    readonly money = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } as const;
    readonly locked = signal<Product[]>([this.rows[3], this.rows[10]]);

    isLocked(item: Product): boolean {
        return this.locked().includes(item);
    }

    toggle(item: Product): void {
        this.locked.update((list) => (list.includes(item) ? list.filter((entry) => entry !== item) : [...list, item]));
    }
}
