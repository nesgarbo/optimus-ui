import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesGroupingNestedGroupingDemo } from '../../demos/features-grouping-nested-grouping-demo';

@Component({
    selector: 'dg-grouping-custom-rows-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesGroupingNestedGroupingDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-nested-grouping-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="custom-rows-declare-the-template">Declare the template</h3>
            <p>
                <i>pDataGridGroupRowDef</i> declares the template for every group row. Put a <i>p-data-grid-group-row</i> in it: its content replaces the default label, and the aggregate cells stay. Branch on <i>group.field</i> or <i>depth</i> to
                draw levels differently.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The template receives these values through <i>let-</i> bindings:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Value</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>group</i></td>
                            <td><i>&#123; key, field, value, level, count, expanded &#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>depth</i></td>
                            <td>Zero based depth of the group</td>
                        </tr>
                        <tr>
                            <td><i>count</i></td>
                            <td>Data rows below the group at every depth</td>
                        </tr>
                        <tr>
                            <td><i>expanded</i></td>
                            <td>Whether the group is open</td>
                        </tr>
                        <tr>
                            <td><i>toggle</i></td>
                            <td>Opens or closes the group</td>
                        </tr>
                        <tr>
                            <td><i>aggregates</i></td>
                            <td>The aggregate of every aggregated column, by field</td>
                        </tr>
                        <tr>
                            <td><i>index</i>, <i>key</i></td>
                            <td>The place of the row in the view and its key</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>To share a label, put the component inside the part: <i>&lt;p-data-grid-group-row&gt;&lt;my-label /&gt;&lt;/p-data-grid-group-row&gt;</i>.</p>
            <h3 id="custom-rows-keep-the-toggle">Keep the toggle</h3>
            <p>A group row drawn by a template has no toggle unless it includes one. The demo puts a <i>p-data-grid-row-toggle</i> first.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="custom-rows-details">Details</h3>
            <ul>
                <li>The label cell spans the first column and the columns after it up to the first aggregated column, so put the grouped field first.</li>
                <li>A double click on the label cell toggles the group; the cell is the one holding <i>data-part="group-label"</i>.</li>
            </ul>
            <h3 id="custom-rows-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/footer'" fragment="group-footer" class="doc-link">Group footers</a></li>
                <li><a [routerLink]="'/datagrid/grouping'" fragment="aggregates" class="doc-link">Aggregates and totals</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgGroupingCustomRowsDoc {
    readonly code1: Code = {
        html: `<p-data-grid-tbody>
    <ng-template pDataGridRowDef [pDataGridRowDefOf]="rows"
        ><p-data-grid-row>@for (field of grid.renderedColumns(); track $index) { <p-data-grid-cell [field]="field" /> }</p-data-grid-row></ng-template
    >
    <ng-template pDataGridGroupRowDef let-group="group" let-count="count" let-expanded="expanded" let-toggle="toggle" let-aggregates="aggregates">
        <p-data-grid-group-row> <button type="button" tabindex="-1" (click)="toggle()">{{ expanded ? 'Hide' : 'Show' }} {{ group.value }}</button> {{ count }} rows </p-data-grid-group-row>
    </ng-template>
</p-data-grid-tbody>`
    };
    readonly code2: Code = {
        html: `<ng-template pDataGridGroupRowDef let-group="group" let-count="count" let-depth="depth">
    <p-data-grid-group-row>
        <p-data-grid-row-toggle><p-data-grid-row-toggle-icons-ui /></p-data-grid-row-toggle>
        @switch (group.field) { @case ('status') {
        <strong>{{ group.value }}</strong>
        } @default {
        <span>{{ group.value }}</span>
        } }
        <span>{{ count }}</span>
    </p-data-grid-group-row>
</ng-template>`
    };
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
