import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesFilteringEmptyStateDemo } from '../../demos/features-filtering-empty-state-demo';

@Component({
    selector: 'dg-filtering-empty-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesFilteringEmptyStateDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>A grid with no rows looks broken unless it says why. Put <i>p-data-grid-empty-tbody</i> in the table, right after <i>p-data-grid-tbody</i>, and the grid shows it while the view has no rows.</p>
            <h3 id="empty-usage">Usage</h3>
            <p>Type something that matches nothing in the search box of the demo, then press Remove the data to see the message for a grid with no rows at all.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-empty-state-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Without content it shows the <i>empty</i> label, "No rows to show" by default. Translate it through the <i>localeText</i> input.</p>
            <h3 id="empty-different-text-for-no-data-and-no-match">Different text for no data and no match</h3>
            <p>
                A <i>pDataGridEmptyDef</i> template replaces the content and receives <i>filtered</i>, which is true while any filter is set and false when there is no data. Put the way out in the filtered message, as the demo does with its Clear the
                search button.
            </p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="empty-writing-the-cell-by-hand">Writing the cell by hand</h3>
            <p>Put a <i>p-data-grid-empty-cell</i> in the row to write the cell as well. It spans every visible column on its own, so it takes no column count, and the row exposes <i>filtered()</i> through <i>exportAs</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="empty-details">Details</h3>
            <ul>
                <li>It is one grid cell that spans every column, so a screen reader reads it as part of the grid.</li>
                <li>When the last row leaves, the live region says "No rows".</li>
            </ul>
            <h3 id="empty-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="accessibility" class="doc-link">Filter accessibility</a></li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="global-filter" class="doc-link">Global filter</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgFilteringEmptyDoc {
    readonly code1: Code = {
        html: `<p-data-grid-tbody>
    <p-data-grid-row *pDataGridRowDef="let row of rows">...</p-data-grid-row>
</p-data-grid-tbody>
<p-data-grid-empty-tbody />`
    };
    readonly code2: Code = {
        html: `<p-data-grid-empty-tbody>
    <ng-template pDataGridEmptyDef let-filtered="filtered">
        @if (filtered) {
        <p>No row matches the filters.</p>
        } @else {
        <p>No orders yet.</p>
        }
    </ng-template>
</p-data-grid-empty-tbody>`
    };
    readonly code3: Code = {
        html: `<p-data-grid-empty-tbody #empty="pDataGridEmptyTbody">
    <p-data-grid-empty-cell>{{ empty.filtered() ? 'No row matches the filters' : 'No data yet' }}</p-data-grid-empty-cell>
</p-data-grid-empty-tbody>`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-empty-state-demo',
    imports: [DataGridParts, ButtonDirective, InputText],
    standalone: true,
    template: \`
        <div class="flex items-center gap-3 mb-3">
            <label class="flex items-center gap-2">
                Search
                <input #queryInput pInputText type="search" [value]="query()" (input)="query.set(queryInput.value)" />
            </label>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="rows.set(rows().length ? [] : products)">
                {{ rows().length ? 'Remove the data' : 'Restore the data' }}
            </button>
        </div>
        <p-data-grid-root [data]="rows()" dataKey="id" ariaLabel="Products with an empty state" [globalFilter]="query()" [globalFilterFields]="['name', 'category']">
            <p-data-grid-table-container [style.height.px]="300">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [flex]="column.flex" [minWidth]="column.minWidth">
                                    <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                    <p-data-grid-empty-tbody>
                        <ng-template pDataGridEmptyDef let-filtered="filtered">
                            @if (filtered) {
                                <div class="flex flex-col items-center gap-3">
                                    <span>No product matches "{{ query() }}".</span>
                                    <button pButton type="button" severity="secondary" [outlined]="true" (click)="query.set('')">Clear the search</button>
                                </div>
                            } @else {
                                <span>There are no products yet.</span>
                            }
                        </ng-template>
                    </p-data-grid-empty-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class EmptyStateDemo {
    readonly products = createProducts(200);
    readonly rows = signal(this.products);
    readonly query = signal('');
    readonly columns = [
        { field: 'name', title: 'Name', flex: 2, minWidth: 160, dataType: undefined },
        { field: 'category', title: 'Category', flex: 1, minWidth: 110, dataType: undefined },
        { field: 'price', title: 'Price', flex: 1, minWidth: 100, dataType: 'number' as const }
    ];
}`
    };
}
