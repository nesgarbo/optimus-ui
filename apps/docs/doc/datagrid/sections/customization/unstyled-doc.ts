import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesUnstyledUnstyledTagsDemo } from '../../demos/features-unstyled-unstyled-tags-demo';
import { DgFeaturesPrimitivePrimitiveUnstyledDemo } from '../../demos/features-primitive-primitive-unstyled-demo';

@Component({
    selector: 'dg-customization-unstyled-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesUnstyledUnstyledTagsDemo, DgFeaturesPrimitivePrimitiveUnstyledDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p><i>[unstyled]="true"</i> on the root leaves every class name of the grid off, for styling with a design system or utility classes such as Tailwind. The grid keeps all of its behavior.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-unstyled-tags-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="unstyled-set-unstyled-on-the-root">Set unstyled on the root</h3>
            <p>Set <i>unstyled</i> and give each part its classes through <i>classes</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="unstyled-the-classes-map">The classes map</h3>
            <p>
                <i>classes</i> gives a part a class by its name, such as <i>theadCell</i> or <i>row</i>, as in the <a [routerLink]="'/datagrid/customization'" fragment="pass-through" class="doc-link">pass-through</a> entries. While unstyled it is the
                part's only class; otherwise it goes next to the grid's own.
            </p>
            <p><i>classPrefix</i> replaces the <i>p</i> of the grid's own class names, so <i>classPrefix="acme"</i> writes <i>acme-data-grid-row</i>.</p>
            <h3 id="unstyled-style-by-state">Style by state</h3>
            <p>The parts keep their state as attributes, so state styles need no class from the grid. In Tailwind they are variants:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>State</th>
                            <th>Attribute</th>
                            <th>Tailwind variant</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>A selected row</td>
                            <td><i>aria-selected="true"</i></td>
                            <td><i>aria-selected:</i></td>
                        </tr>
                        <tr>
                            <td>A number column</td>
                            <td><i>data-align="end"</i></td>
                            <td><i>data-[align=end]:</i></td>
                        </tr>
                        <tr>
                            <td>A sorted header</td>
                            <td><i>data-sorted</i> on the sort part</td>
                            <td><i>data-sorted:</i></td>
                        </tr>
                        <tr>
                            <td>A cell or row being edited</td>
                            <td><i>data-editing</i></td>
                            <td><i>data-editing:</i></td>
                        </tr>
                        <tr>
                            <td>A group row</td>
                            <td><i>data-part="group-row"</i></td>
                            <td><i>data-[part=group-row]:</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="unstyled-structure-styles">Structure styles</h3>
            <p>Import the structure stylesheet next to the application styles:</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Without it the root is not a flex column and cells do not clip. <i>style.css</i> already includes it.</p>
            <h3 id="unstyled-on-primitive-directives">On primitive directives</h3>
            <p><i>unstyled</i> works the same on a grid written with <a [routerLink]="'/datagrid/customization'" fragment="headless" class="doc-link">headless parts</a>. Double-click a Name or Price cell to edit it.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-primitive-unstyled-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="unstyled-details">Details</h3>
            <ul>
                <li>The grid stylesheet can stay loaded: with no class on the parts its class rules do not apply, and <i>structure.css</i> still does.</li>
                <li>To restyle at run time, change CSS variables or the classes the map points to.</li>
                <li>Unstyled parts keep their roles, <i>data-part</i> and state attributes, and the inline layout the grid computes.</li>
                <li>Inline layout and a part on a <i>tr</i> or <i>td</i> are under <a [routerLink]="'/datagrid/reference'" fragment="customization" class="doc-link">Unstyled details</a>.</li>
                <li>What <i>structure.css</i> covers, and how to override it, is under <a [routerLink]="'/datagrid/reference'" fragment="theming" class="doc-link">Structure stylesheet</a>.</li>
            </ul>
            <h3 id="unstyled-api">API</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Input</th>
                            <th>Default</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>unstyled</i></td>
                            <td><i>false</i></td>
                            <td>Leaves every class name of the grid off</td>
                        </tr>
                        <tr>
                            <td><i>classes</i></td>
                            <td></td>
                            <td>A class for each part, by part name</td>
                        </tr>
                        <tr>
                            <td><i>classPrefix</i></td>
                            <td><i>p</i></td>
                            <td>Replaces the <i>p</i> of the grid's own class names</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>The root reads all three once, when it creates the grid.</p>
            <h3 id="unstyled-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/customization'" fragment="overview" class="doc-link">Customization</a></li>
                <li><a [routerLink]="'/datagrid/reference'" fragment="theming" class="doc-link">Theming</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgCustomizationUnstyledDoc {
    readonly code1: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products" [unstyled]="true" [classes]="classes"> ... </p-data-grid-root>` };
    readonly code2: Code = {
        typescript: `import { type DataGridClassMap } from '@primeui/angular-datagrid';

export class Products {
    readonly classes: DataGridClassMap = {
        root: 'rounded-xl border border-surface-200 text-sm',
        tableContainer: 'h-80',
        theadCell: 'px-4 leading-10 font-semibold data-[align=end]:text-right',
        row: 'border-t border-surface-100 hover:bg-surface-50 aria-selected:bg-primary-50',
        cell: 'px-4 leading-10 truncate data-[align=end]:text-right'
    };
}`
    };
    readonly code3: Code = { typescript: `@import '@primeui/datagrid-style/structure.css';` };
    readonly demo0: Code = {
        typescript: `import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type DataGridClassMap, DataGridParts, type DataGridSelection, EMPTY_SELECTION } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-unstyled-tags-demo',
    imports: [DataGridParts, CurrencyPipe],
    standalone: true,
    template: \`
        <p class="m-0 mb-3 text-sm text-muted-color tabular-nums" role="status">{{ count() }} of {{ rows.length }} rows selected</p>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products, unstyled with utility classes" [unstyled]="true" [classes]="classes" selectionMode="multiple" [(selection)]="selection" [rowHeight]="40">
            <p-data-grid-table-container>
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [align]="column.align" [width]="column.width">
                                    <p-data-grid-sort #sort="pDataGridSort">
                                        <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                        @if (sort.order() === 1) {
                                            <i class="pi pi-sort-up size-3" aria-hidden="true"></i>
                                        } @else if (sort.order() === -1) {
                                            <i class="pi pi-sort-down size-3" aria-hidden="true"></i>
                                        }
                                    </p-data-grid-sort>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
                            <p-data-grid-cell field="code" />
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price">{{ item.price | currency: 'USD' }}</p-data-grid-cell>
                            <p-data-grid-cell field="quantity" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class UnstyledTagsDemo {
    readonly rows: Product[] = createProducts(1000);
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly columns = [
        { field: 'code', title: 'Code', width: 120, dataType: 'string' as const, align: undefined },
        { field: 'name', title: 'Name', width: 240, dataType: 'string' as const, align: undefined },
        { field: 'category', title: 'Category', width: 160, dataType: 'string' as const, align: undefined },
        { field: 'price', title: 'Price', width: 120, dataType: 'number' as const, align: 'end' as const },
        { field: 'quantity', title: 'Quantity', width: 120, dataType: 'number' as const, align: 'end' as const }
    ];
    readonly classes: DataGridClassMap = {
        root: 'overflow-hidden rounded-xl border border-surface-200 text-sm shadow-sm dark:border-surface-700',
        tableContainer: 'h-80',
        thead: 'bg-surface-100 dark:bg-surface-800',
        theadCell: 'px-4 leading-10 font-semibold text-surface-700 dark:text-surface-200 data-[align=end]:text-right',
        sort: 'flex w-full data-[align=end]:justify-end',
        sortButton: 'inline-flex items-center gap-1.5 cursor-pointer font-semibold hover:text-primary focus-visible:outline-2 focus-visible:outline-primary',
        row: 'border-t border-surface-100 bg-surface-0 hover:bg-surface-50 aria-selected:bg-primary-50 dark:border-surface-800 dark:bg-surface-900 dark:hover:bg-surface-800 dark:aria-selected:bg-primary-950',
        cell: 'px-4 leading-10 truncate data-[align=end]:text-right tabular-nums'
    };

    count(): number {
        const { all, keys } = this.selection();

        return all ? this.rows.length - keys.size : keys.size;
    }
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { applyCellChanges, type DataGridCellEditEvent, type DataGridClassMap, DataGridPrimitive, editingPlugin, paginationPlugin } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-primitive-unstyled-demo',
    imports: [DataGridPrimitive],
    standalone: true,
    template: \`
        <div
            pDataGridRoot
            #grid="pDataGrid"
            [data]="products()"
            dataKey="id"
            [rowHeight]="36"
            [unstyled]="true"
            [classes]="classes"
            [plugins]="plugins"
            selectionMode="multiple"
            editMode="cell"
            editTrigger="dblclick"
            [paginator]="true"
            [rows]="100"
            (cellEdit)="edit($event)"
            ariaLabel="Products, styled with utility classes"
        >
            <div pDataGridFilter field="name" #filter="pDataGridFilter" class="flex items-center gap-2 px-3 py-2 border-b border-surface-200 dark:border-surface-700">
                <label for="unstyled-name-filter" class="text-sm text-muted-color">Name</label>
                <input
                    #filterInput
                    id="unstyled-name-filter"
                    type="search"
                    class="h-8 px-2 rounded-md border border-surface-300 dark:border-surface-600 bg-transparent text-sm"
                    placeholder="Contains"
                    [value]="filter.value() ?? ''"
                    (input)="filter.set(filterInput.value)"
                />
            </div>
            <div pDataGridTableContainer>
                <div pDataGridTable>
                    <div pDataGridThead>
                        <div pDataGridTheadRow>
                            @for (column of columns; track column.field) {
                                <div pDataGridTheadCell [field]="column.field" [dataType]="column.dataType" [width]="column.width" [align]="column.align" [editable]="column.editable">
                                    <button pDataGridSort #sort="pDataGridSort" type="button" class="inline-flex items-center gap-1 font-semibold cursor-pointer">
                                        <span pDataGridTheadTitle>{{ column.title }}</span>
                                        @if (sort.order() === 1) {
                                            <i class="pi pi-sort-up" aria-hidden="true"></i>
                                        } @else if (sort.order() === -1) {
                                            <i class="pi pi-sort-down" aria-hidden="true"></i>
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
                </div>
            </div>
            <div pDataGridPagination #pager="pDataGridPagination">
                <button type="button" class="px-2 py-1 rounded-md hover:bg-emphasis disabled:opacity-50" [disabled]="pager.page() === 0" (click)="pager.prev()">Previous</button>
                <span class="tabular-nums">Page {{ pager.page() + 1 }} of {{ pager.pageCount() }}</span>
                <button type="button" class="px-2 py-1 rounded-md hover:bg-emphasis disabled:opacity-50" [disabled]="pager.page() + 1 >= pager.pageCount()" (click)="pager.next()">Next</button>
            </div>
        </div>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PrimitiveUnstyledDemo {
    readonly products = signal<Product[]>(createProducts(10_000));
    readonly classes: DataGridClassMap = {
        root: 'rounded-lg border border-surface-200 dark:border-surface-700 overflow-hidden text-sm',
        tableContainer: 'h-80',
        thead: 'bg-surface-50 dark:bg-surface-800',
        theadCell: 'px-3 leading-9 border-b border-surface-200 dark:border-surface-700',
        row: 'bg-surface-0 dark:bg-surface-900 hover:bg-surface-50 dark:hover:bg-surface-800 aria-selected:bg-highlight',
        cell: 'px-3 leading-9 text-ellipsis border-b border-surface-200 dark:border-surface-700 data-[align=end]:text-right tabular-nums',
        pagination: 'flex items-center justify-end gap-3 px-3 py-2 border-t border-surface-200 dark:border-surface-700'
    };
    readonly plugins = [editingPlugin(), paginationPlugin()];
    readonly columns = [
        { field: 'code', title: 'Code', width: 120, dataType: 'string' as const, align: undefined, editable: false },
        { field: 'name', title: 'Name', width: 220, dataType: 'string' as const, align: undefined, editable: true },
        { field: 'category', title: 'Category', width: 160, dataType: 'string' as const, align: undefined, editable: false },
        { field: 'price', title: 'Price', width: 120, dataType: 'number' as const, align: 'end' as const, editable: true },
        { field: 'quantity', title: 'Quantity', width: 120, dataType: 'number' as const, align: 'end' as const, editable: false }
    ];

    edit(event: DataGridCellEditEvent): void {
        this.products.update((rows) => applyCellChanges(rows, event.changes, 'id'));
    }
}`
    };
}
