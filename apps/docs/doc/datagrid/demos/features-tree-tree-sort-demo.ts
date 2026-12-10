import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridParts, DataGridRowToggleIconsUI, DataGridSortIconsUI, type DataGridSortMeta, treePlugin } from '@openng/optimus-ui/datagrid';
import { type BudgetLine, createBudget } from '../data/budget';

@Component({
    selector: 'data-grid-tree-sort-demo',
    imports: [DataGridRowToggleIconsUI, DataGridSortIconsUI, DataGridParts],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Budget, sorted inside every node" [(sort)]="sort" [removableSort]="true">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.number ? 'number' : 'string'" [flex]="column.flex" [minWidth]="column.minWidth" [valueFormatter]="column.number ? money : undefined">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
                            <p-data-grid-cell field="name">
                                <div class="flex items-center gap-2">
                                    <p-data-grid-row-toggle><p-data-grid-row-toggle-icons-ui /></p-data-grid-row-toggle>
                                    {{ item.name }}
                                </div>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="status" />
                            <p-data-grid-cell field="planned" />
                            <p-data-grid-cell field="spent" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesTreeTreeSortDemo {
    readonly plugins = [treePlugin({ parentKey: 'parent', defaultExpandedDepth: 2 })];
    readonly rows: BudgetLine[] = createBudget();
    readonly columns = [
        { field: 'name', title: 'Line', flex: 2, minWidth: 170, number: false },
        { field: 'status', title: 'Status', flex: 1, minWidth: 130, number: false },
        { field: 'planned', title: 'Planned', flex: 1, minWidth: 110, number: true },
        { field: 'spent', title: 'Spent', flex: 1, minWidth: 130, number: true }
    ];
    readonly sort = signal<readonly DataGridSortMeta[] | undefined>([
        { field: 'status', order: 1 },
        { field: 'spent', order: -1 }
    ]);
    readonly money = (value: unknown) => Number(value).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
}
