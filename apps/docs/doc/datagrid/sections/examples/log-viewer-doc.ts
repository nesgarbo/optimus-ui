import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgExamplesLogViewerLogViewerDemo } from '../../demos/examples-log-viewer-log-viewer-demo';

@Component({
    selector: 'dg-examples-log-viewer-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgExamplesLogViewerLogViewerDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-log-viewer-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="log-viewer-try-it">Try it</h3>
            <ol>
                <li>Press Load 10,000,000 log lines.</li>
                <li>Uncheck DEBUG and INFO, or choose a service; the count in the status bar follows.</li>
                <li>Type in Search messages, or click a header such as Duration (ms) to sort.</li>
                <li>Press Go to the newest line, or Ctrl and End in the grid.</li>
            </ol>
            <h3 id="log-viewer-how-it-is-built">How it is built</h3>
            <ul>
                <li>Large data and the worker for the lines.</li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="overview" class="doc-link">Filtering</a> and <a [routerLink]="'/datagrid/filtering'" fragment="global-filter" class="doc-link">global filter</a> for the level and the search.</li>
                <li><a [routerLink]="'/datagrid/sorting'" fragment="overview" class="doc-link">Sorting</a> for the columns.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExamplesLogViewerDoc {
    readonly demo0: Code = {
        typescript: `import { DecimalPipe } from '@angular/common';
import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { type ColumnarSource, type DataGridFilterMeta, DataGridParts, DataGridRoot, DataGridSortIconsUI, dataGridWorker, rowProxyPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { type GeneratedLogs, generateLogs, LOG_LEVELS, LOG_SERVICES, toLogSource } from '../data/logs';

const ROWS = 10_000_000;
const FIRST = 1_000_000;

@Component({
    selector: 'data-grid-log-viewer-demo',
    imports: [DataGridParts, DecimalPipe, ButtonDirective, Checkbox, Select, IconField, InputIcon, InputText, FormsModule, DataGridSortIconsUI],
    standalone: true,
    template: \`
        <div class="controls">
            <button pButton severity="contrast" type="button" (click)="target() < rows && start(rows)" [attr.aria-disabled]="target() === rows"><i class="pi pi-download" aria-hidden="true"></i> Load {{ rows | number }} log lines</button>
            <fieldset [disabled]="phase() !== 'ready'">
                <legend>Levels</legend>
                @for (level of levels; track level) {
                    <label [for]="'log-viewer-level-' + level">
                        <p-checkbox [inputId]="'log-viewer-level-' + level" [binary]="true" [ngModel]="shown().has(level)" [disabled]="phase() !== 'ready'" (ngModelChange)="toggleLevel(level, $event)" /> {{ level }}</label
                    >
                }
            </fieldset>
            <span class="service">
                <span id="log-viewer-service">Service</span>
                <p-select [options]="services" placeholder="All" [showClear]="true" [ngModel]="service() || null" [disabled]="phase() !== 'ready'" (ngModelChange)="service.set($event ?? '')" ariaLabelledBy="log-viewer-service" appendTo="body" />
            </span>
            <label>
                Search messages
                <p-iconfield>
                    <p-inputicon><i class="pi pi-search" aria-hidden="true"></i></p-inputicon>
                    <input #queryInput pInputText type="search" [value]="query()" (input)="query.set(queryInput.value)" [disabled]="phase() !== 'ready'" />
                </p-iconfield>
            </label>
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="tail()" [disabled]="phase() !== 'ready'"><i class="pi pi-arrow-down" aria-hidden="true"></i> Go to the newest line</button>
            <span class="status" role="status">{{ status() }}</span>
        </div>
        @if (source(); as data) {
            <p-data-grid-root #grid [data]="data" dataKey="id" [plugins]="plugins" [ariaLabel]="(loaded() | number) + ' log lines'" [filters]="filters()" [globalFilter]="query()" [globalFilterFields]="['message']" density="compact">
                <p-data-grid-table-container [style.height]="'var(--demo-grid-height, 440px)'">
                    <p-data-grid-table>
                        <p-data-grid-thead>
                            <p-data-grid-thead-row>
                                @for (column of columns; track column.field) {
                                    <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [width]="column.width" [valueFormatter]="column.format" [align]="column.dataType === 'number' ? 'end' : 'start'">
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
                            <p-data-grid-row *pDataGridRowDef="let row of data">
                                @for (field of grid.renderedColumns(); track $index) {
                                    @switch (field) {
                                        @case ('level') {
                                            <p-data-grid-cell [field]="field">
                                                <span class="level" [attr.data-level]="$any(row).level">{{ $any(row).level }}</span>
                                            </p-data-grid-cell>
                                        }
                                        @default {
                                            <p-data-grid-cell [field]="field" />
                                        }
                                    }
                                }
                            </p-data-grid-row>
                        </p-data-grid-tbody>
                        <p-data-grid-empty-tbody />
                    </p-data-grid-table>
                </p-data-grid-table-container>
                <p-data-grid-status-bar>
                    <ng-template pDataGridStatusBarDef let-rowCount="rowCount" let-totalRecords="totalRecords" let-filtered="filtered">
                        <span>{{ rowCount | number }} {{ filtered ? 'of ' + (totalRecords | number) + ' ' : '' }}lines</span>
                    </ng-template>
                </p-data-grid-status-bar>
            </p-data-grid-root>
        } @else {
            <div class="placeholder" aria-hidden="true"></div>
        }
    \`,
    styles: \`
        .placeholder {
            block-size: calc(var(--demo-grid-height, 440px) + 2.5rem);
            border: 1px solid var(--p-data-grid-border-color);
            border-radius: 6px;
        }

        label:has(p-iconfield) {
            flex-wrap: wrap;
            max-width: 100%;
        }

        p-iconfield,
        p-iconfield input {
            min-width: 0;
            max-width: 100%;
        }

        button[aria-disabled='true'] {
            opacity: 0.5;
            cursor: default;
        }
        .controls {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.5rem 1.25rem;
            margin-bottom: 0.75rem;
        }

        fieldset {
            display: inline-flex;
            flex-wrap: wrap;
            max-width: 100%;
            gap: 0.75rem;
            margin: 0;
            padding: 0.25rem 0.5rem;
            border: 1px solid var(--p-data-grid-border-color);
            border-radius: 6px;
        }

        legend {
            padding-inline: 0.25rem;
        }

        label,
        .service {
            display: inline-flex;
            align-items: center;
            gap: 0.375rem;
        }

        .status {
            flex: 0 0 100%;
            min-block-size: 1.5em;
            color: var(--p-data-grid-muted-text-color);
            font-size: 0.875rem;
        }

        .level {
            font-weight: 600;
        }

        .level[data-level='WARN'] {
            color: light-dark(#92400e, #fbbf24);
        }

        .level[data-level='ERROR'] {
            color: var(--p-data-grid-invalid-text-color);
        }

        .level[data-level='DEBUG'] {
            color: var(--p-data-grid-muted-text-color);
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class LogViewerDemo {
    readonly plugins = [dataGridWorker(), rowProxyPlugin({ capacity: 512 })];
    readonly rows = ROWS;
    readonly levels = LOG_LEVELS;
    readonly services = LOG_SERVICES;
    readonly phase = signal<'generating' | 'ready'>('generating');
    readonly target = signal(FIRST);
    readonly loaded = signal(0);
    readonly progress = signal(0);
    readonly source = signal<ColumnarSource | null>(null);
    readonly query = signal('');
    readonly service = signal('');
    readonly shown = signal<ReadonlySet<string>>(new Set(LOG_LEVELS));
    readonly grid = viewChild(DataGridRoot);
    readonly filters = computed<DataGridFilterMeta>(() => {
        const filters: Record<string, unknown> = {};

        if (this.shown().size === 0) filters['level'] = { value: '\\u0000', matchMode: 'equals' };
        else if (this.shown().size < LOG_LEVELS.length) filters['level'] = { value: [...this.shown()], matchMode: 'in' };

        if (this.service()) filters['service'] = { value: this.service(), matchMode: 'equals' };

        return filters;
    });
    readonly columns = [
        { field: 'time', title: 'Time', width: 190, dataType: 'date' as const, format: (value: unknown) => new Date(value as number).toISOString().replace('T', ' ').replace('Z', '') },
        { field: 'level', title: 'Level', width: 90, dataType: undefined, format: undefined },
        { field: 'service', title: 'Service', width: 140, dataType: undefined, format: undefined },
        { field: 'host', title: 'Host', width: 110, dataType: undefined, format: undefined },
        { field: 'message', title: 'Message', width: 560, dataType: undefined, format: undefined },
        { field: 'duration', title: 'Duration (ms)', width: 130, dataType: 'number' as const, format: (value: unknown) => (value as number).toFixed(1) },
        { field: 'id', title: 'Line', width: 110, dataType: 'number' as const, format: undefined }
    ];
    readonly status = computed(() => {
        if (this.phase() === 'generating') return \`Making \${this.number.format(this.target())} lines in a worker: \${Math.round(this.progress() * 100)}%\`;

        if (this.loaded() < ROWS && !this.grid()?.computing()) return \`\${this.number.format(this.loaded())} lines. Press Load 10,000,000 log lines to see the same grid at about 210 MB.\`;

        return this.grid()?.computing() ? 'Filtering in a worker. The lines on screen stay until the result is ready.' : 'Ready';
    });

    private worker: Worker | null = null;
    private readonly number = new Intl.NumberFormat('en-US');

    constructor() {
        inject(DestroyRef).onDestroy(() => this.worker?.terminate());
        afterNextRender(() => this.start(FIRST));
    }

    start(rows: number): void {
        this.worker?.terminate();
        this.target.set(rows);
        this.progress.set(0);
        this.phase.set('generating');

        const url = URL.createObjectURL(new Blob([\`(\${generateLogs.toString()})()\`], { type: 'text/javascript' }));
        const worker = (this.worker = new Worker(url));

        worker.onmessage = (event: MessageEvent<GeneratedLogs | { progress: number }>) => {
            if ('progress' in event.data) {
                this.progress.set(event.data.progress);

                return;
            }

            this.source.set(toLogSource(rows, event.data));
            this.loaded.set(rows);
            this.phase.set('ready');
            worker.terminate();
            URL.revokeObjectURL(url);
        };

        worker.postMessage({ rows });
    }

    toggleLevel(level: string, on: boolean): void {
        const next = new Set(this.shown());

        if (on) next.add(level);
        else next.delete(level);

        this.shown.set(next);
    }

    tail(): void {
        const grid = this.grid();

        void grid?.scrollToRow(grid.engine.getRowCount() - 1);
    }
}`
    };
}
