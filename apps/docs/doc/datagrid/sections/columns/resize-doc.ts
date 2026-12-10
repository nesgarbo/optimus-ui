import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesColumnsResizeDemo } from '../../demos/features-columns-resize-demo';
import { DgFeaturesColumnsAutosizeColumnsDemo } from '../../demos/features-columns-autosize-columns-demo';

@Component({
    selector: 'dg-columns-resize-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesColumnsResizeDemo, DgFeaturesColumnsAutosizeColumnsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="resize-usage">Usage</h3>
            <p>
                Put a <i>p-data-grid-column-resizer</i> inside a header cell, add <i>columnResizePlugin()</i> to the root's <i>plugins</i> and set <i>resizableColumns</i> on the root. A header cell's <i>resizable</i> input overrides the root for its
                column: <i>true</i> turns it on whatever the root says, and <i>false</i> turns it off.
            </p>
            <p>Drag a handle in the demo, or press F2 on a header cell and use the arrow keys. A double click on a handle fits the column to its content.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-resize-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>columnResizeMode</i> on the root chooses what the rest of the table does:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Mode</th>
                            <th>Behavior</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>fit</i></td>
                            <td>The next column of the same frozen group gives or takes the difference. The last column grows the table. This is the default.</td>
                        </tr>
                        <tr>
                            <td><i>expand</i></td>
                            <td>Only the column changes, and the table gets wider or narrower.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                <i>(columnResizeEnd)</i> fires when a resize ends, from a drag, the keyboard, a double click or the column menu, with <i>&#123; originalEvent, columnIndex, delta &#125;</i> and <i>field</i>, <i>width</i>, <i>previousWidth</i> and
                <i>neighbor</i> beside them.
            </p>
            <h3 id="resize-keyboard">Keyboard</h3>
            <p>Focus a header cell and press F2 to move to its resizer. Escape returns to the cell.</p>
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
                            <td>Left, Right</td>
                            <td>Narrower or wider by 8 px</td>
                        </tr>
                        <tr>
                            <td>Shift with an arrow</td>
                            <td>32 px</td>
                        </tr>
                        <tr>
                            <td>Home, End</td>
                            <td>The minimum or the maximum width</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>The <a [routerLink]="'/datagrid/toolbar'" fragment="column-menu" class="doc-link">column menu</a> has "Wider" and "Narrower" commands for people who do not drag.</p>
            <h3 id="resize-fit-to-content">Fit to content</h3>
            <p>
                A double click on the resizer fits the column to its header and its cells. <i>autosizeColumns(fields?)</i> on the root does the same from code: every visible column when <i>fields</i> is left out, or only the ones named, such as
                <i>autosizeColumns(['name'])</i>.
            </p>
            <p><i>autosizeOnData</i> on the root fits every column once, when the first rows appear. Resizes the user makes afterwards stay.</p>
            <p>Every column in the demo starts at 90 px.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-autosize-columns-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="resize-a-guide-line-while-resizing">A guide line while resizing</h3>
            <p>
                A resize drag draws a line at the edge the dragged column will end at. Style it with <i>--p-data-grid-resize-indicator-width</i> and <i>--p-data-grid-resize-indicator-color</i>. For a custom line, place
                <i>p-data-grid-column-resize-indicator</i> in the table container, and the grid draws no line of its own.
            </p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="resize-details">Details</h3>
            <ul>
                <li>Without the plugin, <i>resizableColumns</i> reports the missing plugin once.</li>
                <li>Escape during a drag puts the widths back.</li>
                <li>In a right to left grid the arrows follow the screen: Left makes the column wider.</li>
                <li>Fit to content sizes a column by its formatted value, so a template that shows an icon button is sized by the value.</li>
                <li>The rest is in <a [routerLink]="'/datagrid/reference'" fragment="columns" class="doc-link">Resize details</a>.</li>
            </ul>
            <h3 id="resize-api">API</h3>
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
                            <td><i>resizableColumns</i></td>
                            <td>Root input</td>
                            <td>Turns the resizers on; needs <i>columnResizePlugin()</i></td>
                        </tr>
                        <tr>
                            <td><i>resizable</i></td>
                            <td>Header cell</td>
                            <td>Overrides the root for its column</td>
                        </tr>
                        <tr>
                            <td><i>minWidth</i></td>
                            <td>Header cell</td>
                            <td>The narrowest a resize can make the column; <i>40</i> by default</td>
                        </tr>
                        <tr>
                            <td><i>maxWidth</i></td>
                            <td>Header cell</td>
                            <td>The widest a resize can make the column</td>
                        </tr>
                        <tr>
                            <td><i>showWidth</i></td>
                            <td><i>p-data-grid-column-resizer</i></td>
                            <td><i>true</i> by default; <i>false</i> hides the width shown beside the handle while it is dragged</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="resize-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/toolbar'" fragment="column-menu" class="doc-link">Column Menu</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="group-move" class="doc-link">Move and Resize Groups</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="sizing" class="doc-link">Sizing</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgColumnsResizeDoc {
    readonly code1: Code = {
        html: `<p-data-grid-thead-cell field="price" dataType="number" [width]="120" [minWidth]="80" [maxWidth]="300">
    <p-data-grid-thead-title>Price</p-data-grid-thead-title>
    <p-data-grid-column-resizer />
</p-data-grid-thead-cell>`
    };
    readonly code2: Code = {
        html: `<button type="button" (click)="grid.autosizeColumns()">Fit all columns</button>
<button type="button" (click)="grid.autosizeColumns(['name', 'city'])">Fit name and city</button>

<p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" ariaLabel="People" autosizeOnData> </p-data-grid-root>`
    };
    readonly code3: Code = {
        html: `<p-data-grid-table-container>
    <p-data-grid-column-resize-indicator />
    <p-data-grid-table>...</p-data-grid-table>
</p-data-grid-table-container>`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { columnResizePlugin, type DataGridColumnResizeEndEvent, DataGridParts } from '@openng/optimus-ui/datagrid';
import { Select } from '@openng/optimus-ui/select';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-resize-demo',
    imports: [DataGridParts, Select, FormsModule],
    standalone: true,
    template: \`
        <div class="flex flex-wrap items-center gap-3 mb-3">
            <span id="resize-mode">Resize mode</span>
            <p-select class="max-w-full" [options]="modes" optionLabel="label" optionValue="value" [ngModel]="mode()" (ngModelChange)="mode.set($event)" ariaLabelledBy="resize-mode" />
        </div>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products with resizable columns" [plugins]="plugins" [resizableColumns]="true" [columnResizeMode]="mode()" (columnResizeEnd)="resized($event)">
            <p-data-grid-table-container [fillWidth]="false" [style.height.px]="340">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [width]="column.width" [minWidth]="column.minWidth" [maxWidth]="column.maxWidth" [resizable]="column.resizable">
                                    <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                    <p-data-grid-column-resizer [showWidth]="true" />
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            @for (column of columns; track column.field) {
                                <p-data-grid-cell [field]="column.field" />
                            }
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
        <p role="status" class="mt-3 text-sm">{{ note() }}</p>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ResizeDemo {
    readonly plugins = [columnResizePlugin()];
    readonly rows: Product[] = createProducts(10_000);
    readonly mode = signal<'fit' | 'expand'>('fit');
    readonly note = signal('');
    readonly modes: { label: string; value: 'fit' | 'expand' }[] = [
        { label: 'fit: the next column gives or takes the difference', value: 'fit' },
        { label: 'expand: the table grows', value: 'expand' }
    ];
    readonly columns = [
        { field: 'code', title: 'Code', width: 120, minWidth: 80, maxWidth: undefined, resizable: undefined, dataType: undefined },
        { field: 'name', title: 'Name', width: 170, minWidth: undefined, maxWidth: undefined, resizable: undefined, dataType: undefined },
        { field: 'category', title: 'Category (80 to 240)', width: 190, minWidth: 80, maxWidth: 240, resizable: undefined, dataType: undefined },
        { field: 'price', title: 'Price', width: 110, minWidth: undefined, maxWidth: undefined, resizable: undefined, dataType: 'number' as const },
        { field: 'quantity', title: 'Quantity (fixed)', width: 150, minWidth: undefined, maxWidth: undefined, resizable: false, dataType: 'number' as const },
        { field: 'status', title: 'Status', width: 120, minWidth: undefined, maxWidth: undefined, resizable: undefined, dataType: undefined }
    ];

    resized(event: DataGridColumnResizeEndEvent): void {
        this.note.set(\`\${event.field} is \${Math.round(event.width)} px wide.\`);
    }
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { DataGridParts, DataGridRoot } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';

const FIELDS = ['name', 'city', 'note'];

@Component({
    selector: 'data-grid-autosize-columns-demo',
    imports: [DataGridParts, ButtonDirective],
    standalone: true,
    template: \`
        <div class="flex items-center gap-3 mb-3">
            <button pButton type="button" severity="contrast" (click)="grid().autosizeColumns()">Fit all columns</button>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="grid().autosizeColumns(['name', 'city'])">Fit name and city</button>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="reset()">Reset widths</button>
        </div>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Customers with narrow columns" columnResizeMode="expand" autosizeOnData>
            <p-data-grid-table-container [style.height.px]="260">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (field of fields; track field) {
                                <p-data-grid-thead-cell [field]="field" [width]="90">
                                    <p-data-grid-thead-title>{{ title(field) }}</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            @for (field of fields; track field) {
                                <p-data-grid-cell [field]="field" />
                            }
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class AutosizeColumnsDemo {
    readonly fields = FIELDS;
    readonly rows = [
        { id: 1, name: 'Harbor Trading Company', city: 'Rotterdam', note: 'Pays on delivery' },
        { id: 2, name: 'Maple Retail', city: 'Saint-Étienne-du-Rouvray', note: 'Asks for an itemised invoice every month' },
        { id: 3, name: 'Larch Foods', city: 'Oslo', note: 'Cold chain' },
        { id: 4, name: 'Cedar Toys International', city: 'Lima', note: 'Seasonal' }
    ];
    readonly grid = viewChild.required(DataGridRoot);

    title(field: string): string {
        return field[0].toUpperCase() + field.slice(1);
    }

    reset(): void {
        for (const field of FIELDS) this.grid().setColumnWidth(field, 90);
    }
}`
    };
}
