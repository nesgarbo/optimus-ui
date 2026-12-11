import { Code } from '@/domain/code';

export const code: Code = {
    typescript: `import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ArrowRight } from '@primeicons/angular/arrow-right';
import { ExclamationTriangle } from '@primeicons/angular/exclamation-triangle';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Popover } from '@openng/optimus-ui/popover';
import { createGanttModel, type GanttColumn, type GanttDiagnostic, type GanttReadonly, type GanttSnapshot, type GanttTextOverrides } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { ganttDemoPopoverDt, ganttDemoPopoverStyleClass } from '@/doc/gantt/shared/GanttDemoPopover';

const projectId = 'terminal';
const created = createGanttModel({
    id: 'terminal-inspection',
    projects: [{ id: projectId, name: 'Terminal inspection', zone: 'UTC', anchor: '2026-11-16T08:00:00Z' }],
    tasks: [
        { id: 'survey', name: 'Survey berth', duration: { value: 16, unit: 'hour' } },
        { id: 'power', name: 'Test shore power', duration: { value: 12, unit: 'hour' }, constraint: { kind: 'start-not-before', at: '2026-11-18T08:00:00Z' } },
        {
            id: 'inspection',
            name: 'Crane inspection',
            duration: { value: 12, unit: 'hour' },
            constraint: { kind: 'start-not-before', at: '2026-11-30T08:00:00Z' },
            deadline: '2026-11-26T17:00:00Z'
        }
    ]
});

if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\\n'));

const inspectionPlan = created.value;
const shortDate = new Intl.DateTimeFormat('en', { timeZone: 'UTC', month: 'short', day: 'numeric' });

@Component({
    selector: 'plan-diagnostics-demo',
    imports: [DatePipe, NgTemplateOutlet, ButtonDirective, Popover, GanttModule, ArrowRight, ExclamationTriangle],
    standalone: true,
    template: \`
        <p-gantt-root [value]="plan" [projectId]="projectId" [columns]="columns" [text]="text" [readOnly]="true" [rowHeight]="40" [showDefaultDiagnostics]="false">
            <div class="diagnostics-slot" role="region" aria-label="Plan diagnostics">
                <p-gantt-diagnostics severity="warning">
                    <ng-template pGanttDiagnosticsDef let-panel="context" let-accepted="snapshot">
                        @let notices = noticesFor(panel.diagnostics, accepted);
                        <ng-template #notice let-entry>
                            @let date = entry.task.deadline | date: 'MMM d' : 'UTC';
                            <div class="deadline-notice">
                                <div class="deadline-copy" role="status">
                                    <span class="deadline-icon" aria-hidden="true"><svg data-p-icon="exclamation-triangle"></svg></span>
                                    <span class="deadline-text" [title]="entry.task.name + ' is scheduled past its ' + date + ' deadline.'"
                                        ><strong>{{ entry.task.name }}</strong
                                        ><span class="deadline-detail"
                                            >&ngsp;is scheduled past its <time [attr.datetime]="entry.task.deadline">{{ date }}</time> deadline.</span
                                        ></span
                                    >
                                    @if (entry.late) {
                                        <span class="deadline-slip">{{ entry.late }}</span>
                                    }
                                </div>
                                <button pButton type="button" size="small" severity="secondary" [outlined]="true" [attr.aria-label]="'Show task: ' + entry.task.name" (click)="panel.navigate(entry.item)">
                                    Show task
                                    <svg data-p-icon="arrow-right" aria-hidden="true"></svg>
                                </button>
                            </div>
                        </ng-template>
                        @if (notices[0]; as first) {
                            <div class="deadline-line">
                                <ng-container [ngTemplateOutlet]="notice" [ngTemplateOutletContext]="{ $implicit: first }" />
                                @if (notices.length > 1) {
                                    <button
                                        pButton
                                        type="button"
                                        size="small"
                                        severity="secondary"
                                        [text]="true"
                                        aria-haspopup="dialog"
                                        [attr.aria-label]="notices.length - 1 + ' more deadline ' + (notices.length === 2 ? 'warning' : 'warnings')"
                                        [attr.aria-expanded]="more.overlayVisible()"
                                        (click)="more.toggle($event)"
                                    >
                                        +{{ notices.length - 1 }} more
                                    </button>
                                }
                            </div>
                        }
                        <p-popover #more appendTo="body" ariaLabel="Other deadline warnings" [styleClass]="popoverClass" [dt]="popoverTokens">
                            <ng-template #content>
                                <div class="deadline-more">
                                    @for (entry of notices.slice(1); track entry.item) {
                                        <ng-container [ngTemplateOutlet]="notice" [ngTemplateOutletContext]="{ $implicit: entry }" />
                                    }
                                </div>
                            </ng-template>
                        </p-popover>
                    </ng-template>
                </p-gantt-diagnostics>
            </div>
            <p-gantt-workspace>
                <p-gantt-grid label="Terminal work items" />
                <p-gantt-timeline label="Terminal inspection schedule" [cellWidth]="92" />
            </p-gantt-workspace>
        </p-gantt-root>
    \`,
    styles: \`
        .diagnostics-slot {
            --deadline-warn: light-dark(var(--p-amber-600), var(--p-amber-400));
            flex: none;
            block-size: 3.25rem;
            overflow: hidden;
            border-block-end: 1px solid var(--p-content-border-color);
        }
        .diagnostics-slot > p-gantt-diagnostics {
            block-size: 100%;
            max-block-size: 100%;
        }
        .deadline-line {
            display: flex;
            align-items: center;
            gap: 0.5rem;
            block-size: 100%;
            min-inline-size: 0;
            padding-inline-end: 0.75rem;
        }
        .deadline-line > .deadline-notice {
            flex: 1 1 auto;
            border: 0;
        }
        .deadline-line > button {
            flex: none;
            white-space: nowrap;
        }
        .deadline-more {
            display: grid;
            max-inline-size: min(32rem, calc(100vw - 3.5rem));
            max-block-size: min(20rem, calc(100dvh - 5rem));
            overflow: auto;
            overscroll-behavior: contain;
        }
        p-gantt-root {
            inline-size: 100%;
            min-inline-size: 0;
            contain: inline-size;
        }
        p-gantt-workspace {
            block-size: 12.5rem;
            flex: none;
        }
        .deadline-notice,
        .deadline-copy {
            display: flex;
            align-items: center;
            gap: 0.5rem 0.75rem;
            min-inline-size: 0;
        }
        .deadline-icon,
        .deadline-slip,
        .deadline-notice > button {
            flex: none;
        }
        .deadline-icon {
            display: grid;
            place-items: center;
            inline-size: 1.75rem;
            block-size: 1.75rem;
            border-radius: 50%;
            background: color-mix(in srgb, var(--deadline-warn, var(--p-text-muted-color)) 16%, transparent);
            color: var(--deadline-warn, var(--p-text-muted-color));
        }
        .deadline-icon svg {
            inline-size: 0.875rem;
            block-size: 0.875rem;
        }
        .deadline-slip {
            padding: 0.125rem 0.5rem;
            border-radius: 999px;
            background: color-mix(in srgb, var(--deadline-warn, var(--p-text-muted-color)) 14%, transparent);
            color: var(--deadline-warn, var(--p-text-color));
            font-size: 0.75rem;
            font-weight: 600;
            white-space: nowrap;
        }
        .deadline-text {
            min-inline-size: 0;
            overflow: hidden;
            white-space: nowrap;
            text-overflow: ellipsis;
        }
        .deadline-notice {
            justify-content: space-between;
            padding: 0.625rem 0.75rem;
            border-block-end: 1px solid var(--p-content-border-color);
            color: var(--p-text-color);
            background: color-mix(in srgb, var(--deadline-warn, transparent) 6%, var(--p-content-background));
        }
        .deadline-copy {
            font-size: 0.8125rem;
        }
        .deadline-copy time {
            white-space: nowrap;
        }
        @media (max-width: 30rem) {
            .deadline-line {
                gap: 0.25rem;
                padding-inline-end: 0.25rem;
            }
            .deadline-line > .deadline-notice {
                padding-inline: 0.375rem;
            }
            .deadline-line :is(.deadline-notice, .deadline-copy) {
                column-gap: 0.25rem;
            }
            .deadline-line .deadline-icon {
                display: none;
            }
            .deadline-line .deadline-detail {
                position: absolute;
                inline-size: 1px;
                block-size: 1px;
                overflow: hidden;
                clip-path: inset(50%);
            }
        }
        ::ng-deep .gantt-demo-popover::before,
        ::ng-deep .gantt-demo-popover::after {
            display: none;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PlanDiagnosticsDemo {
    protected readonly popoverClass = ganttDemoPopoverStyleClass;
    protected readonly popoverTokens = ganttDemoPopoverDt;
    readonly plan = inspectionPlan;
    readonly projectId = projectId;
    readonly columns = [{ id: 'task', header: 'Work item', width: 156, value: { kind: 'builtin', field: 'name' } }] satisfies readonly GanttColumn[];
    readonly text: GanttTextOverrides = {
        formatTaskLabel: (task, schedule) => (schedule?.start && schedule.finish ? \`\${task.name}, \${shortDate.formatRange(new Date(schedule.start), new Date(schedule.finish))}\` : task.name)
    };

    noticesFor(diagnostics: readonly GanttReadonly<GanttDiagnostic>[], snapshot: GanttReadonly<GanttSnapshot> | null) {
        if (!snapshot) return [];

        return diagnostics.flatMap((item) => {
            if (item.code !== 'deadline-missed') return [];

            const ref = item.entities.find((entity) => entity.kind === 'task' && entity.projectId === this.projectId);
            const task = ref && snapshot.model.tasks.find(({ id, projectId }) => id === ref.id && projectId === ref.projectId);

            if (!task?.deadline) return [];

            const finish = snapshot.schedule?.tasks.find(({ task: ref }) => ref.projectId === task.projectId && ref.taskId === task.id)?.finish;
            const days = finish ? Math.round((Date.parse(finish.slice(0, 10)) - Date.parse(task.deadline.slice(0, 10))) / 86_400_000) : 0;
            const late = days > 0 ? (days === 1 ? '1 day late' : \`\${days} days late\`) : '';

            return [{ item, task, late }];
        });
    }
}`
};
