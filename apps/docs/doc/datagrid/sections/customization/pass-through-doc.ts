import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesPassThroughPassThroughDemo } from '../../demos/features-pass-through-pass-through-demo';
import { DgFeaturesPassThroughPassThroughTestIdsDemo } from '../../demos/features-pass-through-pass-through-test-ids-demo';

@Component({
    selector: 'dg-customization-pass-through-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesPassThroughPassThroughDemo, DgFeaturesPassThroughPassThroughTestIdsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Pass-through (<i>pt</i>) puts an attribute, a class or a style on an element the grid draws, such as a <i>data-testid</i> or a utility class. If a CSS rule would do, prefer a stylesheet.</p>
            <p>Turn the checkbox on and look at the attributes in the developer tools.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-pass-through-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="pass-through-the-pt-input-of-a-part">The pt input of a part</h3>
            <p>
                Every part takes <i>pt</i>. Its <i>root</i> entry is the host element of the part. The value is an object of attributes, a string of classes, or a function that receives <i>&#123; instance &#125;</i>, the part, and returns either. A
                function is called when the part is created and again when <i>pt</i> changes; scrolling does not call it.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>How the keys of an object are read:</p>
            <ul>
                <li><i>class</i> and <i>className</i> add classes.</li>
                <li><i>style</i> is an object (<i>&#123; letterSpacing: '0.01em' &#125;</i>) or CSS text.</li>
                <li>A key that starts with <i>on</i> and holds a function, such as <i>onClick</i>, is a listener, taken off again when the entry changes or the part is destroyed. A key that starts with <i>on</i> and holds text is dropped.</li>
                <li>Any other key is an attribute.</li>
                <li>Setting a key to <i>null</i>, <i>undefined</i> or <i>false</i>, or leaving it out of a later value, takes away what the pass-through wrote before.</li>
            </ul>
            <p><i>p-data-grid-sort</i> has a button inside it, and its <i>pt</i> has a <i>button</i> entry for it. The root's entry for that button is <i>sortButton</i>.</p>
            <h3 id="pass-through-test-ids">Test ids</h3>
            <p>Press the button to read the test ids from the page.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-pass-through-test-ids-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Body rows and cells are reused for other rows while scrolling, so a value that depends on the row's data does not belong in <i>pt</i>. Use a binding in the row template, such as <i>[class.overdue]="item.due &lt; today"</i>.</p>
            <h3 id="pass-through-the-pt-of-the-root">The pt of the root</h3>
            <p><i>pt</i> on <i>p-data-grid-root</i> applies to every part of a kind, under the part's name. Use it to put a class on all rows or all cells at once.</p>
        </app-docsectiontext>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code5" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The entries are listed under API.</p>
            <h4>Which one wins</h4>
            <p>When the root's entry and a part's own <i>pt</i> both apply, the part's own value wins and classes are added together. <i>ptOptions</i> on the root changes that:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Option</th>
                            <th>Default</th>
                            <th>When false</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>mergeSections</i></td>
                            <td><i>true</i></td>
                            <td>A part that has its own <i>pt</i> takes no attributes from the root's entry.</td>
                        </tr>
                        <tr>
                            <td><i>mergeProps</i></td>
                            <td><i>true</i></td>
                            <td>The part's own <i>class</i> and <i>style</i> replace the root's instead of adding to them; other attributes still merge.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-code [code]="code6" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>mergeProps</i> can also be a function that decides the merge itself:</p>
        </app-docsectiontext>
        <app-code [code]="code7" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code8" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="pass-through-what-it-does-not-change">What it does not change</h3>
            <p>A pass-through cannot set <i>role</i>, <i>tabindex</i>, <i>data-part</i> or <i>data-scope</i>, which the keyboard, styles and screen readers rely on. These values are dropped for safety:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Dropped</th>
                            <th>Examples</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Names that are not valid attribute names</td>
                            <td><i>on click</i></td>
                        </tr>
                        <tr>
                            <td>Event handlers given as text</td>
                            <td><i>onclick="..."</i></td>
                        </tr>
                        <tr>
                            <td>Frames and unsafe URLs</td>
                            <td><i>srcdoc</i>, a <i>javascript:</i> URL, also inside <i>srcset</i> and <i>background</i></td>
                        </tr>
                        <tr>
                            <td>Attributes that send a click to a form or a command</td>
                            <td><i>form</i>, <i>formaction</i>, <i>formmethod</i>, <i>formenctype</i>, <i>formtarget</i>, <i>formnovalidate</i>, <i>popovertarget</i>, <i>popovertargetaction</i>, <i>command</i>, <i>commandfor</i></td>
                        </tr>
                        <tr>
                            <td>Content setters</td>
                            <td><i>innerHTML</i>, <i>outerHTML</i>, <i>textContent</i>, <i>innerText</i>, <i>outerText</i>, <i>dangerouslySetInnerHTML</i>, <i>children</i></td>
                        </tr>
                        <tr>
                            <td>Style values that can load something</td>
                            <td>
                                <i>&#64;import</i>; <i>url(</i>, <i>src(</i>, <i>image(</i>, <i>image-set(</i> or <i>cross-fade(</i> with an absolute URL; the same functions fed through <i>var(</i>, <i>attr(</i>, <i>env(</i> or <i>inherit(</i>; a
                                quoted absolute URL anywhere, custom properties included
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>An absolute URL has a scheme, such as <i>https:</i>, or starts with <i>//</i>; relative and <i>data:</i> URLs stay. These checks are not a sanitizer, so do not build <i>pt</i> from untrusted data.</p>
            <h3 id="pass-through-details">Details</h3>
            <ul>
                <li>Rows and cells are reused while scrolling, so a value from row data goes in a binding in the row template, not in <i>pt</i>.</li>
                <li>A <i>pt</i> listener runs before the grid's own, so <i>event.preventDefault()</i> in it stops the grid's action.</li>
                <li>If the grid and a pass-through write the same attribute or style property, the pass-through wins, so leave properties such as a width to the grid. A class the part already has stays when the pass-through changes.</li>
                <li>Put an image from another origin in a class instead of a style.</li>
                <li>Merge rules, function entries and the attributes left alone are under <a [routerLink]="'/datagrid/reference'" fragment="security" class="doc-link">Pass-through details</a>.</li>
            </ul>
            <h3 id="pass-through-api">API</h3>
            <p>
                An entry lands on the element whose <i>data-part</i> has the same name. <i>sort</i> goes on the part and <i>sortButton</i> on the button inside it; <i>rowToggle</i> and <i>export</i> work the same way. The row editor entries
                <i>rowEditorInit</i>, <i>rowEditorSave</i> and <i>rowEditorCancel</i> go on the buttons, which carry <i>data-part="row-editor-button"</i> and <i>data-action</i>.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Area</th>
                            <th>Entries</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Frame</td>
                            <td><i>root</i>, <i>header</i>, <i>footer</i>, <i>tableContainer</i>, <i>table</i></td>
                        </tr>
                        <tr>
                            <td>Header</td>
                            <td><i>thead</i>, <i>theadRow</i>, <i>theadCell</i>, <i>theadTitle</i>, <i>columnGroupCell</i>, <i>columnGroupLabel</i>, <i>columnGroupToggle</i>, <i>pivotHeader</i></td>
                        </tr>
                        <tr>
                            <td>Body</td>
                            <td><i>tbody</i>, <i>frozenTbody</i>, <i>frozenBottomTbody</i>, <i>row</i>, <i>cell</i>, <i>emptyTbody</i>, <i>emptyCell</i>, <i>newRows</i>, <i>newRowsButton</i>, <i>loading</i>, <i>error</i>, <i>errorRetry</i></td>
                        </tr>
                        <tr>
                            <td>Footer</td>
                            <td><i>tfoot</i>, <i>tfootRow</i>, <i>tfootCell</i>, <i>footerRow</i>, <i>footerCell</i></td>
                        </tr>
                        <tr>
                            <td>Sorting and filtering</td>
                            <td><i>sort</i>, <i>sortButton</i>, <i>sortIndicator</i>, <i>sortPriority</i>, <i>filter</i>, <i>filterBuilder</i>, <i>setFilter</i></td>
                        </tr>
                        <tr>
                            <td>Rows</td>
                            <td><i>selection</i>, <i>rowNumber</i>, <i>rowToggle</i>, <i>rowToggleButton</i>, <i>rowToggleIndicator</i>, <i>detailRow</i>, <i>detailCell</i>, <i>rowReorder</i>, <i>rowDragSource</i></td>
                        </tr>
                        <tr>
                            <td>Groups</td>
                            <td><i>groupRow</i>, <i>groupCell</i>, <i>groupFooter</i>, <i>groupLabel</i>, <i>groupValue</i>, <i>groupCount</i>, <i>groupPanel</i></td>
                        </tr>
                        <tr>
                            <td>Editing</td>
                            <td><i>cellEditor</i>, <i>cellEditorDisplay</i>, <i>cellEditorContent</i>, <i>cellEditorError</i>, <i>rowEditor</i>, <i>rowEditorInit</i>, <i>rowEditorSave</i>, <i>rowEditorCancel</i>, <i>rowEditorButton</i></td>
                        </tr>
                        <tr>
                            <td>Columns</td>
                            <td><i>columnResizer</i>, <i>columnResizeIndicator</i>, <i>columnReorder</i>, <i>columnReorderTarget</i>, <i>columnReorderIndicatorUp</i>, <i>columnReorderIndicatorDown</i></td>
                        </tr>
                        <tr>
                            <td>Panels and menus</td>
                            <td><i>pagination</i>, <i>statusBar</i>, <i>columnMenu</i>, <i>contextMenu</i>, <i>columnToggle</i>, <i>toolbar</i>, <i>export</i>, <i>exportButton</i>, <i>pivotPanel</i>, <i>toolPanel</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>Inside a part, the part's own <i>pt</i> has entries for these elements:</p>
            <ul>
                <li>the <i>init</i>, <i>save</i> and <i>cancel</i> buttons of <i>p-data-grid-row-editor</i></li>
                <li>the <i>retry</i> button of <i>p-data-grid-error</i></li>
                <li>the <i>cell</i> of <i>p-data-grid-detail-row</i>, which takes the root's <i>detailCell</i> as well</li>
                <li>the <i>label</i>, <i>value</i> and <i>count</i> of <i>p-data-grid-group-row</i></li>
                <li>the <i>input</i> and <i>error</i> of <i>p-data-grid-cell-editor</i></li>
            </ul>
            <h3 id="pass-through-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/customization'" fragment="styles" class="doc-link">Custom styles</a></li>
                <li><a [routerLink]="'/datagrid/customization'" fragment="unstyled" class="doc-link">Unstyled</a></li>
                <li><a [routerLink]="'/datagrid/customization'" fragment="custom-parts" class="doc-link">Custom parts</a></li>
                <li><a [routerLink]="'/datagrid/reference'" fragment="data-attributes" class="doc-link">Data attributes</a></li>
                <li><a [routerLink]="'/datagrid/reference'" fragment="security" class="doc-link">Security</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgCustomizationPassThroughDoc {
    readonly code1: Code = {
        html: `<p-data-grid-thead-cell field="name" [pt]="{ root: { 'data-own': 'name-header', class: 'highlight' } }">
    <p-data-grid-thead-title>Name</p-data-grid-thead-title>
</p-data-grid-thead-cell>`
    };
    readonly code2: Code = {
        typescript: `readonly pt: DataGridRootPassThrough = {
    root: { 'data-testid': 'orders-grid' },
    tableContainer: { 'data-testid': 'orders-scroller' },
    theadCell: ({ instance }) => ({ 'data-testid': \`header-\${(instance as { field(): string }).field()}\` })
};`
    };
    readonly code3: Code = { html: `<p-data-grid-sort [pt]="{ button: { 'data-testid': 'sort-' + column.field } }">...</p-data-grid-sort>` };
    readonly code4: Code = {
        typescript: `const pt: DataGridRootPassThrough = {
    root: { 'data-theme': 'compact' },
    theadCell: { class: 'header-cell' },
    row: ({ instance }) => ({ class: 'row', 'data-part-name': instance ? 'row' : 'none' }),
    cell: { style: { letterSpacing: '0.01em' } }
};`
    };
    readonly code5: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products" [pt]="pt"> ... </p-data-grid-root>` };
    readonly code6: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products" [pt]="pt" [ptOptions]="{ mergeProps: false }"> ... </p-data-grid-root>` };
    readonly code7: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products" [pt]="pt" [ptOptions]="options"> ... </p-data-grid-root>` };
    readonly code8: Code = { typescript: `readonly options: DataGridPassThroughMergeOptions = { mergeProps: (inherited, own) => ({ ...inherited, ...own, className: own.className ?? inherited.className }) };` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts, type DataGridRootPassThrough } from '@openng/optimus-ui/datagrid';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-pass-through-demo',
    imports: [DataGridParts, FormsModule, Checkbox],
    standalone: true,
    template: \`
        <div class="mb-3">
            <label class="flex items-center gap-2"><p-checkbox [binary]="true" [ngModel]="styled()" (ngModelChange)="styled.set($event)" /> Pass attributes, classes and styles to the parts</label>
        </div>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products with pass through" [pt]="styled() ? pt : undefined" [ptOptions]="ptOptions">
            <p-data-grid-table-container [style.height.px]="300">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="code" [width]="150"><p-data-grid-thead-title>Code</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="220" [pt]="{ root: { 'data-own': 'name-header' } }"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="status" [flex]="1" [minWidth]="140"><p-data-grid-thead-title>Status</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="120"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="code" />
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="status" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    styles: \`
        :host ::ng-deep .pt-header-cell {
            color: light-dark(var(--p-blue-700), var(--p-blue-300));
        }

        :host ::ng-deep .pt-row[data-index] {
            font-style: italic;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PassThroughDemo {
    readonly rows: Product[] = createProducts(200);
    readonly styled = signal(true);
    readonly ptOptions = { mergeProps: false };
    readonly pt: DataGridRootPassThrough = {
        root: { 'data-theme': 'compact' },
        theadCell: { class: 'pt-header-cell', 'data-pt': 'theadCell' },
        row: ({ instance }) => ({ class: 'pt-row', 'data-pt-part': instance ? 'row' : 'none' }),
        cell: { style: { letterSpacing: '0.01em' } },
        table: { 'data-pt-demo': 'table' }
    };
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { DataGridParts, type DataGridRootPassThrough, DataGridSortIconsUI } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-pass-through-test-ids-demo',
    imports: [DataGridParts, DataGridSortIconsUI, ButtonDirective],
    standalone: true,
    template: \`
        <div class="mb-3">
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="read()">List the test ids</button>
        </div>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Orders with test ids" [pt]="pt">
            <p-data-grid-table-container [style.height.px]="260">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [width]="column.width">
                                    <p-data-grid-sort [pt]="{ button: { 'data-testid': 'sort-' + column.field } }">
                                        <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                    </p-data-grid-sort>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="code" />
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
        <p class="mt-3 font-mono text-sm text-muted-color break-all" role="status">{{ found().length ? found().join(', ') : 'Press the button to read the test ids from the page.' }}</p>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PassThroughTestIdsDemo {
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
    readonly rows: Product[] = createProducts(500);
    readonly found = signal<string[]>([]);
    readonly columns = [
        { field: 'code', title: 'Code', width: 140, dataType: 'string' as const },
        { field: 'name', title: 'Name', width: 260, dataType: 'string' as const },
        { field: 'price', title: 'Price', width: 140, dataType: 'number' as const }
    ];
    readonly pt: DataGridRootPassThrough = {
        root: { 'data-testid': 'orders-grid' },
        tableContainer: { 'data-testid': 'orders-scroller' },
        theadCell: ({ instance }) => ({ 'data-testid': \`header-\${(instance as { field(): string }).field()}\` })
    };

    read(): void {
        const ids = [...this.host.nativeElement.querySelectorAll('[data-testid]')].map((element) => element.getAttribute('data-testid')!);

        this.found.set(ids);
    }
}`
    };
}
