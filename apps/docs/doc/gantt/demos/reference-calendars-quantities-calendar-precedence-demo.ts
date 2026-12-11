import { createId } from '@/doc/gantt/shared/id';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { FormsModule } from '@angular/forms';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { createGanttModel, injectGanttStore, type GanttCalendarOverride, type GanttCalendarRecord, type GanttLocalShift } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { GanttDemoControls } from '@/doc/gantt/shared/GanttDemoControls';
import { GanttDemoStatus } from '@/doc/gantt/shared/GanttDemoStatus';

type Layer = 'base' | 'derived' | 'workweek' | 'closure';

const date = '2026-11-16';
const shift = (start: string): GanttLocalShift => ({ start, end: '17:00:00', endDay: 0 });
const workweeks: GanttCalendarRecord['workweeks'] = [{ id: 'commissioning', start: date, end: date, priority: 5, week: [{ day: 1, shifts: [shift('11:00:00')] }] }];
const override: GanttCalendarOverride = { id: 'closure', priority: 10, rule: { kind: 'dates', start: date, end: date }, shifts: [], reason: 'Site closed' };
const lowerPriority: GanttCalendarOverride = { ...override, id: 'late-shift', priority: 5, shifts: [shift('12:00:00')], reason: 'Afternoon shift' };
const created = createGanttModel({
    id: 'calendar-precedence',
    projects: [{ id: 'site', name: 'Site start', zone: 'UTC', anchor: '2026-11-16T08:00:00Z', calendarId: 'base' }],
    calendars: [
        { id: 'base', name: 'Office week', zone: 'UTC', week: ([1, 2, 3, 4, 5] as const).map((day) => ({ day, shifts: [shift('09:00:00')] })) },
        { id: 'derived', name: 'Site week', zone: 'UTC', baseId: 'base', week: [{ day: 1, shifts: [shift('10:00:00')] }] }
    ],
    tasks: [{ id: 'inspect', name: 'Inspect equipment', duration: { value: 2, unit: 'hour' } }]
});

if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\n'));

const model = created.value;

@Component({
    selector: 'calendar-precedence-demo',
    imports: [FormsModule, SelectButton, ButtonModule, GanttModule, ScenarioLayout, GanttDemoControls, GanttDemoStatus],
    standalone: true,
    template: `
        <gantt-demo-controls label="Calendar precedence">
            <p-selectbutton
                class="max-w-full flex-wrap"
                ariaLabel="Calendar layer"
                [options]="layers"
                optionLabel="label"
                optionValue="value"
                [allowEmpty]="false"
                [disabled]="busy() || !snapshot().schedule"
                [ngModel]="layer()"
                (ngModelChange)="selectLayer($event)"
            />
            <p-button label="Try equal priority" [outlined]="true" severity="secondary" [disabled]="busy() || !snapshot().schedule" (onClick)="selectLayer('closure', true)" />
        </gantt-demo-controls>
        <p-gantt-root scenarioLayout [store]="store" projectId="site" [readOnly]="true" [columns]="columns" [showDefaultDiagnostics]="false">
            <p-gantt-workspace style="max-height: 16rem; flex: none"><p-gantt-grid /><p-gantt-timeline [cellWidth]="144" /></p-gantt-workspace>
        </p-gantt-root>
        <gantt-demo-status>
            Calendar: {{ snapshot().model.projects[0].calendarId }}.
            @if (snapshot().schedule?.tasks[0]; as task) {
                <div>Accepted start: {{ task.start }} · Finish: {{ task.finish }}.</div>
            }
            @if (issue(); as message) {
                <div>{{ message }}</div>
            }
        </gantt-demo-status>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class CalendarPrecedenceDemo {
    readonly store = injectGanttStore(model, { calculation: { kind: 'project', projectId: 'site' } });
    readonly snapshot = signal(this.store.getSnapshot());
    readonly layer = signal<Layer>('base');
    readonly busy = signal(false);
    readonly issue = signal('');
    readonly layers: { label: string; value: Layer }[] = [
        { label: 'Base week', value: 'base' },
        { label: 'Derived Monday', value: 'derived' },
        { label: 'Dated workweek', value: 'workweek' },
        { label: 'Priority closure', value: 'closure' }
    ];
    readonly columns = [{ id: 'name', header: 'Task', value: { kind: 'builtin', field: 'name' } }] as const;

    constructor() {
        inject(DestroyRef).onDestroy(this.store.subscribe(() => this.snapshot.set(this.store.getSnapshot())));
        void this.store.calculate({});
    }

    async selectLayer(layer: Layer, overlap = false): Promise<void> {
        this.busy.set(true);
        this.issue.set('');
        const { projects, calendars } = this.store.getSnapshot().model;
        const project = projects[0];
        const derived = calendars.find(({ id }) => id === 'derived')!;
        const result = await this.store.transact({
            id: createId(),
            base: this.store.getVersionContext(),
            origin: { kind: 'api' },
            commands: [
                { kind: 'put', collection: 'projects', record: { ...project, calendarId: layer === 'base' ? 'base' : 'derived' } },
                {
                    kind: 'put',
                    collection: 'calendars',
                    record: {
                        ...derived,
                        workweeks: layer === 'workweek' || layer === 'closure' ? workweeks : [],
                        overrides: layer === 'closure' ? [override, overlap ? { ...lowerPriority, priority: override.priority } : lowerPriority] : []
                    }
                }
            ]
        });

        if (result.status === 'committed' || result.status === 'noop') this.layer.set(layer);
        else this.issue.set(result.diagnostics.map(({ message }) => message).join(' '));

        this.busy.set(false);
    }
}
