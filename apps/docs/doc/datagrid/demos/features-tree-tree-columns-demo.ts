import { ChangeDetectionStrategy, Component } from '@angular/core';
import { columnReorderPlugin, columnResizePlugin, DataGridParts, DataGridRowToggleIconsUI, treePlugin } from '@openng/optimus-ui/datagrid';
import { type BudgetLine, createBudget } from '../data/budget';

@Component({
    selector: 'data-grid-tree-columns-demo',
    imports: [DataGridRowToggleIconsUI, DataGridParts],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Budget by department" [resizableColumns]="true" columnResizeMode="expand" [reorderableColumns]="true">
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-column-group-cell aria-label="Line" />
                            <p-data-grid-column-group-cell [colSpan]="2">
                                Ownership
                                <p-data-grid-column-resizer />
                            </p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="3">
                                Budget
                                <p-data-grid-column-resizer />
                            </p-data-grid-column-group-cell>
                        </p-data-grid-thead-row>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [width]="260" frozen="start" [reorderable]="false">
                                <p-data-grid-thead-title>Line</p-data-grid-thead-title>
                                <p-data-grid-column-resizer />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="owner" [width]="190">
                                <p-data-grid-thead-title>Owner</p-data-grid-thead-title>
                                <p-data-grid-column-resizer />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="status" [width]="140">
                                <p-data-grid-thead-title>Status</p-data-grid-thead-title>
                                <p-data-grid-column-resizer />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="planned" dataType="number" [width]="170" [valueFormatter]="money">
                                <p-data-grid-thead-title>Planned</p-data-grid-thead-title>
                                <p-data-grid-column-resizer />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="spent" dataType="number" [width]="170" [valueFormatter]="money">
                                <p-data-grid-thead-title>Spent</p-data-grid-thead-title>
                                <p-data-grid-column-resizer />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="remaining" dataType="number" [width]="170" [valueFormatter]="money">
                                <p-data-grid-thead-title>Remaining</p-data-grid-thead-title>
                                <p-data-grid-column-resizer />
                            </p-data-grid-thead-cell>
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
                            <p-data-grid-cell field="owner" />
                            <p-data-grid-cell field="status" />
                            <p-data-grid-cell field="planned" />
                            <p-data-grid-cell field="spent" />
                            <p-data-grid-cell field="remaining" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                    <p-data-grid-tfoot>
                        <p-data-grid-tfoot-row>
                            <p-data-grid-tfoot-cell field="name">All departments</p-data-grid-tfoot-cell>
                            <p-data-grid-tfoot-cell field="planned">{{ money(totals.planned) }}</p-data-grid-tfoot-cell>
                            <p-data-grid-tfoot-cell field="spent">{{ money(totals.spent) }}</p-data-grid-tfoot-cell>
                            <p-data-grid-tfoot-cell field="remaining">{{ money(totals.planned - totals.spent) }}</p-data-grid-tfoot-cell>
                        </p-data-grid-tfoot-row>
                    </p-data-grid-tfoot>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesTreeTreeColumnsDemo {
    readonly plugins = [treePlugin({ parentKey: 'parent', defaultExpandedDepth: 1 }), columnResizePlugin(), columnReorderPlugin()];
    readonly rows: BudgetLine[] = createBudget();
    readonly totals = this.rows.filter((row) => row.kind === 'department').reduce((sum, row) => ({ planned: sum.planned + row.planned, spent: sum.spent + row.spent }), { planned: 0, spent: 0 });
    readonly money = (value: unknown) => Number(value).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
}
