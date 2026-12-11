import { Directive, signal } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import type { GanttModel, GanttRoot, GanttSourceError, GanttTaskInteractionEvent } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { PlanControls } from '@/doc/gantt/shared/PlanControls';
import { GanttDemoStatus } from '@/doc/gantt/shared/GanttDemoStatus';

const deliveryPlan: GanttModel = {
    schemaVersion: { major: 1, minor: 0 },
    editVersion: 1,
    id: 'delivery-2026',
    name: 'Release delivery',
    editRevision: 0,
    settingsRevision: 0,
    projects: [
        {
            id: 'release',
            name: 'November delivery',
            direction: 'forward',
            anchor: '2026-11-16T06:00:00Z',
            calendarId: 'office',
            zone: 'Europe/Istanbul',
            statusDate: '2026-11-17T06:00:00Z',
            settings: {
                defaultTaskMode: 'auto',
                defaultEffortMode: 'fixed-duration',
                participation: 'independent',
                resourceCalendars: 'intersect',
                lagCalendar: 'successor',
                hoursPerDay: '8',
                hoursPerWeek: '40',
                physicalRollup: 'duration-weighted',
                horizon: { start: '2026-11-01T00:00:00Z', end: '2027-01-01T00:00:00Z' },
                timezoneRules: { provider: 'host-intl', version: 'host-unspecified', pinned: false }
            }
        }
    ],
    tasks: [
        {
            id: 'delivery',
            projectId: 'release',
            parentId: null,
            order: 0,
            kind: 'summary',
            name: 'Delivery',
            active: true,
            placement: 'scheduled',
            mode: 'auto',
            effortMode: 'fixed-duration',
            constraint: { kind: 'asap' },
            priority: 500,
            segments: []
        },
        {
            id: 'design',
            projectId: 'release',
            parentId: 'delivery',
            order: 0,
            kind: 'task',
            name: 'Design review',
            active: true,
            placement: 'scheduled',
            mode: 'manual',
            effortMode: 'fixed-duration',
            start: '2026-11-16T06:00:00Z',
            finish: '2026-11-16T14:00:00Z',
            duration: { basis: 'working', value: '28800', unit: 'second' },
            work: { value: '28800', unit: 'second' },
            constraint: { kind: 'asap' },
            priority: 600,
            actuals: {
                start: '2026-11-16T06:00:00Z',
                finish: '2026-11-16T14:00:00Z',
                duration: { basis: 'working', value: '28800', unit: 'second' },
                work: { value: '28800', unit: 'second' },
                remainingWork: { value: '0', unit: 'second' },
                remainingDuration: { basis: 'working', value: '0', unit: 'second' },
                segments: [{ id: 'design-done', range: { start: '2026-11-16T06:00:00Z', end: '2026-11-16T14:00:00Z' }, work: { value: '28800', unit: 'second' }, protected: true }]
            },
            completion: { duration: '1', work: '1', physical: '1' },
            segments: []
        },
        {
            id: 'build',
            projectId: 'release',
            parentId: 'delivery',
            order: 1,
            kind: 'task',
            name: 'Build package',
            active: true,
            placement: 'scheduled',
            mode: 'auto',
            effortMode: 'fixed-work',
            duration: { basis: 'working', value: '57600', unit: 'second' },
            work: { value: '57600', unit: 'second' },
            constraint: { kind: 'asap' },
            priority: 500,
            segments: [],
            completion: { physical: '0' }
        },
        {
            id: 'ship',
            projectId: 'release',
            parentId: 'delivery',
            order: 2,
            kind: 'milestone',
            name: 'Ship',
            active: true,
            placement: 'scheduled',
            mode: 'auto',
            effortMode: 'fixed-duration',
            duration: { basis: 'working', value: '0', unit: 'second' },
            deadline: '2026-11-20T14:00:00Z',
            constraint: { kind: 'asap' },
            priority: 500,
            segments: []
        }
    ],
    dependencies: [
        {
            id: 'design-build',
            projectId: 'release',
            from: { projectId: 'release', taskId: 'design' },
            to: { projectId: 'release', taskId: 'build' },
            type: 'FS',
            lag: { kind: 'duration', value: { basis: 'working', value: '0', unit: 'second' }, sign: 1, calendar: { kind: 'successor' } }
        },
        {
            id: 'build-ship',
            projectId: 'release',
            from: { projectId: 'release', taskId: 'build' },
            to: { projectId: 'release', taskId: 'ship' },
            type: 'FS',
            lag: { kind: 'duration', value: { basis: 'elapsed', value: '0', unit: 'second' }, sign: 1, calendar: { kind: 'successor' } }
        }
    ],
    calendars: [
        {
            id: 'office',
            name: 'Office 09:00 to 17:00',
            zone: 'Europe/Istanbul',
            week: [
                { day: 1, shifts: [{ start: '09:00:00', end: '17:00:00', endDay: 0 }] },
                { day: 2, shifts: [{ start: '09:00:00', end: '17:00:00', endDay: 0 }] },
                { day: 3, shifts: [{ start: '09:00:00', end: '17:00:00', endDay: 0 }] },
                { day: 4, shifts: [{ start: '09:00:00', end: '17:00:00', endDay: 0 }] },
                { day: 5, shifts: [{ start: '09:00:00', end: '17:00:00', endDay: 0 }] }
            ],
            workweeks: [],
            overrides: [],
            dst: { gap: 'next-valid', fold: 'both' }
        }
    ],
    resources: [{ id: 'ada', scope: { kind: 'document' }, kind: 'work', name: 'Ada', calendarId: 'office', zone: 'Europe/Istanbul', capacity: { defaultUnits: '1', periods: [] } }],
    assignments: [
        {
            id: 'ada-design',
            projectId: 'release',
            task: { projectId: 'release', taskId: 'design' },
            resource: { scope: 'document', resourceId: 'ada' },
            kind: 'work',
            units: '1',
            work: { value: '28800', unit: 'second' },
            actualWork: { value: '28800', unit: 'second' },
            remainingWork: { value: '0', unit: 'second' },
            actualPeriods: [{ range: { start: '2026-11-16T06:00:00Z', end: '2026-11-16T14:00:00Z' }, work: { value: '28800', unit: 'second' }, protected: true }],
            contour: { kind: 'flat' },
            participation: 'driving'
        },
        {
            id: 'ada-build',
            projectId: 'release',
            task: { projectId: 'release', taskId: 'build' },
            resource: { scope: 'document', resourceId: 'ada' },
            kind: 'work',
            units: '1',
            work: { value: '57600', unit: 'second' },
            contour: { kind: 'flat' },
            participation: 'driving'
        }
    ],
    baselines: [],
    rateTables: [],
    costs: [],
    levelingDecisions: [],
    externalIds: [],
    customFields: [],
    extensions: [],
    versions: [],
    scenarios: [],
    provenance: []
};

