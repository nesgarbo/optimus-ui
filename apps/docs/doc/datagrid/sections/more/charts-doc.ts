import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesChartsSparklinesDemo } from '../../demos-live/features-charts-sparklines-demo';

@Component({
    selector: 'dg-more-charts-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesChartsSparklinesDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Draw a small chart in every cell of a column, such as twelve months of sales per row. The grid has no chart of its own; a cell holds a chart from <i>&#64;primeui/angular-chart</i>, a separate package.</p>
            <h3 id="charts-usage">Usage</h3>
            <p>Choose Line, Area or Columns to change how Sales are drawn, and scroll sideways for the other charts. Charts exist only for the rows in view.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-sparklines-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Put the chart in an explicit <i>p-data-grid-cell</i> of the row template. <i>[height]</i> sets its height, and it follows the column width.</p>
            <h3 id="charts-scale-and-kind">Scale and kind</h3>
            <p>
                Each row scales to its own values. A hidden axis with <i>[min]</i> and <i>[max]</i> gives every row one scale, so rows can be compared. <i>p-chart-line</i> draws a line, or an area with <i>[fillOpacity]</i>; <i>p-chart-bar</i> draws
                columns, or bars with <i>categoryYField</i> and <i>valueXField</i>.
            </p>
            <h3 id="charts-sorting">Sorting</h3>
            <p>An array has no natural order, so set <i>[sortable]="false"</i> on its header. To sort by what a chart shows, such as the last value, give the column a <i>valueGetter</i> that returns that number.</p>
            <h3 id="charts-screen-readers">Screen readers</h3>
            <p>
                <i>&lt;p-chart-accessibility [enabled]="false" /&gt;</i> stops each chart describing itself in full. The chart host is an image with one name: what it shows, its last value and which way it moved. Nothing inside the chart takes focus,
                so the arrow keys keep moving between cells.
            </p>
            <h3 id="charts-details">Details</h3>
            <ul>
                <li>Rows holding typed arrays such as <i>Float32Array</i> need a list. Convert in a pure pipe, as the demo does, so the cell draws again only when its row brings a new array.</li>
                <li>A <i>[color]</i> accessor colors each value, for example negative values in red.</li>
            </ul>
            <h3 id="charts-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/customization'" fragment="custom-parts" class="doc-link">Custom parts</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="overview" class="doc-link">Columns</a></li>
                <li><a [routerLink]="'/datagrid/reference'" fragment="performance" class="doc-link">Performance</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgMoreChartsDoc {
    readonly code1: Code = {
        typescript: `import { ChartAccessibility, ChartLine, ChartSvg, ChartYAxis } from '@primeui/angular-chart';
import { DataGridParts } from '@primeui/angular-datagrid';

@Component({
    imports: [DataGridParts, ChartSvg, ChartLine, ChartYAxis, ChartAccessibility],
    template: \`
        <p-data-grid-root [data]="servers" dataKey="id" ariaLabel="Servers">
            <p-data-grid-table-container [style.height.px]="400">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [width]="160"><p-data-grid-thead-title>Server</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="cpu" [width]="180" [sortable]="false"><p-data-grid-thead-title>CPU</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of servers">
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="cpu">
                                <p-chart-svg class="spark" role="img" [attr.aria-label]="row.name + ' CPU, last ' + row.cpu.at(-1) + '%'" [height]="28" [animation]="false">
                                    <p-chart-accessibility [enabled]="false" />
                                    <p-chart-y-axis [visible]="false" [min]="0" [max]="100" />
                                    <p-chart-line [data]="row.cpu" [categoryXField]="byIndex" [valueYField]="byValue" [fillOpacity]="0.25" />
                                </p-chart-svg>
                            </p-data-grid-cell>
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    styles: \`
        .spark {
            display: flex;
            align-items: center;
        }
    \`
})
export class Servers {
    readonly servers: { id: number; name: string; cpu: number[] }[] = [];
    readonly byIndex = ({ index }: { index: number }) => index;
    readonly byValue = ({ datum }: { datum: number }) => datum;
}`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ChartAccessibility, ChartBar, ChartLine, ChartSvg, ChartXAxis, ChartYAxis } from '@openng/optimus-ui/charts';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { Select } from '@openng/optimus-ui/select';
import { seededRandom } from '../data/random';
import { byIndex, byValue, SeriesLabelPipe, SeriesPipe, WinLossLabelPipe } from '../data/series';

type SalesShape = 'line' | 'area' | 'column';

interface Account {
    id: number;
    name: string;
    sales: Float32Array;
    stock: number[];
    margin: Float32Array;
    results: Int8Array;
    regions: number[];
}

const REGIONS = ['North', 'South', 'East', 'West'];
const NAMES = ['Halden', 'Brightwell', 'Corvane', 'Tessaly', 'Okura', 'Wrenfield', 'Stannard', 'Wexley', 'Torvik', 'Calloway'];

function createAccounts(count: number): Account[] {
    const random = seededRandom(11);
    const rows = new Array<Account>(count);

    for (let i = 0; i < count; i++) {
        const sales = new Float32Array(12);
        const margin = new Float32Array(12);
        const results = new Int8Array(16);
        let level = 50 + random() * 100;

        for (let m = 0; m < 12; m++) {
            level = Math.max(0, level + (random() - 0.45) * 30);
            sales[m] = Math.round(level);
            margin[m] = Math.round((random() - 0.35) * 40);
        }

        for (let w = 0; w < 16; w++) results[w] = random() < 0.1 ? 0 : random() < 0.55 ? 1 : -1;

        rows[i] = {
            id: i + 1,
            name: \`\${NAMES[i % NAMES.length]} \${Math.floor(i / NAMES.length) + 1}\`,
            sales,
            stock: Array.from({ length: 30 }, (_, d) => Math.round(200 + Math.sin((d + i) / 4) * 80 + random() * 40)),
            margin,
            results,
            regions: Array.from({ length: 4 }, () => Math.round(random() * 100))
        };
    }

    return rows;
}

@Component({
    selector: 'data-grid-sparklines-demo',
    imports: [DataGridParts, ChartSvg, ChartLine, ChartBar, ChartXAxis, ChartYAxis, ChartAccessibility, SeriesPipe, SeriesLabelPipe, WinLossLabelPipe, Select, FormsModule],
    standalone: true,
    template: \`
        <div class="flex flex-wrap items-center gap-2 mb-3">
            <span id="sparklines-sales-type">Sales drawn as</span>
            <p-select [options]="salesTypes" optionLabel="label" optionValue="value" [ngModel]="salesType()" (ngModelChange)="salesType.set($event)" ariaLabelledBy="sparklines-sales-type" />
        </div>
        <p-data-grid-root [data]="accounts" dataKey="id" ariaLabel="Accounts with sparklines">
            <p-data-grid-table-container [style.height.px]="440">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [width]="170"><p-data-grid-thead-title>Account</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="sales" [flex]="1" [minWidth]="180" [sortable]="false"><p-data-grid-thead-title>Sales, 12 months</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="stock" [flex]="1" [minWidth]="180" [sortable]="false"><p-data-grid-thead-title>Stock, 30 days</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="margin" [width]="160" [sortable]="false"><p-data-grid-thead-title>Margin</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="results" [width]="160" [sortable]="false"><p-data-grid-thead-title>Weekly results</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="regions" [width]="150" [sortable]="false"><p-data-grid-thead-title>Visits by region</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of accounts">
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="sales">
                                <p-chart-svg class="spark" role="img" [attr.aria-label]="row.sales | seriesLabel: 'Sales, 12 months'" [height]="32" [animation]="false">
                                    <p-chart-accessibility [enabled]="false" />
                                    @if (salesType() === 'column') {
                                        <p-chart-bar [data]="row.sales | series" [categoryXField]="byIndex" [valueYField]="byValue" [categoryGap]="0.2" />
                                    } @else {
                                        <p-chart-line [data]="row.sales | series" [categoryXField]="byIndex" [valueYField]="byValue" [fillOpacity]="salesType() === 'area' ? 0.3 : 0" [lineStrokeWidth]="2" />
                                    }
                                </p-chart-svg>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="stock">
                                <p-chart-svg class="spark" role="img" [attr.aria-label]="row.stock | seriesLabel: 'Stock, 30 days'" [height]="32" [animation]="false">
                                    <p-chart-accessibility [enabled]="false" />
                                    <p-chart-y-axis [visible]="false" [min]="0" [max]="400" />
                                    <p-chart-line [data]="row.stock" [categoryXField]="byIndex" [valueYField]="byValue" color="var(--p-teal-500)" [fillOpacity]="0.3" [lineStrokeWidth]="2" />
                                </p-chart-svg>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="margin">
                                <p-chart-svg class="spark" role="img" [attr.aria-label]="row.margin | seriesLabel: 'Margin' : percent" [height]="32" [animation]="false">
                                    <p-chart-accessibility [enabled]="false" />
                                    <p-chart-bar [data]="row.margin | series" [categoryXField]="byIndex" [valueYField]="byValue" [color]="bySign" [categoryGap]="0.2" />
                                </p-chart-svg>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="results">
                                <p-chart-svg class="spark" role="img" [attr.aria-label]="row.results | winLossLabel: 'Weekly results'" [height]="32" [animation]="false">
                                    <p-chart-accessibility [enabled]="false" />
                                    <p-chart-y-axis [visible]="false" [min]="-1" [max]="1" />
                                    <p-chart-bar [data]="row.results | series" [categoryXField]="byIndex" [valueYField]="byValue" [color]="bySign" [categoryGap]="0.25" />
                                </p-chart-svg>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="regions">
                                <p-chart-svg class="spark" role="img" [attr.aria-label]="regionsLabel(row.regions)" [height]="32" [animation]="false">
                                    <p-chart-accessibility [enabled]="false" />
                                    <p-chart-x-axis [visible]="false" [min]="0" [max]="100" />
                                    <p-chart-bar [data]="row.regions" [categoryYField]="byIndex" [valueXField]="byValue" [categoryGap]="0.2" />
                                </p-chart-svg>
                            </p-data-grid-cell>
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    styles: \`
        .spark {
            display: flex;
            align-items: center;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SparklinesDemo {
    readonly accounts = createAccounts(50_000);
    readonly salesType = signal<SalesShape>('line');
    readonly salesTypes: { label: string; value: SalesShape }[] = [
        { label: 'Line', value: 'line' },
        { label: 'Area', value: 'area' },
        { label: 'Columns', value: 'column' }
    ];
    readonly percent = (value: number) => \`\${value}%\`;
    readonly byIndex = byIndex;
    regionsLabel(visits: number[]): string {
        return \`Visits by region: \${visits.map((value, i) => \`\${REGIONS[i]} \${value}\`).join(', ')}\`;
    }
    readonly byValue = byValue;
    readonly bySign = ({ datum }: { datum: number }) => (datum < 0 ? 'var(--p-red-500)' : datum > 0 ? 'var(--p-green-500)' : 'var(--p-surface-400)');
}`
    };
}
