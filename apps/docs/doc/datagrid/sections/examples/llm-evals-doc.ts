import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgExamplesAiLlmEvalsDemo } from '../../demos/examples-ai-llm-evals-demo';

@Component({
    selector: 'dg-examples-llm-evals-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgExamplesAiLlmEvalsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-llm-evals-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="llm-evals-try-it">Try it</h3>
            <ol>
                <li>Press Resume the run, then group by model for the average score, latency and cost.</li>
                <li>Turn on Regressions only to keep the samples that scored lower than in the run before.</li>
                <li>Double click a Verdict cell and pick Pass, Partial or Fail; the model's averages follow.</li>
                <li>Turn on Scorecard (pivot) to see model by dataset.</li>
            </ol>
            <h3 id="llm-evals-how-it-is-built">How it is built</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/grouping'" fragment="overview" class="doc-link">Grouping</a> for the model averages.</li>
                <li><a [routerLink]="'/datagrid/pivot'" fragment="overview" class="doc-link">Pivot</a> for the scorecard.</li>
                <li>Live data for the run.</li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="cell" class="doc-link">Editing</a> for the verdict labels.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExamplesLlmEvalsDoc {
    readonly demo0: Code = {
        typescript: `import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { columnResizePlugin, type DataGridCellEditEvent, DataGridParts, type DataGridPivotColumnField, type DataGridPivotValue, DataGridRoot, DataGridRowToggleIconsUI, type DataGridSelection, DataGridSortIconsUI, DataGridUIModule, editingPlugin, EMPTY_SELECTION, exportPlugin, flashPlugin, groupPlugin, historyPlugin, liveDataPlugin, pivotPlugin, revealTruncatedPlugin } from '@openng/optimus-ui/datagrid';
import { ChartAccessibility, ChartLine, ChartSvg, ChartTooltip, ChartTooltipDef, ChartYAxis } from '@openng/optimus-ui/charts';
import { byIndex, byValue, SeriesLabelPipe, SeriesPipe } from '../data/series';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { Tag } from '@openng/optimus-ui/tag';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { pick } from '../data/people';
import { seededRandom } from '../data/random';

type Verdict = 'Pass' | 'Partial' | 'Fail';

interface EvalSample {
    id: number;
    run: string;
    dataset: string;
    model: string;
    task: string;
    prompt: string;
    expected: string;
    output: string;
    verdict: Verdict;
    score: number;
    history: Float32Array;
    delta: number;
    latency: number;
    tokensIn: number;
    tokensOut: number;
    cost: number;
    judge: string;
}

const SAMPLES = 60_000;
const MODELS = ['Orion 7B', 'Orion 34B', 'Kestrel Mini', 'Kestrel Pro', 'Halcyon 2', 'Marlin Instruct'];
const DATASETS = ['Customer support', 'Code review', 'Legal summaries', 'Math word problems', 'Product QA'];
const TASKS = ['classification', 'extraction', 'summary', 'reasoning', 'rewrite'];
const JUDGES = ['Rubric judge v3', 'Exact match', 'Pairwise judge'];
const PROMPTS = [
    'A customer writes that their order arrived with a cracked lid and asks what to do next. Reply with the refund policy in two sentences.',
    'Review this pull request for a missing guard in the retry loop and explain the fix in one paragraph.',
    'Summarize the indemnification clause in plain language for a non-lawyer.',
    'A train leaves at 09:10 and travels 180 km at 90 km/h. When does it arrive? Show the steps.',
    'Does the Aurin Van 80 have a heated steering wheel? Answer from the product sheet only.',
    'Classify this ticket as billing, shipping or technical and give the reason.',
    'Extract the dates, amounts and party names from the paragraph as JSON.',
    'Rewrite the release note so a first-time user understands it.'
];
const OUTPUTS = [
    'Refund issued within five business days; a prepaid return label is attached.',
    'The loop retries on an empty response; guard it before the parse and log the attempt.',
    'If one side is sued because of the other side, the other side pays the costs.',
    'Two hours: arrival at 11:10.',
    'Yes, on the Comfort trim and above.',
    'Shipping: the customer asks where the parcel is.',
    '{"dates": ["2026-10-31"], "amounts": [1250], "parties": ["Harbor & Vale"]}',
    'You can now undo a deleted row from the toolbar.'
];
const TICK_MS = 100;
const ARRIVALS = 25;
const RUN_SIZE = 12_000;
const COST_PER_1K = [0.0004, 0.0018, 0.0003, 0.0022, 0.0012, 0.0009];

function sample(id: number, random: () => number, run: string): EvalSample {
    const modelIndex = Math.floor(random() * MODELS.length);
    const strength = 0.55 + modelIndex * 0.06 + (random() - 0.5) * 0.2;
    const history = new Float32Array(8);
    let level = Math.round(Math.max(5, Math.min(100, strength * 100 + (random() - 0.5) * 40)));

    for (let k = 0; k < 8; k++) {
        level = Math.max(0, Math.min(100, level + (random() - 0.45) * 14));
        history[k] = Math.round(level);
    }

    const score = history[7];
    const promptIndex = Math.floor(random() * PROMPTS.length);
    const tokensIn = 60 + Math.floor(random() * 900);
    const tokensOut = 20 + Math.floor(random() * 400);

    return {
        id,
        run,
        dataset: pick(random, DATASETS),
        model: MODELS[modelIndex],
        task: pick(random, TASKS),
        prompt: PROMPTS[promptIndex],
        expected: OUTPUTS[promptIndex],
        output: score > 60 ? OUTPUTS[promptIndex] : \`\${OUTPUTS[promptIndex].slice(0, 30)}... (diverges)\`,
        verdict: score >= 75 ? 'Pass' : score >= 45 ? 'Partial' : 'Fail',
        score,
        history,
        delta: Math.round(score - history[6]),
        latency: Math.round(180 + (modelIndex + 1) * 90 + random() * 900),
        tokensIn,
        tokensOut,
        cost: Math.round(((tokensIn + tokensOut * 3) / 1000) * COST_PER_1K[modelIndex] * 1_000_000) / 1_000_000,
        judge: pick(random, JUDGES)
    };
}

function createSamples(count: number): EvalSample[] {
    const random = seededRandom(61);
    const rows = new Array<EvalSample>(count);

    for (let i = 0; i < count; i++) rows[i] = sample(i + 1, random, \`run-\${String(2040 + Math.floor(i / 12_000)).padStart(4, '0')}\`);

    return rows;
}

@Component({
    selector: 'data-grid-llm-evals-demo',
    imports: [
        ChartAccessibility,
        ChartLine,
        ChartSvg,
        ChartTooltip,
        ChartTooltipDef,
        ChartYAxis,
        SeriesLabelPipe,
        SeriesPipe,
        DataGridRowToggleIconsUI,
        DataGridSortIconsUI,
        DataGridParts,
        DataGridUIModule,
        ButtonDirective,
        Select,
        Tag,
        ToggleSwitch,
        FormsModule,
        DecimalPipe
    ],
    standalone: true,
    template: \`
        <p-data-grid-root
            [plugins]="plugins"
            #grid="pDataGrid"
            [data]="visible()"
            dataKey="id"
            ariaLabel="Language model evaluation runs"
            [prepareKeys]="true"
            liveSort="deferred"
            editMode="cell"
            [validate]="validate"
            (cellEdit)="onCellEdit($event)"
            selectionMode="multiple"
            selectionUnit="range"
            [(selection)]="selection"
            [groupRowsBy]="grouped() ? ['model'] : []"
            [stickyGroupRows]="true"
            [(pivotMode)]="pivot"
            [(pivotRows)]="pivotRows"
            [(pivotColumns)]="pivotColumns"
            [(pivotValues)]="pivotValues"
            [revealTruncated]="true"
            [resizableColumns]="true"
            density="compact"
        >
            <p-data-grid-toolbar-ui fileName="evals">
                <button pButton type="button" size="small" class="feed" [severity]="running() ? 'secondary' : 'contrast'" [outlined]="running()" [attr.data-running]="running()" (click)="toggle()">
                    @if (running()) {
                        <i class="pi pi-pause" aria-hidden="true"></i>
                    } @else {
                        <i class="pi pi-play" aria-hidden="true"></i>
                    }
                    {{ running() ? 'Pause the run' : 'Resume the run' }}
                </button>
                <label class="switch" for="llm-evals-grouped"><p-toggleswitch inputId="llm-evals-grouped" [ngModel]="grouped()" [disabled]="pivot()" (ngModelChange)="grouped.set($event)" /> Group by model</label>
                <label class="switch" for="llm-evals-pivot"><p-toggleswitch inputId="llm-evals-pivot" [ngModel]="pivot()" (ngModelChange)="pivot.set($event)" /> Scorecard (pivot)</label>
                <label class="switch" for="llm-evals-regressions"><p-toggleswitch inputId="llm-evals-regressions" [ngModel]="regressions()" (ngModelChange)="regressions.set($event)" /> Regressions only</label>
                <button pButton type="button" size="small" severity="secondary" [outlined]="true" (click)="grid.undo()"><i class="pi pi-undo" aria-hidden="true"></i> Undo</button>
                <button pButton type="button" size="small" severity="secondary" [outlined]="true" (click)="grid.redo()"><i class="pi pi-refresh" aria-hidden="true"></i> Redo</button>
                <span class="rate" role="status">
                    <b>{{ judged() }}</b> samples judged in <b>{{ run() }}</b>
                </span>
            </p-data-grid-toolbar-ui>
            @if (pivot()) {
                <p-data-grid-pivot-panel-ui />
            }
            <p-data-grid-table-container [style.height]="'var(--demo-grid-height, 540px)'">
                <p-data-grid-new-rows />
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-column-group-cell [colSpan]="5">Sample</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="6">Judgement</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="4">Cost</p-data-grid-column-group-cell>
                        </p-data-grid-thead-row>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="id" dataType="number" [width]="130">
                                <p-data-grid-sort><p-data-grid-thead-title>Sample</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="model" [width]="130">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Model</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="dataset" [width]="150">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Dataset</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="task" [width]="110">
                                <p-data-grid-sort><p-data-grid-thead-title>Task</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="prompt" [width]="260"><p-data-grid-thead-title>Prompt</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="verdict" [width]="130" [editable]="true">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Verdict</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="score" dataType="number" [width]="130" aggregate="avg" [valueFormatter]="whole">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Score</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="delta" dataType="number" [width]="156" [valueFormatter]="signed">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>vs last run</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="history" [width]="120" [sortable]="false" [exportable]="false"><p-data-grid-thead-title>Last 8 runs</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="output" [width]="260"><p-data-grid-thead-title>Output</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="judge" [width]="140"><p-data-grid-thead-title>Judge</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="latency" dataType="number" [width]="100" aggregate="avg" [valueFormatter]="ms">
                                <p-data-grid-sort><p-data-grid-thead-title>Latency</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="tokensIn" dataType="number" [width]="90" aggregate="sum">
                                <p-data-grid-sort><p-data-grid-thead-title>In</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="tokensOut" dataType="number" [width]="90" aggregate="sum">
                                <p-data-grid-sort><p-data-grid-thead-title>Out</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="cost" dataType="number" [width]="110" aggregate="sum" [valueFormatter]="dollars" align="end">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Cost</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                    <p-data-grid-sort-priority />
                                </p-data-grid-sort>
                                <p-data-grid-column-menu-ui />
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                        <p-data-grid-pivot-header />
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            @for (field of grid.renderedColumns(); track $index) {
                                @switch (field) {
                                    @case ('verdict') {
                                        <p-data-grid-cell [field]="field">
                                            <p-data-grid-cell-editor field="verdict">
                                                <p-data-grid-cell-editor-display #verdictView="pDataGridCellEditorDisplay">
                                                    @let verdict = asVerdict(verdictView.value());
                                                    <p-tag [value]="verdict" [severity]="verdictTone[verdict]" />
                                                </p-data-grid-cell-editor-display>
                                                <p-data-grid-cell-editor-content #verdictEdit="pDataGridCellEditorContent">
                                                    <p-select class="label" [options]="verdictOptions" [ngModel]="verdictEdit.value()" (ngModelChange)="verdictEdit.set($event)" size="small" appendTo="body" ariaLabel="Verdict" />
                                                </p-data-grid-cell-editor-content>
                                            </p-data-grid-cell-editor>
                                        </p-data-grid-cell>
                                    }
                                    @case ('delta') {
                                        <p-data-grid-cell [field]="field">
                                            <span class="delta" [attr.data-sign]="row.delta > 0 ? 'up' : row.delta < 0 ? 'down' : null">{{ row.delta > 0 ? '+' : '' }}{{ row.delta }}</span>
                                        </p-data-grid-cell>
                                    }
                                    @case ('score') {
                                        <p-data-grid-cell [field]="field">
                                            <span class="score" [attr.data-verdict]="row.verdict">
                                                <b>{{ row.score }}</b>
                                                <span class="track" aria-hidden="true"><i [style.width.%]="row.score"></i></span>
                                            </span>
                                        </p-data-grid-cell>
                                    }
                                    @case ('history') {
                                        <p-data-grid-cell [field]="field">
                                            <p-chart-svg class="spark" role="img" [attr.aria-label]="row.history | seriesLabel: 'Score over the last eight runs'" [height]="28" [animation]="false">
                                                <p-chart-accessibility [enabled]="false" />
                                                <p-chart-y-axis [visible]="false" [min]="0" [max]="100" />
                                                <p-chart-line [data]="row.history | series" [categoryXField]="byIndex" [valueYField]="byValue" [lineStrokeWidth]="1.5" />
                                                <p-chart-tooltip [offsetY]="-6">
                                                    <ng-template pChartTooltipDef let-ctx>
                                                        <span class="reading">Score {{ ctx.value | number: '1.0-0' }}</span>
                                                    </ng-template>
                                                </p-chart-tooltip>
                                            </p-chart-svg>
                                        </p-data-grid-cell>
                                    }
                                    @default {
                                        <p-data-grid-cell [field]="field" />
                                    }
                                }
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
                    <p-data-grid-empty-tbody>
                        <ng-template pDataGridEmptyDef let-filtered="filtered">{{ filtered ? 'No samples match the search and filters' : 'No samples yet' }}</ng-template>
                    </p-data-grid-empty-tbody>
                    @if (!pivot()) {
                        <p-data-grid-footer-row>All samples</p-data-grid-footer-row>
                    }
                </p-data-grid-table>
            </p-data-grid-table-container>
            <div class="p-data-grid-part-ui p-data-grid-status-bar-ui" data-scope="datagrid" data-part="status-bar-ui" data-preset="primeone">
                <p-data-grid-status-bar>
                    <ng-template pDataGridStatusBarDef let-status>
                        <div class="p-data-grid-status" data-scope="datagrid" data-part="status">
                            <span class="p-data-grid-status-item tally" data-scope="datagrid" data-part="status-item" aria-live="off">
                                @for (batch of [arrived()]; track batch.tick) {
                                    <b class="count" [attr.data-grew]="batch.added > 0 ? '' : null">{{ status.rowCount | number }}</b>
                                    samples
                                    @if (batch.added > 0) {
                                        <span class="added">+{{ batch.added | number }}</span>
                                    }
                                }
                            </span>
                            @if (status.count > 0) {
                                <span class="p-data-grid-status-item" data-scope="datagrid" data-part="status-item">{{ status.count | number }} selected</span>
                                <span class="p-data-grid-status-item" data-scope="datagrid" data-part="status-item">Avg {{ status.avg | number: '1.0-2' }}</span>
                                <span class="p-data-grid-status-item" data-scope="datagrid" data-part="status-item">Sum {{ status.sum | number: '1.0-2' }}</span>
                            }
                        </div>
                    </ng-template>
                </p-data-grid-status-bar>
            </div>
        </p-data-grid-root>
    \`,
    styles: \`
        .reading {
            display: block;
            padding: 0.125rem 0.5rem;
            border: 1px solid var(--p-content-border-color);
            border-radius: 6px;
            font-size: 0.75rem;
            font-weight: 500;
            line-height: 1rem;
            font-variant-numeric: tabular-nums;
            white-space: nowrap;
            color: var(--p-text-color);
            background: var(--p-content-background);
            pointer-events: none;
        }
        .spark {
            display: flex;
            align-items: center;
        }
        :host {
            font-variant-numeric: tabular-nums;
        }

        .switch {
            display: inline-flex;
            align-items: center;
            gap: 0.5rem;
            font-size: 0.875rem;
        }
        .rate {
            flex: 1 1 12rem;
            min-inline-size: 0;
            font-size: 0.875rem;
            color: var(--p-data-grid-muted-text-color);
            text-align: end;
        }
        .rate b {
            font-variant-numeric: tabular-nums;
            font-weight: 500;
            color: var(--p-data-grid-text-color);
        }
        .tally {
            display: inline-flex;
            align-items: center;
            gap: 0.375rem;
        }
        .count {
            font-weight: 500;
            color: var(--p-data-grid-text-color);
            border-radius: 4px;
            padding: 0 0.25rem;
            margin-inline: -0.25rem;
        }
        .count[data-grew] {
            animation: grew 900ms ease-out;
        }
        .added {
            display: inline-flex;
            align-items: center;
            color: light-dark(var(--p-green-700), var(--p-green-400));
            animation: rise 900ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
        }
        @keyframes grew {
            from {
                background: color-mix(in srgb, var(--p-green-500) 16%, transparent);
            }
        }
        @keyframes rise {
            from {
                opacity: 0;
                transform: translateY(0.375rem);
            }
            25% {
                opacity: 1;
                transform: none;
            }
        }
        @media (prefers-reduced-motion: reduce) {
            .count[data-grew],
            .added {
                animation: none;
            }
        }
        .delta {
            font-variant-numeric: tabular-nums;
        }
        .delta[data-sign='up'] {
            color: light-dark(var(--p-green-700), var(--p-green-400));
        }
        .delta[data-sign='down'] {
            color: light-dark(var(--p-red-700), var(--p-red-400));
        }
        .label {
            line-height: normal;
        }
        .score {
            display: inline-flex;
            align-items: center;
            gap: 0.5rem;
            width: 100%;
            vertical-align: middle;
        }
        .score b {
            min-inline-size: 3ch;
            font-weight: 400;
            text-align: end;
            font-variant-numeric: tabular-nums;
        }
        .score .track {
            position: relative;
            flex: 1;
            height: 0.375rem;
            border-radius: 999px;
            background: light-dark(var(--p-surface-200), var(--p-surface-700));
            overflow: hidden;
        }
        .score i {
            position: absolute;
            inset: 0 auto 0 0;
            border-radius: inherit;
            background: light-dark(var(--p-surface-400), var(--p-surface-500));
        }
        .score[data-verdict='Partial'] i {
            background: var(--p-amber-500);
        }
        .score[data-verdict='Fail'] i {
            background: var(--p-red-500);
        }
        :host ::ng-deep .p-data-grid-toolbar {
            --p-button-padding-x: var(--p-button-sm-padding-x);
            --p-button-padding-y: var(--p-button-sm-padding-y);
            --p-button-font-size: var(--p-button-sm-font-size);
            --p-togglebutton-padding: var(--p-togglebutton-sm-padding);
            --p-togglebutton-font-size: var(--p-togglebutton-sm-font-size);
            --p-togglebutton-content-padding: var(--p-togglebutton-content-sm-padding);
            --p-inputtext-padding-x: var(--p-inputtext-sm-padding-x);
            --p-inputtext-padding-y: var(--p-inputtext-sm-padding-y);
            --p-inputtext-font-size: var(--p-inputtext-sm-font-size);
        }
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
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class LlmEvalsDemo {
    readonly plugins = [
        columnResizePlugin(),
        editingPlugin(),
        revealTruncatedPlugin(),
        groupPlugin({ defaultExpandedDepth: 1 }),
        pivotPlugin({ grandTotalRow: 'bottom', totalColumns: 'after' }),
        liveDataPlugin({ pauseButton: true }),
        flashPlugin(),
        historyPlugin(),
        exportPlugin()
    ];
    readonly byIndex = byIndex;
    readonly byValue = byValue;

    private readonly grid = viewChild.required<DataGridRoot>('grid');
    private readonly random = seededRandom(19);
    private timer: ReturnType<typeof setInterval> | null = null;
    private nextId = SAMPLES + 1;

    private readonly all = new Map<number, EvalSample>();
    readonly rows: EvalSample[] = createSamples(SAMPLES);
    readonly regressions = signal(false);
    readonly visible = computed<EvalSample[]>(() => {
        const samples = [...this.all.values()];

        return this.regressions() ? samples.filter((sample) => sample.delta < 0) : samples;
    });
    readonly verdicts: readonly Verdict[] = ['Pass', 'Partial', 'Fail'];
    readonly verdictOptions = [...this.verdicts];
    readonly verdictTone: Record<Verdict, 'success' | 'warn' | 'danger'> = { Pass: 'success', Partial: 'warn', Fail: 'danger' };
    readonly asVerdict = (value: unknown) => value as Verdict;
    readonly validate = (value: unknown, _row: unknown, field: string): string | null => (field === 'verdict' && !this.verdicts.includes(value as Verdict) ? 'A verdict is Pass, Partial or Fail' : null);
    readonly signed = (value: unknown) => (value == null ? '' : \`\${Number(value) > 0 ? '+' : ''}\${Number(value).toFixed(0)}\`);
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly running = signal(false);
    readonly grouped = signal(false);
    readonly pivot = signal(false);
    readonly pivotRows = signal<readonly string[]>(['model']);
    readonly pivotColumns = signal<readonly (string | DataGridPivotColumnField)[]>(['dataset']);
    readonly pivotValues = signal<readonly DataGridPivotValue[]>([
        { field: 'score', aggregation: 'avg' },
        { field: 'cost', aggregation: 'sum' }
    ]);
    readonly judged = signal(0);
    readonly arrived = signal({ tick: 0, added: 0 });
    private pending = 0;
    private pulse: ReturnType<typeof setInterval> | null = null;
    readonly run = signal('run-2045');
    private readonly money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', minimumFractionDigits: 4, maximumFractionDigits: 4 });
    readonly dollars = (value: unknown) => (value == null ? '' : this.money.format(Number(value)));
    readonly whole = (value: unknown) => (value == null ? '' : Number(value).toFixed(0));
    readonly ms = (value: unknown) => (value == null ? '' : \`\${Number(value).toFixed(0)} ms\`);

    constructor() {
        for (const sample of this.rows) this.all.set(sample.id, sample);

        inject(DestroyRef).onDestroy(() => this.stop());
    }

    onCellEdit(event: DataGridCellEditEvent): void {
        const update: EvalSample[] = [];

        for (const change of event.changes) {
            const sample = this.all.get(change.key as number);

            if (!sample) continue;

            const next = { ...sample, [change.field]: change.value };

            this.all.set(next.id, next);
            update.push(next);
        }

        this.grid().applyTransaction({ update });
    }

    toggle(): void {
        if (this.running()) this.stop();
        else this.start();
    }

    private start(): void {
        this.running.set(true);
        this.timer = setInterval(() => {
            const add: EvalSample[] = [];

            for (let k = 0; k < ARRIVALS; k++) {
                const next = sample(this.nextId++, this.random, this.run());

                this.all.set(next.id, next);

                if (!this.regressions() || next.delta < 0) add.push(next);
            }

            if (this.nextId > SAMPLES + RUN_SIZE + 1) this.stop();

            this.grid()
                .applyTransactionAsync({ add })
                .catch(() => undefined);
            this.judged.update((count) => count + add.length);
            this.pending += add.length;
        }, TICK_MS);
        this.pulse = setInterval(() => this.publish(), 1000);
    }

    private publish(): void {
        const added = this.pending;

        this.pending = 0;
        this.arrived.update((last) => (added === 0 && last.added === 0 ? last : { tick: last.tick + 1, added }));
    }

    private stop(): void {
        if (this.timer !== null) clearInterval(this.timer);

        if (this.pulse !== null) clearInterval(this.pulse);

        this.timer = this.pulse = null;
        this.running.set(false);
        this.publish();
    }
}`
    };
}
