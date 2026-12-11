import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { ProjectionDemo } from '../../demos/grouping-task-projection-projection-demo';
import { L_GanttDemoControlRow_c3c089, L_GanttDemoControls_3507d3, L_GanttDemoPopover_955ee3, L_GanttDemoStatus_9bafa8, L_GanttScenarioLayout_1e0d32 } from '../features-d1-listings';

@Component({
    selector: 'gantt-grouping-task-projection-change-the-view-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, ProjectionDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Select <strong>Find review</strong> to show Review and its Release ancestor. The hidden Design and Build tasks remain in the schedule. <strong>Longest first</strong> sorts siblings by calculated duration.
                <strong>Group by team</strong> groups siblings by their authored WBS values without changing those values or task parents.
            </p>
        </app-docsectiontext>
        <div class="card">
            <projection-demo />
        </div>
        <p class="font-semibold mt-4 mb-1">ProjectionDemo.ts</p>
        <app-code [code]="demoMain" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        @for (file of files; track file.name) {
            <p class="font-semibold mt-4 mb-1">{{ file.name }}</p>
            <app-code [code]="file.code" [hideStackBlitz]="true"></app-code>
        }
        <app-docsectiontext>
            <p><strong>Compact columns</strong> locks and resizes Task, moves Duration beside it, and hides the other columns. <strong>Reset view</strong> restores the original projection. These changes do not create undo entries.</p>
        </app-docsectiontext>
    `
})
export class GanttGroupingTaskProjectionChangeTheViewDoc {
    readonly demoMain: Code = {
        typescript: `import { GanttDemoStatus } from '@/doc/gantt/shared/GanttDemoStatus';
import { GanttDemoControls, GanttDemoScale } from '@/doc/gantt/shared/GanttDemoControls';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { createGanttModel, type GanttColumn, type GanttProjection } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';

const created = createGanttModel({
    id: 'projected-plan',
    projects: [{ id: 'delivery', name: 'Release delivery', anchor: '2026-11-16T08:00:00Z', zone: 'UTC' }],
    tasks: [
        { id: 'release', name: 'Release', kind: 'summary' },
        { id: 'design', parentId: 'release', name: 'Design', wbs: 'Product', duration: { value: 1, unit: 'day' } },
        { id: 'build', parentId: 'release', name: 'Build', wbs: 'Engineering', duration: { value: 2, unit: 'day' } },
        { id: 'review', parentId: 'release', name: 'Review', wbs: 'Product', duration: { value: 4, unit: 'hour' } },
        { id: 'launch', parentId: 'release', name: 'Launch', kind: 'milestone', wbs: 'Product', duration: { value: 0, unit: 'hour' } }
    ],
    dependencies: [
        {
            id: 'design-build',
            projectId: 'delivery',
            from: { projectId: 'delivery', taskId: 'design' },
            to: { projectId: 'delivery', taskId: 'build' },
            type: 'FS',
            lag: { kind: 'duration', value: { value: 0, unit: 'hour' }, sign: 1, calendar: { kind: 'successor' } }
        },
        {
            id: 'build-review',
            projectId: 'delivery',
            from: { projectId: 'delivery', taskId: 'build' },
            to: { projectId: 'delivery', taskId: 'review' },
            type: 'FS',
            lag: { kind: 'duration', value: { value: 0, unit: 'hour' }, sign: 1, calendar: { kind: 'successor' } }
        },
        {
            id: 'review-launch',
            projectId: 'delivery',
            from: { projectId: 'delivery', taskId: 'review' },
            to: { projectId: 'delivery', taskId: 'launch' },
            type: 'FS',
            lag: { kind: 'duration', value: { value: 0, unit: 'hour' }, sign: 1, calendar: { kind: 'successor' } }
        }
    ]
});

if (!created.ok) throw new Error(created.diagnostics.map((item) => item.message).join('\\n'));

const model = created.value;
const empty = (): GanttProjection => ({ sort: [], groupBy: [], columns: [], search: '' });

@Component({
    selector: 'projection-demo',
    imports: [GanttDemoStatus, GanttDemoControls, GanttDemoScale, ScenarioLayout, GanttModule, ButtonModule],
    standalone: true,
    template: \`<gantt-demo-controls label="Plan controls"
            ><gantt-demo-scale [(scale)]="layout.scale" />
            <p-button severity="secondary" label="Find review" (onClick)="search()" [outlined]="true" />
            <p-button label="Longest first" severity="secondary" (onClick)="sort()" [outlined]="true" />
            <p-button label="Group by team" severity="secondary" (onClick)="group()" [outlined]="true" />
            <p-button label="Compact columns" severity="secondary" (onClick)="compact()" [outlined]="true" />
            <p-button label="Reset view" severity="secondary" (onClick)="projection.set(empty())" [outlined]="true" />
        </gantt-demo-controls>
        <p-gantt-root scenarioLayout #layout="scenarioLayout" [value]="model" projectId="delivery" [columns]="columns" [(projection)]="projection" style="height: auto" [showDefaultDiagnostics]="false">
            <p-gantt-workspace style="max-height: 24rem; flex: none"><p-gantt-grid /><p-gantt-timeline [scale]="layout.scale()" [cellWidth]="120" /></p-gantt-workspace>
            <gantt-demo-status>
                @if (projection().search) {
                    Showing task names that contain {{ projection().search }}.
                }
                @if (projection().sort.length) {
                    Sorted by duration, longest first.
                }
                @if (projection().groupBy.length) {
                    Grouped by team.
                }
                @if (projection().columns.length) {
                    Showing Task and Duration.
                }
                @if (!projection().search && !projection().sort.length && !projection().groupBy.length && !projection().columns.length) {
                    Try a view control to change which tasks or columns you see.
                }
                <p-gantt-diagnostics />
            </gantt-demo-status>
        </p-gantt-root>\`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProjectionDemo {
    readonly model = model;
    readonly projection = signal(empty());
    readonly empty = empty;
    readonly columns: readonly GanttColumn[] = [
        { id: 'name', header: 'Task', width: 200, locked: true, value: { kind: 'builtin', field: 'name' } },
        { id: 'team', header: 'Team / WBS', width: 160, value: { kind: 'builtin', field: 'wbs' } },
        { id: 'start', header: 'Start', width: 160, value: { kind: 'builtin', field: 'start' } },
        { id: 'finish', header: 'Finish', width: 160, value: { kind: 'builtin', field: 'finish' } },
        { id: 'duration', header: 'Duration', width: 120, value: { kind: 'builtin', field: 'duration' } }
    ];
    search(): void {
        this.projection.update((projection) => ({ ...projection, search: 'Review' }));
    }
    sort(): void {
        this.projection.update((projection) => ({ ...projection, sort: [{ columnId: 'duration', direction: 'desc' }] }));
    }
    group(): void {
        this.projection.update((projection) => ({ ...projection, groupBy: ['team'] }));
    }
    compact(): void {
        this.projection.set({
            ...this.projection(),
            columns: [
                { id: 'name', order: 0, width: 160, locked: true },
                { id: 'duration', order: 1, width: 100 },
                { id: 'team', order: 2, hidden: true },
                { id: 'start', order: 3, hidden: true },
                { id: 'finish', order: 4, hidden: true }
            ]
        });
    }
}`
    };
    readonly files: { name: string; code: Code }[] = [
        { name: 'GanttDemoStatus.ts', code: { typescript: L_GanttDemoStatus_9bafa8 } },
        { name: 'GanttDemoPopover.ts', code: { typescript: L_GanttDemoPopover_955ee3 } },
        { name: 'GanttDemoControls.ts', code: { typescript: L_GanttDemoControls_3507d3 } },
        { name: 'GanttDemoControlRow.ts', code: { typescript: L_GanttDemoControlRow_c3c089 } },
        { name: 'GanttScenarioLayout.ts', code: { typescript: L_GanttScenarioLayout_1e0d32 } }
    ];
}
