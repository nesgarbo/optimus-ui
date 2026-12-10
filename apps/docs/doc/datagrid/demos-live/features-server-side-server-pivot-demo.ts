import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
    columnResizePlugin,
    type DataGridBlockPivotColumn,
    type DataGridBlockRequest,
    type DataGridDataSource,
    DataGridGroupLabelUI,
    DataGridParts,
    type DataGridPivotColumnField,
    type DataGridPivotValue,
    pivotPlugin,
    serverPlugin
} from '@openng/optimus-ui/datagrid';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { createSales, type Sale } from '../data/sales';

type Row = Record<string, unknown>;

interface Sum {
    revenue: number;
    count: number;
}

const SALES = 200_000;
const DIMENSIONS = ['region', 'country', 'category', 'product', 'year', 'quarter'] as const;

function fold(sales: readonly Sale[]): Array<Row & Sum> {
    const cells = new Map<string, Row & Sum>();

    for (const sale of sales) {
        const key = DIMENSIONS.map((field) => sale[field]).join('|');
        let cell = cells.get(key);

        if (!cell) cells.set(key, (cell = { ...Object.fromEntries(DIMENSIONS.map((field) => [field, sale[field]])), revenue: 0, count: 0 }));

        cell.revenue += sale.revenue;
        cell.count++;
    }

    return [...cells.values()];
}

function measure(sum: Sum, aggregation: string): number {
    return aggregation === 'avg' ? sum.revenue / sum.count : sum.revenue;
}

