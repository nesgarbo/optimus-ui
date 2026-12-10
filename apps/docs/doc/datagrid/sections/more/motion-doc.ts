import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesMotionMotionDemo } from '../../demos/features-motion-motion-demo';

@Component({
    selector: 'dg-more-motion-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesMotionMotionDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>When a sort changes, rows that jump are hard to follow. Motion slides each row from its old place to its new one. It is on by default and turns itself off for users who ask for reduced motion.</p>
            <h3 id="motion-usage">Usage</h3>
            <p>Click Price, then Name, and watch the rows travel. Clear Animate sorting and the rows jump. Switch Row heights to see the slides work when rows differ in height.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-motion-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="motion-what-animates">What animates</h3>
            <p>Only <i>transform</i> and <i>opacity</i> are animated. Rows of <a [routerLink]="'/datagrid/virtualization'" fragment="variable-height" class="doc-link">their own heights</a> slide too.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Change</th>
                            <th>What changes on screen</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Sort</td>
                            <td>rows slide to their new place, and rows that come into view fade in</td>
                        </tr>
                        <tr>
                            <td>Filter</td>
                            <td>rows that now show something else fade in; typing in a search box does not animate each keystroke</td>
                        </tr>
                        <tr>
                            <td>Expand or collapse a group</td>
                            <td>the new rows unfold with a short fade</td>
                        </tr>
                        <tr>
                            <td>Move a column</td>
                            <td>its header and cells slide</td>
                        </tr>
                        <tr>
                            <td>Move a row (reorder)</td>
                            <td>the rows that changed place slide</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>Every change in this table obeys <i>motion="off"</i> and the other conditions under When it is off.</p>
            <h3 id="motion-interruptions">Interruptions</h3>
            <p>A change that arrives while rows are moving starts from where they are, so a second click on a header does not snap anything back. Scrolling finishes running animations at once.</p>
            <h3 id="motion-when-it-is-off">When it is off</h3>
            <p>Motion does not run when:</p>
            <ul>
                <li>the user asks for reduced motion (<i>prefers-reduced-motion: reduce</i>)</li>
                <li>the root has <i>motion="off"</i></li>
                <li>more than 60 rows would animate</li>
                <li>the browser has no Web Animations</li>
                <li>the data changed or the window moved</li>
            </ul>
            <p>When 17 to 60 rows would slide, the body fades in as one piece. <i>motion</i> is <i>auto</i> by default; set <i>motion="off"</i> to turn it off for one grid:</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>A change of the data, such as a refresh from the server, does not animate, so live grids do not slide on every tick. To highlight updated cells instead, see Live data.</p>
            <h3 id="motion-timing">Timing</h3>
            <p>The slide uses a spring where the browser supports it. Two theme tokens set the durations:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Token</th>
                            <th>Default</th>
                            <th>Used for</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>--p-data-grid-motion-duration</i></td>
                            <td><i>350ms</i></td>
                            <td>slides</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-motion-fade-duration</i></td>
                            <td><i>200ms</i></td>
                            <td>rows that fade or unfold into view</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>Override them on the grid or on a wrapper (<a [routerLink]="'/datagrid/reference'" fragment="theming" class="doc-link">Theming</a>):</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The tokens are read once, at the first sort or filter change, so set them before that.</p>
            <h3 id="motion-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/virtualization'" fragment="variable-height" class="doc-link">Rows of their own heights</a></li>
                <li>Live data</li>
                <li><a [routerLink]="'/datagrid/reference'" fragment="theming" class="doc-link">Theming</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgMoreMotionDoc {
    readonly code1: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products" motion="off"> </p-data-grid-root>` };
    readonly code2: Code = {
        scss: `.ledger {
    --p-data-grid-motion-duration: 250ms;
}`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts, type DataGridRowHeight, DataGridSortIconsUI } from '@openng/optimus-ui/datagrid';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Select } from '@openng/optimus-ui/select';
import { createProducts, type Product } from '../data/products';

type Noted = Product & { notes: string };

@Component({
    selector: 'data-grid-motion-demo',
    imports: [DataGridParts, FormsModule, Checkbox, Select, DataGridSortIconsUI],
    standalone: true,
    template: \`
        <div class="flex flex-wrap items-center gap-4 mb-3">
            <label class="flex items-center gap-2">
                <p-checkbox [binary]="true" [ngModel]="motion() === 'auto'" (ngModelChange)="motion.set($event ? 'auto' : 'off')" />
                Animate sorting
            </label>
            <label class="flex items-center gap-2">
                Row heights
                <p-select ariaLabel="Row heights" [options]="heightOptions" optionLabel="label" optionValue="value" [ngModel]="heights()" (ngModelChange)="heights.set($event)" />
            </label>
        </div>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products whose rows move when sorted" [motion]="motion()" [rowHeight]="rowHeight()">
            <p-data-grid-table-container [style.height.px]="440">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [flex]="1" [minWidth]="120">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                    </p-data-grid-sort>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price" />
                            <p-data-grid-cell field="quantity" />
                            <p-data-grid-cell field="notes"
                                ><span class="whitespace-pre-line leading-5">{{ row.notes }}</span></p-data-grid-cell
                            >
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class MotionDemo {
    readonly rows: Noted[] = createProducts(12).map((product) => ({ ...product, notes: notesOf(product) }));
    readonly motion = signal<'auto' | 'off'>('auto');
    readonly heights = signal<'one' | 'function' | 'auto'>('one');
    readonly heightOptions: { label: string; value: 'one' | 'function' | 'auto' }[] = [
        { label: 'One height', value: 'one' },
        { label: 'Known, from the notes', value: 'function' },
        { label: 'Measured', value: 'auto' }
    ];
    readonly columns = [
        { field: 'name', title: 'Name', dataType: undefined },
        { field: 'category', title: 'Category', dataType: undefined },
        { field: 'price', title: 'Price', dataType: 'number' as const },
        { field: 'quantity', title: 'Quantity', dataType: 'number' as const },
        { field: 'notes', title: 'Notes', dataType: undefined }
    ];

    private readonly heightOf = (item: Noted) => 20 + 20 * item.notes.split('\\n').length;

    readonly rowHeight = computed<DataGridRowHeight<Noted>>(() => (this.heights() === 'function' ? this.heightOf : this.heights() === 'auto' ? 'auto' : 40));
}

function notesOf(product: Product): string {
    const lines = [\`Stocked in \${product.warehouse}.\`, \`Supplied by \${product.supplier}.\`, \`Reorder below \${10 + (product.quantity % 40)} units.\`];

    return lines.slice(0, 1 + (product.id % 3)).join('\\n');
}`
    };
}
