import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesFooterGroupFooterDemo } from '../../demos/features-footer-group-footer-demo';

@Component({
    selector: 'dg-footer-group-footer-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesFooterGroupFooterDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="group-footer-usage">Usage</h3>
            <p>A group footer is a row that closes each open group and holds that group's aggregates, one under each aggregated column. Three things make it:</p>
            <ol>
                <li><i>groupPlugin()</i> in the root's <i>plugins</i>, and the field to group by in the root's <i>groupRowsBy</i>.</li>
                <li><i>aggregate</i> on the header cells that should be summed or averaged.</li>
                <li>A <i>pDataGridGroupFooterDef</i> template in the body. Declaring it turns the footers on.</li>
            </ol>
            <p>The demo is grouped by category with every group open. Quantity is the sum for the group and Price is the average.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-group-footer-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="group-footer-what-the-template-gets">What the template gets</h3>
            <p>
                The template receives <i>group</i>, <i>depth</i>, <i>count</i>, <i>aggregates</i>, <i>index</i> and <i>key</i>. What the <i>p-data-grid-group-footer</i> holds replaces the label in the first cell, as the demo does with "Total of
                Accessories" and its number of products, with an icon.
            </p>
            <p>Without a template, the group plugin's <i>footers</i> option gives the default rows:</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="group-footer-details">Details</h3>
            <ul>
                <li>A collapsed group has no footer.</li>
                <li>It is not data: it cannot be selected or edited.</li>
                <li>Export writes it as a subtotal row; see <a [routerLink]="'/datagrid/export'" fragment="overview" class="doc-link">Export</a>.</li>
                <li>The rest is in <a [routerLink]="'/datagrid/reference'" fragment="rows" class="doc-link">Group footer details</a>.</li>
            </ul>
            <h3 id="group-footer-api">API</h3>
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
                            <td><i>groupRowsBy</i></td>
                            <td>Root input</td>
                            <td>The field to group by; needs <i>groupPlugin()</i></td>
                        </tr>
                        <tr>
                            <td><i>aggregate</i></td>
                            <td>Header cell</td>
                            <td>What the footer shows in the column</td>
                        </tr>
                        <tr>
                            <td><i>pDataGridGroupFooterDef</i></td>
                            <td>Body</td>
                            <td>Declaring it turns the footers on; the template gets <i>&#123; group, depth, count, aggregates, index, key &#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>footers</i></td>
                            <td>Group plugin</td>
                            <td>Turns the footers on without a template</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="group-footer-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/footer'" fragment="footer-rows" class="doc-link">Footer Rows</a></li>
                <li><a [routerLink]="'/datagrid/grouping'" fragment="aggregates" class="doc-link">Aggregates</a></li>
                <li><a [routerLink]="'/datagrid/export'" fragment="overview" class="doc-link">Export</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgFooterGroupFooterDoc {
    readonly code1: Code = { typescript: `readonly plugins = [groupPlugin({ defaultExpandedDepth: -1 })];` };
    readonly code2: Code = {
        html: `<p-data-grid-thead-cell field="quantity" dataType="number" aggregate="sum" />
<p-data-grid-thead-cell field="price" dataType="number" aggregate="avg" />
...
<p-data-grid-tbody>
    <p-data-grid-row *pDataGridRowDef="let row of rows">@for (field of grid.renderedColumns(); track $index) { <p-data-grid-cell [field]="field" /> }</p-data-grid-row>
    <ng-template pDataGridGroupFooterDef let-group="group" let-count="count">
        <p-data-grid-group-footer>Total of {{ group.value }}, {{ count }} products</p-data-grid-group-footer>
    </ng-template>
</p-data-grid-tbody>`
    };
    readonly code3: Code = { typescript: `readonly plugins = [groupPlugin({ footers: true })];` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridGroupLabelUI, DataGridParts, groupPlugin } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-group-footer-demo',
    imports: [DataGridGroupLabelUI, DataGridParts],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Products grouped by category with a footer per group" [groupRowsBy]="['category']">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="115">
                                <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="150">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="quantity" dataType="number" [flex]="1" [minWidth]="100" aggregate="sum">
                                <p-data-grid-thead-title>Quantity</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="100" aggregate="avg" [format]="money">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="quantity" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                        <ng-template pDataGridGroupFooterDef let-group="group" let-count="count">
                            <p-data-grid-group-footer>Total of {{ group.value }}, {{ count }} products</p-data-grid-group-footer>
                        </ng-template>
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
export class GroupFooterDemo {
    readonly plugins = [groupPlugin({ defaultExpandedDepth: -1 })];
    readonly rows: Product[] = createProducts(40);
    readonly money = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } as const;
}`
    };
}
