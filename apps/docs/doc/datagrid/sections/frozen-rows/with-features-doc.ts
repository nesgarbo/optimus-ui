import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesFrozenRowsFrozenGroupedDemo } from '../../demos/features-frozen-rows-frozen-grouped-demo';

@Component({
    selector: 'dg-frozen-rows-with-features-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesFrozenRowsFrozenGroupedDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>With groups, a tree, detail panels or a paginator, a frozen row is shown under the header and also stays where it is in the view.</p>
            <h3 id="with-features-usage">Usage</h3>
            <p>Freeze a row in an open category in the demo: it appears under the header and is still listed in its category. Close the category and the frozen row stays above.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-frozen-grouped-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="with-features-limits">Limits</h3>
            <ul>
                <li>Frozen rows work with client data only. A grid with <i>dataMode="server"</i> or <i>infinite</i> throws when the data source is set, because <i>frozenPlugin()</i> declares the client mode.</li>
                <li><i>frozenValue</i> or <i>frozenBottomValue</i> without <i>frozenPlugin()</i> is ignored, and the grid reports it once with <i>console.error</i>.</li>
                <li>Reordering rows is off while rows are frozen, and the handle says why.</li>
            </ul>
            <h3 id="with-features-the-plugin-api">The plugin API</h3>
            <p>
                <i>frozenValue</i> and <i>frozenBottomValue</i> drive the plugin's API, <i>DataGridFrozenApi</i>: <i>setFrozen(keys)</i> and <i>setFrozenBottom(keys)</i> freeze rows by key, <i>getFrozen()</i> and <i>getFrozenBottom()</i> read the
                keys, and <i>getCount()</i> and <i>getBottomCount()</i> say how many of them the data has. Use it when the page stores keys rather than row objects.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="with-features-details">Details</h3>
            <ul>
                <li>A group keeps its count and totals, a tree its children, and a detail panel opens under the row.</li>
                <li>With a paginator the frozen rows sit on top of every page, and the bottom rows under it.</li>
                <li>The rest is in <a [routerLink]="'/datagrid/reference'" fragment="rows" class="doc-link">Frozen rows with other features details</a>.</li>
            </ul>
            <h3 id="with-features-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/frozen-rows'" fragment="overview" class="doc-link">Frozen Rows</a></li>
                <li><a [routerLink]="'/datagrid/frozen-rows'" fragment="bottom" class="doc-link">Rows at the Bottom</a></li>
                <li><a [routerLink]="'/datagrid/grouping'" fragment="overview" class="doc-link">Row Grouping</a></li>
                <li><a [routerLink]="'/datagrid/pagination'" fragment="overview" class="doc-link">Pagination</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgFrozenRowsWithFeaturesDoc {
    readonly code1: Code = {
        typescript: `import type { DataGridRoot } from '@primeui/angular-datagrid';

export function pinTwo(grid: DataGridRoot): void {
    grid.engine.use('frozen')?.setFrozen([1, 7]);
}`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridParts, frozenPlugin, groupPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-frozen-grouped-demo',
    imports: [DataGridParts, ButtonDirective],
    standalone: true,
    template: \`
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
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FrozenGroupedDemo {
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
}`
    };
}
