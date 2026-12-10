import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesSelectionColumnSelectionDemo } from '../../demos/features-selection-column-selection-demo';

@Component({
    selector: 'dg-selection-columns-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesSelectionColumnSelectionDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>A column selection is a range from the first data row to the last, so everything that works on a range works on it.</p>
            <h3 id="columns-usage">Usage</h3>
            <p>
                Column selection needs <i>selectionUnit="range"</i>. Press Ctrl or Cmd with Space on a cell to select its column, and add Shift to select every column from where the selection started. The buttons call <i>selectColumns</i> on the
                root.
            </p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-column-selection-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="columns-selectcolumns">selectColumns</h3>
            <p>
                <i>selectColumns(fields, add)</i> selects every data row of the columns in <i>fields</i>. Adjacent columns make one range, and columns that are apart make one range each. With <i>add</i> set to <i>true</i> the ranges already selected
                stay, otherwise they are replaced.
            </p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>It returns <i>false</i> when it selects nothing.</p>
            <h3 id="columns-details">Details</h3>
            <ul>
                <li>Called from code, it writes the bound <i>selection</i> model and fires no <i>selectionEvent</i>.</li>
            </ul>
            <h3 id="columns-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/selection'" fragment="cells" class="doc-link">Cells and ranges</a></li>
                <li><a [routerLink]="'/datagrid/selection'" fragment="value" class="doc-link">The selection value</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgSelectionColumnsDoc {
    readonly code1: Code = {
        html: `<p-data-grid-root #grid [data]="rows" dataKey="id" ariaLabel="Products" selectionMode="multiple" selectionUnit="range"> </p-data-grid-root> <button type="button" (click)="grid.selectColumns(['price', 'cost'])">Select Price and Cost</button>`
    };
    readonly code2: Code = {
        typescript: `grid.selectColumns(['price']);
grid.selectColumns(['quantity'], true);`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-column-selection-demo',
    imports: [DataGridParts, ButtonDirective],
    standalone: true,
    template: \`
        <div class="flex items-center gap-3 mb-3">
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="grid.selectColumns(['price'])">Select Price</button>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="grid.selectColumns(['price', 'cost'])">Select Price and Cost</button>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="grid.clearSelection()">Clear selection</button>
        </div>
        <p-data-grid-root #grid [data]="rows" dataKey="id" ariaLabel="Products, whole columns can be selected" selectionMode="multiple" selectionUnit="range">
            <p-data-grid-table-container [style.height.px]="340">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="150">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="quantity" dataType="number" [flex]="1" [minWidth]="100">
                                <p-data-grid-thead-title>Quantity</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="100">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="cost" dataType="number" [flex]="1" [minWidth]="100">
                                <p-data-grid-thead-title>Cost</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-status-bar>
                <ng-template pDataGridStatusBarDef let-cells="selectedCells" let-numbers="count" let-total="sum">
                    <p class="m-0 mt-3" role="status">
                        @if (cells) {
                            {{ cells }} {{ cells === 1 ? 'cell' : 'cells' }} selected, {{ numbers }} numeric, sum {{ total ?? 0 }}
                        } @else {
                            No cells selected. Press Ctrl or Cmd with Space on a cell to select its column.
                        }
                    </p>
                </ng-template>
            </p-data-grid-status-bar>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ColumnSelectionDemo {
    readonly rows = createProducts(5000);
}`
    };
}
