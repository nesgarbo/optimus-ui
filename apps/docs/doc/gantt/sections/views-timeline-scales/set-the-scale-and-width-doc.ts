import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { FirstPlanDemo } from '../../demos/views-timeline-scales-first-plan-demo';
import { L_GanttDemoControlRow_c3c089, L_GanttDemoControls_3507d3, L_GanttDemoPopover_955ee3, L_GanttDemoStatus_9bafa8, L_GanttScenarioLayout_1e0d32, L_PlanControls_2197dd } from '../features-d1-listings';

@Component({
    selector: 'gantt-views-timeline-scales-set-the-scale-and-width-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, FirstPlanDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Bind <i>scale</i> to <i>'day'</i>, <i>'week'</i>, or <i>'month'</i>. <i>cellWidth</i> is the positive pixel width of one interval. The defaults are day and 112 pixels. Resizing the workspace keeps that width fixed and adds time cells
                when the plan is shorter than the viewport. Changing the scale or cell width keeps the visible time centered where space permits. The calculated task dates and durations stay the same.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <div class="card">
            <first-plan-demo />
        </div>
        <p class="font-semibold mt-4 mb-1">FirstPlanDemo.ts</p>
        <app-code [code]="demoMain" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        @for (file of files; track file.name) {
            <p class="font-semibold mt-4 mb-1">{{ file.name }}</p>
            <app-code [code]="file.code" [hideStackBlitz]="true"></app-code>
        }
        <app-docsectiontext>
            <p>In the first plan, switch from <strong>Day</strong> to <strong>Week</strong>. The linked tasks and milestone retain their dates. The interval headers and horizontal geometry change together.</p>
        </app-docsectiontext>
    `
})
export class GanttViewsTimelineScalesSetTheScaleAndWidthDoc {
    readonly code1: Code = { html: `<p-gantt-timeline scale="week" [cellWidth]="96" />` };
    readonly demoMain: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { createGanttModel, type GanttColumn, type GanttTaskRef } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { PlanControls } from '@/doc/gantt/shared/PlanControls';
import { GanttDemoStatus } from '@/doc/gantt/shared/GanttDemoStatus';

const created = createGanttModel({
    id: 'release-plan',
    projects: [{ id: 'release', name: 'Product release', anchor: '2026-11-16T08:00:00Z', zone: 'UTC' }],
    tasks: [
        { id: 'delivery', name: 'Product release', kind: 'summary' },
        { id: 'design', parentId: 'delivery', name: 'Design', duration: { value: 1, unit: 'day' } },
        { id: 'build', parentId: 'delivery', name: 'Build', duration: { value: 2, unit: 'day' } },
        { id: 'review', parentId: 'delivery', name: 'Review', duration: { value: 4, unit: 'hour' } },
        { id: 'launch', parentId: 'delivery', name: 'Launch', kind: 'milestone', duration: { value: 0, unit: 'hour' } },
        { id: 'notes', parentId: 'delivery', name: 'Release notes', duration: { value: 6, unit: 'hour' } },
        { id: 'support', parentId: 'delivery', name: 'Support briefing', duration: { value: 3, unit: 'hour' } },
        { id: 'training', parentId: 'delivery', name: 'Training', duration: { value: 4, unit: 'hour' } },
        { id: 'handover', parentId: 'delivery', name: 'Handover', duration: { value: 2, unit: 'hour' } },
        { id: 'retro', parentId: 'delivery', name: 'Retrospective', duration: { value: 1, unit: 'hour' } }
    ],
    dependencies: [
        {
            id: 'design-build',
            projectId: 'release',
            from: { projectId: 'release', taskId: 'design' },
            to: { projectId: 'release', taskId: 'build' },
            type: 'FS',
            lag: { kind: 'duration', value: { value: 0, unit: 'hour' }, sign: 1, calendar: { kind: 'successor' } }
        },
        {
            id: 'build-review',
            projectId: 'release',
            from: { projectId: 'release', taskId: 'build' },
            to: { projectId: 'release', taskId: 'review' },
            type: 'FS',
            lag: { kind: 'duration', value: { value: 0, unit: 'hour' }, sign: 1, calendar: { kind: 'successor' } }
        },
        {
            id: 'review-launch',
            projectId: 'release',
            from: { projectId: 'release', taskId: 'review' },
            to: { projectId: 'release', taskId: 'launch' },
            type: 'FS',
            lag: { kind: 'duration', value: { value: 0, unit: 'hour' }, sign: 1, calendar: { kind: 'successor' } }
        }
    ]
});

if (!created.ok) throw new Error(created.diagnostics.map((item) => item.message).join('\\n'));

const model = created.value;

@Component({
    selector: 'first-plan-demo',
    imports: [GanttModule, PlanControls, ScenarioLayout, GanttDemoStatus],
    standalone: true,
    template: \` <gantt-plan-controls label="Timeline" [(scale)]="scale" />
        <p-gantt-root scenarioLayout [value]="model" projectId="release" [readOnly]="true" [columns]="columns" [expanded]="expanded()" (expandedChange)="expanded.set($event ?? [])" style="height: auto" [showDefaultDiagnostics]="false">
            <p-gantt-workspace style="max-height: 28rem; flex: none"><p-gantt-grid /><p-gantt-timeline [scale]="scale()" [cellWidth]="96" /></p-gantt-workspace>

            <gantt-demo-status><p-gantt-diagnostics /></gantt-demo-status>
        </p-gantt-root>\`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FirstPlanDemo {
    readonly model = model;
    readonly scale = signal<'day' | 'week' | 'month'>('day');
    readonly expanded = signal<readonly GanttTaskRef[]>([{ projectId: 'release', taskId: 'delivery' }]);
    readonly columns: readonly GanttColumn[] = [
        { id: 'name', header: 'Task', width: 180, value: { kind: 'builtin', field: 'name' } },
        { id: 'start', header: 'Start (UTC)', width: 150, value: { kind: 'builtin', field: 'start' } },
        { id: 'finish', header: 'Finish (UTC)', width: 150, value: { kind: 'builtin', field: 'finish' } },
        { id: 'duration', header: 'Duration', width: 90, value: { kind: 'builtin', field: 'duration' } }
    ];
}`
    };
    readonly files: { name: string; code: Code }[] = [
        { name: 'GanttScenarioLayout.ts', code: { typescript: L_GanttScenarioLayout_1e0d32 } },
        { name: 'PlanControls.ts', code: { typescript: L_PlanControls_2197dd } },
        { name: 'GanttDemoControls.ts', code: { typescript: L_GanttDemoControls_3507d3 } },
        { name: 'GanttDemoControlRow.ts', code: { typescript: L_GanttDemoControlRow_c3c089 } },
        { name: 'GanttDemoStatus.ts', code: { typescript: L_GanttDemoStatus_9bafa8 } },
        { name: 'GanttDemoPopover.ts', code: { typescript: L_GanttDemoPopover_955ee3 } }
    ];
}
