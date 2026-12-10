import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DATA_GRID_PIVOT_PANEL_CONTEXT, DataGridGroupLabelUI, DataGridParts, type DataGridPivotColumnField, type DataGridPivotValue, pivotPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createSales, type Sale } from '../data/sales';

const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? '' : 's'}`;

@Component({
    selector: 'data-grid-pivot-summary',
    standalone: true,
    template: `<span>{{ text() }}</span>`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class PivotSummary {
    private readonly panel = inject(DATA_GRID_PIVOT_PANEL_CONTEXT);
    readonly text = computed(() => `${count(this.panel.rows().length, 'row field')}, ${count(this.panel.columns().length, 'pivot field')}, ${count(this.panel.values().length, 'value')}`);
}

@Component({
    selector: 'data-grid-pivot-custom-panel-demo',
    imports: [DataGridGroupLabelUI, DataGridParts, PivotSummary, ButtonDirective],
    standalone: true,
    template: `
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Units by channel and category" [(pivotMode)]="pivot" [(pivotRows)]="pivotRows" [(pivotColumns)]="pivotColumns" [(pivotValues)]="pivotValues">
            <p-data-grid-pivot-panel #pp="pDataGridPivotPanel">
                <div class="flex items-center gap-3">
                    <button pButton type="button" severity="secondary" size="small" [outlined]="!pp.active()" [attr.aria-pressed]="pp.active()" (click)="pp.setActive(!pp.active())">Pivot mode</button>
                    <data-grid-pivot-summary />
                </div>
                <ul class="flex flex-wrap gap-2 m-0 p-0 list-none">
                    @for (item of pp.fields(); track item.field) {
                        <li class="inline-flex flex-wrap items-center gap-1 pl-3 pr-1 border border-surface rounded-full" [attr.data-zone]="item.zone">
                            <span class="mr-1">{{ item.title }}</span>
                            @if (item.zone) {
                                <span class="text-muted-color">{{ pp.zoneTitle(item.zone) }}</span>
                                <button pButton type="button" [text]="true" [rounded]="true" severity="secondary" size="small" [iconOnly]="true" [attr.aria-label]="'Remove ' + item.title" (click)="pp.remove(item.field)">
                                    <i class="pi pi-times" aria-hidden="true"></i>
                                </button>
                            } @else {
                                <button pButton type="button" [text]="true" severity="secondary" size="small" [attr.aria-label]="'Add ' + item.title + ' to rows'" (click)="pp.moveTo(item.field, 'rows')">Rows</button>
                                <button pButton type="button" [text]="true" severity="secondary" size="small" [attr.aria-label]="'Add ' + item.title + ' to columns'" (click)="pp.moveTo(item.field, 'columns')">Columns</button>
                                <button pButton type="button" [text]="true" severity="secondary" size="small" [attr.aria-label]="'Add ' + item.title + ' to values'" (click)="pp.moveTo(item.field, 'values')">Values</button>
                            }
                        </li>
                    }
                </ul>
            </p-data-grid-pivot-panel>
            <p-data-grid-table-container [style.height.px]="280">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="channel" [width]="130"><p-data-grid-thead-title>Channel</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [width]="140"><p-data-grid-thead-title>Category</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="region" [width]="150"><p-data-grid-thead-title>Region</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="units" dataType="number" [width]="100"><p-data-grid-thead-title>Units</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                        <p-data-grid-pivot-header />
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            @for (field of grid.renderedColumns(); track $index) {
                                <p-data-grid-cell [field]="field" />
                            }
                        </p-data-grid-row>
                        <ng-template pDataGridGroupRowDef>
                            <p-data-grid-group-row><p-data-grid-group-label-ui /></p-data-grid-group-row>
                        </ng-template>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesPivotPivotCustomPanelDemo {
    readonly plugins = [pivotPlugin()];
    readonly rows: Sale[] = createSales(5_000, 13);
    readonly pivot = signal(true);
    readonly pivotRows = signal<readonly string[]>(['channel']);
    readonly pivotColumns = signal<readonly (string | DataGridPivotColumnField)[]>(['category']);
    readonly pivotValues = signal<readonly DataGridPivotValue[]>([{ field: 'units', aggregation: 'sum' }]);
}
