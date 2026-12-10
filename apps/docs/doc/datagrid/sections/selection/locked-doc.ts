import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesSelectionLockedRowsDemo } from '../../demos/features-selection-locked-rows-demo';

@Component({
    selector: 'dg-selection-locked-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesSelectionLockedRowsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p><i>rowSelectable</i> on the root takes a function that says whether a row can be selected, for archived orders or products that are out of stock.</p>
            <h3 id="locked-usage">Usage</h3>
            <p>In the demo the out of stock products are locked. Click one, Shift click across a range that contains some, then use select all: they are skipped each time.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-locked-rows-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The function receives <i>&#123; data, index &#125;</i>, the row and its position in the data. A refused row is skipped by a click, by Space, by a Shift range and by select all, and its checkbox is disabled.</p>
            <h3 id="locked-cell-ranges">Cell ranges</h3>
            <p>
                With <i>selectionUnit</i> set to <i>cell</i> or <i>range</i>, a range keeps the box drawn by a drag, Shift with an arrow key, a column header or select all. A locked row inside the box is skipped when the range is read: its cells are
                not marked as selected, and copy, cut, fill, Delete, export and the status bar figures leave it out. The outline of the range still spans the whole box.
            </p>
            <h3 id="locked-details">Details</h3>
            <ul>
                <li>A range is not split at a locked row. It stays one box and the rule is asked when its cells are read, so a range over millions of rows costs the same with a rule as without one.</li>
                <li>Define the function once, in a class field or a module constant. A new function on every change detection is a new rule each time.</li>
            </ul>
            <h3 id="locked-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/selection'" fragment="checkbox" class="doc-link">Checkbox selection</a></li>
                <li><a [routerLink]="'/datagrid/selection'" fragment="multiple" class="doc-link">Multiple selection</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgSelectionLockedDoc {
    readonly code1: Code = {
        typescript: `export class ProductsPage {
    readonly inStock: DataGridRowSelectable<Product> = ({ data }) => data.status !== 'Out of Stock';
}`
    };
    readonly code2: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products" selectionMode="multiple" [rowSelectable]="inStock" [(selection)]="selection"> </p-data-grid-root>` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { DataGridParts, type DataGridRowSelectable, type DataGridSelection, DataGridSelectionCheckboxUI, EMPTY_SELECTION } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-locked-rows-demo',
    imports: [DataGridSelectionCheckboxUI, DataGridParts],
    standalone: true,
    template: \`
        <p class="m-0 mb-3">{{ status() }}</p>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products, out of stock ones locked" selectionMode="multiple" [rowSelectable]="inStock" [(selection)]="selection" [rowHover]="true">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="select" [width]="52">
                                <p-data-grid-selection-checkbox-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="status" [flex]="1" [minWidth]="140">
                                <p-data-grid-thead-title>Status</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            <p-data-grid-cell field="select">
                                <p-data-grid-selection-checkbox-ui />
                            </p-data-grid-cell>
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="status" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class LockedRowsDemo {
    readonly rows = createProducts(5000);
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly inStock: DataGridRowSelectable<Product> = ({ data }) => data.status !== 'Out of Stock';
    readonly status = computed(() => {
        const { all, keys } = this.selection();

        return all ? \`All \${this.rows.length - keys.size} rows in stock selected\` : \`\${keys.size} \${keys.size === 1 ? 'row' : 'rows'} selected\`;
    });
}`
    };
}