@Component({
    selector: 'data-grid-server-pivot-demo',
    imports: [DataGridGroupLabelUI, DataGridParts, FormsModule, SelectButton],
    standalone: true,
    template: `
        <div class="flex flex-wrap items-center gap-3 mb-3">
            <span id="server-pivot-split">Columns</span>
            <p-selectbutton
                class="[--p-togglebutton-color:light-dark(var(--p-surface-600),var(--p-surface-300))]"
                [options]="splits"
                [ngModel]="split()"
                (ngModelChange)="split.set($event)"
                optionLabel="label"
                optionValue="value"
                [allowEmpty]="false"
                ariaLabelledBy="server-pivot-split"
            />
            <span id="server-pivot-measure">Value</span>
            <p-selectbutton
                class="[--p-togglebutton-color:light-dark(var(--p-surface-600),var(--p-surface-300))]"
                [options]="measures"
                [ngModel]="measured()"
                (ngModelChange)="measured.set($event)"
                optionLabel="label"
                optionValue="value"
                [allowEmpty]="false"
                ariaLabelledBy="server-pivot-measure"
            />
        </div>
        <p-data-grid-root
            #grid="pDataGrid"
            dataMode="server"
            [dataSource]="source"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="Sales by region, country and product"
            [pivotMode]="true"
            [pivotRows]="pivotRows"
            [pivotColumns]="pivotColumns()"
            [pivotValues]="pivotValues()"
        >
            <p-data-grid-table-container [style.height.px]="440">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="region" [width]="150"><p-data-grid-thead-title>Region</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="country" [width]="150"><p-data-grid-thead-title>Country</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="product" [width]="150"><p-data-grid-thead-title>Product</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="year" dataType="number" [width]="90" [valueFormatter]="plain"><p-data-grid-thead-title>Year</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="quarter" [width]="90"><p-data-grid-thead-title>Quarter</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="revenue" dataType="number" [width]="130" [valueFormatter]="money"><p-data-grid-thead-title>Revenue</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                        <p-data-grid-pivot-header [resizable]="true" />
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of source">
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
export class DgFeaturesServerSideServerPivotDemo {
    readonly plugins = [columnResizePlugin(), serverPlugin(), pivotPlugin({ totalColumns: 'after', subtotalColumns: 'after', grandTotalRow: 'bottom', maxColumns: 200 })];
    readonly splits = [
        { label: 'By year', value: 'year' },
        { label: 'By year and quarter', value: 'quarter' }
    ];
    readonly measures = [
        { label: 'Revenue', value: 'revenue' },
        { label: 'Average sale', value: 'average' }
    ];
    readonly split = signal<'year' | 'quarter'>('year');
    readonly measured = signal<'revenue' | 'average'>('revenue');
    readonly pivotRows = ['region', 'country', 'product'];
    readonly pivotColumns = computed<readonly DataGridPivotColumnField[]>(() => (this.split() === 'year' ? [{ field: 'year', order: -1 }] : [{ field: 'year', order: -1 }, { field: 'quarter' }]));
    readonly pivotValues = computed<readonly DataGridPivotValue[]>(() => [{ field: 'revenue', aggregation: this.measured() === 'average' ? 'avg' : 'sum' }]);
    readonly money = (value: unknown) => Number(value).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
    readonly plain = (value: unknown) => String(value);
    private cube: Array<Row & Sum> | null = null;
    readonly source: DataGridDataSource<Row> = { getRows: (request) => new Promise((resolve) => setTimeout(() => resolve(this.answer(request)), 180)) };

    private answer(request: DataGridBlockRequest) {
        const { groupBy = [], groupKeys = [], sort, start, end } = request;
        const pivot = request.pivot!;
        const cells = (this.cube ??= fold(createSales(SALES, 21))).filter((cell) => groupKeys.every((key, level) => cell[groupBy[level]] === key));
        const fields = pivot.columns.map((column) => column.field);
        const named = (keys: readonly unknown[], value: string) => [...keys, value].join('|');
        const tuples = new Map<string, unknown[]>();

        for (const cell of cells) {
            const keys = fields.map((field) => cell[field]);

            tuples.set(keys.join('|'), keys);
        }

        const ordered = [...tuples.values()].sort((a, b) => {
            for (let level = 0; level < fields.length; level++) if (a[level] !== b[level]) return (a[level]! < b[level]! ? -1 : 1) * pivot.columns[level].order;

            return 0;
        });
        const lengths = [fields.length, ...(pivot.subtotalColumns ? fields.slice(1).map((_, level) => level + 1) : []), ...(pivot.totalColumns ? [0] : [])];
        const pivotColumns: DataGridBlockPivotColumn[] = [];
        const seen = new Set<string>();

        for (const length of lengths) {
            for (const tuple of ordered) {
                const keys = tuple.slice(0, length);

                for (const value of pivot.values) {
                    const field = named(keys, value.id);

                    if (seen.has(field)) continue;

                    seen.add(field);
                    pivotColumns.push({ field, keys, value: value.id });
                }
            }
        }

        const rowOf = (group: ReadonlyArray<Row & Sum>, head: Row): Row => {
            const sums = new Map<string, Sum>();
            let count = 0;

            for (const cell of group) {
                const keys = fields.map((field) => cell[field]);

                count += cell.count;

                for (const length of lengths) {
                    const key = keys.slice(0, length).join('|');
                    const sum = sums.get(key) ?? { revenue: 0, count: 0 };

                    sum.revenue += cell.revenue;
                    sum.count += cell.count;
                    sums.set(key, sum);
                }
            }

            const row: Row = { ...head, count };

            for (const column of pivotColumns) {
                const sum = sums.get(column.keys.join('|'));
                const value = pivot.values.find((item) => item.id === column.value)!;

                if (sum) row[column.field] = measure(sum, value.aggregation);
            }

            return row;
        };

        const field = groupBy[groupKeys.length];
        const groups = new Map<unknown, Array<Row & Sum>>();

        for (const cell of cells) {
            const list = groups.get(cell[field]) ?? [];

            list.push(cell);
            groups.set(cell[field], list);
        }

        const rows = [...groups].map(([value, group]) => rowOf(group, { [field]: value }));

        for (const meta of [...(sort.length > 0 ? sort : [{ field, order: 1 as const }])].reverse()) {
            rows.sort((a, b) => {
                const x = a[meta.field] as number | string | undefined;
                const y = b[meta.field] as number | string | undefined;

                return x === y ? 0 : x === undefined ? 1 : y === undefined ? -1 : (x < y ? -1 : 1) * meta.order;
            });
        }

        return { rows: rows.slice(start, end), rowCount: rows.length, pivotColumns, ...(pivot.grandTotalRow && groupKeys.length === 0 ? { pivotTotal: rowOf(cells, {}) } : {}) };
    }
}
