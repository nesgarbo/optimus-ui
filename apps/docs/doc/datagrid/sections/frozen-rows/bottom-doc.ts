import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesFrozenRowsFrozenBottomDemo } from '../../demos/features-frozen-rows-frozen-bottom-demo';

@Component({
    selector: 'dg-frozen-rows-bottom-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesFrozenRowsFrozenBottomDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Freeze rows above the footer, such as totals, a selection basket or items a user compares with the rest.</p>
            <h3 id="bottom-usage">Usage</h3>
            <p>
                <i>frozenBottomValue</i> freezes rows at the bottom edge of the scrolling area, with a <i>p-data-grid-frozen-bottom-tbody</i> in the table, right after <i>p-data-grid-tbody</i>. It uses the same <i>frozenPlugin()</i> as
                <a [routerLink]="'/datagrid/frozen-rows'" fragment="overview" class="doc-link">rows at the top</a>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Sort by price in the demo and scroll. Press Compare on another product and it joins the compared rows, and Remove takes it out again.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-frozen-bottom-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="bottom-details">Details</h3>
            <ul>
                <li><i>Ctrl</i> or <i>Cmd</i> with <i>End</i> lands on the last bottom row.</li>
                <li>A row named in both inputs stays at the top.</li>
                <li>The rest is in <a [routerLink]="'/datagrid/reference'" fragment="rows" class="doc-link">Bottom row details</a>.</li>
            </ul>
            <h3 id="bottom-api">API</h3>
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
                            <td><i>frozenBottomValue</i></td>
                            <td>Root</td>
                            <td>The rows to freeze at the bottom, matched by <i>dataKey</i></td>
                        </tr>
                        <tr>
                            <td><i>p-data-grid-frozen-bottom-tbody</i></td>
                            <td>Table</td>
                            <td>Draws them; place it right after the body</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="bottom-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/frozen-rows'" fragment="overview" class="doc-link">Frozen Rows</a></li>
                <li><a [routerLink]="'/datagrid/frozen-rows'" fragment="with-features" class="doc-link">Frozen Rows with Other Features</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgFrozenRowsBottomDoc {
    readonly code1: Code = {
        html: `<p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" [frozenBottomValue]="compared()">
    <p-data-grid-table-container>
        <p-data-grid-table>
            <p-data-grid-thead>...</p-data-grid-thead>
            <p-data-grid-tbody>
                <ng-template pDataGridRowDef [pDataGridRowDefOf]="rows">...</ng-template>
            </p-data-grid-tbody>
            <p-data-grid-frozen-bottom-tbody />
        </p-data-grid-table>
    </p-data-grid-table-container>
</p-data-grid-root>`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridParts, DataGridSortIconsUI, frozenPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts, type Product } from '../data/products';

const LIMIT = 3;

@Component({
    selector: 'data-grid-frozen-bottom-demo',
    imports: [DataGridSortIconsUI, DataGridParts, ButtonDirective],
    standalone: true,
    template: \`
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
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FrozenBottomDemo {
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
}`
    };
}