export const setupImports = [PlanControls, ScenarioLayout, GanttModule, ButtonModule, GanttDemoStatus];

export const setupWorkspace = `
        <gantt-plan-controls label="Plan controls" [(scale)]="scale">
                <p-button severity="secondary" label="Edit build" [disabled]="!planReady()" (onClick)="gantt.getActions().edit(build)" [outlined]="true" />
                <p-button label="Undo" severity="secondary" [disabled]="!canUndo()" (onClick)="gantt.getActions().undo()" [text]="true" />
                <p-button label="Invalid project" severity="secondary" (onClick)="projectId.set('missing')" [text]="true" />
                <p-button label="Restore project" severity="secondary" (onClick)="restore()" [text]="true" />
                <p-button label="Reload plan" severity="secondary" (onClick)="reload()" [outlined]="true" />
            </gantt-plan-controls>
        <p-gantt-root
            scenarioLayout
            #gantt="pGanttRoot"
            [value]="value()"
            [projectId]="projectId()"
            style="height: auto"
            (ready)="acceptPlan(gantt)"
            (commit)="acceptCommit(gantt)"
            (sourceError)="sourceError($event)"
            (taskClick)="selected($event)"
            [showDefaultDiagnostics]="false"
        >
            <p-gantt-workspace style="max-height: 22rem; flex: none"><p-gantt-grid /><p-gantt-timeline [scale]="scale()" [cellWidth]="112" /></p-gantt-workspace>
`;

export const setupFooter = `
            <gantt-demo-status>{{ message() }} Accepted commits: {{ commits() }}.<p-gantt-diagnostics /></gantt-demo-status>
        </p-gantt-root>
    `;

@Directive()
export class SetupPlan {
    readonly value = signal(deliveryPlan);
    readonly scale = signal<'day' | 'week' | 'month'>('day');
    readonly projectId = signal('release');
    readonly build = { projectId: 'release', taskId: 'build' };
    readonly message = signal('Select a task or edit Build package.');
    readonly commits = signal(0);
    readonly planReady = signal(false);
    readonly canUndo = signal(false);
    acceptPlan(root: GanttRoot): void {
        this.planReady.set(true);
        this.updateUndo(root);
    }
    private updateUndo(root: GanttRoot): void {
        this.canUndo.set(root.getStore().getPublication().canUndo);
    }
    acceptCommit(root: GanttRoot): void {
        this.commits.update((count) => count + 1);
        this.updateUndo(root);
    }
    sourceError(error: GanttSourceError): void {
        this.message.set(error.diagnostics[0]?.message ?? 'Source rejected.');
    }
    selected(event: GanttTaskInteractionEvent): void {
        this.message.set(`Selected ${event.task.name}.`);
    }
    restore(): void {
        this.projectId.set('release');
        this.message.set('The accepted plan and history are preserved.');
    }
    reload(): void {
        this.planReady.set(false);
        this.value.set(structuredClone(deliveryPlan));
        this.canUndo.set(false);
        this.projectId.set('release');
        this.message.set('Reloaded the original plan with a fresh history.');
    }
}
