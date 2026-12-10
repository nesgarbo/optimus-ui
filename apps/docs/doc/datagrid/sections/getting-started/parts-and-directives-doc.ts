import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgGettingStartedDirectivesDirectivesDemo } from '../../demos/getting-started-directives-directives-demo';

@Component({
    selector: 'dg-getting-started-parts-and-directives-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgGettingStartedDirectivesDirectivesDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Every part of the grid comes in two forms. The tag, such as <i>p-data-grid-row</i>, is a component that draws its own element. The directive, <i>pDataGridRow</i>, is the same part as an attribute on a custom element. Both run the same
                code, so everything in this documentation works in either form.
            </p>
            <p><i>DataGridUI</i> is the quickest start: one tag gives a working grid. The parts give full control over every element, and moving from <i>DataGridUI</i> to the parts is possible when more is needed.</p>
            <h3 id="parts-and-directives-tags">Tags</h3>
            <p>Import <i>DataGridParts</i> and nest the tags. This is the form the other pages use.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><a [routerLink]="'/datagrid'" fragment="first-grid" class="doc-link">Quick Start</a> explains each part.</p>
            <h3 id="parts-and-directives-directives">Directives</h3>
            <p>
                Every tag is also an attribute directive named in camel case: <i>p-data-grid-root</i> is <i>pDataGridRoot</i>. Inputs, outputs and template references are the same. <i>DataGridPrimitive</i>, from its own entry point, holds all of
                them:
            </p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The same grid on <i>div</i> and <i>span</i> elements:</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <div class="card">
            <data-grid-directives-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                A part draws nothing inside itself, so with the directive the spacer and the render zone that the body tag writes are added by hand: <i>pDataGridSpacer</i>, and <i>pDataGridRenderZone</i> holding a <i>pDataGridRowOutlet</i>. Put
                <i>pDataGridSort</i> on any <i>button</i>. A cell without content is written with its closing tag, <i>&lt;div pDataGridCell field="code"&gt;&lt;/div&gt;</i>.
            </p>
            <p>
                The structural directives are the same in both forms: <i>*pDataGridRowDef</i>, <i>pDataGridEmptyDef</i>, <i>pDataGridGroupRowDef</i>. Use the directives when a design system brings its own elements or a part must be an element that
                already exists. See <a [routerLink]="'/datagrid/customization'" fragment="headless" class="doc-link">Headless parts</a>.
            </p>
            <h3 id="parts-and-directives-ui-parts">UI parts</h3>
            <p>
                Neither form draws controls: no sort icon, paginator buttons or filter input. The UI parts, such as <i>p-data-grid-paginator-ui</i> and <i>p-data-grid-sort-icons-ui</i>, are those controls written once for PrimeOne and for Tailwind.
                The PrimeUI CLI copies them into the project, where they can be edited; see <a [routerLink]="'/datagrid'" fragment="data-grid-ui" class="doc-link">Ready-made Grid</a> and
                <a [routerLink]="'/datagrid/customization'" fragment="ui-parts" class="doc-link">UI Parts</a>.
            </p>
            <p><i>p-data-grid-ui</i> writes a whole grid from a <i>columns</i> array and is the next page.</p>
            <h3 id="parts-and-directives-choosing-a-form">Choosing a form</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Need</th>
                            <th>Use</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>A grid with custom cells, headers and layout</td>
                            <td>The tags, from <i>&#64;primeui/angular-datagrid</i></td>
                        </tr>
                        <tr>
                            <td>The same grid on custom markup and classes</td>
                            <td>The directives, from <i>&#64;primeui/angular-datagrid/primitive</i></td>
                        </tr>
                        <tr>
                            <td>Ready controls: paginator, menus, filter inputs, toolbar</td>
                            <td>The UI parts, next to the tags</td>
                        </tr>
                        <tr>
                            <td>A plain table that sorts, filters, edits and pages in one line</td>
                            <td>
                                <a [routerLink]="'/datagrid'" fragment="data-grid-ui" class="doc-link"><i>p-data-grid-ui</i></a>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="parts-and-directives-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/customization'" fragment="overview" class="doc-link">Customization</a></li>
                <li><a [routerLink]="'/datagrid/customization'" fragment="headless" class="doc-link">Headless parts</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgGettingStartedPartsAndDirectivesDoc {
    readonly code1: Code = {
        html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products">
    <p-data-grid-table-container [style.height.px]="420">
        <p-data-grid-table>
            <p-data-grid-thead>
                <p-data-grid-thead-row>
                    <p-data-grid-thead-cell field="code" [width]="140"><p-data-grid-thead-title>Code</p-data-grid-thead-title></p-data-grid-thead-cell>
                    <p-data-grid-thead-cell field="price" dataType="number" [width]="120"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                </p-data-grid-thead-row>
            </p-data-grid-thead>
            <p-data-grid-tbody>
                <p-data-grid-row *pDataGridRowDef="let item of rows">
                    <p-data-grid-cell field="code" />
                    <p-data-grid-cell field="price" />
                </p-data-grid-row>
            </p-data-grid-tbody>
        </p-data-grid-table>
    </p-data-grid-table-container>
</p-data-grid-root>`
    };
    readonly code2: Code = {
        typescript: `import { Component } from '@angular/core';
import { DataGridPrimitive } from '@primeui/angular-datagrid/primitive';

@Component({
    selector: 'app-products',
    imports: [DataGridPrimitive],
    template: \`...\`
})
export class Products {}`
    };
    readonly code3: Code = {
        html: `<div pDataGridRoot [data]="rows" dataKey="id" ariaLabel="Products">
    <div pDataGridTableContainer [style.height.px]="420">
        <div pDataGridTable>
            <div pDataGridThead>
                <div pDataGridTheadRow>
                    <div pDataGridTheadCell field="code" [width]="140"><span pDataGridTheadTitle>Code</span></div>
                    <div pDataGridTheadCell field="price" dataType="number" [width]="120"><span pDataGridTheadTitle>Price</span></div>
                </div>
            </div>
            <div pDataGridTbody>
                <div pDataGridSpacer></div>
                <div pDataGridRenderZone><ng-container pDataGridRowOutlet /></div>
                <div pDataGridRow *pDataGridRowDef="let item of rows">
                    <div pDataGridCell field="code"></div>
                    <div pDataGridCell field="price"></div>
                </div>
            </div>
        </div>
    </div>
</div>`
    };
    readonly demo0: Code = {
        typescript: `import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridPrimitive } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-directives-demo',
    imports: [DataGridPrimitive, CurrencyPipe],
    standalone: true,
    template: \`
        <div pDataGridRoot [data]="rows" dataKey="id" ariaLabel="Products, written with directives" [rowHover]="true">
            <div pDataGridTableContainer [style.height.px]="420">
                <div pDataGridTable>
                    <div pDataGridThead>
                        <div pDataGridTheadRow>
                            <div pDataGridTheadCell field="code" [width]="110"><span pDataGridTheadTitle>Code</span></div>
                            <div pDataGridTheadCell field="name" [flex]="2" [minWidth]="150"><span pDataGridTheadTitle>Name</span></div>
                            <div pDataGridTheadCell field="category" [width]="130"><span pDataGridTheadTitle>Category</span></div>
                            <div pDataGridTheadCell field="price" dataType="number" [flex]="1" [minWidth]="100"><span pDataGridTheadTitle>Price</span></div>
                        </div>
                    </div>
                    <div pDataGridTbody>
                        <div pDataGridSpacer></div>
                        <div pDataGridRenderZone><ng-container pDataGridRowOutlet /></div>
                        <div pDataGridRow *pDataGridRowDef="let item of rows">
                            <div pDataGridCell field="code"></div>
                            <div pDataGridCell field="name">
                                <strong>{{ item.name }}</strong>
                            </div>
                            <div pDataGridCell field="category"></div>
                            <div pDataGridCell field="price">{{ item.price | currency: 'USD' }}</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DirectivesDemo {
    readonly rows: Product[] = createProducts(20);
}`
    };
}
