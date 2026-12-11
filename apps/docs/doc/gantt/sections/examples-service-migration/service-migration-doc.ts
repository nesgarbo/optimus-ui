import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { ServiceMigrationDemo } from '../../demos/examples-service-migration-service-migration-demo';
import { L_GanttDemoControlRow_c3c089, L_GanttDemoControls_3507d3, L_GanttScenarioLayout_1e0d32, L_GanttWorkflowControls_3257ab } from '../features-d4-listings';

@Component({
    selector: 'gantt-examples-service-migration-service-migration-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, ServiceMigrationDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <service-migration-demo />
        </div>
        <p class="font-semibold mt-4 mb-1">ServiceMigrationDemo.ts</p>
        <app-code [code]="demoMain" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        @for (file of files; track file.name) {
            <p class="font-semibold mt-4 mb-1">{{ file.name }}</p>
            <app-code [code]="file.code" [hideStackBlitz]="true"></app-code>
        }
    `
})
export class GanttExamplesServiceMigrationServiceMigrationDoc {
    readonly demoMain: Code = {
        typescript: `import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, computed, inject, signal } from '@angular/core';
import { createGanttModel, type GanttColumn, type GanttReadonly, type GanttRootPayload, type GanttTaskInput, type GanttTaskRef } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { GanttDemoAction, GanttDemoCheck } from '@/doc/gantt/shared/GanttWorkflowControls';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { handoffs, novemberDate, productModel, productScheduleStyles, scheduleDateLabel, scheduleShortDate, scheduleWindow, taskText } from '@/doc/gantt/shared/ProductSchedule';

const projectId = 'migration';
const baselineId = 'signed-plan';
const cutover = { projectId, taskId: 'signed' };
const signedFinish = '2026-12-04T09:00:00Z';
const systems = new Map([
    ['backup', { queue: 'DATA', owner: 'Database', note: 'Verify restore' }],
    ['rehearse', { queue: 'SRE', owner: 'Reliability', note: 'Run rollback drill' }],
    ['shadow', { queue: 'EDGE', owner: 'Traffic', note: 'Shadow 10% of traffic' }],
    ['switch', { queue: 'EDGE', owner: 'Traffic', note: 'Shift reads first' }],
    ['verify', { queue: 'APP', owner: 'Payments', note: 'Reconcile payments' }],
    ['signed', { queue: 'CAB', owner: 'Change board', note: 'Approve cutover' }]
]);
const phases = new Map([
    ['2026-11-16', 'Rehearsal'],
    ['2026-11-23', 'Traffic shadow'],
    ['2026-11-30', 'Cutover']
]);
const forecast = productModel(projectId, 'Payments service migration', novemberDate(16), {
    customFields: [{ id: 'queue', namespace: 'migration', name: 'queue', owner: 'task', valueType: 'text', required: false }],
    tasks: (
        [
            { id: 'payments', name: 'Payments cutover', kind: 'summary' },
            { id: 'backup', name: 'Back up ledger', parentId: 'payments', duration: { value: 28, unit: 'hour' }, completion: { physical: '1' } },
            { id: 'rehearse', name: 'Rehearse recovery', parentId: 'payments', duration: { value: 12, unit: 'hour' }, completion: { physical: '0.5' } },
            { id: 'shadow', name: 'Mirror requests', parentId: 'payments', duration: { value: 40, unit: 'hour' }, constraint: { kind: 'start-not-before', at: novemberDate(24) } },
            { id: 'switch', name: 'Switch read traffic', parentId: 'payments', duration: { value: 20, unit: 'hour' }, constraint: { kind: 'start-not-before', at: novemberDate(30) } },
            { id: 'verify', name: 'Verify ledger totals', parentId: 'payments', duration: { value: 17, unit: 'hour' } },
            { id: 'signed', name: 'Cutover signed', parentId: 'payments', kind: 'milestone', duration: { value: 0, unit: 'hour' } }
        ] satisfies GanttTaskInput[]
    ).map((task) => {
        const system = systems.get(task.id);

        return system ? { ...task, data: { 'migration:queue': system.queue } } : task;
    }),
    dependencies: handoffs(projectId, [
        ['backup', 'rehearse'],
        ['rehearse', 'shadow'],
        ['shadow', 'switch'],
        ['switch', 'verify'],
        ['verify', 'signed']
    ])
});
const signedDates = [
    { id: 'backup', start: novemberDate(16), finish: novemberDate(19, 9) },
    { id: 'rehearse', start: novemberDate(19, 9), finish: novemberDate(20, 12) },
    { id: 'shadow', start: novemberDate(23), finish: novemberDate(27, 12) },
    { id: 'switch', start: novemberDate(30), finish: '2026-12-02T10:00:00Z' },
    { id: 'verify', start: '2026-12-02T10:00:00Z', finish: signedFinish },
    { id: cutover.taskId, start: signedFinish, finish: signedFinish }
];
const created = createGanttModel({
    ...forecast,
    baselines: [
        {
            id: baselineId,
            name: 'Signed plan',
            capturedAt: novemberDate(13),
            context: { documentId: forecast.id, editVersion: 1, editRevision: 0, settingsRevision: 0 },
            tasks: signedDates.map(({ id, start, finish }) => ({ task: { projectId, taskId: id }, start, finish, segments: [] })),
            assignments: [],
            calendars: forecast.calendars,
            projectSettings: forecast.projects.map(({ id, settings }) => ({ projectId: id, settings })),
            costs: []
        }
    ]
});

if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\\n'));

const model = created.value;
const signedTasks = new Map(model.baselines.find(({ id }) => id === baselineId)?.tasks.map((item) => [item.task.taskId, item]));
const nextActions = new Map(forecast.dependencies.map(({ from, to }) => [from.taskId, forecast.tasks.find(({ id }) => id === to.taskId)?.name]));

@Component({
    selector: 'service-migration-demo',
    imports: [DatePipe, GanttDemoAction, GanttDemoCheck, GanttModule, ScenarioLayout],
    standalone: true,
    template: \`
        <p-gantt-root
            class="product-plan"
            scenarioLayout
            [value]="model"
            [useWorker]="false"
            [projectId]="projectId"
            [columns]="columns()"
            [expanded]="expanded"
            [baselineIds]="showBaseline() ? baselineIds : []"
            [rowHeight]="48"
            [(selection)]="selection"
            [text]="text"
            [showDefaultDiagnostics]="false"
        >
            <p-gantt-toolbar label="Migration controls">
                <ng-container *pGanttToolbarDef="let toolbar">
                    <div class="migration-tools">
                        <div class="migration-actions">
                            <gantt-demo-action appearance="primary" [disabled]="toolbar.snapshot.status !== 'ready' && !busy()" [ariaDisabled]="busy()" (press)="extendMirroring(toolbar)">Add 8 h to mirroring</gantt-demo-action>
                            <gantt-demo-action appearance="text" [disabled]="!toolbar.snapshot.canUndo" [ariaDisabled]="busy()" (press)="undo(toolbar)">Undo</gantt-demo-action>
                        </div>
                        <gantt-demo-check label="Signed baseline" [(checked)]="showBaseline" />
                        <span class="migration-result" role="status" tabindex="0">
                            <span>
                                @if (issue()) {
                                    {{ issue() }}
                                } @else if (cutoverFinish(toolbar); as finish) {
                                    Cutover forecast <time [attr.datetime]="finish">{{ finish | date: "d MMM, HH:mm 'UTC'" : 'UTC' }}</time>
                                } @else {
                                    Calculating cutover forecast…
                                }
                            </span>
                        </span>
                    </div>
                </ng-container>
            </p-gantt-toolbar>
            <span class="row-detail" *pGanttCellDef="'work'; let cell">
                <strong>{{ cell.task.name }}</strong>
                @if (cell.schedule?.finish; as finish) {
                    @if (cell.task.id === cutover.taskId) {
                        <small class="migration-delta" [attr.data-forecast-delta]="deltaHours(finish)" title="Elapsed hours versus the signed cutover">{{ signedHours(finish) }} h vs signed</small>
                    } @else {
                        <small>Finishes {{ shortDate(finish) }}</small>
                    }
                }
            </span>
            <ng-container *pGanttCellDef="'queue'; let cell">
                @if (system(cell.task.id); as item) {
                    <span class="row-detail queue"
                        ><code class="code-chip">{{ item.queue }}</code
                        ><small>{{ item.owner }}</small></span
                    >
                }
            </ng-container>
            <ng-container *pGanttHeaderDef="'timeline'; let header">
                @if (header.range; as range) {
                    <span class="phase-band release-band" [class.featured]="phase(range.start) === 'Cutover'">
                        <time [attr.datetime]="range.start" [attr.aria-label]="dateLabel(range.start)">Week of {{ shortDate(range.start) }}</time>
                        @if (phase(range.start); as phaseName) {
                            <strong>{{ phaseName }}</strong>
                        }
                    </span>
                }
            </ng-container>
            <span class="bar-art" aria-hidden="true" *pGanttTaskbarDef="'task'; shell: 'none'; let bar">
                <span class="forecast-bar">
                    <span class="forecast-progress" [class.reverse]="bar.layout.timeDirection === 'reverse'" [style.inline-size.%]="bar.progress"></span>
                </span>
            </span>
            <ng-template pGanttTaskbarDef="milestone"></ng-template>
            <span class="schedule-tooltip" *pGanttTooltipDef="let tooltip">
                <strong>{{ tooltip.task.name }}</strong>
                @if (system(tooltip.task.id); as item) {
                    <span>{{ item.queue }} · {{ item.owner }} · {{ item.note }}</span>
                }
                <span><b>Forecast</b> {{ window(tooltip.schedule) }}</span>
                @if (signedWindow(tooltip.task.id); as signed) {
                    <span><b>Signed plan</b> {{ signed }}</span>
                }
                @if (nextAction(tooltip.task.id); as next) {
                    <span class="tooltip-foot">Next · {{ next }}</span>
                } @else if (tooltip.task.kind === 'milestone') {
                    <span class="tooltip-foot">Change board approval follows ledger reconciliation.</span>
                }
            </span>
            <p-gantt-workspace>
                <p-gantt-grid label="Migration work" />
                <p-gantt-timeline label="Cutover weeks" scale="week" [cellWidth]="140" />
            </p-gantt-workspace>
        </p-gantt-root>
    \`,
    styles: [
        productScheduleStyles,
        \`
            .migration-tools,
            .migration-actions {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: 0.5rem;
            }
            .migration-tools {
                inline-size: 100%;
                padding: 0.5rem 0.75rem;
                column-gap: 0.75rem;
                font-size: 0.8125rem;
            }
            .migration-result {
                display: flex;
                flex-direction: column;
                inline-size: min(100%, 21rem);
                block-size: 2.5rem;
                overflow: auto;
                margin-inline-start: auto;
                color: var(--scenario-muted);
                text-align: end;
            }
            .migration-result > span {
                margin-block: auto;
            }
            .migration-result time,
            .row-detail .migration-delta {
                color: var(--p-highlight-color);
                font-weight: 600;
                font-variant-numeric: tabular-nums;
            }
            .row-detail .migration-delta:not([data-forecast-delta^='-'], [data-forecast-delta='0']) {
                color: light-dark(var(--p-orange-700), var(--p-orange-300));
            }
            @media (max-width: 640px) {
                .migration-result {
                    margin-inline-start: 0;
                    text-align: start;
                }
            }
            .queue {
                justify-items: start;
            }
            .release-band {
                justify-items: start;
                border-inline-start: 2px solid var(--scenario-border);
                padding-inline-start: 0.5rem;
            }
            .forecast-bar {
                position: relative;
                box-sizing: border-box;
                inline-size: 100%;
                block-size: min(0.5625rem, 50%);
                overflow: hidden;
                border: 1px solid var(--scenario-muted);
                border-radius: 0.125rem;
                background: color-mix(in srgb, var(--scenario-muted) 22%, var(--scenario-surface));
            }
            .forecast-progress {
                position: absolute;
                inset-block: 0;
                inset-inline-start: 0;
                background: var(--scenario-muted);
            }
            .forecast-progress.reverse {
                inset-inline: auto 0;
            }
            @media (forced-colors: active) {
                .forecast-progress {
                    background: Highlight;
                    forced-color-adjust: none;
                }
            }
        \`
    ],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ServiceMigrationDemo {
    readonly model = model;
    readonly projectId = projectId;
    readonly baselineIds = [baselineId];
    readonly showBaseline = signal(true);
    readonly cutover = cutover;
    readonly selection = signal<readonly GanttTaskRef[]>([cutover]);
    protected readonly busy = signal(false);
    protected readonly issue = signal('');
    private readonly signedHoursFormat = new Intl.NumberFormat('en', { signDisplay: 'always', maximumFractionDigits: 2 });
    readonly expanded = [{ projectId, taskId: 'payments' }];
    readonly narrow = signal(false);
    readonly columns = computed<readonly GanttColumn[]>(() => [
        { id: 'work', header: 'Change item', width: this.narrow() ? 160 : 204, value: { kind: 'builtin', field: 'name' } },
        { id: 'queue', header: 'Queue', width: 96, value: { kind: 'custom', fieldId: 'queue' } }
    ]);

    constructor() {
        const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
        const destroyRef = inject(DestroyRef);

        afterNextRender(() => {
            const root = host.querySelector('p-gantt-root');

            if (!root || typeof ResizeObserver === 'undefined') return;

            const observer = new ResizeObserver(() => this.narrow.set(root.clientWidth < 480));

            observer.observe(root);
            destroyRef.onDestroy(() => observer.disconnect());
        });
    }
    readonly dateLabel = scheduleDateLabel;
    readonly shortDate = scheduleShortDate;
    readonly window = scheduleWindow;
    readonly signedWindow = (id: string) => scheduleWindow(signedTasks.get(id) ?? null);
    readonly nextAction = (id: string) => nextActions.get(id);
    readonly phase = (start: string) => phases.get(start.slice(0, 10));
    readonly system = (id: string) => systems.get(id);
    readonly text = taskText(
        (id) => {
            const system = systems.get(id);

            return system && \`\${system.owner}, \${system.note}\`;
        },
        { summary: 'Change window', milestone: 'Change board approval' }
    );

    protected cutoverFinish(toolbar: GanttReadonly<GanttRootPayload>): string | undefined {
        return toolbar.snapshot.schedule?.tasks.find(({ task }) => task.taskId === cutover.taskId)?.finish;
    }

    protected deltaHours(finish: string): number {
        return (Date.parse(finish) - Date.parse(signedFinish)) / 3_600_000;
    }

    protected signedHours(finish: string): string {
        return this.signedHoursFormat.format(this.deltaHours(finish));
    }

    protected async extendMirroring({ snapshot, actions }: GanttReadonly<GanttRootPayload>): Promise<void> {
        const task = snapshot.model.tasks.find(({ id }) => id === 'shadow');

        if (this.busy() || snapshot.status !== 'ready' || !task?.duration) return;

        this.busy.set(true);
        this.issue.set('');
        const hours = Number(task.duration.value) / 3600 + 8;
        const result = await actions.execute([{ kind: 'put', collection: 'tasks', record: { ...task, duration: { value: hours, unit: 'hour', basis: 'working' } } }]);

        this.busy.set(false);

        if (result.status === 'committed') actions.select([cutover]);
        else this.issue.set('The mirroring duration could not be changed.');
    }

    protected async undo({ actions }: GanttReadonly<GanttRootPayload>): Promise<void> {
        if (this.busy()) return;

        this.busy.set(true);
        this.issue.set('');
        const result = await actions.undo();

        this.busy.set(false);

        if (result.status === 'committed') actions.select([cutover]);
        else this.issue.set('The previous forecast could not be restored.');
    }
}`
    };
    readonly files: { name: string; code: Code }[] = [
        { name: 'GanttWorkflowControls.ts', code: { typescript: L_GanttWorkflowControls_3257ab } },
        { name: 'GanttDemoControls.ts', code: { typescript: L_GanttDemoControls_3507d3 } },
        { name: 'GanttDemoControlRow.ts', code: { typescript: L_GanttDemoControlRow_c3c089 } },
        { name: 'GanttScenarioLayout.ts', code: { typescript: L_GanttScenarioLayout_1e0d32 } }
    ];
}
