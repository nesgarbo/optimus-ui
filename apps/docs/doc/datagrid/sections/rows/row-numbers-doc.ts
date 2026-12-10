import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesRowsRowNumbersDemo } from '../../demos/features-rows-row-numbers-demo';

@Component({
    selector: 'dg-rows-row-numbers-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, DgFeaturesRowsRowNumbersDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The number belongs to the position, not the record: after a sort or a filter the first row shown is still 1, and a paged grid continues from the previous page.</p>
            <h3 id="row-numbers-usage">Usage</h3>
            <p>Sort by Price and the numbers stay in order from the top. Type in the search field and the rows left are numbered from 1 again.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-row-numbers-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p ngNonBindable>
                For custom markup, put <i>pDataGridRowNumber</i> on an element and read the number from it: <i>&lt;span pDataGridRowNumber #n="pDataGridRowNumber"&gt;#&#123;&#123; n.position() &#125;&#125;&lt;/span&gt;</i>. The same number is
                <i>position</i> on the row context, next to <i>index</i>, which restarts at 0 on every page.
            </p>
            <h3 id="row-numbers-the-rows-the-grid-shows">The rows the grid shows</h3>
            <p>
                <i>viewRows(grid.engine)</i> gives the rows as the grid shows them now, after the filters, the sort and the groups, and on a paged grid the current page. Each has <i>item</i>, <i>key</i>, <i>index</i> and <i>slot</i>; group headers
                and detail panels are left out.
            </p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>To follow the view, read it inside <i>dataGridSliceSignal(grid.engine, 'order', read)</i>, which runs <i>read</i> whenever the row order changes. The line under the demo names the first row this way.</p>
            <h3 id="row-numbers-details">Details</h3>
            <ul>
                <li>A column that holds only the number counts as a row control column, so export, the global filter and the column chooser leave it out.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgRowsRowNumbersDoc {
    readonly code1: Code = {
        html: `<p-data-grid-thead-cell field="no" [width]="64" align="end"><p-data-grid-thead-title>#</p-data-grid-thead-title></p-data-grid-thead-cell>
...
<p-data-grid-cell field="no"><p-data-grid-row-number /></p-data-grid-cell>`
    };
    readonly code2: Code = {
        typescript: `import { viewRows } from '@primeui/angular-datagrid';

const shown = Array.from(viewRows<Product>(grid.engine), (row) => row.item);`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, inject, Injector, untracked, viewChild } from '@angular/core';
import { DataGridParts, DataGridRoot, dataGridSliceSignal, DataGridSortIconsUI, viewRows } from '@openng/optimus-ui/datagrid';
import { InputText } from '@openng/optimus-ui/inputtext';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-row-numbers-demo',
    imports: [DataGridParts, DataGridSortIconsUI, InputText],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products with row numbers">
            <p-data-grid-toolbar ariaLabel="Filter">
                <p-data-grid-filter field="name" #filter="pDataGridFilter">
                    <input #filterInput pInputText type="search" placeholder="Name contains" aria-label="Name contains" [value]="filter.value() ?? ''" (input)="filter.set(filterInput.value)" />
                </p-data-grid-filter>
            </p-data-grid-toolbar>
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="no" [width]="64" align="end"><p-data-grid-thead-title>#</p-data-grid-thead-title></p-data-grid-thead-cell>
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
                            <p-data-grid-thead-cell field="price" dataType="number" [width]="140" align="end" [format]="money">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
                            <p-data-grid-cell field="no"><p-data-grid-row-number /></p-data-grid-cell>
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
        <p class="first-row mt-3 mb-0" role="status">{{ first() ? 'Row 1 is ' + first() : 'No product matches' }}</p>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class RowNumbersDemo {
    readonly rows: Product[] = createProducts(2_000);
    readonly money = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } as const;
    private readonly root = viewChild(DataGridRoot);
    private readonly injector = inject(Injector);
    private readonly shown = computed(() => {
        const engine = this.root()?.engine;

        return engine ? untracked(() => dataGridSliceSignal(engine, 'order', () => viewRows<Product>(engine).next().value?.item?.name, { injector: this.injector })) : null;
    });
    protected readonly first = computed(() => this.shown()?.());
}`
    };
}
