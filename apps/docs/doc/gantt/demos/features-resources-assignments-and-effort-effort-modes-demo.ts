import { createId } from '@/doc/gantt/shared/id';
import { GanttDemoDisclosure } from '@/doc/gantt/shared/GanttDemoDisclosure';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { createGanttModel, injectGanttStore, type GanttTaskRecord, type GanttWork } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { queryGanttLoad } from '@openng/optimus-ui/gantt';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { GanttDemoControls } from '@/doc/gantt/shared/GanttDemoControls';
import { GanttDemoStatus } from '@/doc/gantt/shared/GanttDemoStatus';

const modes: { id: GanttTaskRecord['effortMode']; name: string }[] = [
    { id: 'fixed-duration', name: 'Fixed duration' },
    { id: 'fixed-work', name: 'Fixed work' },
    { id: 'fixed-units', name: 'Fixed units' }
];
const created = createGanttModel({
    id: 'effort-modes',
    projects: [{ id: 'site', name: 'Installations', zone: 'UTC', anchor: '2026-11-16T09:00:00Z', calendarId: 'day' }],
    calendars: [{ id: 'day', name: 'Work day', zone: 'UTC', week: ([1, 2, 3, 4, 5] as const).map((day) => ({ day, shifts: [{ start: '09:00:00', end: '17:00:00', endDay: 0 }] })) }],
    tasks: modes.map(({ id, name }) => ({ id, name, effortMode: id, duration: { value: 8, unit: 'hour' }, work: { value: 8, unit: 'hour' } })),
    resources: modes.map(({ id, name }) => ({ id, name: `${name} crew`, scope: { kind: 'project', projectId: 'site' }, kind: 'work', calendarId: 'day', zone: 'UTC', capacity: { defaultUnits: '1', periods: [] } })),
    assignments: modes.map(({ id }) => ({
        id,
        projectId: 'site',
        task: { projectId: 'site', taskId: id },
        resource: { scope: 'project', projectId: 'site', resourceId: id },
        kind: 'work',
        units: '1',
        contour: { kind: 'flat' },
        participation: 'driving'
    }))
});

if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\n'));

const model = created.value;

