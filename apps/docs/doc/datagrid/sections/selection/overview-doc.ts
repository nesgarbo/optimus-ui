import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesSelectionPresetCheckboxDemo } from '../../demos/features-selection-preset-checkbox-demo';
import { DgFeaturesSelectionReadyMadeSelectionDemo } from '../../demos/features-selection-ready-made-selection-demo';

@Component({
    selector: 'dg-selection-overview-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesSelectionPresetCheckboxDemo, DgFeaturesSelectionReadyMadeSelectionDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Selection marks the rows or cells a user wants to act on, such as orders to delete or a block of numbers to copy. The grid reports what is marked as one value, and the page decides what happens next.</p>
            <h3 id="overview-from-parts">From parts</h3>
            <p>In a grid built from parts the checkbox column is a normal column: a header cell and a body cell, each holding <i>p-data-grid-selection-checkbox-ui</i>. In the body cell it selects the row, and in the header cell it selects all.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-preset-checkbox-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>For a custom control, see <a [routerLink]="'/datagrid/selection'" fragment="checkbox" class="doc-link">Checkbox selection</a>.</p>
            <h3 id="overview-ready-made-grid">Ready-made grid</h3>
            <p>Check a few rows, then the box in the header to select every row.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-ready-made-selection-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                <i>selectionMode</i> and <i>checkboxSelection</i> add a checkbox column with select all in its header. <i>p-data-grid-ui</i> is one of the UI parts copied into the project; see
                <a [routerLink]="'/datagrid'" fragment="data-grid-ui" class="doc-link">Copy the parts</a>.
            </p>
            <h3 id="overview-the-smallest-setup">The smallest setup</h3>
            <p>Selection is off until <i>selectionMode</i> is set on the root. Bind <i>[(selection)]</i> to a signal to read it.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>A click toggles a row, Shift with a click selects the rows between, and Ctrl or Cmd with A selects all.</p>
            <h3 id="overview-three-settings">Three settings</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Input</th>
                            <th>Values</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>selectionMode</i></td>
                            <td><i>single</i>, <i>multiple</i>, <i>null</i></td>
                            <td>One row or many. <i>null</i>, the default, turns clicks and selection keys off.</td>
                        </tr>
                        <tr>
                            <td><i>selectionUnit</i></td>
                            <td><i>row</i>, <i>cell</i>, <i>range</i></td>
                            <td>What a click selects: a row (default), cells, or rectangles of cells.</td>
                        </tr>
                        <tr>
                            <td><i>metaKeySelection</i></td>
                            <td><i>true</i>, <i>false</i></td>
                            <td><i>true</i> makes a plain click select only that row; Ctrl or Cmd add or remove.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="overview-choosing-a-style">Choosing a style</h3>
            <ul>
                <li>One choice among many, such as a plan: <a [routerLink]="'/datagrid/selection'" fragment="single" class="doc-link">Single selection</a>.</li>
                <li>
                    Several rows to act on: <a [routerLink]="'/datagrid/selection'" fragment="multiple" class="doc-link">Multiple selection</a>, or
                    <a [routerLink]="'/datagrid/selection'" fragment="checkbox" class="doc-link">Checkbox selection</a> when the choice must be visible.
                </li>
                <li>
                    Numbers to copy, sum or fill: <a [routerLink]="'/datagrid/selection'" fragment="cells" class="doc-link">Cells and ranges</a> and <a [routerLink]="'/datagrid/selection'" fragment="columns" class="doc-link">Column selection</a>.
                </li>
            </ul>
            <h3 id="overview-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/selection'" fragment="single" class="doc-link">Single selection</a></li>
                <li><a [routerLink]="'/datagrid/selection'" fragment="multiple" class="doc-link">Multiple selection</a></li>
                <li><a [routerLink]="'/datagrid/selection'" fragment="checkbox" class="doc-link">Checkbox selection</a></li>
                <li><a [routerLink]="'/datagrid/selection'" fragment="locked" class="doc-link">Rows that cannot be selected</a></li>
                <li><a [routerLink]="'/datagrid/selection'" fragment="cells" class="doc-link">Cells and ranges</a></li>
                <li><a [routerLink]="'/datagrid/selection'" fragment="columns" class="doc-link">Column selection</a></li>
                <li><a [routerLink]="'/datagrid/selection'" fragment="value" class="doc-link">The selection value</a></li>
                <li><a [routerLink]="'/datagrid/selection'" fragment="with-features" class="doc-link">Selection with other features</a></li>
                <li><a [routerLink]="'/datagrid/selection'" fragment="accessibility" class="doc-link">Accessibility</a></li>
                <li><a [routerLink]="'/datagrid/reference'" fragment="selection" class="doc-link">Selection details</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgSelectionOverviewDoc {
    readonly code1: Code = { html: `<p-data-grid-ui [data]="rows" dataKey="id" [columns]="columns" ariaLabel="Products" selectionMode="multiple" checkboxSelection />` };
    readonly code2: Code = { typescript: `readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);` };
    readonly code3: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Orders" selectionMode="multiple" [(selection)]="selection"> </p-data-grid-root>` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts, DataGridSelectionCheckboxUI } from '@openng/optimus-ui/datagrid';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-preset-checkbox-demo',
    imports: [DataGridParts, DataGridSelectionCheckboxUI],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products with a checkbox column built from parts" selectionMode="multiple">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="select" [width]="52">
                                <p-data-grid-selection-checkbox-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="160">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="120">
                                <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [format]="money" [width]="120">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="select"><p-data-grid-selection-checkbox-ui /></p-data-grid-cell>
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PresetCheckboxDemo {
    readonly rows = createProducts(5000);
    readonly money = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } as const;
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridUI, type DataGridUIColumn } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-ready-made-selection-demo',
    imports: [DataGridUI],
    standalone: true,
    template: \`<p-data-grid-ui [data]="rows" dataKey="id" [columns]="columns" ariaLabel="Products with a checkbox column" selectionMode="multiple" checkboxSelection />\`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ReadyMadeSelectionDemo {
    readonly rows: Product[] = createProducts(1000);
    readonly columns: DataGridUIColumn<Product>[] = [
        'name',
        'category',
        { field: 'price', dataType: 'number', align: 'end', format: { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } },
        { field: 'quantity', dataType: 'number', align: 'end' }
    ];
}`
    };
}
