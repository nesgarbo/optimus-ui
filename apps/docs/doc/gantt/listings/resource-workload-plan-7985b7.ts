import { Code } from '@/domain/code';

export const code: Code = {
    typescript: `import { Directive, signal } from '@angular/core';
import { createGanttModel, type GanttColumn, type GanttView } from '@openng/optimus-ui/gantt';

const range = { start: '2026-11-16T00:00:00Z', end: '2026-11-19T00:00:00Z' };
const created = createGanttModel({
    id: 'resource-workload',
    projects: [{ id: 'field', name: 'Field work', zone: 'UTC', anchor: '2026-11-16T08:00:00Z', settings: { horizon: range } }],
    tasks: [
        { id: 'survey', name: 'Survey site', duration: { value: 8, unit: 'hour' } },
        { id: 'install', name: 'Install equipment', duration: { value: 8, unit: 'hour' } },
        { id: 'inspect', name: 'Inspect equipment', duration: { value: 4, unit: 'hour' }, constraint: { kind: 'start-not-before', at: '2026-11-17T08:00:00Z' } }
    ],
    resources: [
        { id: 'crew', name: 'Field crew', scope: { kind: 'project', projectId: 'field' }, kind: 'work', calendarId: 'standard', zone: 'UTC', capacity: { defaultUnits: '1', periods: [] } },
        { id: 'inspection', name: 'Inspection crew', scope: { kind: 'project', projectId: 'field' }, kind: 'work', calendarId: 'standard', zone: 'UTC', capacity: { defaultUnits: '1', periods: [] } }
    ],
    assignments: [
        ['survey', 'crew'],
        ['install', 'crew'],
        ['inspect', 'inspection']
    ].map(([taskId, resourceId]) => ({
        id: taskId + '-' + resourceId,
        projectId: 'field',
        task: { projectId: 'field', taskId },
        resource: { scope: 'project' as const, projectId: 'field', resourceId },
        kind: 'work' as const,
        units: '1',
        contour: { kind: 'flat' as const },
        participation: 'driving' as const
    }))
});

if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\\n'));

const model = created.value;
let workloadDemoId = 0;

export const workloadWorkspace = \`
        <gantt-demo-controls label="Workload controls">
            <div class="grid gap-1">
                <span [id]="viewLabelId" class="text-xs font-medium text-muted-color">View</span>
                <p-selectbutton class="max-w-full flex-wrap" [ariaLabelledBy]="viewLabelId" [options]="views" optionLabel="label" optionValue="value" [allowEmpty]="false" [ngModel]="view()" (ngModelChange)="view.set($event)" />
            </div>
            <div class="grid gap-1">
                <span [id]="intervalLabelId" class="text-xs font-medium text-muted-color">Load interval</span>
                <p-selectbutton class="max-w-full flex-wrap" [ariaLabelledBy]="intervalLabelId" [options]="buckets" optionLabel="label" optionValue="value" [allowEmpty]="false" [ngModel]="bucket()" (ngModelChange)="bucket.set($event)" />
            </div>
            <label>Report time zone<p-select ariaLabel="Report time zone" [options]="zones" [ngModel]="zone()" (ngModelChange)="zone.set($event)" /></label>
        </gantt-demo-controls>
        <p-gantt-root scenarioLayout [value]="model" projectId="field" [readOnly]="true" [columns]="columns" [(view)]="view" [showDefaultDiagnostics]="false">
            <p-gantt-workspace style="max-height: 16rem; flex: none"><p-gantt-grid /><p-gantt-timeline [cellWidth]="120" /></p-gantt-workspace>
\`;

export const workloadFooter = \`            <p-gantt-histogram [zone]="zone()" [range]="range" [bucket]="bucket()" />
        </p-gantt-root>
    \`;

@Directive()
export class ResourceWorkloadPlan {
    private readonly id = ++workloadDemoId;
    readonly viewLabelId = \`gantt-workload-view-\${this.id}\`;
    readonly intervalLabelId = \`gantt-workload-interval-\${this.id}\`;
    readonly model = model;
    readonly range = range;
    readonly columns = [{ id: 'name', header: 'Task', value: { kind: 'builtin', field: 'name' } }] satisfies readonly GanttColumn[];
    readonly view = signal<GanttView>('resources');
    readonly bucket = signal<'day' | 'week' | 'month'>('day');
    readonly zone = signal('UTC');
    readonly zones = ['UTC', 'Europe/Berlin'];
    readonly views: { label: string; value: GanttView }[] = [
        { label: 'Tasks', value: 'tasks' },
        { label: 'Resources', value: 'resources' },
        { label: 'Assignments', value: 'assignments' }
    ];
    readonly buckets = [
        { label: 'Day', value: 'day' },
        { label: 'Week', value: 'week' },
        { label: 'Month', value: 'month' }
    ];
}`
};
