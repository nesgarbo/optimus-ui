import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgExamplesRetailDemandForecastDemo } from '../../demos/examples-retail-demand-forecast-demo';

@Component({
    selector: 'dg-examples-demand-forecast-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgExamplesRetailDemandForecastDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-demand-forecast-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="demand-forecast-try-it">Try it</h3>
            <ol>
                <li>Read the chart in a row: solid line for sales, dashed line for the forecast, shaded band for the range.</li>
                <li>Retrain the model: forecasts stream in and the changed cells flash.</li>
                <li>Type an override into a row; a value out of range is refused with the reason.</li>
                <li>Undo the override with Ctrl or Cmd with Z, even during a retrain.</li>
            </ol>
            <h3 id="demand-forecast-how-it-is-built">How it is built</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/grouping'" fragment="overview" class="doc-link">Grouping</a> and <a [routerLink]="'/datagrid/grouping'" fragment="aggregates" class="doc-link">aggregates</a> for the error by category and region.</li>
                <li><a [routerLink]="'/datagrid/more'" fragment="charts" class="doc-link">Charts</a> for the forecast in the cells.</li>
                <li>Live data for the retrain.</li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="undo-redo" class="doc-link">Undo and redo</a> for the overrides.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExamplesDemandForecastDoc {
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { columnResizePlugin, type DataGridCellEditEvent, DataGridGroupLabelUI, DataGridParts, DataGridRoot, DataGridSortIconsUI, DataGridUIModule, editingPlugin, exportPlugin, flashPlugin, groupPlugin, historyPlugin, liveDataPlugin } from '@openng/optimus-ui/datagrid';
import { ChartAccessibility, ChartLine, ChartRange, ChartSvg, ChartYAxis } from '@openng/optimus-ui/charts';
import { byIndex, byValue, SeriesPipe } from '../data/series';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { ProgressBar } from '@openng/optimus-ui/progressbar';
import { Select } from '@openng/optimus-ui/select';
import { Tag } from '@openng/optimus-ui/tag';
import { FrameMeter } from '../data/frame-meter';
import { pick } from '../data/people';
import { seededRandom } from '../data/random';

type Risk = 'Stock-out' | 'At risk' | 'Healthy' | 'Overstock';

interface Forecast {
    id: number;
    sku: string;
    product: string;
    category: string;
    region: string;
    store: string;
    actual: Float32Array;
    forecast: Float32Array;
    low: Float32Array;
    high: Float32Array;
    nextWeek: number;
    override: number | null;
    mape: number;
    bias: number;
    onHand: number;
    daysCover: number;
    risk: Risk;
    chartLabel: string;
    level: number;
    phase: number;
    skill: number;
    lean: number;
}

const CATEGORIES: Record<string, readonly string[]> = {
    Produce: ['Gala apples 1 kg', 'Bananas bunch', 'Baby spinach 200 g', 'Vine tomatoes 500 g', 'Avocados 2 pack', 'Red onions 1 kg'],
    Dairy: ['Whole milk 2 L', 'Greek yogurt 500 g', 'Aged cheddar 300 g', 'Salted butter 250 g', 'Oat drink 1 L', 'Free range eggs 12'],
    Bakery: ['Sourdough loaf', 'Seeded rolls 6 pack', 'Croissants 4 pack', 'Wholemeal bread', 'Bagels 5 pack', 'Rye crispbread'],
    Frozen: ['Garden peas 1 kg', 'Margherita pizza', 'Vanilla ice cream 1 L', 'Fish fillets 400 g', 'Berry mix 500 g', 'Veggie burgers 4'],
    Beverages: ['Sparkling water 6 pack', 'Orange juice 1 L', 'Cold brew coffee', 'Green tea 40 bags', 'Lemonade 1.5 L', 'Ginger beer 4 pack'],
    Pantry: ['Penne pasta 500 g', 'Basmati rice 1 kg', 'Chopped tomatoes 400 g', 'Rolled oats 1 kg', 'Olive oil 750 ml', 'Peanut butter 340 g'],
    Household: ['Dish soap 750 ml', 'Paper towels 6 roll', 'Laundry pods 30', 'Bin bags 20', 'Kitchen foil 30 m', 'Glass cleaner'],
    'Personal care': ['Toothpaste 100 ml', 'Shampoo 400 ml', 'Hand soap 300 ml', 'Body lotion 250 ml', 'Deodorant 150 ml', 'Cotton pads 80']
};
const BRANDS = ['Greenfield', 'Harvest Row', 'Brightdale', 'Oakmere', 'Fernway'];
const REGIONS = ['North', 'South', 'East', 'West', 'Central'];
const TOWNS = ['Millbrook', 'Harlow Ridge', 'Ashford Vale', 'Kestrel Bay', 'Linden Park', 'Stonebridge', 'Willow Cross', 'Elmstead', 'Fairhaven', 'Redmoor', 'Brackenford', 'Northgate'];
const STORES_PER_REGION = 24;
const SKUS = 250;
const WEEKS_BEHIND = 12;
const WEEKS = 20;
const TICK_MS = 100;
const TICK_SIZE = 1_000;

function riskOf(onHand: number, plan: number): { daysCover: number; risk: Risk } {
    const daysCover = Math.round((onHand / Math.max(plan / 7, 0.1)) * 10) / 10;

    return { daysCover, risk: daysCover < 3 ? 'Stock-out' : daysCover < 7 ? 'At risk' : daysCover > 35 ? 'Overstock' : 'Healthy' };
}

function predict(row: Forecast, random: () => number): Forecast {
    const forecast = new Float32Array(WEEKS);
    const low = new Float32Array(WEEKS);
    const high = new Float32Array(WEEKS);
    let error = 0;
    let over = 0;
    let sold = 0;

    for (let k = 0; k < WEEKS; k++) {
        const season = row.level * (1 + 0.25 * Math.sin((k + row.phase) / 2.2));
        const value = Math.max(0, Math.round(season * (1 + row.lean) * (1 + (random() - 0.5) * row.skill)));
        const spread = value * (0.08 + row.skill * 0.6) * (1 + Math.max(0, k - WEEKS_BEHIND + 1) * 0.12);

        forecast[k] = value;
        low[k] = Math.max(0, Math.round(value - spread));
        high[k] = Math.round(value + spread);

        if (k < WEEKS_BEHIND) {
            error += Math.abs(row.actual[k] - value) / Math.max(row.actual[k], 1);
            over += value - row.actual[k];
            sold += row.actual[k];
        }
    }

    const nextWeek = forecast[WEEKS_BEHIND];
    const mape = Math.round((error / WEEKS_BEHIND) * 1000) / 10;
    const bias = Math.round((over / Math.max(sold, 1)) * 1000) / 10;

    return {
        ...row,
        forecast,
        low,
        high,
        nextWeek,
        mape,
        bias,
        ...riskOf(row.onHand, row.override ?? nextWeek),
        chartLabel: \`Weekly units: last actual \${row.actual[WEEKS_BEHIND - 1]}, next week forecast \${nextWeek}, band \${low[WEEKS_BEHIND]} to \${high[WEEKS_BEHIND]}\`
    };
}

function createForecasts(): Forecast[] {
    const random = seededRandom(61);
    const categories = Object.keys(CATEGORIES);
    const skus = Array.from({ length: SKUS }, (_, i) => {
        const category = categories[i % categories.length];

        return { sku: \`\${category.slice(0, 3).toUpperCase()}-\${String(10_001 + i)}\`, product: \`\${pick(random, BRANDS)} \${pick(random, CATEGORIES[category])}\`, category, level: 20 + random() * 260 };
    });
    const stores = Array.from({ length: REGIONS.length * STORES_PER_REGION }, (_, i) => ({ store: \`Store \${String(i + 1).padStart(3, '0')} \${pick(random, TOWNS)}\`, region: REGIONS[Math.floor(i / STORES_PER_REGION)], size: 0.4 + random() * 1.2 }));
    const rows: Forecast[] = [];

    for (const store of stores) {
        for (const sku of skus) {
            const level = sku.level * store.size;
            const phase = random() * 12;
            const actual = new Float32Array(WEEKS_BEHIND);

            for (let k = 0; k < WEEKS_BEHIND; k++) actual[k] = Math.max(0, Math.round(level * (1 + 0.25 * Math.sin((k + phase) / 2.2)) * (1 + (random() - 0.5) * 0.3)));

            const row = {
                id: rows.length + 1,
                sku: sku.sku,
                product: sku.product,
                category: sku.category,
                region: store.region,
                store: store.store,
                actual,
                override: null,
                onHand: Math.round(level * (random() < 0.08 ? random() * 0.4 : 0.3 + random() * 4.5)),
                level,
                phase,
                skill: 0.15 + random() * 0.35,
                lean: (random() - 0.5) * 0.3
            } as Forecast;

            rows.push(predict(row, random));
        }
    }

    return rows;
}

@Component({
    selector: 'data-grid-demand-forecast-demo',
    imports: [
        ChartAccessibility,
        ChartLine,
        ChartRange,
        ChartSvg,
        ChartYAxis,
        SeriesPipe,
        DataGridGroupLabelUI,
        DataGridParts,
        DataGridUIModule,
        FormsModule,
        ButtonDirective,
        ProgressBar,
        Select,
        Tag,
        FrameMeter,
        DataGridSortIconsUI
    ],
    standalone: true,
    template: \`
        <p-data-grid-root
            #grid="pDataGrid"
            [data]="rows"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="Demand forecast by product and store"
            [prepareKeys]="true"
            [groupRowsBy]="grouping()"
            [stickyGroupRows]="true"
            editMode="cell"
            [validate]="validate"
            [rowClassName]="rowClass"
            [resizableColumns]="true"
            density="compact"
            (cellEdit)="onCellEdit($event)"
        >
            <p-data-grid-toolbar-ui fileName="demand-forecast">
                <button pButton type="button" class="feed" [severity]="running() ? 'secondary' : 'contrast'" [outlined]="running()" [attr.data-running]="running()" (click)="toggle()">
                    @if (running()) {
                        <i class="pi pi-pause" aria-hidden="true"></i>
                    } @else {
                        <i class="pi pi-play" aria-hidden="true"></i>
                    }
                    {{ running() ? 'Pause retraining' : progress() > 0 ? 'Resume retraining' : 'Retrain model' }}
                </button>
                <button pButton type="button" severity="secondary" [outlined]="true" [disabled]="!grid.canUndo()" (click)="grid.undo()"><i class="pi pi-undo" aria-hidden="true"></i> Undo</button>
                <button pButton type="button" severity="secondary" [outlined]="true" [disabled]="!grid.canRedo()" (click)="grid.redo()"><i class="pi pi-refresh" aria-hidden="true"></i> Redo</button>
                <span class="switch">
                    <span id="demand-forecast-group-by">Group by</span>
                    <p-select [options]="groupings" optionLabel="label" optionValue="value" [ngModel]="grouping().join(',')" (ngModelChange)="setGrouping($event)" ariaLabelledBy="demand-forecast-group-by" appendTo="body" />
                </span>
            </p-data-grid-toolbar-ui>
            <div class="model">
                <span class="version" role="status"
                    >Model <b>v{{ version() }}</b
                    >{{ progress() > 0 ? ', v' + (version() + 1) + ' at ' + percent(progress()) : '' }}, <b>{{ overrides() }}</b> planner overrides, <b>{{ stockOuts() }}</b> stock-outs</span
                >
                <p-progressbar class="retrain" [class.idle]="progress() === 0" [attr.aria-hidden]="progress() === 0 ? 'true' : null" [value]="progress()" [showValue]="false" aria-label="Retraining progress" />
                <data-grid-frame-meter [rate]="running() ? rate() : undefined" rateLabel="forecasts/s" />
            </div>
            <p-data-grid-table-container [style.height]="'var(--demo-grid-height, 560px)'">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-column-group-cell [colSpan]="1">Item</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="5">Forecast</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="3">Stock</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="4">Where</p-data-grid-column-group-cell>
                        </p-data-grid-thead-row>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="product" [width]="220" frozen="start">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Product</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="forecast" [width]="200" [sortable]="false" [exportable]="false"><p-data-grid-thead-title>Sales and forecast</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="nextWeek" dataType="number" [width]="152" aggregate="sum" [valueFormatter]="units" align="end">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Next week</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="override" dataType="number" [width]="120" [editable]="true" [aggregate]="countSet" align="end"><p-data-grid-thead-title>Override</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="mape" dataType="number" [width]="120" aggregate="avg" [valueFormatter]="pct" align="end">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>MAPE</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="bias" dataType="number" [width]="114" aggregate="avg" [valueFormatter]="signed" align="end">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Bias</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="onHand" dataType="number" [width]="136" aggregate="sum" [valueFormatter]="units" align="end">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>On hand</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="daysCover" dataType="number" [width]="124" aggregate="avg" [valueFormatter]="days" align="end">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Cover</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="risk" [width]="120">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Risk</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="sku" [width]="110">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>SKU</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [width]="120">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="region" [width]="100">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Region</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="store" [width]="180">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Store</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            @for (field of grid.renderedColumns(); track $index) {
                                @switch (field) {
                                    @case ('forecast') {
                                        <p-data-grid-cell [field]="field">
                                            <p-chart-svg class="spark" role="img" [attr.aria-label]="row.chartLabel" [height]="28" [animation]="false">
                                                <p-chart-accessibility [enabled]="false" />
                                                <p-chart-y-axis [visible]="false" />
                                                <p-chart-range color="var(--band-color)" [fillOpacity]="0.35">
                                                    <p-chart-line [data]="row.low | series" [categoryXField]="byIndex" [valueYField]="byValue" color="var(--band-color)" [lineStrokeWidth]="0.5" />
                                                    <p-chart-line [data]="row.high | series" [categoryXField]="byIndex" [valueYField]="byValue" color="var(--band-color)" [lineStrokeWidth]="0.5" />
                                                </p-chart-range>
                                                <p-chart-line [data]="row.forecast | series" [categoryXField]="byIndex" [valueYField]="byValue" color="var(--forecast-color)" [lineDash]="[3, 2]" [lineStrokeWidth]="1.25" />
                                                <p-chart-line [data]="row.actual | series" [categoryXField]="byIndex" [valueYField]="byValue" color="var(--actual-color)" [lineStrokeWidth]="1.75" />
                                            </p-chart-svg>
                                        </p-data-grid-cell>
                                    }
                                    @case ('override') {
                                        <p-data-grid-cell [field]="field">
                                            <p-data-grid-cell-editor field="override">
                                                <p-data-grid-cell-editor-display #overrideView="pDataGridCellEditorDisplay">
                                                    @if (overrideView.value() == null) {
                                                        <span class="model-value">model</span>
                                                    } @else {
                                                        <b class="planned">{{ units(overrideView.value()) }}</b>
                                                    }
                                                </p-data-grid-cell-editor-display>
                                            </p-data-grid-cell-editor>
                                        </p-data-grid-cell>
                                    }
                                    @case ('bias') {
                                        <p-data-grid-cell [field]="field">
                                            <span class="bias" [attr.data-lean]="row.bias > 5 ? 'over' : row.bias < -5 ? 'under' : null">{{ signed(row.bias) }}</span>
                                        </p-data-grid-cell>
                                    }
                                    @case ('risk') {
                                        <p-data-grid-cell [field]="field"><p-tag [value]="row.risk" [severity]="severity[row.risk]" /></p-data-grid-cell>
                                    }
                                    @default {
                                        <p-data-grid-cell [field]="field" />
                                    }
                                }
                            }
                        </p-data-grid-row>
                        <ng-template pDataGridGroupRowDef>
                            <p-data-grid-group-row><p-data-grid-group-label-ui /></p-data-grid-group-row>
                        </ng-template>
                    </p-data-grid-tbody>
                    <p-data-grid-empty-tbody>
                        <ng-template pDataGridEmptyDef let-filtered="filtered">{{ filtered ? 'No products match the search and filters' : 'No forecasts yet' }}</ng-template>
                    </p-data-grid-empty-tbody>
                    <p-data-grid-footer-row>Chain</p-data-grid-footer-row>
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-status-bar-ui />
        </p-data-grid-root>
    \`,
    styles: \`
        .spark {
            display: flex;
            align-items: center;
            --actual-color: light-dark(#1d4ed8, #93c5fd);
            --forecast-color: light-dark(#b45309, #fbbf24);
            --band-color: light-dark(#fcd34d, #92400e);
        }
        :host {
            font-variant-numeric: tabular-nums;
        }
        .switch {
            display: inline-flex;
            align-items: center;
            gap: 0.4rem;
        }
        .model {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.5rem 1rem;
            padding: 0.5rem 0.75rem;
            border-bottom: 1px solid var(--p-data-grid-border-color);
            font-size: 0.875rem;
            color: var(--p-data-grid-muted-text-color);
        }
        .model .version {
            flex: 1 1 16rem;
            min-inline-size: 0;
        }
        .feed {
            min-inline-size: 11.5rem;
        }
        .model b {
            font-weight: 600;
            color: var(--p-data-grid-text-color);
        }
        .retrain {
            flex: 0 1 10rem;
            --p-progressbar-height: 0.375rem;
        }
        .retrain.idle {
            visibility: hidden;
        }
        .model data-grid-frame-meter {
            margin-inline-start: auto;
        }
        .model-value {
            color: var(--p-data-grid-muted-text-color);
            font-style: italic;
        }
        .planned {
            font-weight: 600;
            color: light-dark(#6d28d9, #c4b5fd);
        }
        .bias[data-lean='over'] {
            color: light-dark(#92400e, #fcd34d);
        }
        .bias[data-lean='under'] {
            color: light-dark(#1e40af, #93c5fd);
        }
        :host ::ng-deep .stock-out [data-part='cell'][data-field='product'] {
            box-shadow: inset 3px 0 0 light-dark(#dc2626, #f87171);
        }
        :host ::ng-deep .overridden [data-part='cell'][data-field='product'] {
            box-shadow: inset 3px 0 0 light-dark(#7c3aed, #a78bfa);
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DemandForecastDemo {
    readonly plugins = [columnResizePlugin(), editingPlugin(), groupPlugin({ defaultExpandedDepth: -1 }), liveDataPlugin({ pauseButton: true }), flashPlugin(), historyPlugin(), exportPlugin()];
    readonly byIndex = byIndex;
    readonly byValue = byValue;

    private readonly grid = viewChild.required<DataGridRoot>('grid');
    private readonly random = seededRandom(7);
    private readonly current = new Map<number, Forecast>();
    private timer: ReturnType<typeof setInterval> | null = null;
    private cursor = 0;
    private counted = 0;
    private since = 0;

    readonly rows: Forecast[] = createForecasts();
    readonly running = signal(false);
    readonly version = signal(14);
    readonly progress = signal(0);
    readonly rate = signal(0);
    readonly overrides = signal(0);
    readonly stockOuts = signal(0);
    readonly grouping = signal<readonly string[]>(['category', 'region']);
    readonly groupings = [
        { label: 'Category, region', value: 'category,region' },
        { label: 'Region, category', value: 'region,category' },
        { label: 'Risk', value: 'risk' },
        { label: 'Nothing', value: '' }
    ];
    readonly severity: Record<Risk, 'danger' | 'warn' | 'success' | 'info'> = { 'Stock-out': 'danger', 'At risk': 'warn', Healthy: 'success', Overstock: 'info' };
    private readonly whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
    readonly units = (value: unknown) => (value == null || value === '' ? '' : this.whole.format(Number(value)));
    readonly pct = (value: unknown) => (value == null ? '' : \`\${Number(value).toFixed(1)}%\`);
    readonly signed = (value: unknown) => (value == null ? '' : \`\${Number(value) > 0 ? '+' : ''}\${Number(value).toFixed(1)}%\`);
    readonly days = (value: unknown) => (value == null ? '' : \`\${Number(value).toFixed(1)} d\`);
    readonly countSet = (values: readonly unknown[]) => values.filter((value) => value != null).length;
    readonly percent = (value: number) => \`\${Math.round(value)}%\`;
    readonly rowClass = (data: unknown) => {
        const row = data as Forecast;

        return row.risk === 'Stock-out' ? 'stock-out' : row.override != null ? 'overridden' : undefined;
    };
    readonly validate = (value: unknown, row: unknown, field: string): string | null => {
        if (field !== 'override' || value == null || value === '') return null;

        const limit = Math.max(50, (row as Forecast).nextWeek * 5);

        return typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > limit ? \`An override is a whole number of units from 0 to \${this.whole.format(limit)}, five times the model's forecast\` : null;
    };

    constructor() {
        for (const row of this.rows) this.current.set(row.id, row);

        this.count();
        inject(DestroyRef).onDestroy(() => this.stop());
    }

    setGrouping(value: string): void {
        this.grouping.set(value ? value.split(',') : []);
    }

    toggle(): void {
        if (this.running()) this.stop();
        else this.start();
    }

    onCellEdit(event: DataGridCellEditEvent): void {
        const update: Forecast[] = [];

        for (const change of event.changes) {
            const row = this.current.get(change.key as number);

            if (!row) continue;

            const override = change.value == null || change.value === '' ? null : Number(change.value);
            const next = { ...row, override, ...riskOf(row.onHand, override ?? row.nextWeek) };

            this.current.set(next.id, next);
            update.push(next);
        }

        this.grid().applyTransaction({ update });
        this.count();
    }

    private count(): void {
        let overrides = 0;
        let stockOuts = 0;

        for (const row of this.current.values()) {
            if (row.override != null) overrides++;

            if (row.risk === 'Stock-out') stockOuts++;
        }

        this.overrides.set(overrides);
        this.stockOuts.set(stockOuts);
    }

    private start(): void {
        this.running.set(true);
        this.since = performance.now();
        this.counted = 0;
        this.timer = setInterval(() => {
            const update: Forecast[] = [];
            const end = Math.min(this.rows.length, this.cursor + TICK_SIZE);

            for (let i = this.cursor; i < end; i++) {
                const row = this.current.get(((i * 7919) % this.rows.length) + 1)!;
                const next = predict({ ...row, skill: Math.max(0.04, row.skill * (0.7 + this.random() * 0.2)), lean: row.lean * 0.5 }, this.random);

                this.current.set(next.id, next);
                update.push(next);
            }

            this.cursor = end;
            this.grid()
                .applyTransactionAsync({ update })
                .catch(() => undefined);
            this.counted += update.length;
            this.progress.set((this.cursor / this.rows.length) * 100);

            const elapsed = (performance.now() - this.since) / 1000;

            if (elapsed >= 1) {
                this.rate.set(Math.round(this.counted / elapsed));
                this.counted = 0;
                this.since = performance.now();
            }

            if (this.cursor >= this.rows.length) {
                this.cursor = 0;
                this.progress.set(0);
                this.version.update((version) => version + 1);
                this.count();
                this.stop();
            }
        }, TICK_MS);
    }

    private stop(): void {
        if (this.timer !== null) clearInterval(this.timer);

        this.timer = null;
        this.running.set(false);
        this.rate.set(0);
    }
}`
    };
}
