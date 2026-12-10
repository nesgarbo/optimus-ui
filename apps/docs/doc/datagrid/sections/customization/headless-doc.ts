import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesPrimitivePrimitiveDemo } from '../../demos/features-primitive-primitive-demo';

@Component({
    selector: 'dg-customization-headless-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesPrimitivePrimitiveDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The tags of the grid, such as <i>p-data-grid-row</i>, hold the state, the roles, the attributes and the keyboard handling. They draw no icon, checkbox or button face. Where the tag's own element is the wrong one, every tag is also an
                attribute directive: put it on a <i>div</i> or an existing <i>button</i>, and that element becomes the part.
            </p>
            <p>
                To keep the tags and only drop the grid's look, <a [routerLink]="'/datagrid/customization'" fragment="unstyled" class="doc-link">Unstyled</a> is less work. To read a part's state inside a component, see
                <a [routerLink]="'/datagrid/customization'" fragment="custom-parts" class="doc-link">Custom parts</a>.
            </p>
            <h3 id="headless-primitive-directives">Primitive directives</h3>
            <p>
                Every grid tag is an attribute directive of the same name, exported from <i>&#64;primeui/angular-datagrid/primitive</i>: <i>p-data-grid-row</i> is <i>pDataGridRow</i>, <i>p-data-grid-sort</i> is <i>pDataGridSort</i>.
                <i>DataGridPrimitive</i> holds every directive, so one entry in <i>imports</i> is enough.
            </p>
            <p>The sort control in the demo is the template's own <i>button</i>. Click a header to sort.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-primitive-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="headless-markup-a-tag-would-draw">Markup a tag would draw</h3>
            <p>Some tags write elements inside themselves, which a headless grid writes in the template:</p>
            <ul>
                <li>
                    <strong>A body</strong> is <i>pDataGridTbody</i> with a <i>pDataGridSpacer</i> and a <i>pDataGridRenderZone</i> holding a <i>pDataGridRowOutlet</i>, where the rows go. Add a <i>pDataGridStickyGroups</i> with an outlet of its own
                    for <i>stickyGroupRows</i>.
                </li>
                <li><strong>A sort</strong> is the element that carries <i>pDataGridSort</i>. Its <i>order()</i>, <i>priority()</i> and <i>toggle()</i> are on the directive (<i>#sort="pDataGridSort"</i>), so the template draws the icons.</li>
                <li><strong>An empty state</strong> is <i>pDataGridEmptyTbody</i> with a <i>pDataGridEmptyCell</i>, placed after the body and shown while its <i>shown()</i> is true.</li>
                <li><strong>The row template</strong> is <i>*pDataGridRowDef</i>, on the element that is the row.</li>
            </ul>
            <h3 id="headless-styled-or-unstyled">Styled or unstyled</h3>
            <p>
                The directives add the grid's class names. With <i>[unstyled]="true"</i> on the root the class names are left off, and a <i>classes</i> map gives each part utility classes instead; see
                <a [routerLink]="'/datagrid/customization'" fragment="unstyled" class="doc-link">Unstyled</a>.
            </p>
            <h3 id="headless-details">Details</h3>
            <ul>
                <li>A part on a primitive directive needs any structure the grid adds to its tag, such as another outlet in the body; see <a [routerLink]="'/datagrid'" fragment="architecture" class="doc-link">Architecture</a>.</li>
                <li>For different controls inside a toolbar or a menu, <a [routerLink]="'/datagrid/customization'" fragment="ui-parts" class="doc-link">UI parts</a> is less work.</li>
                <li>More on the body, the sort and the empty state is under <a [routerLink]="'/datagrid/reference'" fragment="customization" class="doc-link">Headless details</a>.</li>
            </ul>
            <h3 id="headless-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/customization'" fragment="overview" class="doc-link">Customization</a></li>
                <li><a [routerLink]="'/datagrid/customization'" fragment="custom-parts" class="doc-link">Custom parts</a></li>
                <li><a [routerLink]="'/datagrid/customization'" fragment="pass-through" class="doc-link">Pass through</a></li>
                <li><a [routerLink]="'/datagrid/reference'" fragment="theming" class="doc-link">Theming</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgCustomizationHeadlessDoc {
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridPrimitive } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-primitive-demo',
    imports: [DataGridPrimitive],
    standalone: true,
    template: \`
        <div pDataGridRoot #grid="pDataGrid" [data]="products" dataKey="id" ariaLabel="Products, written with directives">
            <div pDataGridTableContainer [style.height.px]="360">
                <div pDataGridTable>
                    <div pDataGridThead>
                        <div pDataGridTheadRow>
                            @for (column of columns; track column.field) {
                                <div pDataGridTheadCell [field]="column.field" [dataType]="column.dataType" [width]="column.width" [align]="column.align">
                                    <button pDataGridSort #sort="pDataGridSort" type="button" class="inline-flex items-center gap-2 p-0 border-0 bg-transparent cursor-pointer">
                                        <span pDataGridTheadTitle>{{ column.title }}</span>
                                        @switch (sort.order()) {
                                            @case (1) {
                                                <i class="pi pi-sort-amount-up-alt" aria-hidden="true"></i>
                                            }
                                            @case (-1) {
                                                <i class="pi pi-sort-amount-down" aria-hidden="true"></i>
                                            }
                                            @default {
                                                <i class="pi pi-sort-alt" aria-hidden="true"></i>
                                            }
                                        }
                                    </button>
                                </div>
                            }
                        </div>
                    </div>
                    <div pDataGridTbody>
                        <div pDataGridSpacer></div>
                        <div pDataGridRenderZone><ng-container pDataGridRowOutlet /></div>
                        <div pDataGridRow *pDataGridRowDef>
                            @for (field of grid.renderedColumns(); track $index) {
                                <div pDataGridCell [field]="field"></div>
                            }
                        </div>
                    </div>
                    <div pDataGridEmptyTbody>
                        <div pDataGridEmptyCell>No products</div>
                    </div>
                </div>
            </div>
        </div>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PrimitiveDemo {
    readonly products: Product[] = createProducts(10_000);
    readonly columns = [
        { field: 'code', title: 'Code', width: 120, dataType: 'string' as const, align: undefined },
        { field: 'name', title: 'Name', width: 220, dataType: 'string' as const, align: undefined },
        { field: 'category', title: 'Category', width: 160, dataType: 'string' as const, align: undefined },
        { field: 'price', title: 'Price', width: 120, dataType: 'number' as const, align: 'end' as const },
        { field: 'quantity', title: 'Quantity', width: 120, dataType: 'number' as const, align: 'end' as const }
    ];
}`
    };
}
