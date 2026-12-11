import { Code } from '@/domain/code';

export const code: Code = {
    typescript: `import { ChangeDetectionStrategy, Component, ViewEncapsulation, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { createGanttModel, type GanttColumn } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { GanttDemoControls } from '@/doc/gantt/shared/GanttDemoControls';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';

const projectId = 'harbor';
const phases = new Map([
    ['2026-11-16', { key: 'prep', label: 'Prep' }],
    ['2026-11-23', { key: 'trials', label: 'Trials' }],
    ['2026-11-30', { key: 'signoff', label: 'Sign-off' }]
]);

const created = createGanttModel({
    id: 'harbor-programme',
    projects: [{ id: projectId, name: 'Harbor opening programme', zone: 'UTC', anchor: '2026-11-16T08:00:00Z' }],
    tasks: [
        { id: 'prep', name: 'Prepare dock', duration: { value: 28, unit: 'hour' } },
        { id: 'fenders', name: 'Rig fenders', duration: { value: 9, unit: 'hour' }, constraint: { kind: 'start-not-before', at: '2026-11-18T08:00:00Z' } },
        { id: 'tug', name: 'Tug trials', duration: { value: 18, unit: 'hour' }, constraint: { kind: 'start-not-before', at: '2026-11-23T08:00:00Z' } },
        { id: 'safety', name: 'Safety trials', duration: { value: 18, unit: 'hour' } },
        { id: 'checks', name: 'Final check', duration: { value: 16, unit: 'hour' }, constraint: { kind: 'start-not-before', at: '2026-11-30T08:00:00Z' } },
        { id: 'walk', name: 'Harbor master walk', duration: { value: 4, unit: 'hour' }, constraint: { kind: 'start-not-before', at: '2026-12-01T13:00:00Z' } },
        { id: 'opening', name: 'Open dock', kind: 'milestone', duration: { value: 0, unit: 'hour' }, constraint: { kind: 'must-start', at: '2026-12-02T10:00:00Z' } }
    ],
    dependencies: [
        {
            id: 'tug-safety',
            projectId,
            from: { projectId, taskId: 'tug' },
            to: { projectId, taskId: 'safety' },
            type: 'FS',
            lag: { kind: 'duration', value: { value: 0, unit: 'hour' }, sign: 1, calendar: { kind: 'successor' } }
        }
    ]
});

if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\\n'));

const programme = created.value;

@Component({
    selector: 'timeline-headers-demo',
    imports: [FormsModule, GanttModule, SelectButton, GanttDemoControls, ScenarioLayout],
    standalone: true,
    template: \`
        <gantt-demo-controls label="Timeline display">
            <p-selectbutton ariaLabel="Week width" [options]="widths" optionLabel="label" optionValue="value" [allowEmpty]="false" [ngModel]="cellWidth()" (ngModelChange)="cellWidth.set($event)" size="small" />
        </gantt-demo-controls>
        <p-gantt-root scenarioLayout class="programme-calendar" [value]="plan" [projectId]="projectId" [columns]="columns" [readOnly]="true" [showDefaultDiagnostics]="false" [rowHeight]="40">
            <ng-container *pGanttHeaderDef="'timeline'; let header">
                @if (header.range; as range) {
                    @let phase = phaseFor(range.start);
                    <span class="week-caption" [attr.data-phase]="phase?.key" [title]="header.label">
                        <strong>W{{ isoWeek(range.start) }}</strong>
                        <time [attr.datetime]="range.start" [attr.aria-label]="header.label">{{ day.format(date(range.start)) }}</time>
                        @if (phase) {
                            <span class="week-phase">{{ phase.label }}</span>
                        }
                    </span>
                }
            </ng-container>
            <p-gantt-workspace>
                <p-gantt-grid label="Programme work items" />
                <p-gantt-timeline label="Programme calendar" scale="week" [cellWidth]="cellWidth()" />
            </p-gantt-workspace>
        </p-gantt-root>
    \`,
    styles: \`
        .programme-calendar {
            --phase-prep: light-dark(var(--p-sky-600), var(--p-sky-400));
            --phase-trials: light-dark(var(--p-amber-600), var(--p-amber-400));
            --phase-signoff: light-dark(var(--p-emerald-600), var(--p-emerald-400));
        }
        .programme-calendar [data-phase='prep'],
        .programme-calendar p-gantt-timeline :is([data-task-id='prep'], [data-task-id='fenders']) {
            --phase: var(--phase-prep);
        }
        .programme-calendar [data-phase='trials'],
        .programme-calendar p-gantt-timeline :is([data-task-id='tug'], [data-task-id='safety']) {
            --phase: var(--phase-trials);
        }
        .programme-calendar [data-phase='signoff'],
        .programme-calendar p-gantt-timeline :is([data-task-id='checks'], [data-task-id='walk'], [data-task-id='opening']) {
            --phase: var(--phase-signoff);
        }
        .programme-calendar p-gantt-timeline [data-task-id] {
            --p-gantt-task-background: color-mix(in srgb, var(--phase, var(--p-primary-color)) 28%, var(--p-content-background));
            --p-gantt-milestone-background: var(--phase, var(--p-primary-color));
        }
        .week-caption {
            display: flex;
            justify-content: center;
            align-items: center;
            gap: 0.375rem;
            inline-size: 100%;
            block-size: 100%;
            min-inline-size: 0;
            color: var(--p-text-muted-color);
            font-size: 0.75rem;
            font-variant-numeric: tabular-nums;
            white-space: nowrap;
        }
        .week-caption[data-phase] {
            background: color-mix(in srgb, var(--phase) 10%, transparent);
            box-shadow: inset 0 -3px var(--phase);
        }
        .week-caption strong {
            color: var(--p-text-color);
            font-weight: 600;
        }
        .week-phase {
            overflow: hidden;
            text-overflow: ellipsis;
            color: var(--p-text-color);
            font-weight: 600;
        }
        @container (inline-size < 140px) {
            .week-caption[data-phase] time {
                display: none;
            }
        }
        @container (inline-size < 64px) {
            .week-phase,
            .week-caption time {
                display: none;
            }
        }
        @container (inline-size < 28px) {
            .week-caption strong {
                visibility: hidden;
            }
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class TimelineHeadersDemo {
    readonly plan = programme;
    readonly projectId = projectId;
    readonly columns = [{ id: 'task', header: 'Work item', width: 168, minWidth: 110, value: { kind: 'builtin', field: 'name' } }] satisfies readonly GanttColumn[];
    readonly cellWidth = signal(104);
    readonly widths = [
        { label: 'Compact', value: 104 },
        { label: 'Wide', value: 176 }
    ];
    readonly day = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', timeZone: 'UTC' });

    date(value: string): Date {
        return new Date(value);
    }

    phaseFor(start: string) {
        return phases.get(start.slice(0, 10));
    }

    isoWeek(value: string): number {
        const thursday = new Date(value);

        thursday.setUTCDate(thursday.getUTCDate() + 4 - (thursday.getUTCDay() || 7));

        return Math.ceil(((thursday.getTime() - Date.UTC(thursday.getUTCFullYear(), 0, 1)) / 86_400_000 + 1) / 7);
    }
}`
};
