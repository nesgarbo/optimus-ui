import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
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
    template: `({{ group.fields().length }})`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class GroupSize {
    readonly group = inject(DATA_GRID_COLUMN_GROUP_CELL_CONTEXT);
}

@Component({
    selector: 'data-grid-column-group-move-demo',
    imports: [DataGridParts, GroupSize],
    standalone: true,
    template: `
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
    `,
    styles: `
        .log {
            margin-block: 0.75rem 0;
            color: var(--p-text-muted-color);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesColumnsColumnGroupMoveDemo {
    readonly rows: Product[] = createProducts(500);
    readonly plugins = [columnResizePlugin(), columnReorderPlugin()];
    readonly tree = TREE;
    readonly leaves = TREE.flatMap((top) => top.groups.flatMap((group) => group.leaves));
    readonly last = signal('Drag a group header, or the line at its end.');

    span(groups: readonly Group[]): number {
        return groups.reduce((total, group) => total + group.leaves.length, 0);
    }

    moved(event: DataGridColumnReorderEvent): void {
        this.last.set(`Moved ${(event.fields ?? [event.field]).join(', ')} to position ${event.dropIndex + 1}.`);
    }
}
