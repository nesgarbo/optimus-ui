import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { RuntimeFirstPlanDemo } from '../../demos/getting-started-architecture-runtime-first-plan-demo';
import { FirstPlanDemo } from '../../demos/getting-started-architecture-first-plan-demo';
import { L_GanttDemoControlRow_c3c089, L_GanttDemoControls_3507d3, L_GanttDemoPopover_955ee3, L_GanttDemoStatus_9bafa8, L_GanttScenarioLayout_1e0d32, L_PlanControls_2197dd } from '../features-d1-listings';

@Component({
    selector: 'gantt-getting-started-architecture-first-gantt-plan-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, FirstPlanDemo, RuntimeFirstPlanDemo, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Follow <a [routerLink]="'/gantt/getting-started/setup'" class="doc-link">Setup</a> to install the runtime and load its styles. Save the source below as <i>src/app/runtime-first-plan-demo.ts</i>. In your app component, import
                <i>RuntimeFirstPlanDemo</i> from <i>./runtime-first-plan-demo</i>, add it to the component's <i>imports</i>, and render <i>&lt;app-first-gantt-plan /&gt;</i> in the template.
            </p>
        </app-docsectiontext>
        <div class="card">
            <app-first-gantt-plan />
        </div>
        <p class="doc-section-file"><strong>RuntimeFirstPlanDemo.ts</strong></p>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The model factory validates the one-task plan. The bounded root gives the Grid and Timeline a scrollable workspace. Add
                <a [routerLink]="'/gantt/getting-started/setup'" fragment="ui-parts" class="doc-link">UI parts and editing</a> when you need them.
            </p>
            <h3 id="explore-a-larger-plan">Explore a larger plan</h3>
            <p>
                Design, Build, and Review run in dependency order. The summary spans its children, and Launch is a milestone with equal start and finish dates. Switch the timescale or collapse the summary to see how the Grid and Timeline follow the
                same project.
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
            <p>This example adds a showcase timescale control and a larger model. Its source tabs include the helpers for those controls.</p>
            <h3 id="custom-content">Custom content</h3>
            <p>
                Use a <a [routerLink]="'/gantt/features/customization/cells-headers'" class="doc-link">cell or header template</a> for custom Grid content or a
                <a [routerLink]="'/gantt/features/customization/taskbar-templates'" class="doc-link">task bar template</a> for Timeline labels. The runtime still owns the surrounding elements, position, and interaction.
            </p>
        </app-docsectiontext>
    `
})
export class GanttGettingStartedArchitectureFirstGanttPlanDoc {
    readonly code1: Code = {
        typescript: `import { Component } from '@angular/core';
import { createGanttModel, type GanttDiagnostic } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';

@Component({
    selector: 'app-first-gantt-plan',
    imports: [GanttModule],
    standalone: true,
    template: \`
        <p-gantt-root [value]="model" projectId="delivery" [readOnly]="true" style="height: 20rem" [showDefaultDiagnostics]="false">
            <p-gantt-workspace>
                <p-gantt-grid label="Delivery tasks" />
                <p-gantt-timeline label="Delivery timeline" />
            </p-gantt-workspace>
            <p-gantt-diagnostics>
                <p
                    *pGanttDiagnosticsDef="let panel"
                    role="status"
                    [title]="summary(panel.diagnostics)"
                    style="block-size: 2.75rem; margin: 0; padding-inline: 1rem; overflow: hidden; line-height: 2.75rem; white-space: nowrap; text-overflow: ellipsis"
                >
                    {{ summary(panel.diagnostics) }}
                </p>
            </p-gantt-diagnostics>
        </p-gantt-root>
    \`
})
export class RuntimeFirstPlanDemo {
    readonly model = (() => {
        const result = createGanttModel({
            projects: [{ id: 'delivery', name: 'Delivery', zone: 'UTC', anchor: '2026-11-16T08:00:00Z' }],
            tasks: [{ id: 'design', name: 'Design', duration: { value: 1, unit: 'day' } }]
        });

        if (!result.ok) throw new Error(result.diagnostics.map((issue) => issue.message).join(' '));

        return result.value;
    })();

    /** One line: the first diagnostic, with a count of the rest. */
    summary(diagnostics: readonly GanttDiagnostic[]): string {
        const [first] = diagnostics;

        if (!first) return '';

        return diagnostics.length > 1 ? \`\${first.message} (+\${diagnostics.length - 1} more)\` : first.message;
    }
}`
    };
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
