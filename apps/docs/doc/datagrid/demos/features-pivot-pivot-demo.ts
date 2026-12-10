import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts, type DataGridPivotColumnField, DataGridPivotPanelUI, type DataGridPivotValue, DataGridRowToggleIconsUI, DataGridSortIconsUI, exportPlugin, pivotPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { createSales, type Sale } from '../data/sales';

const VIEWS = [
    {
        id: 'quarter',
        label: 'Region by quarter',
        rows: ['region', 'country'],
        columns: ['quarter'],
        values: [
            { field: 'revenue', aggregation: 'sum' },
            { field: 'units', aggregation: 'sum' }
        ]
    },
    { id: 'channel', label: 'Category by channel', rows: ['category', 'product'], columns: ['channel'], values: [{ field: 'units', aggregation: 'sum' }] },
    {
        id: 'margin',
        label: 'Product by year',
        rows: ['product'],
        columns: ['year'],
        values: [
            { field: 'revenue', aggregation: 'sum' },
            { field: 'cost', aggregation: 'sum' }
        ]
    }
] satisfies { id: string; label: string; rows: string[]; columns: string[]; values: DataGridPivotValue[] }[];

const median = (values: readonly unknown[]) => {
    const numbers = values.filter((value): value is number => typeof value === 'number').sort((a, b) => a - b);

    return numbers.length === 0 ? undefined : numbers[Math.floor(numbers.length / 2)];
};

const money = (value: unknown) => Number(value).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

@Component({
    selector: 'data-grid-pivot-demo',
    imports: [DataGridParts, DataGridPivotPanelUI, DataGridRowToggleIconsUI, ButtonDirective, SelectButton, FormsModule, DataGridSortIconsUI, DecimalPipe],
    standalone: true,
    template: `
        <div class="flex flex-wrap items-center gap-2 mb-2">
            <p-selectbutton
                size="small"
                class="[--p-togglebutton-color:light-dark(var(--p-surface-600),var(--p-surface-300))]"
                [options]="views"
                optionLabel="label"
                optionValue="id"
                [ngModel]="view()"
                (ngModelChange)="show($event)"
                [allowEmpty]="false"
                ariaLabel="Pivot view"
            />
            <button pButton type="button" size="small" severity="secondary" [outlined]="!editing()" [attr.aria-expanded]="editing()" aria-controls="pivot-fields" (click)="editing.set(!editing())">
                {{ editing() ? 'Hide fields' : 'Edit fields' }}
            </button>
        </div>
        <p-data-grid-root #grid="pDataGrid" [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Sales pivot" [(pivotMode)]="pivot" [(pivotRows)]="pivotRows" [(pivotColumns)]="pivotColumns" [(pivotValues)]="pivotValues">
            <div id="pivot-fields" [hidden]="!editing()">
                <p-data-grid-pivot-panel-ui />
            </div>
            <p-data-grid-toolbar ariaLabel="Export the pivot">
                <p-data-grid-export format="csv" fileName="sales-by-quarter">
                    <span pButton size="small" severity="secondary" [outlined]="true">Export CSV</span>
                </p-data-grid-export>
                <p-data-grid-export format="xlsx" fileName="sales-by-quarter" sheetName="Sales">
                    <span pButton size="small" severity="secondary" [outlined]="true">Export Excel</span>
                </p-data-grid-export>
            </p-data-grid-toolbar>
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [valueFormatter]="column.format">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                        <p-data-grid-pivot-header />
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            @for (field of grid.renderedColumns(); track $index) {
                                <p-data-grid-cell [field]="field" />
                            }
                        </p-data-grid-row>
                        <ng-template pDataGridGroupRowDef let-valueText="valueText" let-count="count">
                            <p-data-grid-group-row>
                                <span class="group">
                                    <p-data-grid-row-toggle><p-data-grid-row-toggle-icons-ui /></p-data-grid-row-toggle>
                                    <span class="group-value">{{ valueText }}</span>
                                    <span class="group-count">{{ count | number }}</span>
                                </span>
                            </p-data-grid-group-row>
                        </ng-template>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    styles: `
        .group {
            display: inline-flex;
            align-items: center;
            gap: 0.5rem;
            min-inline-size: 0;
        }
        .group-value {
            font-weight: 500;
        }
        .group-count {
            font-size: 0.8125rem;
            font-weight: 400;
            font-variant-numeric: tabular-nums;
            color: var(--p-text-muted-color);
        }
        :host ::ng-deep .p-data-grid-tbody {
            box-shadow: 0 1px 0 var(--p-data-grid-border-color);
        }
        :host {
            --p-tag-font-weight: 500;
        }
        :host ::ng-deep :is(.p-data-grid-thead-cell, .p-data-grid-column-group-cell) {
            font-weight: 500;
            color: var(--p-data-grid-muted-text-color);
        }
        :host ::ng-deep :is(.p-data-grid-group-row, .p-data-grid-footer-row, .p-data-grid-group-footer, .p-data-grid-tfoot) {
            font-weight: 500;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesPivotPivotDemo {
    readonly plugins = [exportPlugin(), pivotPlugin({ grandTotalRow: 'bottom', totalColumns: 'after', defaultExpandedDepth: 1, aggregations: { median } })];
    readonly rows: Sale[] = createSales(20_000);
    readonly pivot = signal(true);
    readonly pivotRows = signal<readonly string[]>(VIEWS[0].rows);
    readonly pivotColumns = signal<readonly (string | DataGridPivotColumnField)[]>(['quarter']);
    readonly pivotValues = signal<readonly DataGridPivotValue[]>(VIEWS[0].values);
    readonly views = [...VIEWS];
    readonly editing = signal(false);
    readonly view = computed(() => {
        const current = JSON.stringify([this.pivotRows(), this.pivotColumns(), this.pivotValues()]);

        return VIEWS.find((candidate) => JSON.stringify([candidate.rows, candidate.columns, candidate.values]) === current)?.id ?? null;
    });
    readonly columns: { field: keyof Sale; title: string; dataType?: 'number'; format?: (value: unknown) => string }[] = [
        { field: 'region', title: 'Region' },
        { field: 'country', title: 'Country' },
        { field: 'category', title: 'Category' },
        { field: 'product', title: 'Product' },
        { field: 'channel', title: 'Channel' },
        { field: 'year', title: 'Year', dataType: 'number', format: String },
        { field: 'quarter', title: 'Quarter' },
        { field: 'units', title: 'Units', dataType: 'number' },
        { field: 'revenue', title: 'Revenue', dataType: 'number', format: money },
        { field: 'cost', title: 'Cost', dataType: 'number', format: money }
    ];

    show(id: string): void {
        const next = VIEWS.find((candidate) => candidate.id === id);

        if (!next) return;

        this.pivotRows.set(next.rows);
        this.pivotColumns.set(next.columns);
        this.pivotValues.set(next.values);
    }
}
