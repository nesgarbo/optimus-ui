import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-getting-started-typed-rows-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The row type comes from <i>data</i> on the root, so nothing needs declaring. <i>sort</i>, <i>filters</i>, events and handle methods are typed by inference.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>let item of rows</i> on the row gives <i>item</i> the type <i>Product</i>. A <i>field</i> is plain text: <i>price</i> or <i>vendor.name</i>.</p>
            <h3 id="typed-rows-a-misspelled-field">A misspelled field</h3>
            <p>
                A field the rows do not have is not a compile error. The grid logs a coded error at mount that names the closest field, so <i>field="prce"</i> points to <i>price</i>; see the
                <a [routerLink]="'/datagrid/reference'" fragment="troubleshooting" class="doc-link">error codes</a>. A column with a <i>valueGetter</i> may name any field.
            </p>
            <h3 id="typed-rows-rows-known-at-run-time">Rows known at run time</h3>
            <p>For columns that come from the server, give the root rows of any shape. Each <i>field</i> is read at run time.</p>
            <h3 id="typed-rows-strict-typing">Strict typing</h3>
            <p>Under <i>strictTemplates</i>, give a part <i>[of]</i> with the helpers from <i>createDataGridTypes&lt;Row&gt;()</i> to check its <i>field</i>, <i>valueFormatter</i>, <i>comparator</i> and <i>valueParser</i> against the row.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The second argument lists computed columns by id. A part without <i>[of]</i> stays loose, so parts can be typed one at a time. <i>pDataGridDetailRowDef</i> and the cell editor templates take <i>[of]="rows"</i> to type <i>item</i> and
                <i>value</i>. Paths are two segments deep by default; widen that for the whole app, up to four, with a <i>pathDepth</i>:
            </p>
        </app-docsectiontext>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="typed-rows-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid'" fragment="parts-and-directives" class="doc-link">Composition</a></li>
                <li><a [routerLink]="'/datagrid'" fragment="first-grid" class="doc-link">Quick Start</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgGettingStartedTypedRowsDoc {
    readonly code1: Code = {
        typescript: `import { Component, viewChild } from '@angular/core';
import { DataGridParts, DataGridRoot } from '@primeui/angular-datagrid';

interface Product {
    id: number;
    name: string;
    price: number;
    vendor: { name: string } | null;
}

@Component({
    selector: 'app-products',
    imports: [DataGridParts],
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products">
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="1"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" [valueFormatter]="money"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="vendor.name"><p-data-grid-thead-title>Vendor</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
                            <p-data-grid-cell field="name"
                                ><strong>{{ item.name }}</strong></p-data-grid-cell
                            >
                            <p-data-grid-cell field="price" />
                            <p-data-grid-cell field="vendor.name" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`
})
export class Products {
    readonly rows: Product[] = [];
    readonly table = viewChild.required<DataGridRoot<Product>>(DataGridRoot);
    readonly money = (value: number | null) => (value ?? 0).toFixed(2);
}`
    };
    readonly code2: Code = {
        typescript: `import { createDataGridTypes } from '@primeui/angular-datagrid';

export class Products {
    readonly grid = createDataGridTypes<Product, { margin: number }>();
}`
    };
    readonly code3: Code = { html: `<p-data-grid-thead-cell [of]="grid" field="price" [valueFormatter]="money" /> <p-data-grid-cell [of]="grid" field="price" />` };
    readonly code4: Code = {
        typescript: `declare module '@primeui/datagrid-types' {
    interface DataGridTypeConfig {
        pathDepth: 3;
    }
}`
    };
}
