import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesRowsRowsDemo } from '../../demos/features-rows-rows-demo';

@Component({
    selector: 'dg-rows-overview-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesRowsRowsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="overview-a-row-is-a-template">A row is a template</h3>
            <p>
                Write one row and the grid draws it for every row of data. The <i>*pDataGridRowDef</i> directive on a <i>p-data-grid-row</i> is that row, and its context holds <i>item</i>, <i>index</i>, <i>key</i> and <i>loading</i> for a row that
                has not arrived yet.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="overview-typing-the-row">Typing the row</h3>
            <p><i>of</i> only types the row for strict templates; the root's <i>data</i> or <i>dataSource</i> feeds the grid. Pass it the same value, or the nodes to <i>tree</i> in <i>treeMode</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                A <a [routerLink]="'/datagrid/data-binding'" fragment="columnar-sources" class="doc-link">columnar source</a> has no row objects, so its row has no static type. The context menu template takes <i>[pDataGridContextMenuDefOf]</i> the
                same way.
            </p>
            <h3 id="overview-try-the-row-settings">Try the row settings</h3>
            <p>Click, double click or right click a row: the line under the grid says which. The checkboxes switch the hover and selected highlights, the select changes the row height, and rows with low stock get a class.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-rows-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="overview-keyboard-and-screen-readers">Keyboard and screen readers</h3>
            <p>
                The arrow keys, Home, End, Page Up and Page Down move between cells. Every row tells a screen reader its position and whether it is selected. See
                <a [routerLink]="'/datagrid/keyboard'" fragment="overview" class="doc-link">Keyboard</a> and <a [routerLink]="'/datagrid/rows'" fragment="names" class="doc-link">Accessible names</a>.
            </p>
            <h3 id="overview-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/rows'" fragment="events" class="doc-link">Row events</a></li>
                <li><a [routerLink]="'/datagrid/rows'" fragment="styling" class="doc-link">Gridlines, stripes and row classes</a></li>
                <li><a [routerLink]="'/datagrid/rows'" fragment="row-numbers" class="doc-link">Row numbers</a></li>
                <li><a [routerLink]="'/datagrid/rows'" fragment="context-menu" class="doc-link">Context menu</a></li>
                <li><a [routerLink]="'/datagrid/rows'" fragment="notes" class="doc-link">Cell notes</a></li>
                <li><a [routerLink]="'/datagrid/rows'" fragment="names" class="doc-link">Accessible names</a></li>
                <li><a [routerLink]="'/datagrid/frozen-rows'" fragment="overview" class="doc-link">Frozen rows</a></li>
                <li><a [routerLink]="'/datagrid/row-detail'" fragment="overview" class="doc-link">Row detail</a></li>
                <li><a [routerLink]="'/datagrid/row-reorder'" fragment="overview" class="doc-link">Row reorder</a></li>
                <li><a [routerLink]="'/datagrid/virtualization'" fragment="variable-height" class="doc-link">Rows of their own heights</a></li>
                <li><a [routerLink]="'/datagrid/virtualization'" fragment="overview" class="doc-link">Virtualization</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgRowsOverviewDoc {
    readonly code1: Code = {
        html: `<p-data-grid-tbody>
    <p-data-grid-row *pDataGridRowDef="let row of rows; let index = index">
        <p-data-grid-cell field="name" />
        <p-data-grid-cell field="category" />
        <p-data-grid-cell field="quantity" />
    </p-data-grid-row>
</p-data-grid-tbody>`
    };
    readonly code2: Code = {
        html: `<p-data-grid-row *pDataGridRowDef="let row of rows">...</p-data-grid-row>
<p-data-grid-row *pDataGridRowDef="let item of source; let row = row">...</p-data-grid-row>
<p-data-grid-row *pDataGridRowDef="let item; tree: nodes">...</p-data-grid-row>`
    };
    readonly code3: Code = {
        html: `<p-data-grid-root
    [data]="rows"
    dataKey="id"
    ariaLabel="Products"
    selectionMode="single"
    [rowHeight]="rowHeight()"
    [rowHover]="true"
    [highlightOnSelect]="true"
    [rowClassName]="rowClass"
    (rowClick)="onClick($event)"
    (rowDoubleClick)="onDoubleClick($event)"
    (rowContextMenu)="onMenu($event)"
>
    ...
</p-data-grid-root>`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts, type DataGridRowEvent } from '@openng/optimus-ui/datagrid';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Select } from '@openng/optimus-ui/select';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-rows-demo',
    imports: [DataGridParts, FormsModule, Checkbox, Select],
    standalone: true,
    template: \`
        <h3 id="rows-title" class="mb-2 text-lg font-semibold">Products</h3>
        <p-data-grid-root
            [data]="rows"
            dataKey="id"
            ariaLabelledby="rows-title"
            selectionMode="single"
            [rowHeight]="rowHeight()"
            [rowHover]="hover()"
            [highlightOnSelect]="highlight()"
            [rowClassName]="rowClass"
            (rowClick)="log('click', $event)"
            (rowDoubleClick)="log('double click', $event)"
            (rowContextMenu)="menu($event)"
        >
            <p-data-grid-toolbar ariaLabelledby="rows-title" class="flex flex-wrap items-center gap-4">
                <label class="flex items-center gap-2"><p-checkbox [binary]="true" [ngModel]="hover()" (ngModelChange)="hover.set($event)" /> Highlight the row under the pointer</label>
                <label class="flex items-center gap-2"><p-checkbox [binary]="true" [ngModel]="highlight()" (ngModelChange)="highlight.set($event)" /> Highlight the selected row</label>
                <label class="flex items-center gap-2">
                    Row height
                    <p-select appendTo="body" ariaLabel="Row height" [options]="rowHeightOptions" optionLabel="label" optionValue="value" [ngModel]="rowHeight()" (ngModelChange)="rowHeight.set($event)" />
                </label>
            </p-data-grid-toolbar>
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="220"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="150"><p-data-grid-thead-title>Category</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="quantity" dataType="number" [flex]="1" [minWidth]="120"><p-data-grid-thead-title>Quantity</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
        <p class="status mt-3 text-sm text-muted-color" role="status">{{ last() }}</p>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class RowsDemo {
    readonly rows: Product[] = createProducts(2000);
    readonly hover = signal(true);
    readonly highlight = signal(true);
    readonly rowHeight = signal(40);
    readonly rowHeightOptions = [32, 40, 56].map((value) => ({ label: \`\${value} px\`, value }));
    readonly last = signal('Click, double click or right click a row.');
    readonly rowClass = (data: unknown) => ((data as Product).quantity < 25 ? 'font-semibold' : undefined);

    log(kind: string, event: DataGridRowEvent): void {
        this.last.set(\`\${kind} on \${(event.data as Product).name}, row \${event.index + 1}\`);
    }

    menu(event: DataGridRowEvent): void {
        event.originalEvent.preventDefault();
        this.log('context menu', event);
    }
}`
    };
}
