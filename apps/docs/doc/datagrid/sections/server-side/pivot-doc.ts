import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesServerSideServerPivotDemo } from '../../demos-live/features-server-side-server-pivot-demo';

@Component({
    selector: 'dg-server-side-pivot-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesServerSideServerPivotDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                A client pivot reads every row. A server pivot reads none: the grid sends the row fields, the pivot fields and the values, and the server answers with one level of groups and the columns they produce. The rows under a group load when
                it opens.
            </p>
            <p>Open a region, then a country. Switch the columns to year and quarter, or the value to the average sale, and the grid starts again from the top level. A click on a generated header sorts the groups on the server.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-server-pivot-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="pivot-add-the-pivot-plugin-next-to-the-server-plugin">Add the pivot plugin next to the server plugin</h3>
            <p>Add <i>pivotPlugin()</i> next to <i>serverPlugin()</i>. The bindings, header and group row are the ones a <a [routerLink]="'/datagrid/pivot'" fragment="overview" class="doc-link">client pivot</a> uses.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="pivot-what-the-server-receives">What the server receives</h3>
            <p>A pivot request has the row fields in <i>groupBy</i>, the groups that contain the block in <i>groupKeys</i>, and the rest in <i>pivot</i>. Opening Europe sends the same request with <i>groupKeys: ['Europe']</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="pivot-what-the-server-answers">What the server answers</h3>
            <p>Each row is one group: its row field value, the number of rows as <i>count</i>, and one field per generated column. The server names those fields and lists them in <i>pivotColumns</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>In the answer</th>
                            <th>The grid</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>pivotColumns</i></td>
                            <td>Makes a column per entry, with one key per pivot field. Fewer keys fill a subtotal column, none the total column.</td>
                        </tr>
                        <tr>
                            <td><i>pivotTotal</i></td>
                            <td>Shows it as the total row, at the top or the bottom as <i>grandTotalRow</i> says. Only asked for when it is true.</td>
                        </tr>
                        <tr>
                            <td><i>rowCount</i></td>
                            <td>The number of groups under <i>groupKeys</i>.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>The server computes every cell, totals included. An average of groups is not the average of their rows, so the grid does not add cells up.</p>
            <h3 id="pivot-sort-and-filter">Sort and filter</h3>
            <p>
                A click on a generated header sends the sort with the field the server named, such as <i>&#123; field: 'y2025', order: -1 &#125;</i>. Filters on data fields arrive in <i>filters</i>, and the server applies them before it groups. After
                a new sort or filter the grid asks for the top level again and reopens the open groups.
            </p>
            <h3 id="pivot-what-a-server-pivot-cannot-do">What a server pivot cannot do</h3>
            <ul>
                <li><i>expandAll</i> throws. <i>collapseAll</i> works.</li>
                <li><i>defaultExpandedDepth</i> is not read: groups start closed.</li>
                <li>An aggregation given as a function is sent by name, <i>custom</i> when it has none.</li>
                <li>An export throws, because the grid holds only the groups it loaded. Ask the server for the file.</li>
                <li>Detail rows do not work with a server pivot.</li>
            </ul>
            <h3 id="pivot-details">Details</h3>
            <ul>
                <li><i>aggregation</i> is a built-in name, or a name from <i>pivotValues</i> the server knows, such as <i>median</i>.</li>
                <li>A sort on the row group column arrives as a sort on every row field.</li>
                <li>A cell the server leaves out is blank.</li>
                <li>A change in the pivot fields, values or totals starts over from the top level.</li>
                <li>With no row fields, the grid expects one total row.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgServerSidePivotDoc {
    readonly code1: Code = {
        html: `<p-data-grid-root dataMode="server" [dataSource]="source" dataKey="id" [plugins]="plugins" [pivotMode]="true" [pivotRows]="['region', 'country']" [pivotColumns]="['year']" [pivotValues]="values" ariaLabel="Sales"> ... </p-data-grid-root>`
    };
    readonly code2: Code = {
        typescript: `readonly plugins = [serverPlugin(), pivotPlugin({ totalColumns: 'after', grandTotalRow: 'bottom' })];
readonly values = [{ field: 'revenue', aggregation: 'sum' }];`
    };
    readonly code3: Code = {
        typescript: `const request = {
    start: 0,
    end: 100,
    groupBy: ['region', 'country'],
    groupKeys: [],
    sort: [],
    filters: {},
    pivot: {
        columns: [{ field: 'year', order: 1 }],
        values: [{ id: 'revenue:sum', field: 'revenue', aggregation: 'sum' }],
        totalColumns: true,
        subtotalColumns: false,
        grandTotalRow: true
    }
};`
    };
    readonly code4: Code = {
        typescript: `const answer = {
    rows: [
        { region: 'Asia', count: 8351, y2024: 452300, y2025: 580200, all: 1032500 },
        { region: 'Europe', count: 8451, y2024: 453000, y2025: 580200, all: 1033200 }
    ],
    rowCount: 2,
    pivotColumns: [
        { field: 'y2024', keys: [2024], value: 'revenue:sum' },
        { field: 'y2025', keys: [2025], value: 'revenue:sum' },
        { field: 'all', keys: [], value: 'revenue:sum' }
    ],
    pivotTotal: { count: 16802, y2024: 905300, y2025: 1160400, all: 2065700 }
};`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { columnResizePlugin, type DataGridBlockPivotColumn, type DataGridBlockRequest, type DataGridDataSource, DataGridGroupLabelUI, DataGridParts, type DataGridPivotColumnField, type DataGridPivotValue, pivotPlugin, serverPlugin } from '@openng/optimus-ui/datagrid';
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
    template: \`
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
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ServerPivotDemo {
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
}`
    };
}
