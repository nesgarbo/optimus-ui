import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesRowDetailRowDetailDemo } from '../../demos/features-row-detail-row-detail-demo';

@Component({
    selector: 'dg-row-detail-height-keys-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesRowDetailRowDetailDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Focus a row, press Alt with Right to open its panel, Down arrow to move onto it and Left arrow to come back.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-row-detail-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="height-keys-height">Height</h3>
            <p>Rows keep their height and a panel takes the height of its content. <i>detailHeight</i> (160 px by default) is only the first guess; the demo sets <i>[detailHeight]="96"</i>.</p>
            <h3 id="height-keys-keys">Keys</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Key</th>
                            <th>Effect</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Alt with Right</td>
                            <td>Open the panel of the row</td>
                        </tr>
                        <tr>
                            <td>Alt with Left</td>
                            <td>Close it</td>
                        </tr>
                        <tr>
                            <td>Down arrow</td>
                            <td>From the row, onto the panel</td>
                        </tr>
                        <tr>
                            <td>Left arrow</td>
                            <td>From the panel, back to its row</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>The panel is one cell wide, so every column position lands on it. Controls in it are reached with Enter and take <i>tabindex="-1"</i>, as elsewhere in the grid.</p>
            <p>With grouping or a tree, closing the group or node hides its panels and opening it brings them back.</p>
            <h3 id="height-keys-the-toggle-template">The toggle template</h3>
            <p>
                The <i>pDataGridRowToggleDef</i> template replaces the button and receives <i>expanded</i> and <i>toggle</i>. <i>p-data-grid-row-toggle-indicator</i> shows its content while <i>match</i> is <i>expanded</i>, <i>collapsed</i> or
                <i>always</i>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="height-keys-details">Details</h3>
            <ul>
                <li>Motion is off while a panel is open.</li>
            </ul>
            <h3 id="height-keys-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/row-detail'" fragment="overview" class="doc-link">Row expansion</a></li>
                <li><a [routerLink]="'/datagrid/row-detail'" fragment="master-detail" class="doc-link">Master and detail</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgRowDetailHeightKeysDoc {
    readonly code1: Code = {
        html: `<p-data-grid-row-toggle>
    <ng-template pDataGridRowToggleDef let-expanded="expanded" let-toggle="toggle">
        <button type="button" tabindex="-1" [attr.aria-expanded]="expanded" (click)="toggle()">
            <p-data-grid-row-toggle-indicator match="expanded">Hide</p-data-grid-row-toggle-indicator>
            <p-data-grid-row-toggle-indicator match="collapsed">Show</p-data-grid-row-toggle-indicator>
        </button>
    </ng-template>
</p-data-grid-row-toggle>`
    };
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
}
