import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesKeyboardKeyboardDemo } from '../../demos/features-keyboard-keyboard-demo';
import { DgFeaturesKeyboardTabNavigationDemo } from '../../demos/features-keyboard-tab-navigation-demo';

@Component({
    selector: 'dg-keyboard-overview-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesKeyboardKeyboardDemo, DgFeaturesKeyboardTabNavigationDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The grid works from the keyboard with no setup. Tab enters it once and the arrow keys move between cells.</p>
            <h3 id="overview-usage">Usage</h3>
            <p>
                Press Tab to land on the first header cell, then use the arrow keys. In this demo of 100,000 rows, <i>Ctrl</i> or <i>Cmd</i> with <i>End</i> jumps to the last row, <i>Page Down</i> moves a screenful, <i>Space</i> selects a row and
                <i>Enter</i> presses the button in the Actions column.
            </p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-keyboard-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><a [routerLink]="'/datagrid/keyboard'" fragment="keys" class="doc-link">Keys</a> lists every key.</p>
            <h3 id="overview-one-tab-stop">One tab stop</h3>
            <p>The next Tab after the grid leaves it. Put controls inside cells with <i>tabindex="-1"</i>: they are reached with <i>Enter</i> or <i>F2</i> and add no tab stops. The built-in sort button already works this way.</p>
            <h3 id="overview-tab-through-the-cells">Tab through the cells</h3>
            <p>
                For a grid people type into, set <i>tabNavigation="cell"</i> so <i>Tab</i> and <i>Shift</i> with <i>Tab</i> walk the cells like a spreadsheet. Past the last cell, or before the first, <i>Tab</i> leaves the grid. The default is
                <i>grid</i>.
            </p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-tab-navigation-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="overview-details">Details</h3>
            <ul>
                <li>While a cell is edited, <i>Tab</i> moves to the next cell in either mode.</li>
                <li>Buttons, checkboxes and links hand the arrow keys back to the grid; text fields, selects, radios and sliders keep them.</li>
            </ul>
            <h3 id="overview-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/keyboard'" fragment="keys" class="doc-link">Keys</a></li>
                <li><a [routerLink]="'/datagrid/keyboard'" fragment="structures" class="doc-link">Groups, trees and RTL</a></li>
                <li><a [routerLink]="'/datagrid/keyboard'" fragment="focus" class="doc-link">Focus</a></li>
                <li><a [routerLink]="'/datagrid/selection'" fragment="accessibility" class="doc-link">Selection announcements</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgKeyboardOverviewDoc {
    readonly code1: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" tabNavigation="cell"></p-data-grid-root>` };
    readonly demo0: Code = {
        typescript: `import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridParts, type DataGridSelection, DataGridSortIconsUI, EMPTY_SELECTION } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-keyboard-demo',
    imports: [DataGridSortIconsUI, DataGridParts, DecimalPipe, ButtonDirective],
    standalone: true,
    template: \`
        <p class="hint mb-3 text-sm text-muted-color">Tab once to enter the grid, then use the keys in the table below.</p>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="100,000 products, operated with the keyboard" selectionMode="multiple" [(selection)]="selection">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="code" [width]="110">
                                <p-data-grid-sort><p-data-grid-thead-title>Code</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="140">
                                <p-data-grid-sort><p-data-grid-thead-title>Name</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="100">
                                <p-data-grid-sort><p-data-grid-thead-title>Price</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="actions" [width]="110"><p-data-grid-thead-title>Actions</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            <p-data-grid-cell field="code" />
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="price" />
                            <p-data-grid-cell field="actions">
                                <button pButton type="button" severity="secondary" [outlined]="true" size="small" tabindex="-1" (click)="last.set('Pressed the button of ' + row.code)">Press</button>
                            </p-data-grid-cell>
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-status-bar>
                <ng-template pDataGridStatusBarDef let-selected="selectedRows">
                    <p class="status mt-3">{{ selected | number }} {{ selected === 1 ? 'row' : 'rows' }} selected. Last action: {{ last() }}</p>
                </ng-template>
            </p-data-grid-status-bar>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class KeyboardDemo {
    readonly rows: Product[] = createProducts(100_000);
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly last = signal('none');
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { type DataGridActiveCell, DataGridParts } from '@openng/optimus-ui/datagrid';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-tab-navigation-demo',
    imports: [DataGridParts, FormsModule, SelectButton],
    standalone: true,
    template: \`
        <div class="flex flex-wrap items-center gap-3 mb-3">
            <span id="tab-navigation-label">Tab</span>
            <p-selectbutton [options]="modes" optionLabel="label" optionValue="value" [allowEmpty]="false" [(ngModel)]="mode" ariaLabelledBy="tab-navigation-label" />
            <span role="status">{{ active() ? 'Active: row ' + active()!.key + ', ' + active()!.field : 'Tab into the grid' }}</span>
        </div>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products, Tab through the cells" [tabNavigation]="mode()" (activeCellChange)="active.set($event)">
            <p-data-grid-table-container [style.height.px]="280">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="id" dataType="number" [width]="90">
                                <p-data-grid-thead-title>Id</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="140">
                                <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="110">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            <p-data-grid-cell field="id" />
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
export class TabNavigationDemo {
    readonly rows: Product[] = createProducts(200);
    readonly modes = [
        { label: 'Through the cells', value: 'cell' as const },
        { label: 'One tab stop', value: 'grid' as const }
    ];
    readonly mode = signal<'grid' | 'cell'>('cell');
    readonly active = signal<DataGridActiveCell | null>(null);
}`
    };
}
