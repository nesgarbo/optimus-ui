import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesFilteringFilterRowDemo } from '../../demos/features-filtering-filter-row-demo';

@Component({
    selector: 'dg-filtering-filter-row-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesFilteringFilterRowDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                A filter row puts a filter field under each column title, so users filter each column where they read it. It takes room in the header; for narrow screens or many columns use the
                <a [routerLink]="'/datagrid/filtering'" fragment="filter-menu" class="doc-link">filter menu</a>.
            </p>
            <h3 id="filter-row-usage">Usage</h3>
            <p>Type in Name or Category in the demo, or enter a Price. The Code column has no filter.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-filter-row-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="filter-row-a-filter-part-in-each-header-cell">A filter part in each header cell</h3>
            <p>
                Write the header row in a loop and put a <i>p-data-grid-filter</i> in each header cell. It filters that cell's column, so one template serves every column. The demo picks a number field for number columns and a text field for the
                rest, from the column's <i>dataType</i>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>What the template receives is listed on <a [routerLink]="'/datagrid/filtering'" fragment="column-filter" class="doc-link">Column filter</a>. Give every field an accessible name that says its column, as <i>aria-label</i> does above.</p>
            <h3 id="filter-row-giving-the-header-room">Giving the header room</h3>
            <p>Set <i>headerRowHeight="auto"</i> on the root so the header grows to fit the filters under the titles.</p>
            <h3 id="filter-row-columns-that-are-not-filtered">Columns that are not filtered</h3>
            <p><i>[filterable]="false"</i> on a header cell makes the filter part in it render nothing and write no filter. The Code column in the demo is such a column.</p>
            <h3 id="filter-row-details">Details</h3>
            <ul>
                <li>
                    <i>[filterable]="false"</i> only hides the part. A filter set through <a [routerLink]="'/datagrid/filtering'" fragment="model" class="doc-link"><i>filters</i></a> still applies to the column.
                </li>
                <li>The row applies each keystroke after the root's <i>filterDelay</i>. The demo sets 150 ms. See <a [routerLink]="'/datagrid/filtering'" fragment="column-filter" class="doc-link">Column filter</a>.</li>
            </ul>
            <h3 id="filter-row-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="column-filter" class="doc-link">Column filter</a></li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="filter-menu" class="doc-link">Filter menu</a></li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="global-filter" class="doc-link">Global filter</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgFilteringFilterRowDoc {
    readonly code1: Code = {
        html: `@for (column of columns; track column.field) {
<p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [filterable]="column.filterable">
    <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
    <p-data-grid-filter>
        <ng-template pDataGridFilterDef let-value="value" let-set="set" let-clear="clear">
            <input type="search" [attr.aria-label]="'Filter ' + column.title" [value]="value ?? ''" (input)="set($any($event.target).value)" (keydown.escape)="clear()" />
        </ng-template>
    </p-data-grid-filter>
</p-data-grid-thead-cell>
}`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-filter-row-demo',
    imports: [DataGridParts, InputNumber, InputText, FormsModule],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products with a filter in every header cell" headerRowHeight="auto" [filterDelay]="150">
            <p-data-grid-table-container [style.height.px]="360">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [flex]="column.flex" [minWidth]="column.minWidth" [filterable]="column.filterable">
                                    <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                    <p-data-grid-filter class="block mt-1">
                                        <ng-template pDataGridFilterDef let-value="value" let-set="set" let-clear="clear">
                                            @if (column.dataType === 'number') {
                                                <p-inputnumber
                                                    #box
                                                    [ariaLabel]="'Filter ' + column.title"
                                                    [ngModel]="value ?? null"
                                                    (onBlur)="set(box.value())"
                                                    (onKeyDown)="$event.key === 'Enter' && set(box.value())"
                                                    (keydown.escape)="clear()"
                                                    [maxFractionDigits]="2"
                                                    size="small"
                                                    fluid
                                                />
                                            } @else {
                                                <input #filterInput pInputText type="search" pSize="small" fluid [attr.aria-label]="'Filter ' + column.title" [value]="value ?? ''" (input)="set(filterInput.value)" (keydown.escape)="clear()" />
                                            }
                                        </ng-template>
                                    </p-data-grid-filter>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FilterRowDemo {
    readonly rows = createProducts(5000);
    readonly columns = [
        { field: 'code', title: 'Code', flex: undefined, minWidth: 100, dataType: undefined, filterable: false },
        { field: 'name', title: 'Name', flex: 2, minWidth: 160, dataType: undefined, filterable: true },
        { field: 'category', title: 'Category', flex: 1, minWidth: 120, dataType: undefined, filterable: true },
        { field: 'price', title: 'Price', flex: 1, minWidth: 120, dataType: 'number' as const, filterable: true }
    ];
}`
    };
}
