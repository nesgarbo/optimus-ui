import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesFrozenRowsFrozenRowsDemo } from '../../demos/features-frozen-rows-frozen-rows-demo';

@Component({
    selector: 'dg-frozen-rows-overview-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesFrozenRowsFrozenRowsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>A frozen row stays visible while the rest of the grid scrolls. Use it for the rows people compare against, such as a grand total, a benchmark or the records a user marked as important.</p>
            <h3 id="overview-usage">Usage</h3>
            <p>
                Frozen rows are a plugin. Add <i>frozenPlugin()</i> to the root's <i>plugins</i>, set <i>frozenValue</i> on the root to the rows to freeze, and put a <i>p-data-grid-frozen-tbody</i> in the table, right before <i>p-data-grid-tbody</i>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>frozenValue</i> takes the rows to freeze, matched to <i>data</i> by <i>dataKey</i>. To freeze or unfreeze a row, change the array.</p>
            <p>Press Freeze on a row in the demo, then scroll. Sort a column: the frozen rows stay put while the others reorder.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-frozen-rows-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="overview-details">Details</h3>
            <ul>
                <li>A row that is not in <i>data</i> is ignored, and the rows keep the order of the array.</li>
                <li>A sort orders the scrolling rows, and a filter does not hide a frozen row.</li>
                <li>The rest is in <a [routerLink]="'/datagrid/reference'" fragment="rows" class="doc-link">Frozen row details</a>.</li>
            </ul>
            <h3 id="overview-api">API</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Where</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>frozenValue</i></td>
                            <td>Root</td>
                            <td>The rows to freeze under the header, matched by <i>dataKey</i></td>
                        </tr>
                        <tr>
                            <td><i>p-data-grid-frozen-tbody</i></td>
                            <td>Table</td>
                            <td>Draws them; place it right before the body</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="overview-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/frozen-rows'" fragment="bottom" class="doc-link">Rows at the Bottom</a></li>
                <li><a [routerLink]="'/datagrid/frozen-rows'" fragment="with-features" class="doc-link">Frozen Rows with Other Features</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="frozen" class="doc-link">Frozen Columns</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgFrozenRowsOverviewDoc {
    readonly code1: Code = {
        typescript: `import { Component, signal } from '@angular/core';
import { DataGridParts, frozenPlugin } from '@primeui/angular-datagrid';

@Component({
    imports: [DataGridParts],
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" [frozenValue]="frozen()">
            <p-data-grid-table-container>
                <p-data-grid-table>
                    <p-data-grid-thead>...</p-data-grid-thead>
                    <p-data-grid-frozen-tbody />
                    <p-data-grid-tbody>
                        <ng-template pDataGridRowDef [pDataGridRowDefOf]="rows">...</ng-template>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`
})
export class Products {
    readonly plugins = [frozenPlugin()];
    readonly rows: Product[] = [];
    readonly frozen = signal<Product[]>([]);
}`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridParts, DataGridSortIconsUI, frozenPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts, type Product } from '../data/products';

const LIMIT = 3;

@Component({
    selector: 'data-grid-frozen-rows-demo',
    imports: [DataGridSortIconsUI, DataGridParts, ButtonDirective],
    standalone: true,
    template: \`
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
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FrozenRowsDemo {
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
}`
    };
}
