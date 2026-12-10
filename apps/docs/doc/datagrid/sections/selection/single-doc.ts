import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesSelectionSingleSelectionDemo } from '../../demos/features-selection-single-selection-demo';
import { DgFeaturesSelectionRadioSelectionDemo } from '../../demos/features-selection-radio-selection-demo';

@Component({
    selector: 'dg-selection-single-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesSelectionSingleSelectionDemo, DgFeaturesSelectionRadioSelectionDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p><i>selectionMode="single"</i> keeps at most one row selected. Use it for a master and detail layout, or wherever picking a second row should replace the first.</p>
            <h3 id="single-usage">Usage</h3>
            <p>Click a row to select it, click another to move the selection, and click the selected row to clear it.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-single-selection-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The selection has at most one key. Find the row in the data, as the demo does:</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="single-with-a-radio-button">With a radio button</h3>
            <p>Put <i>p-data-grid-selection-checkbox-ui</i> in the first column and in single mode it draws a radio. The header cell stays empty, because single mode has no select all. Clicking the row does the same as the radio.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-radio-selection-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>To build a custom radio, use <i>p-data-grid-selection</i> as shown on <a [routerLink]="'/datagrid/selection'" fragment="checkbox" class="doc-link">Checkbox selection</a>.</p>
            <h3 id="single-details">Details</h3>
            <ul>
                <li>With a columnar or server source, <i>grid.engine.getItemOfKey(key)</i> returns the row for a key.</li>
                <li>Space selects the row under the active cell, and Space on the selected row clears it.</li>
            </ul>
            <h3 id="single-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/selection'" fragment="multiple" class="doc-link">Multiple selection</a></li>
                <li><a [routerLink]="'/datagrid/selection'" fragment="locked" class="doc-link">Rows that cannot be selected</a></li>
                <li><a [routerLink]="'/datagrid/selection'" fragment="value" class="doc-link">The selection value</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgSelectionSingleDoc {
    readonly code1: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products" selectionMode="single" [(selection)]="selection"> </p-data-grid-root>` };
    readonly code2: Code = {
        typescript: `readonly rows: Product[] = [];
readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
readonly selected = computed(() => {
    const [key] = this.selection().keys;

    return this.rows.find((row) => row.id === key);
});`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { DataGridParts, type DataGridSelection, EMPTY_SELECTION } from '@openng/optimus-ui/datagrid';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-single-selection-demo',
    imports: [DataGridParts],
    standalone: true,
    template: \`
        <p class="m-0 mb-3">{{ selected() ? 'Selected: ' + selected()!.name + ', ' + selected()!.category : 'Click a row, or move with the arrow keys and press Space' }}</p>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products, one row can be selected" selectionMode="single" [(selection)]="selection" [rowHover]="true">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="150">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [width]="120">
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
export class SingleSelectionDemo {
    readonly rows = createProducts(5000);
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly selected = computed(() => {
        const [key] = this.selection().keys;

        return this.rows.find((row) => row.id === key);
    });
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { DataGridParts, type DataGridSelection, DataGridSelectionCheckboxUI, EMPTY_SELECTION } from '@openng/optimus-ui/datagrid';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-radio-selection-demo',
    imports: [DataGridSelectionCheckboxUI, DataGridParts],
    standalone: true,
    template: \`
        <p class="m-0 mb-3" role="status">{{ chosen() ? chosen()!.name + ' is selected.' : 'No product is selected.' }}</p>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products with a radio button per row" selectionMode="single" [(selection)]="selected" [rowHover]="true">
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="select" [width]="52" aria-label="Selected" />
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="150">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="120">
                                <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [width]="100">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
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
export class RadioSelectionDemo {
    readonly rows = createProducts(50);
    readonly selected = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly chosen = computed(() => {
        const [key] = this.selected().keys;

        return key === undefined ? undefined : this.rows.find((row) => row.id === key);
    });
}`
    };
}
