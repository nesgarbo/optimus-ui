import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesSelectionToggleSelectionDemo } from '../../demos/features-selection-toggle-selection-demo';
import { DgFeaturesSelectionMultipleSelectionDemo } from '../../demos/features-selection-multiple-selection-demo';

@Component({
    selector: 'dg-selection-multiple-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesSelectionToggleSelectionDemo, DgFeaturesSelectionMultipleSelectionDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p><i>selectionMode="multiple"</i> lets a user select any number of rows. A click toggles the row, like ticking checkboxes without the checkboxes.</p>
            <h3 id="multiple-usage">Usage</h3>
            <p>Click a few rows, then Shift click a row further down to select the span.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-toggle-selection-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Action</th>
                            <th>Result</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Click</td>
                            <td>Toggles the row</td>
                        </tr>
                        <tr>
                            <td>Shift with a click</td>
                            <td>Selects the rows from the last clicked row, replacing the selection</td>
                        </tr>
                        <tr>
                            <td>Shift and Ctrl or Cmd, click</td>
                            <td>The same span, added to the selection</td>
                        </tr>
                        <tr>
                            <td>Space</td>
                            <td>Toggles the active row</td>
                        </tr>
                        <tr>
                            <td>Shift with an arrow</td>
                            <td>Extends the selection from the row where it started</td>
                        </tr>
                        <tr>
                            <td>Ctrl or Cmd with A</td>
                            <td>Selects all rows</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="multiple-selecting-like-a-file-manager">Selecting like a file manager</h3>
            <p>On a desktop, people expect a click to select only that row, and Ctrl or Cmd to add or remove one. Turn that on with <i>[metaKeySelection]="true"</i>.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-multiple-selection-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="multiple-details">Details</h3>
            <ul>
                <li>With <i>metaKeySelection</i>, a plain click never deselects. Ctrl or Cmd with the click removes a row.</li>
                <li>A double click selects an unselected row and never toggles it off.</li>
            </ul>
            <h3 id="multiple-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/selection'" fragment="checkbox" class="doc-link">Checkbox selection</a></li>
                <li><a [routerLink]="'/datagrid/selection'" fragment="locked" class="doc-link">Rows that cannot be selected</a></li>
                <li><a [routerLink]="'/datagrid/selection'" fragment="value" class="doc-link">The selection value</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgSelectionMultipleDoc {
    readonly code1: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products" selectionMode="multiple" [(selection)]="selection"> </p-data-grid-root>` };
    readonly code2: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products" selectionMode="multiple" [metaKeySelection]="true" [(selection)]="selection"> </p-data-grid-root>` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { DataGridParts, type DataGridSelection, EMPTY_SELECTION } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-toggle-selection-demo',
    imports: [DataGridParts, ButtonDirective],
    standalone: true,
    template: \`
        <div class="flex items-center gap-3 mb-3">
            <p class="flex-1 m-0" role="status">{{ count() }} {{ count() === 1 ? 'row' : 'rows' }} selected</p>
            <button pButton type="button" severity="secondary" [outlined]="true" [disabled]="!count()" (click)="clear()">Clear selection</button>
        </div>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products, a click toggles a row" selectionMode="multiple" [(selection)]="selection" [rowHover]="true">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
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
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ToggleSelectionDemo {
    readonly rows = createProducts(5000);
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly count = computed(() => (this.selection().all ? this.rows.length - this.selection().keys.size : this.selection().keys.size));

    clear() {
        this.selection.set(EMPTY_SELECTION);
    }
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { DataGridParts, type DataGridSelection, EMPTY_SELECTION } from '@openng/optimus-ui/datagrid';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-multiple-selection-demo',
    imports: [DataGridParts],
    standalone: true,
    template: \`
        <p class="m-0 mb-3">{{ count() }} {{ count() === 1 ? 'row' : 'rows' }} selected. A click selects one row, Ctrl or Cmd adds or removes a row, Shift selects from the last row clicked.</p>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products, rows are selected with the meta key" selectionMode="multiple" [metaKeySelection]="true" [(selection)]="selection" [rowHover]="true">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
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
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class MultipleSelectionDemo {
    readonly rows = createProducts(5000);
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly count = computed(() => (this.selection().all ? this.rows.length - this.selection().keys.size : this.selection().keys.size));
}`
    };
}