@Component({
    selector: 'effort-modes-demo',
    imports: [GanttDemoDisclosure, ButtonModule, GanttModule, ScenarioLayout, GanttDemoControls, GanttDemoStatus],
    standalone: true,
    template: `
        <gantt-demo-controls label="Effort comparison">
            <p-button label="Apply comparison" [disabled]="busy() || !snapshot().schedule || snapshot().canUndo" (onClick)="compare()" />
            <p-button label="Reset" severity="secondary" [outlined]="true" [disabled]="busy() || !snapshot().canUndo" (onClick)="reset()" />
            <gantt-demo-disclosure label="Comparison details">
                <ng-template #panelContent>
                    <div class="overflow-x-auto p-3">
                        <table class="w-full text-left text-sm">
                            <caption class="pb-2 text-left">
                                Accepted quantities and calculated assignment periods
                            </caption>
                            <thead>
                                <tr>
                                    <th scope="col" class="p-2">Mode</th>
                                    <th scope="col" class="p-2">Authored duration / work / units</th>
                                    <th scope="col" class="p-2">Scheduled duration / work</th>
                                    <th scope="col" class="p-2">Assignment periods (UTC)</th>
                                </tr>
                            </thead>
                            <tbody>
                                @for (row of rows(); track row.task.id) {
                                    <tr>
                                        <th class="p-2" scope="row">{{ row.task.name }}</th>
                                        <td class="p-2">{{ hours(row.task.duration) }} / {{ hours(row.task.work) }} / {{ row.assignment?.units ?? '—' }}</td>
                                        <td class="p-2">{{ hours(row.schedule?.duration) }} / {{ hours(row.schedule?.work) }}</td>
                                        <td class="p-2">
                                            @for (period of row.periods; track period.range.start) {
                                                <div>{{ instant(period.range.start) }} to {{ instant(period.range.end) }} · {{ period.units }} units · {{ hours(period.work) }}</div>
                                            }
                                        </td>
                                    </tr>
                                }
                            </tbody>
                        </table>
                    </div>
                    <div class="overflow-x-auto p-3">
                        <table class="w-full text-left text-sm">
                            <caption class="pb-2 text-left">
                                Daily demand and capacity by crew
                            </caption>
                            <thead>
                                <tr>
                                    <th scope="col" class="p-2">Crew</th>
                                    <th scope="col" class="p-2">Date (UTC)</th>
                                    <th scope="col" class="p-2">Demand</th>
                                    <th scope="col" class="p-2">Capacity</th>
                                    <th scope="col" class="p-2">Overload</th>
                                </tr>
                            </thead>
                            <tbody>
                                @for (bucket of load(); track bucket.resource.resourceId + bucket.range.start) {
                                    <tr>
                                        <th scope="row" class="p-2">{{ bucket.resource.resourceId }}</th>
                                        <td class="p-2">{{ bucket.range.start.slice(0, 10) }}</td>
                                        <td class="p-2">{{ hours(bucket.demand) }}</td>
                                        <td class="p-2">{{ hours(bucket.capacity) }}</td>
                                        <td class="p-2">{{ bucket.overloads.length > 0 ? 'Yes' : 'No' }}</td>
                                    </tr>
                                }
                            </tbody>
                        </table>
                    </div>
                </ng-template>
            </gantt-demo-disclosure>
        </gantt-demo-controls>
        <p class="m-0 px-3 pb-2 text-sm">Double assignment units for fixed duration and fixed work. Double task work for fixed units.</p>
        <p-gantt-root scenarioLayout [store]="store" projectId="site" [readOnly]="true" [columns]="columns" [showDefaultDiagnostics]="false">
            <p-gantt-workspace style="min-height: 14rem; max-height: 18rem; flex: none"><p-gantt-grid /><p-gantt-timeline [cellWidth]="128" /></p-gantt-workspace>
        </p-gantt-root>
        <gantt-demo-status>{{ issue() }}</gantt-demo-status>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class EffortModesDemo {
    readonly store = injectGanttStore(model, { calculation: { kind: 'project', projectId: 'site' } });
    readonly snapshot = signal(this.store.getSnapshot());
    readonly busy = signal(false);
    readonly issue = signal('');
    readonly columns = [{ id: 'name', header: 'Task', value: { kind: 'builtin', field: 'name' } }] as const;
    readonly rows = computed(() => {
        const { model, schedule } = this.snapshot();

        return model.tasks.map((task) => ({
            task,
            assignment: model.assignments.find(({ id }) => id === task.id),
            schedule: schedule?.tasks.find((entry) => entry.task.taskId === task.id),
            periods: schedule?.assignments.find((entry) => entry.assignment.assignmentId === task.id)?.periods ?? []
        }));
    });
    readonly load = computed(() => {
        const result = queryGanttLoad(this.snapshot(), { zone: 'UTC', range: { start: '2026-11-16T00:00:00Z', end: '2026-11-18T00:00:00Z' }, bucket: 'day' });

        return result.ok ? result.value.buckets : [];
    });

    constructor() {
        inject(DestroyRef).onDestroy(this.store.subscribe(() => this.snapshot.set(this.store.getSnapshot())));
        void this.store.calculate({});
    }

    async compare(): Promise<void> {
        this.busy.set(true);
        const { tasks, assignments } = this.store.getSnapshot().model;
        const fixedUnits = tasks.find(({ id }) => id === 'fixed-units')!;
        const result = await this.store.transact({
            id: createId(),
            base: this.store.getVersionContext(),
            origin: { kind: 'api' },
            commands: [
                ...assignments.filter(({ id }) => id !== 'fixed-units').map((record) => ({ kind: 'put', collection: 'assignments', record: { ...record, units: '2' } }) as const),
                { kind: 'put', collection: 'tasks', record: { ...fixedUnits, work: { value: 16, unit: 'hour' } } }
            ]
        });

        this.issue.set(result.status === 'committed' ? '' : result.diagnostics.map(({ message }) => message).join(' '));
        this.busy.set(false);
    }

    async reset(): Promise<void> {
        this.busy.set(true);
        const result = await this.store.undo({ id: createId() });

        this.issue.set(result.status === 'committed' ? '' : result.diagnostics.map(({ message }) => message).join(' '));
        this.busy.set(false);
    }

    instant(value: string): string {
        return value.slice(5, 16).replace('T', ' ');
    }

    hours(quantity?: GanttWork): string {
        return quantity ? `${Number(quantity.value) / 3600} h` : '—';
    }
}
