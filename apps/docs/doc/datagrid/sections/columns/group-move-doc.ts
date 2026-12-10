import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesColumnsColumnGroupMoveDemo } from '../../demos/features-columns-column-group-move-demo';

@Component({
    selector: 'dg-columns-group-move-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesColumnsColumnGroupMoveDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="group-move-moving-a-group">Moving a group</h3>
            <p>
                With <i>reorderableColumns</i> on, a group header drags like a column header and carries every column under it. With a group header focused, Ctrl or Cmd with Shift and an arrow moves it to the next place it can take. The setup is the
                one of <a [routerLink]="'/datagrid/columns'" fragment="reorder" class="doc-link">Reorder</a>: <i>columnReorderPlugin()</i> in <i>plugins</i> and <i>[reorderableColumns]="true"</i>.
            </p>
            <p>A move emits <i>columnReorder</i> once with the columns in <i>fields</i>. <i>moveColumns(fields, toIndex)</i> on the root does the same from code.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="group-move-resizing-a-group">Resizing a group</h3>
            <p>
                A <i>p-data-grid-column-resizer</i> written in a group cell resizes the columns under it together. A double click fits every column of the group to its content, and <i>resizeColumnGroup(fields, width)</i> on the root does it from
                code. The setup is the one of <a [routerLink]="'/datagrid/columns'" fragment="resize" class="doc-link">Resize</a>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The grid in the demo is wider than the page. Scroll right to Inventory, drag Pricing to its end, then drag the line at the end of Inventory.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-column-group-move-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="group-move-details">Details</h3>
            <ul>
                <li>A group lands only between the groups beside it, never inside another group.</li>
                <li>The move is announced with the group name, for example "Pricing moved to position 7".</li>
                <li>A group cut in pieces by a frozen boundary or a column moved out of it neither drags nor resizes; see <a [routerLink]="'/datagrid/columns'" fragment="frozen" class="doc-link">Frozen Columns</a>.</li>
                <li>The rest is in <a [routerLink]="'/datagrid/reference'" fragment="columns" class="doc-link">Group details</a>.</li>
            </ul>
            <h3 id="group-move-api">API</h3>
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
                            <td><i>moveColumns(fields, toIndex)</i></td>
                            <td>Root</td>
                            <td>Moves the columns as one block</td>
                        </tr>
                        <tr>
                            <td><i>resizeColumnGroup(fields, width)</i></td>
                            <td>Root</td>
                            <td>Resizes the columns together</td>
                        </tr>
                        <tr>
                            <td><i>columnReorder</i></td>
                            <td>Root output</td>
                            <td>Emitted once per move, with the columns in <i>fields</i></td>
                        </tr>
                        <tr>
                            <td><i>DATA_GRID_COLUMN_GROUP_CELL_CONTEXT</i></td>
                            <td>Injection token</td>
                            <td>A group cell provides it to the parts inside it; its <i>fields</i> is the columns the group spans</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="group-move-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/columns'" fragment="groups" class="doc-link">Column Groups</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="tree" class="doc-link">Column Tree</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="reorder" class="doc-link">Reorder</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="resize" class="doc-link">Resize</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgColumnsGroupMoveDoc {
    readonly code1: Code = { typescript: `grid.moveColumns(['price', 'cost', 'quantity'], 0);` };
    readonly code2: Code = { html: `<p-data-grid-column-group-cell [colSpan]="2">Pricing<p-data-grid-column-resizer /></p-data-grid-column-group-cell>` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { columnReorderPlugin, columnResizePlugin, DATA_GRID_COLUMN_GROUP_CELL_CONTEXT, type DataGridColumnReorderEvent, DataGridParts } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

interface Leaf {
    field: keyof Product;
    title: string;
    number?: boolean;
}

interface Group {
    title: string;
    leaves: Leaf[];
}

const TREE: { title: string; groups: Group[] }[] = [
    {
        title: 'Product',
        groups: [
            {
                title: 'Identity',
                leaves: [
                    { field: 'code', title: 'Code' },
                    { field: 'name', title: 'Name' }
                ]
            },
            {
                title: 'Catalog',
                leaves: [
                    { field: 'category', title: 'Category' },
                    { field: 'brand', title: 'Brand' }
                ]
            }
        ]
    },
    {
        title: 'Inventory',
        groups: [
            {
                title: 'Pricing',
                leaves: [
                    { field: 'price', title: 'Price', number: true },
                    { field: 'cost', title: 'Cost', number: true }
                ]
            },
            {
                title: 'Stock',
                leaves: [
                    { field: 'quantity', title: 'Quantity', number: true },
                    { field: 'warehouse', title: 'Warehouse' }
                ]
            },
            {
                title: 'Location',
                leaves: [
                    { field: 'country', title: 'Country' },
                    { field: 'city', title: 'City' }
                ]
            }
        ]
    }
];

@Component({
    selector: 'group-size',
    standalone: true,
    template: \`({{ group.fields().length }})\`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class GroupSize {
    readonly group = inject(DATA_GRID_COLUMN_GROUP_CELL_CONTEXT);
}

@Component({
    selector: 'data-grid-column-group-move-demo',
    imports: [DataGridParts, GroupSize],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Products by group" [reorderableColumns]="true" [resizableColumns]="true" columnResizeMode="expand" (columnReorder)="moved($event)">
            <p-data-grid-table-container [style.height.px]="360">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (top of tree; track top.title) {
                                <p-data-grid-column-group-cell [colSpan]="span(top.groups)">{{ top.title }} <group-size /><p-data-grid-column-resizer /></p-data-grid-column-group-cell>
                            }
                        </p-data-grid-thead-row>
                        <p-data-grid-thead-row>
                            @for (top of tree; track top.title) {
                                @for (group of top.groups; track group.title) {
                                    <p-data-grid-column-group-cell [colSpan]="group.leaves.length">{{ group.title }} <group-size /><p-data-grid-column-resizer /></p-data-grid-column-group-cell>
                                }
                            }
                        </p-data-grid-thead-row>
                        <p-data-grid-thead-row>
                            @for (leaf of leaves; track leaf.field) {
                                <p-data-grid-thead-cell [field]="leaf.field" [dataType]="leaf.number ? 'number' : 'string'" [width]="leaf.number ? 110 : 140" [minWidth]="80">
                                    <p-data-grid-thead-title>{{ leaf.title }}</p-data-grid-thead-title>
                                    <p-data-grid-column-resizer />
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            @for (leaf of leaves; track leaf.field) {
                                <p-data-grid-cell [field]="leaf.field" />
                            }
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
        <p class="log" role="status">{{ last() }}</p>
    \`,
    styles: \`
        .log {
            margin-block: 0.75rem 0;
            color: var(--p-text-muted-color);
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ColumnGroupMoveDemo {
    readonly rows: Product[] = createProducts(500);
    readonly plugins = [columnResizePlugin(), columnReorderPlugin()];
    readonly tree = TREE;
    readonly leaves = TREE.flatMap((top) => top.groups.flatMap((group) => group.leaves));
    readonly last = signal('Drag a group header, or the line at its end.');

    span(groups: readonly Group[]): number {
        return groups.reduce((total, group) => total + group.leaves.length, 0);
    }

    moved(event: DataGridColumnReorderEvent): void {
        this.last.set(\`Moved \${(event.fields ?? [event.field]).join(', ')} to position \${event.dropIndex + 1}.\`);
    }
}`
    };
}
