import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { columnReorderPlugin, DataGridGroupLabelUI, DataGridGroupPanelUI, DataGridParts, groupPlugin } from '@openng/optimus-ui/datagrid';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-group-panel-demo',
    imports: [DataGridGroupLabelUI, DataGridParts, DataGridGroupPanelUI],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Products with a group panel" [reorderableColumns]="true" [(groupRowsBy)]="by">
            <p-data-grid-group-panel-ui />
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [width]="column.flex ? undefined : column.width" [flex]="column.flex" [minWidth]="column.width">
                                    <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="brand" />
                            <p-data-grid-cell field="status" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                        <ng-template pDataGridGroupRowDef>
                            <p-data-grid-group-row>
                                <p-data-grid-group-label-ui />
                            </p-data-grid-group-row>
                        </ng-template>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
        <p class="status mt-3">Grouped by: {{ by().length ? by().join(', ') : 'none' }}</p>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesGroupingGroupPanelDemo {
    readonly plugins = [columnReorderPlugin(), groupPlugin({ defaultExpandedDepth: 1 })];
    readonly rows = createProducts(10_000);
    readonly by = signal<readonly string[]>(['category']);
    readonly columns = [
        { field: 'name', title: 'Name', width: 240, flex: 2, dataType: undefined },
        { field: 'category', title: 'Category', width: 140, flex: undefined, dataType: undefined },
        { field: 'brand', title: 'Brand', width: 140, flex: undefined, dataType: undefined },
        { field: 'status', title: 'Status', width: 140, flex: undefined, dataType: undefined },
        { field: 'price', title: 'Price', width: 120, flex: 1, dataType: 'number' as const }
    ];
}
