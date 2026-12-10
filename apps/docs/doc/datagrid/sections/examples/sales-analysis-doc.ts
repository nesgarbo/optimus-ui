import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgExamplesRetailSalesAnalysisDemo } from '../../demos/examples-retail-sales-analysis-demo';

@Component({
    selector: 'dg-examples-sales-analysis-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgExamplesRetailSalesAnalysisDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-sales-analysis-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="sales-analysis-try-it">Try it</h3>
            <ol>
                <li>Double click the revenue of a country in a quarter; the grid below lists those sales.</li>
                <li>Open a year subtotal, the total column or the grand total row the same way.</li>
                <li>Move to a cell with the arrow keys and press Enter.</li>
                <li>Sort the lists from the header, and press Close to hide it.</li>
            </ol>
            <h3 id="sales-analysis-how-it-is-built">How it is built</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/pivot'" fragment="overview" class="doc-link">Pivot</a> for the revenue table.</li>
                <li><a [routerLink]="'/datagrid/pivot'" fragment="totals" class="doc-link">Pivot totals</a> for the subtotals and the grand total.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExamplesSalesAnalysisDoc {
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { DataGridGroupLabelUI, DataGridParts, type DataGridPivotColumnField, type DataGridPivotValue, DataGridRoot, DataGridSortIconsUI, pivotPlugin } from '@openng/optimus-ui/datagrid';
import { Button } from '@openng/optimus-ui/button';
import { createSales, type Sale } from '../data/sales';

interface Drill {
    readonly title: string;
    readonly rows: Sale[];
    readonly total: number;
}

const GRAND_TOTAL_ROW = 0;
const sales: Sale[] = createSales(200_000, 11);
const pivotColumns: readonly DataGridPivotColumnField[] = [{ field: 'year', order: -1 }, { field: 'quarter' }];
const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 });
const day = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });

