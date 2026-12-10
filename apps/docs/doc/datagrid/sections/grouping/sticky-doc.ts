import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesGroupingStickyGroupRowsDemo } from '../../demos/features-grouping-sticky-group-rows-demo';

@Component({
    selector: 'dg-grouping-sticky-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesGroupingStickyGroupRowsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-sticky-group-rows-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="sticky-usage">Usage</h3>
            <p>Set <i>[stickyGroupRows]="true"</i> on the root and give the rows a fixed height.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>With several levels the held rows stack, outermost on top, and the next group pushes them out. They use the same template and toggle as the real rows.</p>
            <h3 id="sticky-details">Details</h3>
            <ul>
                <li>For a body built from custom elements, add a <i>pDataGridStickyGroups</i> element with a row outlet inside it; see <a [routerLink]="'/datagrid/customization'" fragment="headless" class="doc-link">Headless Parts</a>.</li>
                <li>Sticky group rows do not work while <a [routerLink]="'/datagrid/frozen-rows'" fragment="overview" class="doc-link">rows are frozen at the top</a>.</li>
            </ul>
            <h3 id="sticky-related-docs">Related Docs</h3>
            <ul>
                <li>Sales pipeline example</li>
                <li><a [routerLink]="'/datagrid/grouping'" fragment="nested" class="doc-link">Nested groups</a></li>
                <li><a [routerLink]="'/datagrid/grouping'" fragment="custom-rows" class="doc-link">Custom group rows</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgGroupingStickyDoc {
    readonly code1: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Products" [groupRowsBy]="['category', 'brand']" [stickyGroupRows]="true" [rowHeight]="44">...</p-data-grid-root>` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridGroupLabelUI, DataGridParts, groupPlugin } from '@openng/optimus-ui/datagrid';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-sticky-group-rows-demo',
    imports: [DataGridGroupLabelUI, DataGridParts],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Products with group rows that stay on screen" [groupRowsBy]="['category', 'brand']" [stickyGroupRows]="true" [rowHeight]="44">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="160">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [width]="120">
                                <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="brand" [width]="120">
                                <p-data-grid-thead-title>Brand</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="110">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="brand" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                        <ng-template pDataGridGroupRowDef>
                            <p-data-grid-group-row>
                                <p-data-grid-group-label-ui />
                            </p-data-grid-group-row>
                        </ng-template>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class StickyGroupRowsDemo {
    readonly plugins = [groupPlugin({ defaultExpandedDepth: -1 })];
    readonly rows = createProducts(400);
}`
    };
}
