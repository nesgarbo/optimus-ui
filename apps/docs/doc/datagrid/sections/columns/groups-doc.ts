import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesColumnsColumnGroupsDemo } from '../../demos/features-columns-column-groups-demo';
import { DgFeaturesColumnsColumnGroupFiltersDemo } from '../../demos/features-columns-column-group-filters-demo';

@Component({
    selector: 'dg-columns-groups-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesColumnsColumnGroupsDemo, DgFeaturesColumnsColumnGroupFiltersDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="groups-grouping-columns-under-one-header">Grouping columns under one header</h3>
            <p>
                Write a header row of <i>p-data-grid-column-group-cell</i> above the row of header cells. Each group cell spans <i>colSpan</i> columns, counted from where the previous group cell ended. A group cell with no <i>colSpan</i> covers one
                column.
            </p>
            <p>Press Freeze Name at the start in the demo. The frozen column splits its group into two segments.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-column-groups-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The last header row is the one with the column header cells and the sort buttons.</p>
            <h3 id="groups-groups-with-sort-and-filters">Groups with sort and filters</h3>
            <p>Groups work with the rest of the header. In this demo every column has a sort button, and Name and This year have a filter in their header cells, under the group cells.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-column-group-filters-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="groups-groups-over-thousands-of-columns">Groups over thousands of columns</h3>
            <p>
                When the header holds thousands of columns, give each group its first column with <i>startField</i>, and it keeps its place as the columns scroll. See
                <a [routerLink]="'/datagrid/virtualization'" fragment="many-columns" class="doc-link">Scrolling Thousands of Columns</a>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                <i>grid.columnGroupsInView(items, start, span)</i> returns only the groups that overlap the column window or start in a frozen column, so loop over its result instead of <i>months</i>. <i>start</i> and <i>span</i> are functions of an
                item. Call it in a <i>computed</i>, or in the template of a root exported as <i>#grid="pDataGrid"</i>, and it follows the scroll.
            </p>
            <h3 id="groups-keyboard-and-screen-readers">Keyboard and screen readers</h3>
            <p>
                The group row is part of keyboard navigation. Up arrow from a column header goes to the group cell above it, left and right arrows step over a whole group cell, and down arrow returns to the column header. Ctrl or Cmd with Home goes
                to the first group cell.
            </p>
            <h3 id="groups-details">Details</h3>
            <ul>
                <li>A group row takes the header row height. To make it lower, set <i>--px-data-grid-header-row-height</i> on that <i>p-data-grid-thead-row</i>.</li>
                <li>A group whose columns are all hidden is not shown.</li>
                <li>A group cell has no <i>rowSpan</i>. For a header cell that spans several header rows, see <a [routerLink]="'/datagrid/spans'" fragment="header" class="doc-link">Header Cells</a>.</li>
                <li>The rest is in <a [routerLink]="'/datagrid/reference'" fragment="columns" class="doc-link">Column group details</a>.</li>
            </ul>
            <h3 id="groups-api">API</h3>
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
                            <td><i>colSpan</i></td>
                            <td>Group cell</td>
                            <td>The columns the cell covers; <i>1</i> by default</td>
                        </tr>
                        <tr>
                            <td><i>startField</i></td>
                            <td>Group cell</td>
                            <td>The first column of the group, for thousands of columns</td>
                        </tr>
                        <tr>
                            <td><i>columnGroupsInView()</i></td>
                            <td>Root</td>
                            <td><i>(items, start, span)</i> returns the groups in or beside the column window</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="groups-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/columns'" fragment="tree" class="doc-link">Column Tree</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="group-move" class="doc-link">Move and Resize Groups</a></li>
                <li><a [routerLink]="'/datagrid/spans'" fragment="header" class="doc-link">Header Cells</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgColumnsGroupsDoc {
    readonly code1: Code = {
        html: `<p-data-grid-thead>
    <p-data-grid-thead-row>
        <p-data-grid-column-group-cell [colSpan]="2">Product</p-data-grid-column-group-cell>
        <p-data-grid-column-group-cell [colSpan]="3">Stock and price</p-data-grid-column-group-cell>
        <p-data-grid-column-group-cell>Status</p-data-grid-column-group-cell>
    </p-data-grid-thead-row>
    <p-data-grid-thead-row>
        <p-data-grid-thead-cell field="code" />
        <p-data-grid-thead-cell field="name" />
        ...
    </p-data-grid-thead-row>
</p-data-grid-thead>`
    };
    readonly code2: Code = {
        html: `<p-data-grid-thead-row>
    @for (month of months; track month.start) {
    <p-data-grid-column-group-cell [startField]="month.start" [colSpan]="month.span">{{ month.title }}</p-data-grid-column-group-cell>
    }
</p-data-grid-thead-row>`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type DataGridColumnState, DataGridParts } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-column-groups-demo',
    imports: [DataGridParts, ButtonDirective],
    standalone: true,
    template: \`
        <div class="flex items-center gap-3 mb-3">
            <button pButton type="button" severity="secondary" [outlined]="!nameFrozen()" [attr.aria-pressed]="nameFrozen()" (click)="grid.setColumnFrozen('name', nameFrozen() ? false : 'start')">Freeze Name at the start</button>
        </div>
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" ariaLabel="Products with grouped columns" [(columnState)]="state">
            <p-data-grid-table-container [style.height.px]="340">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-column-group-cell [colSpan]="2">Product</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="3">Stock and price</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell>Status</p-data-grid-column-group-cell>
                        </p-data-grid-thead-row>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="code" [width]="120">
                                <p-data-grid-thead-title>Code</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="110">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="cost" dataType="number" [flex]="1" [minWidth]="110">
                                <p-data-grid-thead-title>Cost</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="quantity" dataType="number" [flex]="1" [minWidth]="110">
                                <p-data-grid-thead-title>Quantity</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="status" [flex]="1" [minWidth]="140">
                                <p-data-grid-thead-title>Status</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="code" />
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="price" />
                            <p-data-grid-cell field="cost" />
                            <p-data-grid-cell field="quantity" />
                            <p-data-grid-cell field="status" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ColumnGroupsDemo {
    readonly rows: Product[] = createProducts(10_000);
    readonly state = signal<readonly DataGridColumnState[] | undefined>(undefined);

    nameFrozen(): boolean {
        return this.state()?.find((item) => item.field === 'name')?.frozen === 'start';
    }
}`
    };
    readonly demo1: Code = {
        typescript: `import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { type DataGridFilterMeta, DataGridParts, DataGridSortIconsUI, FilterMatchMode } from '@openng/optimus-ui/datagrid';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';

const SALES = [
    { id: '1', product: 'Bamboo Watch', lastYearSale: 51, thisYearSale: 40, lastYearProfit: 54406, thisYearProfit: 43342 },
    { id: '2', product: 'Black Watch', lastYearSale: 83, thisYearSale: 9, lastYearProfit: 423132, thisYearProfit: 312122 },
    { id: '3', product: 'Blue Band', lastYearSale: 38, thisYearSale: 5, lastYearProfit: 12321, thisYearProfit: 8500 },
    { id: '4', product: 'Blue T-Shirt', lastYearSale: 49, thisYearSale: 22, lastYearProfit: 745232, thisYearProfit: 650323 },
    { id: '5', product: 'Bracelet', lastYearSale: 17, thisYearSale: 79, lastYearProfit: 643242, thisYearProfit: 500332 }
];

@Component({
    selector: 'data-grid-column-group-filters-demo',
    imports: [DataGridParts, CurrencyPipe, FormsModule, InputNumber, InputText, DataGridSortIconsUI],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="sales" dataKey="id" ariaLabel="Sales with grouped, sortable and filterable columns" showGridlines headerRowHeight="auto" [(filters)]="filters">
            <p-data-grid-table-container [style.height.px]="400">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="product" [width]="220" [rowSpan]="2">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Product</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-filter dataType="text" class="block mt-2">
                                    <ng-template pDataGridFilterDef let-value="value" let-set="set">
                                        <input #searchInput pInputText type="search" pSize="small" fluid aria-label="Search products" placeholder="Search" [value]="value ?? ''" (input)="set(searchInput.value)" />
                                    </ng-template>
                                </p-data-grid-filter>
                            </p-data-grid-thead-cell>
                            <p-data-grid-column-group-cell [colSpan]="2">Sale rate</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="2">Profits</p-data-grid-column-group-cell>
                        </p-data-grid-thead-row>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="lastYearSale" dataType="number" [width]="140">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Last year</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="thisYearSale" dataType="number" [width]="160">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>This year</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-filter dataType="numeric" class="block mt-2">
                                    <ng-template pDataGridFilterDef let-value="value" let-set="set">
                                        <p-inputnumber #box ariaLabel="This year at least" placeholder="At least" [ngModel]="value" (onBlur)="set(box.value(), gte)" (onKeyDown)="$event.key === 'Enter' && set(box.value(), gte)" size="small" fluid />
                                    </ng-template>
                                </p-data-grid-filter>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="lastYearProfit" dataType="number" [width]="160">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Last year</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="thisYearProfit" dataType="number" [width]="160">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>This year</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of sales">
                            <p-data-grid-cell field="product" />
                            <p-data-grid-cell field="lastYearSale">{{ item.lastYearSale }}%</p-data-grid-cell>
                            <p-data-grid-cell field="thisYearSale">{{ item.thisYearSale }}%</p-data-grid-cell>
                            <p-data-grid-cell field="lastYearProfit">{{ item.lastYearProfit | currency: 'USD' : 'symbol' : '1.0-0' }}</p-data-grid-cell>
                            <p-data-grid-cell field="thisYearProfit">{{ item.thisYearProfit | currency: 'USD' : 'symbol' : '1.0-0' }}</p-data-grid-cell>
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                    <p-data-grid-empty-tbody>No sales match.</p-data-grid-empty-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ColumnGroupFiltersDemo {
    readonly sales = SALES;
    readonly gte = FilterMatchMode.Gte;
    readonly filters = signal<DataGridFilterMeta>({
        product: { value: null, matchMode: FilterMatchMode.Contains },
        thisYearSale: { value: null, matchMode: FilterMatchMode.Gte }
    });
}`
    };
}
