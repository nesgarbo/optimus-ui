import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesColumnsVisibilityDemo } from '../../demos/features-columns-visibility-demo';

@Component({
    selector: 'dg-columns-toggle-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesColumnsVisibilityDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="toggle-hiding-a-column">Hiding a column</h3>
            <p>A hidden column renders no cell, takes no width and does not count for <i>aria-colcount</i>. Use it for columns most users do not need, such as an internal id.</p>
            <p><i>[hidden]="true"</i> on a header cell sets the initial state. <i>setColumnsHidden(fields, hidden)</i> on the root changes it later, for one column or several as one change.</p>
            <p>In the demo, Brand starts hidden and the checkboxes show and hide every column.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-visibility-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="toggle-a-column-chooser">A column chooser</h3>
            <p><i>p-data-grid-column-toggle</i> lists the registered columns with their header titles and says which are visible. Its template gets <i>toggle</i>, <i>showAll</i> and <i>hideAll</i>, and draws the list.</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>limit</i> is the most columns the list draws, which keeps a chooser for thousands of columns small. A search narrows a longer list. The part emits <i>visibleFieldsChange</i> when the choice changes.</p>
            <h3 id="toggle-details">Details</h3>
            <ul>
                <li>A column the user hides or shows keeps that choice, even when another input of its header cell changes.</li>
                <li>Hide found and Show found act on every column the search found, not only the ones drawn.</li>
                <li>The rest is in <a [routerLink]="'/datagrid/reference'" fragment="columns" class="doc-link">Show and hide details</a>.</li>
            </ul>
            <h3 id="toggle-api">API</h3>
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
                            <td><i>hidden</i></td>
                            <td>Header cell</td>
                            <td>The initial state; the column renders no cell while it is hidden</td>
                        </tr>
                        <tr>
                            <td><i>setHidden()</i></td>
                            <td>Header cell</td>
                            <td><i>(hidden)</i> shows or hides its column; reach it through <i>exportAs="pDataGridTheadCell"</i></td>
                        </tr>
                        <tr>
                            <td><i>setColumnsHidden()</i></td>
                            <td>Root</td>
                            <td><i>(fields, hidden)</i> shows or hides one or more columns as one change</td>
                        </tr>
                        <tr>
                            <td><i>limit</i></td>
                            <td><i>p-data-grid-column-toggle</i></td>
                            <td>The most columns the list draws</td>
                        </tr>
                        <tr>
                            <td><i>visibleFieldsChange</i></td>
                            <td><i>p-data-grid-column-toggle</i></td>
                            <td>Emitted when the choice changes</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="toggle-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/toolbar'" fragment="column-menu" class="doc-link">Column Menu</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="sizing" class="doc-link">Sizing</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="saving-layout" class="doc-link">Column Layout</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgColumnsToggleDoc {
    readonly code1: Code = { html: `<p-data-grid-thead-cell field="brand" [hidden]="true" />` };
    readonly code2: Code = {
        html: `<label><input type="checkbox" [checked]="visible" (change)="grid.setColumnsHidden(['brand'], !visible)" /> Brand</label> <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" ariaLabel="Products"> ... </p-data-grid-root>`
    };
    readonly code3: Code = {
        html: `<p-data-grid-column-toggle [limit]="12">
    <ng-template pDataGridColumnToggleDef let-toggle>
        <input type="search" aria-label="Search columns" [value]="toggle.query" (input)="toggle.setQuery($any($event.target).value)" />
        <button type="button" (click)="toggle.hideAll($event)">Hide found</button>
        <button type="button" (click)="toggle.showAll($event)">Show found</button>
        @for (column of toggle.shown; track column.field) {
        <label><input type="checkbox" [checked]="toggle.isVisible(column.field)" (change)="toggle.toggle($event, column.field)" /> {{ column.header }}</label>
        }
    </ng-template>
</p-data-grid-column-toggle>`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { type DataGridColumnId, type DataGridColumnState, DataGridParts } from '@openng/optimus-ui/datagrid';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-visibility-demo',
    imports: [DataGridParts, Checkbox, FormsModule],
    standalone: true,
    template: \`
        <div class="flex flex-wrap items-center gap-x-5 gap-y-2 mb-3">
            @for (column of columns; track column.field) {
                <label [for]="'visibility-' + column.field" class="flex items-center gap-2">
                    <p-checkbox [inputId]="'visibility-' + column.field" [binary]="true" [ngModel]="visible(column.field)" (ngModelChange)="grid.setColumnsHidden([column.field], !$event)" />
                    {{ column.title }}
                </label>
            }
        </div>
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" ariaLabel="Products with a column list" [(columnState)]="state">
            <p-data-grid-table-container [style.height.px]="340">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [flex]="column.flex" [minWidth]="column.minWidth" [hidden]="column.hidden">
                                    <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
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
export class VisibilityDemo {
    readonly rows: Product[] = createProducts(10_000);
    readonly state = signal<readonly DataGridColumnState[] | undefined>(undefined);
    readonly columns: Array<{ field: DataGridColumnId<Product>; title: string; flex: number | undefined; minWidth: number; dataType: 'number' | undefined; hidden: boolean }> = [
        { field: 'code', title: 'Code', flex: undefined, minWidth: 120, dataType: undefined, hidden: false },
        { field: 'name', title: 'Name', flex: 2, minWidth: 200, dataType: undefined, hidden: false },
        { field: 'category', title: 'Category', flex: 1, minWidth: 130, dataType: undefined, hidden: false },
        { field: 'brand', title: 'Brand', flex: 1, minWidth: 120, dataType: undefined, hidden: true },
        { field: 'price', title: 'Price', flex: 1, minWidth: 110, dataType: 'number', hidden: false },
        { field: 'quantity', title: 'Quantity', flex: 1, minWidth: 110, dataType: 'number', hidden: false },
        { field: 'status', title: 'Status', flex: 1, minWidth: 140, dataType: undefined, hidden: false }
    ];

    visible(field: string): boolean {
        const column = this.columns.find((item) => item.field === field);

        return !(this.state()?.find((item) => item.field === field)?.hidden ?? column?.hidden ?? false);
    }
}`
    };
}
