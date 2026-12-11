import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { CalendarPrecedenceDemo } from '../../demos/reference-calendars-quantities-calendar-precedence-demo';
import { L_GanttDemoControlRow_c3c089, L_GanttDemoControls_3507d3, L_GanttDemoPopover_955ee3, L_GanttDemoStatus_9bafa8, L_GanttScenarioLayout_1e0d32, L_id_ed1189 } from '../features-d1-listings';

@Component({
    selector: 'gantt-reference-calendars-quantities-calendars-and-zones-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, CalendarPrecedenceDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Calendars have an IANA zone, weekly shifts, dated workweeks, and prioritized overrides. An empty shift list closes a date or weekday. A shift may end on the following date. Calendar inheritance is acyclic. Equal-priority applicable
                overrides reject instead of choosing an arbitrary winner.
            </p>
            <p>
                The default host Intl timezone source is unpinned. Its warning identifies that provenance. Ambiguous civil entry requires an explicit occurrence or offset. Elapsed duration crosses clock changes continuously; working duration consumes
                effective shifts.
            </p>
            <p>Switch from <strong>Base week</strong> to <strong>Derived Monday</strong>. The calendar changes the accepted start and finish of the same two-hour task.</p>
        </app-docsectiontext>
        <div class="card">
            <calendar-precedence-demo />
        </div>
        <p class="font-semibold mt-4 mb-1">CalendarPrecedenceDemo.ts</p>
        <app-code [code]="demoMain" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        @for (file of files; track file.name) {
            <p class="font-semibold mt-4 mb-1">{{ file.name }}</p>
            <app-code [code]="file.code" [hideStackBlitz]="true"></app-code>
        }
    `
})
export class GanttReferenceCalendarsQuantitiesCalendarsAndZonesDoc {
    readonly demoMain: Code = {
        typescript: `import { createId } from '@/doc/gantt/shared/id';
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

if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\\n'));

const model = created.value;

@Component({
    selector: 'calendar-precedence-demo',
    imports: [FormsModule, SelectButton, ButtonModule, GanttModule, ScenarioLayout, GanttDemoControls, GanttDemoStatus],
    standalone: true,
    template: \`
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
    \`,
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
}`
    };
    readonly files: { name: string; code: Code }[] = [
        { name: 'id.ts', code: { typescript: L_id_ed1189 } },
        { name: 'GanttScenarioLayout.ts', code: { typescript: L_GanttScenarioLayout_1e0d32 } },
        { name: 'GanttDemoControls.ts', code: { typescript: L_GanttDemoControls_3507d3 } },
        { name: 'GanttDemoControlRow.ts', code: { typescript: L_GanttDemoControlRow_c3c089 } },
        { name: 'GanttDemoStatus.ts', code: { typescript: L_GanttDemoStatus_9bafa8 } },
        { name: 'GanttDemoPopover.ts', code: { typescript: L_GanttDemoPopover_955ee3 } }
    ];
}
