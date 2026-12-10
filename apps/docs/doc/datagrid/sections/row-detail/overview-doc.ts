import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesRowDetailRowDetailDemo } from '../../demos/features-row-detail-row-detail-demo';
import { DgFeaturesRowDetailExpandedRowsDemo } from '../../demos/features-row-detail-expanded-rows-demo';

@Component({
    selector: 'dg-row-detail-overview-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesRowDetailRowDetailDemo, DgFeaturesRowDetailExpandedRowsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="overview-usage">Usage</h3>
            <p>Open a product with the toggle in the Name column. The Close button inside the panel closes it.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-row-detail-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="overview-set-it-up">Set it up</h3>
            <p>Give <i>detailPlugin()</i> to the root, put a <i>p-data-grid-row-toggle</i> in a cell, and declare the panel with <i>pDataGridDetailRowDef</i> in the body.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The template receives <i>item</i> (also <i>$implicit</i>), the row above the panel, and <i>panel</i> with <i>index</i>, <i>key</i> and <i>collapse()</i>.</p>
            <h3 id="overview-which-panels-are-open">Which panels are open</h3>
            <p>Bind <i>[(expandedRows)]</i> to open panels from code and to know which are open. <i>defaultExpandedRows</i> sets the panels that start open.</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The demo binds <i>expandedRows</i> and shows the keys. <i>expandedKeys</i> opens <a [routerLink]="'/datagrid/tree'" fragment="overview" class="doc-link">tree</a> nodes only, never detail panels.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-expanded-rows-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="overview-the-toggle-and-its-target">The toggle and its target</h3>
            <p>
                <i>target="detail"</i> makes the toggle open the panel only. <i>target="node"</i> makes it open the group or tree node, for a row that has both. <i>pDataGridRowToggleDef</i> replaces the button; see
                <a [routerLink]="'/datagrid/row-detail'" fragment="height-keys" class="doc-link">Height and keys</a>.
            </p>
            <h3 id="overview-detail-group-or-tree">Detail, group or tree</h3>
            <p>
                Rows in a <a [routerLink]="'/datagrid/grouping'" fragment="overview" class="doc-link">group</a> or a <a [routerLink]="'/datagrid/tree'" fragment="overview" class="doc-link">tree</a> share the grid's columns. A detail panel has a
                layout of its own, so use it for content that differs from the row.
            </p>
            <h3 id="overview-keyboard-and-screen-readers">Keyboard and screen readers</h3>
            <p>Alt with Right opens the panel of the focused row and Alt with Left closes it. See <a [routerLink]="'/datagrid/row-detail'" fragment="height-keys" class="doc-link">Height and keys</a>.</p>
            <h3 id="overview-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/row-detail'" fragment="master-detail" class="doc-link">Master and detail</a></li>
                <li><a [routerLink]="'/datagrid/row-detail'" fragment="height-keys" class="doc-link">Height and keys</a></li>
                <li>Limits of server side</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgRowDetailOverviewDoc {
    readonly code1: Code = { typescript: `readonly plugins = [detailPlugin()];` };
    readonly code2: Code = {
        html: `<p-data-grid-tbody>
    <p-data-grid-row *pDataGridRowDef="let item of rows">
        <p-data-grid-cell field="name"><p-data-grid-row-toggle />{{ item.name }}</p-data-grid-cell>
    </p-data-grid-row>
    <ng-template pDataGridDetailRowDef let-item let-panel="panel">
        <p>{{ item.description }}</p>
        <button type="button" tabindex="-1" (click)="panel.collapse()">Close</button>
    </ng-template>
</p-data-grid-tbody>`
    };
    readonly code3: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" [(expandedRows)]="open">...</p-data-grid-root>` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type DataGridKey, DataGridParts, DataGridRowToggleIconsUI, detailPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts, describeProduct, type Product } from '../data/products';

@Component({
    selector: 'data-grid-row-detail-demo',
    imports: [DataGridRowToggleIconsUI, DataGridParts, ButtonDirective],
    standalone: true,
    template: \`
        <div class="flex items-center gap-3 mb-3">
            <p class="flex-1 m-0" role="status">{{ open().length }} {{ open().length === 1 ? 'panel' : 'panels' }} open.</p>
            <button pButton type="button" severity="secondary" [text]="true" [disabled]="!open().length" (click)="open.set([])">Close all</button>
        </div>
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Products with details" [detailHeight]="96" [(expandedRows)]="open">
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="260"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [width]="140"><p-data-grid-thead-title>Category</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="120" [valueFormatter]="money"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
                            <p-data-grid-cell field="name">
                                <div class="flex items-center gap-2">
                                    <p-data-grid-row-toggle target="detail"><p-data-grid-row-toggle-icons-ui /></p-data-grid-row-toggle>
                                    {{ item.name }}
                                </div>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                        <ng-template pDataGridDetailRowDef let-item let-panel="panel">
                            <div class="flex items-start gap-4 p-3 max-w-3xl">
                                <p class="flex-1 m-0">{{ describe(item) }}</p>
                                <button pButton type="button" severity="secondary" [outlined]="true" size="small" tabindex="-1" (click)="panel.collapse()">Close</button>
                            </div>
                        </ng-template>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class RowDetailDemo {
    readonly plugins = [detailPlugin()];
    readonly rows: Product[] = createProducts(2_000);
    readonly open = signal<readonly DataGridKey[]>([]);
    readonly describe = describeProduct;
    readonly money = (value: unknown) => Number(value).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type DataGridKey, DataGridParts, type DataGridRowToggleEvent, detailPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts, describeProduct, type Product } from '../data/products';

@Component({
    selector: 'data-grid-expanded-rows-demo',
    imports: [DataGridParts, ButtonDirective],
    standalone: true,
    template: \`
        <div class="flex items-center gap-3 mb-3">
            <p class="flex-1 m-0" role="status">{{ expandedRows().length === 0 ? 'No row is expanded.' : 'Expanded rows: ' + expandedRows().join(', ') }}</p>
            <p class="last m-0">{{ last() }}</p>
        </div>
        <p-data-grid-root
            [data]="rows"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="Products with a detail panel"
            [(expandedRows)]="expandedRows"
            (rowExpand)="last.set(nameOf($event) + ' opened.')"
            (rowCollapse)="last.set(nameOf($event) + ' closed.')"
            [detailHeight]="88"
            [rowHover]="true"
        >
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="toggle" [width]="56">
                                <p-data-grid-thead-title><span class="sr-only">Details</span></p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="1" [minWidth]="140">
                                <p-data-grid-thead-title>Product</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [width]="120">
                                <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [width]="90">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
                            <p-data-grid-cell field="toggle">
                                <p-data-grid-row-toggle>
                                    <ng-template pDataGridRowToggleDef let-expanded="expanded" let-toggle="toggle">
                                        <button
                                            pButton
                                            type="button"
                                            severity="secondary"
                                            [text]="true"
                                            [rounded]="true"
                                            size="small"
                                            [iconOnly]="true"
                                            tabindex="-1"
                                            class="chevron"
                                            [attr.aria-expanded]="expanded"
                                            [attr.aria-label]="expanded ? 'Collapse ' + item.name : 'Expand ' + item.name"
                                            (click)="toggle()"
                                        >
                                            <p-data-grid-row-toggle-indicator match="expanded">
                                                <i class="pi pi-chevron-down" aria-hidden="true"></i>
                                            </p-data-grid-row-toggle-indicator>
                                            <p-data-grid-row-toggle-indicator match="collapsed">
                                                <i class="pi pi-chevron-right" aria-hidden="true"></i>
                                            </p-data-grid-row-toggle-indicator>
                                        </button>
                                    </ng-template>
                                </p-data-grid-row-toggle>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                        <ng-template pDataGridDetailRowDef let-item>
                            <p class="m-0 p-3">{{ describe(item) }}</p>
                        </ng-template>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ExpandedRowsDemo {
    readonly plugins = [detailPlugin()];
    readonly rows = createProducts(6);
    readonly describe = describeProduct;
    readonly expandedRows = signal<readonly DataGridKey[]>([]);
    readonly last = signal('');
    readonly nameOf = (event: DataGridRowToggleEvent) => (event.data as Product).name;
}`
    };
}
