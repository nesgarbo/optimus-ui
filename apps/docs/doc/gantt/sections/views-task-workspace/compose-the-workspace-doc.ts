import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { FirstPlanDemo } from '../../demos/views-task-workspace-first-plan-demo';
import { L_GanttDemoControlRow_c3c089, L_GanttDemoControls_3507d3, L_GanttDemoPopover_955ee3, L_GanttDemoStatus_9bafa8, L_GanttScenarioLayout_1e0d32, L_PlanControls_2197dd } from '../features-d1-listings';

@Component({
    selector: 'gantt-views-task-workspace-compose-the-workspace-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, FirstPlanDemo, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Place <i>p-gantt-grid</i> and <i>p-gantt-timeline</i> inside <i>p-gantt-workspace</i>. Give the workspace a bounded height. The panes share vertical scrolling and row positions, with separate horizontal scrolling for columns and time.
                Use the splitter to give the Grid more or less space.
            </p>
            <p>
                Focus the <strong>Grid width</strong> splitter and press <strong>Enter</strong> to collapse the Grid or restore its width. <strong>Home</strong> collapses it, and <strong>End</strong> opens it to the maximum width that leaves room for
                the Timeline.
            </p>
        </app-docsectiontext>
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
            <p>
                Expand the release summary in the Grid. Its children appear on the corresponding Timeline rows. The summary represents the descendant schedule. See
                <a [routerLink]="'/gantt/reference/responsive-behavior'" class="doc-link">Responsive behavior</a> for sizing and column locking.
            </p>
        </app-docsectiontext>
    `
})
export class GanttViewsTaskWorkspaceComposeTheWorkspaceDoc {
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
