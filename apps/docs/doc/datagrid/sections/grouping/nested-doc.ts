import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesGroupingNestedGroupingDemo } from '../../demos/features-grouping-nested-grouping-demo';

@Component({
    selector: 'dg-grouping-nested-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesGroupingNestedGroupingDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-nested-grouping-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="nested-usage">Usage</h3>
            <p>Give <i>groupRowsBy</i> more than one field, outermost first. An empty array removes the grouping.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Each level is a group row of its own, and its count includes every row below it. Sorting stays inside each group, and an outer group shows the aggregate of everything under it.</p>
            <p>
                <i>(groupRowsBy)</i> is a model: assign to it and the grid regroups, and it follows the <a [routerLink]="'/datagrid/grouping'" fragment="group-panel" class="doc-link">group panel</a>. Open groups stay open when the grouping changes,
                if the group still exists.
            </p>
            <h3 id="nested-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/grouping'" fragment="custom-rows" class="doc-link">Custom group rows</a></li>
                <li><a [routerLink]="'/datagrid/grouping'" fragment="aggregates" class="doc-link">Aggregates and totals</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgGroupingNestedDoc {
    readonly code1: Code = {
        typescript: `readonly plugins = [groupPlugin({ defaultExpandedDepth: 1 })];
readonly by = signal<readonly string[]>(['category', 'brand']);`
    };
    readonly code2: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Products" [(groupRowsBy)]="by">...</p-data-grid-root>` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridGroupLabelUI, DataGridParts, groupPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-nested-grouping-demo',
    imports: [DataGridGroupLabelUI, DataGridParts, ButtonDirective],
    standalone: true,
    template: \`
        <fieldset class="flex flex-wrap items-center gap-3 mb-3">
            <legend>Group by</legend>
            @for (option of options; track option.label) {
                <button pButton type="button" severity="secondary" [outlined]="!same(option.by)" [attr.aria-pressed]="same(option.by)" (click)="by.set(option.by)">{{ option.label }}</button>
            }
        </fieldset>
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Products grouped by several fields" [(groupRowsBy)]="by">
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="260">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [width]="140">
                                <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="brand" [width]="140">
                                <p-data-grid-thead-title>Brand</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="status" [width]="140">
                                <p-data-grid-thead-title>Status</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="120" aggregate="sum" [valueFormatter]="money">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="brand" />
                            <p-data-grid-cell field="status" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                        <ng-template pDataGridGroupRowDef>
                            <p-data-grid-group-row>
                                <p-data-grid-group-label-ui />
                            </p-data-grid-group-row>
                        </ng-template>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class NestedGroupingDemo {
    readonly plugins = [groupPlugin({ defaultExpandedDepth: 1 })];
    readonly rows = createProducts(10_000);
    readonly by = signal<readonly string[]>(['category', 'brand']);
    readonly options: ReadonlyArray<{ label: string; by: readonly string[] }> = [
        { label: 'None', by: [] },
        { label: 'Category', by: ['category'] },
        { label: 'Category, then brand', by: ['category', 'brand'] },
        { label: 'Category, brand, then status', by: ['category', 'brand', 'status'] }
    ];
    private readonly dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 });
    readonly money = (value: unknown) => this.dollars.format(Number(value));

    same(by: readonly string[]): boolean {
        const current = this.by();

        return current.length === by.length && current.every((field, i) => field === by[i]);
    }
}`
    };
}
