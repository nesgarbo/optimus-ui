import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesStatusBarPresetStatusBarDemo } from '../../demos/features-status-bar-preset-status-bar-demo';
import { DgFeaturesStatusBarStatusBarDemo } from '../../demos/features-status-bar-status-bar-demo';

@Component({
    selector: 'dg-more-status-bar-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesStatusBarPresetStatusBarDemo, DgFeaturesStatusBarStatusBarDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The status bar is the strip under the grid with the row count and, for the selection, a sum, average, minimum and maximum, like a spreadsheet. Use it when users select ranges of numbers and want a quick total, or need to see "120 of
                5,000 rows" while a filter is on.
            </p>
            <h3 id="status-bar-from-parts">From parts</h3>
            <p>Drag from a Price cell across to a Quantity cell and down a few rows: the bar shows the sum, average, min and max of those cells.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-preset-status-bar-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Give the root a selection mode and put <i>p-data-grid-status-bar-ui</i> after the table container. Its texts come from <i>localeText</i>, see
                <a [routerLink]="'/datagrid/internationalization'" fragment="locale-text" class="doc-link">Texts and translations</a>. <i>DataGridStatusBarUI</i> is one of the UI parts copied into the project; see
                <a [routerLink]="'/datagrid'" fragment="data-grid-ui" class="doc-link">Copy the parts</a>.
            </p>
            <p>For a custom bar, see A custom status bar.</p>
            <h3 id="status-bar-the-part">The part</h3>
            <p><i>p-data-grid-status-bar</i> computes the numbers and the <i>pDataGridStatusBarDef</i> template draws them. Type in Search and the row count changes to "N of 100,000 rows".</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-status-bar-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Put the part inside the root, after the table container. The root needs a selection mode for the statistics, such as <i>selectionMode="multiple"</i> with <i>selectionUnit="range"</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The template receives:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Field</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>rowCount</i></td>
                            <td>data rows of the view after the filters, every page</td>
                        </tr>
                        <tr>
                            <td><i>totalRecords</i></td>
                            <td>rows the grid holds before any filter</td>
                        </tr>
                        <tr>
                            <td><i>filtered</i></td>
                            <td>a filter holds a value</td>
                        </tr>
                        <tr>
                            <td><i>selectedRows</i>, <i>selectedCells</i></td>
                            <td>rows and cells of the selection; a row selection counts its visible columns as cells</td>
                        </tr>
                        <tr>
                            <td><i>count</i>, <i>sum</i>, <i>avg</i>, <i>min</i>, <i>max</i></td>
                            <td>over the selected numeric cells; <i>count</i> is 0 and the others <i>null</i> while no numeric cell is selected</td>
                        </tr>
                        <tr>
                            <td><i>page</i>, <i>pageCount</i>, <i>first</i>, <i>rows</i></td>
                            <td>the paging state when the grid pages; <i>page</i> counts from 0</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>Check <i>count &gt; 0</i> before showing the statistics: <i>sum</i> and the others are <i>null</i> until a numeric cell is selected.</p>
            <p>Without a template the part writes a short text such as "100,000 rows, 12 selected, Sum 4,512, Average 376", with words from <i>localeText</i> (<i>rowCount</i>, <i>selectedCount</i>, <i>statusSum</i>, <i>statusAverage</i>).</p>
            <h3 id="status-bar-what-counts">What counts</h3>
            <p>
                A cell counts as a number in a column with a <i>dataType</i> of <i>number</i> or <i>bigint</i>, or an untyped column of numbers; dates and booleans do not. A row selection sums the visible numeric columns of the selected rows that a
                filter shows. The <i>dataKey</i> column is left out, because a numeric id names a row.
            </p>
            <h3 id="status-bar-a-custom-status-bar">A custom status bar</h3>
            <p>
                A custom part can inject <i>DATA_GRID_STATUS_BAR_CONTEXT</i>, which holds the same fields as signals; see <a [routerLink]="'/datagrid/customization'" fragment="custom-parts" class="doc-link">Custom parts</a>. The result types
                <i>DataGridSelectionStats</i> and <i>DataGridNumericStats</i> are exported from <i>&#64;primeui/angular-datagrid</i>.
            </p>
            <h3 id="status-bar-keyboard-and-screen-readers">Keyboard and screen readers</h3>
            <p>The grid's live region announces selection changes, so a custom status bar needs no <i>aria-live</i>.</p>
            <h3 id="status-bar-details">Details</h3>
            <ul>
                <li>On a server grid the statistics stop at the rows the grid has loaded; once a selected row is not loaded, the bar gives the count and no sum.</li>
                <li>A selection too large to read gives counts but no sums.</li>
            </ul>
            <h3 id="status-bar-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/selection'" fragment="overview" class="doc-link">Selection</a></li>
                <li><a [routerLink]="'/datagrid/customization'" fragment="ui-parts" class="doc-link">UI parts</a></li>
                <li><a [routerLink]="'/datagrid/toolbar'" fragment="overview" class="doc-link">Toolbar</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgMoreStatusBarDoc {
    readonly code1: Code = {
        html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products" selectionMode="multiple" selectionUnit="range" [(selection)]="selection">
    <p-data-grid-table-container>...</p-data-grid-table-container>
    <p-data-grid-status-bar>
        <ng-template pDataGridStatusBarDef let-rowCount="rowCount" let-selectedCells="selectedCells" let-count="count" let-sum="sum">
            <span>{{ rowCount }} rows</span>
            @if (count > 0) {
            <span>Sum {{ sum | number: '1.0-2' }}</span>
            }
        </ng-template>
    </p-data-grid-status-bar>
</p-data-grid-root>`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts, DataGridStatusBarUI } from '@openng/optimus-ui/datagrid';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-preset-status-bar-demo',
    imports: [DataGridParts, DataGridStatusBarUI],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products with a status bar" selectionMode="multiple" selectionUnit="range">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="160">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="120">
                                <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [format]="money" [width]="120">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="quantity" dataType="number" [width]="120">
                                <p-data-grid-thead-title>Quantity</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-status-bar-ui />
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PresetStatusBarDemo {
    readonly rows = createProducts(5000);
    readonly money = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } as const;
}`
    };
    readonly demo1: Code = {
        typescript: `import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts, type DataGridSelection, EMPTY_SELECTION } from '@openng/optimus-ui/datagrid';
import { InputText } from '@openng/optimus-ui/inputtext';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-status-bar-demo',
    imports: [DataGridParts, DecimalPipe, FormsModule, InputText],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products with a status bar" selectionMode="multiple" selectionUnit="range" [(selection)]="selection" [globalFilter]="query()" [globalFilterFields]="['name', 'category']">
            <p-data-grid-toolbar ariaLabel="Search">
                <input pInputText type="search" placeholder="Search" aria-label="Search" [ngModel]="query()" (ngModelChange)="query.set($event)" />
            </p-data-grid-toolbar>
            <p-data-grid-table-container [style.height.px]="400">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="130">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="115">
                                <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="100" [format]="money">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="quantity" dataType="number" [flex]="1" [minWidth]="100">
                                <p-data-grid-thead-title>Quantity</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price" />
                            <p-data-grid-cell field="quantity" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-status-bar>
                <ng-template
                    pDataGridStatusBarDef
                    let-rowCount="rowCount"
                    let-totalRecords="totalRecords"
                    let-filtered="filtered"
                    let-selectedRows="selectedRows"
                    let-selectedCells="selectedCells"
                    let-count="count"
                    let-sum="sum"
                    let-avg="avg"
                    let-min="min"
                    let-max="max"
                >
                    <span>{{ rowCount | number }} {{ filtered ? 'of ' + (totalRecords | number) + ' ' : '' }}rows</span>
                    @if (selectedCells > 0) {
                        <span>{{ selectedRows | number }} {{ selectedRows === 1 ? 'row' : 'rows' }}, {{ selectedCells | number }} {{ selectedCells === 1 ? 'cell' : 'cells' }} selected</span>
                    }
                    @if (count > 0) {
                        <span>Sum {{ sum | number: '1.0-2' }}, Average {{ avg | number: '1.0-2' }}, Min {{ min | number: '1.0-2' }}, Max {{ max | number: '1.0-2' }}</span>
                    }
                </ng-template>
            </p-data-grid-status-bar>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class StatusBarDemo {
    readonly rows: Product[] = createProducts(100_000);
    readonly money = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } as const;
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly query = signal('');
}`
    };
}
