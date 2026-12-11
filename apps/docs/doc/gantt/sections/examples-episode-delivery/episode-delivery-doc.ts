import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { EpisodeDeliveryDemo } from '../../demos/examples-episode-delivery-episode-delivery-demo';
import { L_GanttDemoControlRow_c3c089, L_GanttDemoControls_3507d3, L_GanttScenarioLayout_1e0d32, L_GanttWorkflowControls_3257ab } from '../features-d4-listings';

@Component({
    selector: 'gantt-examples-episode-delivery-episode-delivery-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, EpisodeDeliveryDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <episode-delivery-demo />
        </div>
        <p class="font-semibold mt-4 mb-1">EpisodeDeliveryDemo.ts</p>
        <app-code [code]="demoMain" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        @for (file of files; track file.name) {
            <p class="font-semibold mt-4 mb-1">{{ file.name }}</p>
            <app-code [code]="file.code" [hideStackBlitz]="true"></app-code>
        }
    `
})
export class GanttExamplesEpisodeDeliveryEpisodeDeliveryDoc {
    readonly demoMain: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { injectGanttStore, type GanttColumn, type GanttTaskInput } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { Toolbar } from '@openng/optimus-ui/toolbar';
import { GanttDemoAction, GanttDemoCheck } from '@/doc/gantt/shared/GanttWorkflowControls';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { completionPercent, handoffs, novemberDate, productModel, productScheduleStyles, scheduleDateLabel, scheduleDay, scheduleWindow, taskText } from '@/doc/gantt/shared/ProductSchedule';

const projectId = 'studio';
const tracks = new Map([
    ['picture', { code: 'PIC', label: 'Picture', lead: 'Nora Bell' }],
    ['sound', { code: 'AUD', label: 'Audio', lead: 'Samir Chen' }],
    ['qc', { code: 'QC', label: 'Quality', lead: 'Eva Moreau' }],
    ['artwork', { code: 'ART', label: 'Art', lead: 'Kai Singh' }],
    ['approval', { code: 'TX', label: 'Delivery', lead: 'Imani King' }]
]);
const handoffsByTask = new Map([
    ['picture', 'Hand the locked picture to Sound.'],
    ['sound', 'Send mix and stems to Quality.'],
    ['qc', 'Master approval follows the quality check.'],
    ['artwork', 'Send cover artwork with the delivery package.'],
    ['approval', 'Distribution starts after this approval.']
]);
const phases = new Map([
    ['2026-11-16', 'Edit'],
    ['2026-11-17', 'Mix'],
    ['2026-11-18', 'QC'],
    ['2026-11-19', 'Deliver']
]);
const model = productModel(projectId, 'Episode 04 · final delivery', novemberDate(16), {
    customFields: [{ id: 'track', namespace: 'episode', name: 'track', owner: 'task', valueType: 'text', required: false }],
    tasks: (
        [
            { id: 'post', name: 'Post-production', kind: 'summary' },
            { id: 'picture', name: 'Picture edit', parentId: 'post', duration: { value: 16, unit: 'hour' }, completion: { physical: '0.6' } },
            { id: 'sound', name: 'Sound mix', parentId: 'post', duration: { value: 8, unit: 'hour' }, completion: { physical: '0.25' } },
            { id: 'qc', name: 'Quality check', parentId: 'post', duration: { value: 8, unit: 'hour' } },
            {
                id: 'artwork',
                name: 'Cover artwork',
                parentId: 'post',
                duration: { value: 12, unit: 'hour' },
                constraint: { kind: 'start-not-before', at: novemberDate(17) },
                completion: { physical: '0.8' },
                segments: [
                    { id: 'artwork-design', order: 0, duration: { value: 9, unit: 'hour' }, start: novemberDate(17), finish: novemberDate(17, 17), locked: false, origin: { kind: 'authored' } },
                    { id: 'artwork-polish', order: 1, duration: { value: 3, unit: 'hour' }, start: novemberDate(18), finish: novemberDate(18, 11), locked: false, origin: { kind: 'authored' } }
                ]
            },
            { id: 'approval', name: 'Master approved', parentId: 'post', kind: 'milestone', duration: { value: 0, unit: 'hour' }, constraint: { kind: 'start-not-before', at: novemberDate(19, 15) } }
        ] satisfies GanttTaskInput[]
    ).map((task) => {
        const track = tracks.get(task.id);

        return track ? { ...task, data: { 'episode:track': track.label } } : task;
    }),
    dependencies: handoffs(projectId, [
        ['picture', 'sound'],
        ['sound', 'qc'],
        ['qc', 'approval']
    ])
});

@Component({
    selector: 'episode-delivery-demo',
    imports: [GanttDemoAction, GanttDemoCheck, GanttModule, ScenarioLayout, Toolbar],
    standalone: true,
    template: \`
        <p-gantt-root class="product-plan" scenarioLayout [store]="store" [projectId]="projectId" [columns]="columns" [expanded]="expanded" [rowHeight]="48" [text]="text" [showDefaultDiagnostics]="false">
            <p-gantt-toolbar label="Episode delivery controls">
                <p-toolbar *pGanttToolbarDef="let toolbar">
                    <ng-template #start>
                        <div class="toolbar-actions">
                            <gantt-demo-check label="Progress labels" [(checked)]="showProgress" />
                            <gantt-demo-action appearance="text" [disabled]="!toolbar.snapshot.canUndo" (press)="toolbar.actions.undo()">Undo</gantt-demo-action>
                        </div>
                    </ng-template>
                </p-toolbar>
            </p-gantt-toolbar>
            <span class="row-detail" *pGanttCellDef="'task'; let cell">
                <strong>{{ cell.task.name }}</strong>
                @if (track(cell.task.id); as item) {
                    <small>{{ item.lead }}</small>
                }
            </span>
            <ng-container *pGanttCellDef="'track'; let cell">
                @if (track(cell.task.id); as item) {
                    <span class="track">
                        <span
                            ><code class="code-chip">{{ item.code }}</code> {{ item.label }}</span
                        >
                        @if (cell.task.kind === 'task') {
                            @let progress = complete(cell.task);
                            <span class="track-meter">
                                <span class="meter" role="meter" [attr.aria-label]="item.label + ' completion'" aria-valuemin="0" aria-valuemax="100" [attr.aria-valuenow]="progress"><span [style.inline-size.%]="progress"></span></span>
                                @if (showProgress()) {
                                    <span aria-hidden="true">{{ progress }}%</span>
                                }
                            </span>
                        }
                    </span>
                }
            </ng-container>
            <ng-container *pGanttHeaderDef="'timeline'; let header">
                @if (header.range; as range) {
                    <span class="phase-band frame-band" [class.featured]="phase(range.start) === 'Deliver'">
                        <time class="phase-date" [attr.datetime]="range.start" [attr.aria-label]="dateLabel(range.start)">{{ day(range.start) }}</time>
                        @if (phase(range.start); as phaseName) {
                            <strong>{{ phaseName }}</strong>
                        }
                    </span>
                }
            </ng-container>
            <span class="bar-art" aria-hidden="true" *pGanttTaskbarDef="'task'; shell: 'none'; let bar">
                @let pieces = bar.layout.segments.length ? bar.layout.segments : [{ segmentId: bar.task.id, start: 0, width: bar.layout.width, progress: bar.progress }];
                @for (piece of pieces; track piece.segmentId) {
                    <span class="progress-track" [style.inset-inline-start.px]="piece.start" [style.inline-size.px]="piece.width">
                        @if (showProgress() && !bar.layout.segments.length && piece.width >= 48) {
                            <strong class="progress-value">{{ complete(bar.task) }}%</strong>
                        }
                        <span class="progress-fill" [class.reverse]="bar.layout.timeDirection === 'reverse'" [style.inline-size.%]="piece.progress"></span>
                    </span>
                }
            </span>
            <strong class="phase-caption" *pGanttTaskbarDef="'summary'">{{ summaryCaption }}</strong>
            <ng-template pGanttTaskbarDef="milestone"></ng-template>
            <span class="schedule-tooltip" *pGanttTooltipDef="let tooltip">
                <strong>{{ tooltip.task.name }}</strong>
                @if (track(tooltip.task.id); as item) {
                    <span>{{ item.label }} · {{ item.lead }}</span>
                }
                @if (tooltip.task.kind === 'task') {
                    <span>{{ complete(tooltip.task) }}% complete</span>
                }
                <span class="tooltip-detail">{{ window(tooltip.schedule) }}</span>
                <span class="tooltip-foot">{{ handoff(tooltip.task.id) ?? 'Picture, sound, quality and artwork for the delivery master.' }}</span>
            </span>
            <p-gantt-workspace>
                <p-gantt-grid label="Episode tasks" />
                <p-gantt-timeline label="Episode timeline" [cellWidth]="95" />
            </p-gantt-workspace>
        </p-gantt-root>
    \`,
    styles: [
        productScheduleStyles,
        \`
            .track {
                display: grid;
                gap: 0.2rem;
                inline-size: 100%;
                font-size: 0.625rem;
                white-space: nowrap;
            }
            .track-meter {
                display: flex;
                align-items: center;
                gap: 0.3rem;
                font-variant-numeric: tabular-nums;
            }
            .meter {
                inline-size: 2.5rem;
                block-size: 0.25rem;
                background: var(--scenario-border);
                border-radius: 1rem;
            }
            .meter > span {
                display: block;
                block-size: 100%;
                background: light-dark(var(--p-primary-700), var(--p-primary-300));
                border-radius: inherit;
            }
            .progress-track {
                position: absolute;
                inset-block: 0;
                display: grid;
                place-items: center;
                box-sizing: border-box;
                overflow: hidden;
                border: 1px solid color-mix(in srgb, var(--p-primary-color, var(--primary-color)) 65%, var(--scenario-border));
                border-radius: 0.25rem;
                background: color-mix(in srgb, var(--p-primary-color, var(--primary-color)) 26%, var(--scenario-surface));
                color: var(--scenario-ink);
            }
            .progress-value {
                font-size: 0.6875rem;
                font-variant-numeric: tabular-nums;
                line-height: 1;
            }
            .progress-fill {
                position: absolute;
                inset-block-end: 0;
                inset-inline-start: 0;
                block-size: 0.25rem;
                background: light-dark(var(--p-primary-700, var(--scenario-ink)), var(--p-primary-300, var(--scenario-ink)));
            }
            .progress-fill.reverse {
                inset-inline: auto 0;
            }
            @media (forced-colors: active) {
                .progress-fill {
                    background: Highlight;
                    forced-color-adjust: none;
                }
            }
            .frame-band time {
                font-family: ui-monospace, monospace;
                border-inline-start: 2px solid var(--scenario-border);
                padding-inline-start: 0.3rem;
            }
        \`
    ],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class EpisodeDeliveryDemo {
    readonly projectId = projectId;
    readonly store = injectGanttStore(model, { calculation: { kind: 'project', projectId } });
    readonly showProgress = signal(true);
    readonly complete = completionPercent;
    readonly window = scheduleWindow;
    readonly handoff = (id: string) => handoffsByTask.get(id);
    readonly summaryCaption = \`\${[...tracks.keys()].filter((id) => id !== 'approval').length} tracks\`;
    readonly expanded = [{ projectId, taskId: 'post' }];
    readonly columns: readonly GanttColumn[] = [
        { id: 'task', header: 'Episode task', width: 184, value: { kind: 'builtin', field: 'name' } },
        { id: 'track', header: 'Track', width: 108, value: { kind: 'custom', fieldId: 'track' } }
    ];
    readonly day = scheduleDay;
    readonly dateLabel = scheduleDateLabel;
    readonly phase = (start: string) => phases.get(start.slice(0, 10));
    readonly track = (id: string) => tracks.get(id);
    readonly text = taskText(
        (id) => {
            const track = tracks.get(id);

            return track && \`\${track.label}, \${track.lead}\`;
        },
        { summary: \`Phase. \${this.summaryCaption}\`, milestone: 'Approval gate' }
    );
}`
    };
    readonly files: { name: string; code: Code }[] = [
        { name: 'GanttWorkflowControls.ts', code: { typescript: L_GanttWorkflowControls_3257ab } },
        { name: 'GanttDemoControls.ts', code: { typescript: L_GanttDemoControls_3507d3 } },
        { name: 'GanttDemoControlRow.ts', code: { typescript: L_GanttDemoControlRow_c3c089 } },
        { name: 'GanttScenarioLayout.ts', code: { typescript: L_GanttScenarioLayout_1e0d32 } }
    ];
}
