import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { SchedulingDecisionsDemo } from '../../demos/features-scheduling-auto-manual-scheduling-decisions-demo';
import {
    L_GanttDemoControlRow_c3c089,
    L_GanttDemoControls_3507d3,
    L_GanttDemoDisclosure_a7b94a,
    L_GanttDemoPopover_e7cdcf,
    L_GanttDemoStatus_9bafa8,
    L_GanttScenarioLayout_1e0d32,
    L_GanttWorkflowControls_3257ab,
    L_id_ed1189
} from '../features-d2-listings';

@Component({
    selector: 'gantt-features-scheduling-auto-manual-choose-scheduling-authority-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, SchedulingDecisionsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Set a task's <i>mode</i> to <i>auto</i> to calculate its placement from project direction, dependencies, constraints, calendars, and remaining work. Use <i>manual</i> when the task has explicitly authored endpoints. Check the
                resulting <i>GanttTaskSchedule.status</i> and diagnostics in both modes. A manual record can still drive automatic successors through a dependency.
            </p>
            <p>
                The project <i>direction</i> defines its scheduling anchor. In a forward project, the anchor is a start bound. In a backward project, it is a finish bound. Add <i>analysisStart</i> when the backward project needs complete slack
                analysis.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Use this input when creating a model with a required finish. To compare the same set of tasks in a forward plan, supply a start anchor and select <i>direction: 'forward'</i>. The manual task records keep their authored dates in either
                model.
            </p>
            <p>
                Switch from <strong>Forward</strong> to <strong>Backward</strong> and compare the scheduled ranges. Build moves from Monday to Friday when the transaction sets the finish anchor and gives Build and Review <i>alap</i> constraints. The
                manual briefing stays on Monday from 09:00 to 11:00 UTC.
            </p>
        </app-docsectiontext>
        <div class="card">
            <scheduling-decisions-demo />
        </div>
        <p class="font-semibold mt-4 mb-1">SchedulingDecisionsDemo.ts</p>
        <app-code [code]="demoMain" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        @for (file of files; track file.name) {
            <p class="font-semibold mt-4 mb-1">{{ file.name }}</p>
            <app-code [code]="file.code" [hideStackBlitz]="true"></app-code>
        }
    `
})
export class GanttFeaturesSchedulingAutoManualChooseSchedulingAuthorityDoc {
    readonly code1: Code = {
        typescript: `import type { GanttProjectInput } from '@openng/optimus-ui/gantt';

const release: GanttProjectInput = {
    id: 'release',
    name: 'Release',
    direction: 'backward',
    zone: 'UTC',
    anchor: '2026-11-20T17:00:00Z',
    analysisStart: '2026-11-16T08:00:00Z'
};`
    };
    readonly demoMain: Code = {
        typescript: `import { createId } from '@/doc/gantt/shared/id';
import { GanttDemoDisclosure } from '@/doc/gantt/shared/GanttDemoDisclosure';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { createGanttModel, injectGanttStore, type GanttCommand, type GanttDependencyRecord, type GanttDuration, type GanttTaskBounds } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { GanttDemoControls } from '@/doc/gantt/shared/GanttDemoControls';
import { GanttDemoStatus } from '@/doc/gantt/shared/GanttDemoStatus';

type Plan = 'forward' | 'backward' | 'conflict';

const start = '2026-11-16T09:00:00Z';
const finish = '2026-11-20T17:00:00Z';
const dependencies: readonly GanttDependencyRecord[] = [
    {
        id: 'brief-build',
        projectId: 'release',
        from: { projectId: 'release', taskId: 'brief' },
        to: { projectId: 'release', taskId: 'build' },
        type: 'FS',
        lag: { kind: 'duration', sign: 1, value: { value: 0, unit: 'hour' }, calendar: { kind: 'successor' } }
    },
    {
        id: 'build-review',
        projectId: 'release',
        from: { projectId: 'release', taskId: 'build' },
        to: { projectId: 'release', taskId: 'review' },
        type: 'FS',
        lag: { kind: 'duration', sign: 1, value: { value: 0, unit: 'hour' }, calendar: { kind: 'successor' } }
    }
];
const created = createGanttModel({
    id: 'scheduling-decisions',
    projects: [{ id: 'release', name: 'Release review', zone: 'UTC', calendarId: 'office', anchor: start, analysisStart: start }],
    calendars: [{ id: 'office', name: 'Office', zone: 'UTC', week: ([1, 2, 3, 4, 5] as const).map((day) => ({ day, shifts: [{ start: '09:00:00', end: '17:00:00', endDay: 0 }] })) }],
    tasks: [
        { id: 'brief', name: 'Manual briefing', mode: 'manual', start, finish: '2026-11-16T11:00:00Z' },
        { id: 'build', name: 'Build', duration: { value: 4, unit: 'hour' } },
        { id: 'review', name: 'Review', duration: { value: 4, unit: 'hour' }, deadline: '2026-11-17T10:00:00Z' },
        { id: 'audit', name: 'Parallel audit', duration: { value: 24, unit: 'hour' } }
    ],
    dependencies
});

if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\\n'));

const model = created.value;

@Component({
    selector: 'scheduling-decisions-demo',
    imports: [GanttDemoDisclosure, FormsModule, SelectButton, GanttModule, ScenarioLayout, GanttDemoControls, GanttDemoStatus],
    standalone: true,
    template: \`
        <gantt-demo-controls label="Scheduling decisions">
            <div class="grid gap-1">
                <span class="text-xs font-medium text-muted-color">Scheduling direction</span>
                <p-selectbutton
                    class="max-w-full flex-wrap"
                    ariaLabel="Scheduling direction"
                    [options]="plans"
                    optionLabel="label"
                    optionValue="value"
                    [allowEmpty]="false"
                    [disabled]="busy() || !snapshot().schedule"
                    [ngModel]="plan()"
                    (ngModelChange)="selectPlan($event)"
                />
            </div>
            <gantt-demo-disclosure label="Schedule analysis">
                <ng-template #panelContent>
                    @for (diagnostic of snapshot().diagnostics; track $index) {
                        <p>{{ diagnostic.message }}</p>
                    }
                    @if (snapshot().schedule; as schedule) {
                        <div class="overflow-x-auto p-3">
                            <table class="w-full text-left text-sm">
                                <caption class="pb-2 text-left">
                                    Accepted task analysis · dates in UTC, slack in working hours
                                </caption>
                                <thead>
                                    <tr>
                                        <th scope="col" class="p-2">Task</th>
                                        <th scope="col" class="p-2">Status</th>
                                        <th scope="col" class="p-2">Scheduled range</th>
                                        <th scope="col" class="p-2">Early range</th>
                                        <th scope="col" class="p-2">Late range</th>
                                        <th scope="col" class="p-2">Free slack</th>
                                        <th scope="col" class="p-2">Total slack</th>
                                        <th scope="col" class="p-2">Target slack</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    @for (task of schedule.tasks; track task.task.taskId) {
                                        <tr>
                                            <th scope="row" class="p-2">{{ names.get(task.task.taskId) }}</th>
                                            <td class="p-2">{{ task.status }} · {{ task.critical }}</td>
                                            <td class="p-2">{{ task.start && task.finish ? bounds({ start: task.start, finish: task.finish }) : 'Unavailable' }}</td>
                                            <td class="p-2">{{ bounds(task.early) }}</td>
                                            <td class="p-2">{{ bounds(task.late) }}</td>
                                            <td class="p-2">{{ hours(task.slack?.free, task.slack?.freeSign) }}</td>
                                            <td class="p-2">{{ hours(task.slack?.total, task.slack?.totalSign) }}</td>
                                            <td class="p-2">{{ hours(task.targetSlack?.duration.value, task.targetSlack?.duration.sign) }}</td>
                                        </tr>
                                    }
                                </tbody>
                            </table>
                        </div>
                    }
                </ng-template>
            </gantt-demo-disclosure>
        </gantt-demo-controls>
        <p-gantt-root scenarioLayout [store]="store" projectId="release" [readOnly]="true" [showDefaultDiagnostics]="false" [columns]="columns">
            <p-gantt-workspace style="min-height: 14rem; max-height: 18rem; flex: none"><p-gantt-grid /><p-gantt-timeline [cellWidth]="128" /></p-gantt-workspace>
        </p-gantt-root>
        <gantt-demo-status>
            Driving tasks: {{ drivingTasks() }}. Schedule: {{ snapshot().schedule?.status ?? 'pending' }}. Anchor: {{ date(snapshot().model.projects[0].anchor) }} UTC.
            @if (issue(); as message) {
                {{ message }}
            }
            @if (snapshot().diagnostics[0]; as diagnostic) {
                <div>{{ diagnostic.message }}</div>
            }
        </gantt-demo-status>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SchedulingDecisionsDemo {
    readonly store = injectGanttStore(model, { calculation: { kind: 'project', projectId: 'release' } });
    readonly snapshot = signal(this.store.getSnapshot());
    readonly plan = signal<Plan>('forward');
    readonly busy = signal(false);
    readonly issue = signal('');
    readonly names = new Map(model.tasks.map((task) => [task.id, task.name]));
    readonly drivingTasks = computed(() => {
        const schedule = this.snapshot().schedule;

        if (!schedule) return 'pending';

        return (
            schedule.tasks
                .filter(({ critical }) => critical === 'driving')
                .map(({ task }) => this.names.get(task.taskId))
                .join(', ') || 'none'
        );
    });
    readonly plans: { label: string; value: Plan }[] = [
        { label: 'Forward', value: 'forward' },
        { label: 'Backward', value: 'backward' },
        { label: 'Conflicting start', value: 'conflict' }
    ];
    readonly columns = [{ id: 'name', header: 'Task', value: { kind: 'builtin', field: 'name' } }] as const;

    constructor() {
        inject(DestroyRef).onDestroy(this.store.subscribe(() => this.snapshot.set(this.store.getSnapshot())));
        void this.store.calculate({});
    }

    async selectPlan(plan: Plan): Promise<void> {
        this.busy.set(true);
        this.issue.set('');
        const model = this.store.getSnapshot().model;
        const project = model.projects[0];
        const backward = plan === 'backward';
        const result = await this.store.transact({
            id: createId(),
            base: this.store.getVersionContext(),
            origin: { kind: 'api' },
            calculationPolicy: plan === 'conflict' ? 'allow-conflicted' : 'require-feasible',
            commands: [
                { kind: 'put', collection: 'projects', record: { ...project, direction: backward ? 'backward' : 'forward', anchor: backward ? finish : start } },
                ...model.tasks
                    .filter((task) => task.id === 'build' || task.id === 'review')
                    .map<GanttCommand>((task) => ({
                        kind: 'put',
                        collection: 'tasks',
                        record: { ...task, constraint: plan === 'conflict' && task.id === 'build' ? { kind: 'must-start', at: start } : { kind: backward ? 'alap' : 'asap' } }
                    }))
            ]
        });

        if (result.status === 'committed' || result.status === 'noop') this.plan.set(plan);
        else this.issue.set(result.diagnostics.map(({ message }) => message).join(' '));

        this.busy.set(false);
    }

    date(instant: string): string {
        return instant.slice(5, 16).replace('T', ' ');
    }

    bounds(range?: GanttTaskBounds): string {
        return range ? \`\${this.date(range.start)} – \${this.date(range.finish)}\` : 'Unavailable';
    }

    hours(duration?: GanttDuration, sign = 1): string {
        return duration ? \`\${(Number(duration.value) * sign) / 3600} h\` : 'Unavailable';
    }
}`
    };
    readonly files: { name: string; code: Code }[] = [
        { name: 'id.ts', code: { typescript: L_id_ed1189 } },
        { name: 'GanttDemoDisclosure.ts', code: { typescript: L_GanttDemoDisclosure_a7b94a } },
        { name: 'GanttDemoPopover.ts', code: { typescript: L_GanttDemoPopover_e7cdcf } },
        { name: 'GanttWorkflowControls.ts', code: { typescript: L_GanttWorkflowControls_3257ab } },
        { name: 'GanttDemoControls.ts', code: { typescript: L_GanttDemoControls_3507d3 } },
        { name: 'GanttDemoControlRow.ts', code: { typescript: L_GanttDemoControlRow_c3c089 } },
        { name: 'GanttScenarioLayout.ts', code: { typescript: L_GanttScenarioLayout_1e0d32 } },
        { name: 'GanttDemoStatus.ts', code: { typescript: L_GanttDemoStatus_9bafa8 } }
    ];
}
