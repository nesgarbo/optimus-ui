import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesSelectionPresetCheckboxDemo } from '../../demos/features-selection-preset-checkbox-demo';
import { DgFeaturesSelectionPageSelectionDemo } from '../../demos/features-selection-page-selection-demo';
import { DgFeaturesSelectionRowCheckboxDemo } from '../../demos/features-selection-row-checkbox-demo';

@Component({
    selector: 'dg-selection-checkbox-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesSelectionPresetCheckboxDemo, DgFeaturesSelectionPageSelectionDemo, DgFeaturesSelectionRowCheckboxDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>A checkbox makes selection visible and works the same with a mouse, a finger and a screen reader. The checkbox column is a normal column: a header cell and a body cell, each holding a selection control.</p>
            <h3 id="checkbox-usage">Usage</h3>
            <p>The header checkbox is unchecked for none, partly checked for some and checked for all.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-preset-checkbox-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>p-data-grid-selection-checkbox-ui</i> comes from <i>&#64;ui/datagrid</i> and draws a PrimeNG checkbox, or a radio in single mode. In a body cell it selects the row, and in a header cell it selects all.</p>
            <h3 id="checkbox-what-select-all-means">What select all means</h3>
            <p>
                Select all selects every row in the data, on every page. Under a filter it takes only the rows the filter lets through, so clearing the filter later does not add the rows it hid. Rows that arrive later through a transaction are not
                selected.
            </p>
            <h4>Only the page shown</h4>
            <p>
                With a paginator, <i>selectionPageOnly</i> on the root makes the header checkbox select, clear and read only the current page. Rows selected on other pages stay selected. Turn the switch off in the demo and the same checkbox takes all
                sixty rows.
            </p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-page-selection-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="checkbox-shift-with-a-checkbox">Shift with a checkbox</h3>
            <p>Press a checkbox, hold Shift and press another: every row between them joins the selection, and the rows selected before stay. Shift with a click on a row replaces the selection instead.</p>
            <h3 id="checkbox-building-a-custom-control">Building a custom control</h3>
            <p><i>p-data-grid-selection</i> holds its row's selection state and draws nothing. Put the control inside it and read the state from the exported part.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-row-checkbox-demo />
        </div>
        <app-code [code]="demo2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Put <i>&lt;app-select-row /&gt;</i> in the select cell of the row template, and in the header cell of the same column for select all. The part is exported as <i>pDataGridSelection</i> and gives its content:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>isHeader</i></td>
                            <td><i>true</i> in a header cell, where the part selects every row</td>
                        </tr>
                        <tr>
                            <td><i>isSelected()</i></td>
                            <td><i>true</i> when the row is selected; <i>false</i> in a header cell</td>
                        </tr>
                        <tr>
                            <td><i>isAllSelected()</i></td>
                            <td><i>true</i> in a header cell when every selectable row is selected; <i>false</i> in a row</td>
                        </tr>
                        <tr>
                            <td><i>isSomeSelected()</i></td>
                            <td><i>true</i> for some rows but not all, in a header cell, or for a tree node or group with some rows below it selected</td>
                        </tr>
                        <tr>
                            <td><i>disabled()</i></td>
                            <td><i>true</i> when <i>rowSelectable</i> refuses the row</td>
                        </tr>
                        <tr>
                            <td><i>single()</i></td>
                            <td><i>true</i> in single mode, where the control is a radio</td>
                        </tr>
                        <tr>
                            <td><i>label()</i></td>
                            <td>The accessible name: select all in a header cell, or the row's first column text</td>
                        </tr>
                        <tr>
                            <td><i>toggle(event)</i></td>
                            <td>Selects or clears the row, or all rows in a header cell; pass the event so Shift can extend</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="checkbox-details">Details</h3>
            <ul>
                <li>With a paginator, Ctrl or Cmd with A still takes the whole view when <i>selectionPageOnly</i> is on.</li>
                <li>The control shows for <i>selectionUnit="row"</i> only, and a header cell shows it in multiple mode only.</li>
                <li>In a tree, a checkbox selects each node together with what is below it.</li>
                <li>The checkbox is out of the tab order on purpose: the grid is one tab stop, and Space on a focused row selects it. Give a custom control <i>tabindex="-1"</i>.</li>
            </ul>
            <h3 id="checkbox-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/selection'" fragment="locked" class="doc-link">Rows that cannot be selected</a></li>
                <li><a [routerLink]="'/datagrid/selection'" fragment="accessibility" class="doc-link">Accessibility</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgSelectionCheckboxDoc {
    readonly code1: Code = {
        html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products" selectionMode="multiple" [(selection)]="selection">
    <p-data-grid-table-container>
        <p-data-grid-table>
            <p-data-grid-thead>
                <p-data-grid-thead-row>
                    <p-data-grid-thead-cell field="select" [width]="52"><p-data-grid-selection-checkbox-ui /></p-data-grid-thead-cell>
                    <p-data-grid-thead-cell field="name"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                </p-data-grid-thead-row>
            </p-data-grid-thead>
            <p-data-grid-tbody>
                <p-data-grid-row *pDataGridRowDef="let row of rows">
                    <p-data-grid-cell field="select"><p-data-grid-selection-checkbox-ui /></p-data-grid-cell>
                    <p-data-grid-cell field="name" />
                </p-data-grid-row>
            </p-data-grid-tbody>
        </p-data-grid-table>
    </p-data-grid-table-container>
</p-data-grid-root>`
    };
    readonly code2: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" selectionMode="multiple" selectionPageOnly [paginator]="true" [rows]="10"></p-data-grid-root>` };
    readonly code3: Code = {
        typescript: `import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts } from '@primeui/angular-datagrid';
import { Checkbox } from 'primeng/checkbox';

@Component({
    selector: 'app-select-row',
    imports: [DataGridParts, FormsModule, Checkbox],
    template: \`
        <p-data-grid-selection #s="pDataGridSelection">
            <p-checkbox [binary]="true" [tabindex]="-1" [ngModel]="s.isSelected() || s.isAllSelected()" [indeterminate]="s.isSomeSelected()" [disabled]="s.disabled()" [ariaLabel]="s.label()" (onChange)="s.toggle($event.originalEvent)" />
        </p-data-grid-selection>
    \`
})
export class SelectRow {}`
    };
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
        typescript: `import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridPaginatorUI, DataGridParts, type DataGridSelection, DataGridSelectionCheckboxUI, EMPTY_SELECTION, paginationPlugin } from '@openng/optimus-ui/datagrid';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-page-selection-demo',
    imports: [DataGridPaginatorUI, DataGridSelectionCheckboxUI, DataGridParts, FormsModule, ToggleSwitch],
    standalone: true,
    template: \`
        <div class="flex items-center gap-3 mb-3">
            <p-toggleswitch inputId="page-only" [(ngModel)]="pageOnly" />
            <label for="page-only">The header checkbox takes this page only</label>
            <p class="m-0 ml-auto">{{ count() }} of {{ rows.length }} rows selected</p>
        </div>
        <p-data-grid-root
            [data]="rows"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="Products, ten to a page"
            selectionMode="multiple"
            [selectionPageOnly]="pageOnly()"
            [(selection)]="selection"
            [paginator]="true"
            [rows]="10"
            [rowHeight]="44"
            [rowHover]="true"
        >
            <p-data-grid-table-container [style.height.px]="484">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="select" [width]="52">
                                <p-data-grid-selection-checkbox-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="150">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="120">
                                <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="100">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            <p-data-grid-cell field="select">
                                <p-data-grid-selection-checkbox-ui />
                            </p-data-grid-cell>
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-paginator-ui />
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PageSelectionDemo {
    readonly plugins = [paginationPlugin()];
    readonly rows = createProducts(60);
    readonly pageOnly = signal(true);
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly count = computed(() => {
        const { all, keys } = this.selection();

        return all ? this.rows.length - keys.size : keys.size;
    });
}`
    };
    readonly demo2: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { DataGridParts, type DataGridSelection, DataGridSelectionCheckboxUI, EMPTY_SELECTION } from '@openng/optimus-ui/datagrid';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-row-checkbox-demo',
    imports: [DataGridSelectionCheckboxUI, DataGridParts],
    standalone: true,
    template: \`
        <p class="m-0 mb-3">{{ status() }}</p>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products with a checkbox per row" selectionMode="multiple" [(selection)]="selection" [rowHover]="true">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="select" [width]="52">
                                <p-data-grid-selection-checkbox-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="150">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="120">
                                <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="100">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            <p-data-grid-cell field="select">
                                <p-data-grid-selection-checkbox-ui />
                            </p-data-grid-cell>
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
export class RowCheckboxDemo {
    readonly rows = createProducts(5000);
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly count = computed(() => {
        const { all, keys } = this.selection();

        return all ? this.rows.length - keys.size : keys.size;
    });
    readonly status = computed(() => (this.selection().all ? \`All \${this.count()} rows selected\` : \`\${this.count()} \${this.count() === 1 ? 'row' : 'rows'} selected\`));
}`
    };
}
