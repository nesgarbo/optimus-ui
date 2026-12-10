import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesKeyboardFocusCellDemo } from '../../demos/features-keyboard-focus-cell-demo';

@Component({
    selector: 'dg-keyboard-focus-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesKeyboardFocusCellDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The active cell holds the grid's tab stop and shows the focus ring. Users move it with the keys; use these methods when code must, for example after a search finds a row or a form points at a bad cell.</p>
            <h3 id="focus-focus-from-code">Focus from code</h3>
            <p><i>focusCell(key, field)</i> on the root makes the cell active, scrolls it into view and focuses it. Press the button: the grid scrolls to the Price cell of row 7500.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-focus-cell-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>It resolves with the cell's element, or <i>null</i> when no row has the key or no shown column has the field.</p>
            <h3 id="focus-reading-the-active-cell">Reading the active cell</h3>
            <p><i>getActiveCell()</i> returns the active cell as <i>&#123; key, field &#125;</i>, and the <i>activeCellChange</i> output emits it on every change. A header cell, a group row or a detail row gives <i>null</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="focus-focus-ring">Focus ring</h3>
            <p>The ring is drawn inside the cell from <i>--p-data-grid-focus-ring-color</i>, <i>--p-data-grid-focus-ring-width</i> and <i>--p-data-grid-focus-ring-offset</i>. In forced colors mode it uses the system <i>Highlight</i> color.</p>
            <h3 id="focus-details">Details</h3>
            <ul>
                <li>In a paged grid, <i>focusCell</i> first turns to the page that holds the row.</li>
                <li>If the application owns <i>page</i>, the page is requested once through <i>pageChange</i>, and the promise resolves with <i>null</i> when the page does not change.</li>
            </ul>
            <h3 id="focus-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/editing'" fragment="from-code" class="doc-link">Editing from code</a></li>
                <li><a [routerLink]="'/datagrid/keyboard'" fragment="keys" class="doc-link">Keys</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgKeyboardFocusDoc {
    readonly code1: Code = { typescript: `await grid.focusCell(7500, 'price');` };
    readonly code2: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" (activeCellChange)="active.set($event)"></p-data-grid-root>` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type DataGridActiveCell, DataGridParts, DataGridRoot } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-focus-cell-demo',
    imports: [DataGridParts, ButtonDirective],
    standalone: true,
    template: \`
        <div class="flex items-center gap-3 mb-3">
            <button pButton type="button" severity="contrast" (click)="go()">Focus the price of row 7500</button>
            <span role="status">{{ active() ? 'Active: row ' + active()!.key + ', ' + active()!.field : 'No cell active' }}</span>
        </div>
        <p-data-grid-root #grid [data]="rows" dataKey="id" ariaLabel="Products, focused from code" (activeCellChange)="active.set($event)">
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="id" dataType="number" [width]="90">
                                <p-data-grid-thead-title>Id</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="220">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="120">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            <p-data-grid-cell field="id" />
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FocusCellDemo {
    readonly rows: Product[] = createProducts(10_000);
    readonly grid = viewChild.required<DataGridRoot>('grid');
    readonly active = signal<DataGridActiveCell | null>(null);

    go(): void {
        void this.grid().focusCell(7500, 'price');
    }
}`
    };
}
