import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesColumnsManyColumnsDemo } from '../../demos/features-columns-many-columns-demo';
import { DgFeaturesColumnsWideColumnsDemo } from '../../demos/features-columns-wide-columns-demo';

@Component({
    selector: 'dg-virtualization-many-columns-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesColumnsManyColumnsDemo, DgFeaturesColumnsWideColumnsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>A wide table, such as a time series with a column per day, has the same problem sideways as a long one has down: a cell for every column of every visible row. The grid draws only the columns in view.</p>
            <h3 id="many-columns-_1000-columns">1,000 columns</h3>
            <p>Scroll sideways. The Id column is frozen at the start and stays where it is.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-many-columns-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The row template loops over <i>grid.renderedColumns()</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>grid.renderedColumns()</i> lists the frozen columns and the columns in view, in a stable order, so loop with <i>track $index</i>. Hidden columns are not in the list.</p>
            <p>
                Only the loop is virtualized. A cell written by hand as <i>&lt;p-data-grid-cell field="..."&gt;</i> renders even when its column is out of view, so write the data columns as the loop and only the few fixed ones, such as a selection or
                an actions column, by hand.
            </p>
            <h3 id="many-columns-_16384-columns">16,384 columns</h3>
            <p>A header cell per column costs a component per column. Give the columns to the root in <i>columns</i>, with <i>header</i> as the title, and loop over the signal <i>headerColumns()</i> in the header row.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                A header cell of a field in <i>columns</i> shows that column and defines nothing: width, type and frozen edge come from the definition. Header cells written beside the loop, such as a selection column, keep defining their own columns.
            </p>
            <p>Type <i>price</i> in the column chooser and press Hide found: 1,365 columns leave in one step. <i>p-data-grid-column-toggle</i> with <i>[limit]="12"</i> draws twelve of the columns a search finds.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-wide-columns-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="many-columns-details">Details</h3>
            <ul>
                <li><i>isDataColumn(field)</i> on the root says whether a field is one of the data columns.</li>
            </ul>
            <h3 id="many-columns-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/virtualization'" fragment="many-rows" class="doc-link">One million rows by 16,384 columns</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="overview" class="doc-link">Columns</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgVirtualizationManyColumnsDoc {
    readonly code1: Code = {
        html: `<p-data-grid-row *pDataGridRowDef="let row of rows">
    @for (field of grid.renderedColumns(); track $index) {
    <p-data-grid-cell [field]="field" />
    }
</p-data-grid-row>`
    };
    readonly code2: Code = {
        html: `<p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" ariaLabel="Wide" [columns]="columns">
    <p-data-grid-table-container>
        <p-data-grid-table>
            <p-data-grid-thead>
                <p-data-grid-thead-row>
                    @for (field of grid.headerColumns(); track $index) {
                    <p-data-grid-thead-cell [field]="field">{{ titles.get(field) }}</p-data-grid-thead-cell>
                    }
                </p-data-grid-thead-row>
            </p-data-grid-thead>
            ...</p-data-grid-table
        ></p-data-grid-table-container
    ></p-data-grid-root
>`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

interface ColumnSpec {
    field: string;
    title: string;
    source: keyof Product;
    dataType?: 'number' | 'date' | 'boolean';
    valueGetter?: (row: unknown) => unknown;
}

const SOURCES: ReadonlyArray<readonly [keyof Product, ColumnSpec['dataType']?]> = [
    ['code'],
    ['name'],
    ['category'],
    ['brand'],
    ['price', 'number'],
    ['cost', 'number'],
    ['quantity', 'number'],
    ['rating', 'number'],
    ['status'],
    ['warehouse'],
    ['country'],
    ['city'],
    ['weight', 'number'],
    ['created', 'date'],
    ['updated', 'date'],
    ['discount', 'number'],
    ['supplier'],
    ['sku'],
    ['active', 'boolean']
];

function manyColumns(count: number): ColumnSpec[] {
    return Array.from({ length: count }, (_, i) => {
        const [source, dataType] = SOURCES[i % SOURCES.length];
        const copy = Math.floor(i / SOURCES.length);

        return { field: \`\${source}_\${copy}\`, title: \`\${source} \${copy + 1}\`, source, dataType, valueGetter: (row: unknown) => (row as Product)[source] };
    });
}

@Component({
    selector: 'data-grid-many-columns-demo',
    imports: [DataGridParts],
    standalone: true,
    template: \`
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" ariaLabel="1,000 columns">
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="id" dataType="number" [width]="90" frozen="start"><p-data-grid-thead-title>Id</p-data-grid-thead-title></p-data-grid-thead-cell>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [width]="120" [valueGetter]="column.valueGetter">
                                    <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            @for (field of grid.renderedColumns(); track $index) {
                                <p-data-grid-cell [field]="field" />
                            }
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ManyColumnsDemo {
    readonly rows: Product[] = createProducts(10_000);
    readonly columns: ColumnSpec[] = manyColumns(1000);
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { type DataGridColumnDef, DataGridParts } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputText } from '@openng/optimus-ui/inputtext';
import { createProducts, type Product } from '../data/products';

const SOURCES: ReadonlyArray<readonly [keyof Product, DataGridColumnDef['dataType']?]> = [
    ['code'],
    ['name'],
    ['category'],
    ['brand'],
    ['price', 'number'],
    ['cost', 'number'],
    ['quantity', 'number'],
    ['rating', 'number'],
    ['status'],
    ['warehouse'],
    ['country'],
    ['city']
];

function wideColumns(count: number): DataGridColumnDef<Product>[] {
    return [
        { field: 'id', header: 'Id', dataType: 'number', width: 90, frozen: 'start' },
        ...Array.from({ length: count - 1 }, (_, i) => {
            const [source, dataType] = SOURCES[i % SOURCES.length];
            const copy = Math.floor(i / SOURCES.length);

            return { field: \`\${source}_\${copy}\`, header: \`\${source} \${copy + 1}\`, dataType, width: 120, valueGetter: (row: Product) => row[source] };
        })
    ];
}

@Component({
    selector: 'data-grid-wide-columns-demo',
    imports: [DataGridParts, ButtonDirective, Checkbox, FormsModule, InputText],
    standalone: true,
    template: \`
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" ariaLabel="16,384 columns" [columns]="columns">
            <p-data-grid-column-toggle [limit]="12" class="flex flex-wrap items-center gap-2 mb-3">
                <ng-template pDataGridColumnToggleDef let-toggle>
                    <input #queryInput pInputText type="search" pSize="small" placeholder="Search 16,384 columns" aria-label="Search columns" [value]="toggle.query" (input)="toggle.setQuery(queryInput.value)" />
                    <button pButton type="button" severity="secondary" [outlined]="true" size="small" (click)="toggle.hideAll($event)">Hide found</button>
                    <button pButton type="button" severity="secondary" [outlined]="true" size="small" (click)="toggle.showAll($event)">Show found</button>
                    <span class="more text-muted-color" aria-live="polite">{{ toggle.more || toggle.matched + ' found' }}</span>
                    <div class="flex flex-wrap content-start gap-x-4 gap-y-1 basis-full min-h-14" role="group" aria-label="Columns found">
                        @for (column of toggle.shown; track column.field) {
                            <label class="flex items-center gap-2"><p-checkbox [binary]="true" [ngModel]="toggle.isVisible(column.field)" (onChange)="toggle.toggle($event.originalEvent, column.field)" /> {{ column.header }}</label>
                        }
                    </div>
                </ng-template>
            </p-data-grid-column-toggle>
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (field of grid.headerColumns(); track $index) {
                                <p-data-grid-thead-cell [field]="field">
                                    <p-data-grid-thead-title>{{ titles.get(field) }}</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            @for (field of grid.renderedColumns(); track $index) {
                                <p-data-grid-cell [field]="field" />
                            }
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class WideColumnsDemo {
    readonly rows: Product[] = createProducts(100_000);
    readonly columns = wideColumns(16_384);
    readonly titles = new Map(this.columns.map((column) => [column.field, column.header]));
}`
    };
}