@Component({
    selector: 'data-grid-sales-analysis-demo',
    imports: [Button, DataGridGroupLabelUI, DataGridParts, DataGridSortIconsUI],
    standalone: true,
    template: \`
        <div class="sales-analysis-demo">
            <p class="hint">Double click a revenue cell, or move to it with the arrow keys and press Enter, to list the sales it adds up.</p>
            <div (keydown.enter)="openAt($event.target)" (dblclick)="openAt($event.target)">
                <p-data-grid-root
                    #grid="pDataGrid"
                    [data]="sales"
                    dataKey="id"
                    [plugins]="plugins"
                    ariaLabel="Revenue by region, country, year and quarter"
                    [pivotMode]="true"
                    [pivotRows]="pivotRows"
                    [pivotColumns]="pivotColumns"
                    [pivotValues]="pivotValues"
                >
                    <p-data-grid-table-container [style.height.px]="380">
                        <p-data-grid-table>
                            <p-data-grid-thead>
                                <p-data-grid-thead-row>
                                    <p-data-grid-thead-cell field="region" [width]="160"><p-data-grid-thead-title>Region</p-data-grid-thead-title></p-data-grid-thead-cell>
                                    <p-data-grid-thead-cell field="country" [width]="150"><p-data-grid-thead-title>Country</p-data-grid-thead-title></p-data-grid-thead-cell>
                                    <p-data-grid-thead-cell field="year" dataType="number" [width]="90" [valueFormatter]="plain"><p-data-grid-thead-title>Year</p-data-grid-thead-title></p-data-grid-thead-cell>
                                    <p-data-grid-thead-cell field="quarter" [width]="90"><p-data-grid-thead-title>Quarter</p-data-grid-thead-title></p-data-grid-thead-cell>
                                    <p-data-grid-thead-cell field="revenue" dataType="number" [width]="130" [valueFormatter]="money"><p-data-grid-thead-title>Revenue</p-data-grid-thead-title></p-data-grid-thead-cell>
                                </p-data-grid-thead-row>
                                <p-data-grid-pivot-header>
                                    <ng-template pDataGridPivotHeaderCellDef let-title="title">
                                        <p-data-grid-sort>
                                            <p-data-grid-thead-title>{{ title }}</p-data-grid-thead-title>
                                            <p-data-grid-sort-icons-ui />
                                            <p-data-grid-sort-priority />
                                        </p-data-grid-sort>
                                    </ng-template>
                                </p-data-grid-pivot-header>
                            </p-data-grid-thead>
                            <p-data-grid-tbody>
                                <p-data-grid-row *pDataGridRowDef="let row of sales">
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
            </div>
            @if (drill(); as current) {
                <section class="drill" aria-labelledby="sales-analysis-drill">
                    <header>
                        <h3 id="sales-analysis-drill">{{ current.title }}</h3>
                        <span class="sum">{{ current.rows.length.toLocaleString('en-US') }} sales, {{ money(current.total) }}</span>
                        <p-button type="button" severity="secondary" [text]="true" size="small" (onClick)="drill.set(null)"><i class="pi pi-times" aria-hidden="true"></i> Close</p-button>
                    </header>
                    <p-data-grid-root [data]="current.rows" dataKey="id" [ariaLabel]="current.title" density="compact">
                        <p-data-grid-table-container [style.height.px]="300">
                            <p-data-grid-table>
                                <p-data-grid-thead>
                                    <p-data-grid-thead-row>
                                        @for (column of detailColumns; track column.field) {
                                            <p-data-grid-thead-cell [field]="column.field" [width]="column.width" [dataType]="column.dataType" [valueFormatter]="column.valueFormatter">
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
                                    <p-data-grid-row *pDataGridRowDef="let row of current.rows">
                                        @for (column of detailColumns; track column.field) {
                                            <p-data-grid-cell [field]="column.field" />
                                        }
                                    </p-data-grid-row>
                                </p-data-grid-tbody>
                            </p-data-grid-table>
                        </p-data-grid-table-container>
                        <p-data-grid-status-bar />
                    </p-data-grid-root>
                </section>
            }
        </div>
    \`,
    styles: \`
        .sales-analysis-demo {
            display: grid;
            grid-template-columns: minmax(0, 1fr);
            gap: 1rem;
            font-variant-numeric: tabular-nums;
        }

        .hint {
            margin: 0;
            color: var(--p-text-muted-color);
        }

        .drill {
            display: grid;
            gap: 0.5rem;
        }

        .drill header {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.5rem 1rem;
        }

        .drill h3 {
            margin: 0;
            font-size: 1rem;
        }

        .drill .sum {
            color: var(--p-text-muted-color);
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SalesAnalysisDemo {
    readonly plugins = [pivotPlugin({ subtotalColumns: 'after', totalColumns: 'after', grandTotalRow: 'top', defaultExpandedDepth: 1, maxColumns: 200 })];
    readonly sales = sales;
    readonly pivotRows = ['region', 'country'];
    readonly pivotColumns = pivotColumns;
    readonly pivotValues: readonly DataGridPivotValue[] = [{ field: 'revenue', aggregation: 'sum' }];
    readonly money = (value: unknown) => dollars.format(Number(value));
    readonly plain = (value: unknown) => String(value);
    readonly detailColumns = [
        { field: 'date', title: 'Date', width: 130, dataType: 'date' as const, valueFormatter: (value: unknown) => day.format(value as Date) },
        { field: 'country', title: 'Country', width: 140, dataType: undefined, valueFormatter: undefined },
        { field: 'product', title: 'Product', width: 170, dataType: undefined, valueFormatter: undefined },
        { field: 'channel', title: 'Channel', width: 110, dataType: undefined, valueFormatter: undefined },
        { field: 'units', title: 'Units', width: 90, dataType: 'number' as const, valueFormatter: undefined },
        { field: 'revenue', title: 'Revenue', width: 130, dataType: 'number' as const, valueFormatter: (value: unknown) => dollars.format(Number(value)) }
    ];
    readonly drill = signal<Drill | null>(null);
    private readonly grid = viewChild.required(DataGridRoot);

    openAt(target: EventTarget | null): void {
        const cell = (target as Element | null)?.closest('[data-field]');
        const row = cell?.closest('[data-index]');
        const drilled = cell && row ? this.drillOf(Number(row.getAttribute('data-index')), cell.getAttribute('data-field')) : null;

        if (drilled) this.drill.set(drilled);
    }

    private drillOf(index: number, field: string | null): Drill | null {
        const grid = this.grid();
        const column = grid.pivotLayout().columns.find((candidate) => candidate.field === field);

        if (!column || column.kind === 'group') return null;

        const group = index === GRAND_TOTAL_ROW ? null : grid.groupInfo(index);
        const keys = column.keys;
        const rows = sales.filter((sale) => (group === null || (sale as unknown as Record<string, unknown>)[group.field] === group.value) && keys.every((key, i) => (sale as unknown as Record<string, unknown>)[pivotColumns[i].field] === key));
        const where = [group ? String(group.value) : 'All regions', ...(keys.length > 0 ? [column.headerPath.slice(0, keys.length).join(' ')] : ['all quarters'])];

        return { title: \`Sales behind \${where.join(', ')}\`, rows, total: rows.reduce((sum, sale) => sum + sale.revenue, 0) };
    }
}`
    };
}
