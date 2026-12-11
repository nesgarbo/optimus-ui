import { Code } from '@/domain/code';

export const code: Code = {
    typescript: `import { ChangeDetectionStrategy, Component, ViewEncapsulation, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Box } from '@primeicons/angular/box';
import { MapMarker } from '@primeicons/angular/map-marker';
import { Users } from '@primeicons/angular/users';
import { createGanttModel, type GanttView } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { GanttDemoControls } from '@/doc/gantt/shared/GanttDemoControls';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { taskColumn } from '@/doc/gantt/shared/LaunchPlan';

const projectId = 'dispatch';
const scope = { kind: 'project', projectId } as const;
const resource = (resourceId: string) => ({ scope: 'project' as const, projectId, resourceId });
const created = createGanttModel({
    id: 'dispatch-roster',
    projects: [{ id: projectId, name: 'Pier dispatch', zone: 'UTC', anchor: '2026-11-16T08:00:00Z', settings: { horizon: { start: '2026-11-16T00:00:00Z', end: '2026-11-20T00:00:00Z' } } }],
    tasks: [
        { id: 'rig', name: 'Rig pontoon', duration: { value: 8, unit: 'hour' } },
        { id: 'mark', name: 'Mark loading lane', duration: { value: 8, unit: 'hour' }, constraint: { kind: 'start-not-before', at: '2026-11-17T08:00:00Z' } },
        { id: 'moor', name: 'Run mooring lines', duration: { value: 8, unit: 'hour' }, constraint: { kind: 'start-not-before', at: '2026-11-18T08:00:00Z' } }
    ],
    resources: [
        { id: 'crew', name: 'Rigging crew', kind: 'work', scope, group: 'Pier 2', calendarId: 'standard', zone: 'UTC', capacity: { defaultUnits: '1', periods: [] } },
        { id: 'handlers', name: 'Line handlers', kind: 'work', scope, group: 'Pier 3', calendarId: 'standard', zone: 'UTC', capacity: { defaultUnits: '2', periods: [] } },
        { id: 'markers', name: 'Lane markers', kind: 'material', scope, materialUnit: 'kit' },
        { id: 'lines', name: 'Mooring lines', kind: 'material', scope, materialUnit: 'coil' }
    ],
    assignments: [
        { id: 'rig-crew', projectId, task: { projectId, taskId: 'rig' }, resource: resource('crew'), kind: 'work', units: '1', contour: { kind: 'flat' }, participation: 'driving' },
        { id: 'moor-handlers', projectId, task: { projectId, taskId: 'moor' }, resource: resource('handlers'), kind: 'work', units: '1', contour: { kind: 'flat' }, participation: 'driving' },
        { id: 'lane-markers', projectId, task: { projectId, taskId: 'mark' }, resource: resource('markers'), kind: 'material', material: { quantity: '2', unit: 'kit' }, contour: { kind: 'flat' }, participation: 'report-only' },
        { id: 'moor-lines', projectId, task: { projectId, taskId: 'moor' }, resource: resource('lines'), kind: 'material', material: { quantity: '4', unit: 'coil' }, contour: { kind: 'flat' }, participation: 'report-only' }
    ]
});

if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\\n'));

const roster = created.value;

@Component({
    selector: 'resource-roster-demo',
    imports: [FormsModule, GanttModule, SelectButton, GanttDemoControls, ScenarioLayout, Box, MapMarker, Users],
    standalone: true,
    template: \`
        <gantt-demo-controls label="Dispatch view">
            <p-selectbutton ariaLabel="Dispatch view" [options]="views" optionLabel="label" optionValue="value" [allowEmpty]="false" [ngModel]="view()" (ngModelChange)="view.set($event)" size="small" />
        </gantt-demo-controls>
        <p-gantt-root scenarioLayout class="dispatch-roster" [value]="plan" [projectId]="projectId" [columns]="columns" [(view)]="view" [text]="text" [showDefaultDiagnostics]="false" [readOnly]="true">
            <p-gantt-resource-panel>
                <span *pGanttResourceDef="'work'; let row" class="roster-chips">
                    <span class="roster-chip"><svg data-p-icon="map-marker" aria-hidden="true"></svg>{{ row.resource.group }}</span>
                    <span class="roster-chip"><svg data-p-icon="users" aria-hidden="true"></svg>Capacity {{ row.resource.capacity?.defaultUnits }}</span>
                </span>
                <span *pGanttResourceDef="'material'; let row" class="roster-chips">
                    <span class="roster-chip roster-chip-material"><svg data-p-icon="box" aria-hidden="true"></svg>Issued per {{ row.resource.materialUnit }}</span>
                </span>
            </p-gantt-resource-panel>
            <p-gantt-workspace>
                <p-gantt-grid label="Dispatch work items" />
                <p-gantt-timeline label="Dispatch schedule" [cellWidth]="106" />
            </p-gantt-workspace>
        </p-gantt-root>
    \`,
    styles: \`
        .dispatch-roster .roster-chips {
            display: inline-flex;
            flex-wrap: wrap;
            gap: 0.375rem;
            margin-inline-start: auto;
            padding-block: 0.375rem;
        }
        .dispatch-roster .roster-chip {
            display: inline-flex;
            align-items: center;
            gap: 0.375rem;
            padding: 0.125rem 0.5rem;
            border: 1px solid var(--p-content-border-color);
            border-radius: 999px;
            background: var(--p-content-background);
            color: var(--p-text-color);
            font-size: 0.75rem;
            font-weight: 500;
            white-space: nowrap;
        }
        .dispatch-roster .roster-chip > svg {
            inline-size: 0.75rem;
            block-size: 0.75rem;
            color: var(--p-primary-color);
        }
        .dispatch-roster .roster-chip-material > svg {
            color: var(--p-text-muted-color);
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class ResourceRosterDemo {
    readonly plan = roster;
    readonly projectId = projectId;
    readonly columns = [taskColumn];
    readonly text = { resources: 'Dispatch roster' };
    readonly view = signal<GanttView>('resources');
    readonly views: { label: string; value: GanttView }[] = [
        { label: 'Resources', value: 'resources' },
        { label: 'Tasks', value: 'tasks' }
    ];
}`
};
