import { Code } from '@/domain/code';

export const code: Code = {
    typescript: `import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { CheckCircle } from '@primeicons/angular/check-circle';
import { ExclamationTriangle } from '@primeicons/angular/exclamation-triangle';
import { Undo } from '@primeicons/angular/undo';
import { createGanttModel, injectGanttStore, type GanttDiagnostic, type GanttReadonly, type GanttRootHandle, type GanttSnapshot, type GanttTaskRecord } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Popover } from '@openng/optimus-ui/popover';
import { ganttDemoPopoverDt, ganttDemoPopoverStyleClass } from '@/doc/gantt/shared/GanttDemoPopover';
import { GanttDemoControls } from '@/doc/gantt/shared/GanttDemoControls';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { taskColumn } from '@/doc/gantt/shared/LaunchPlan';

const projectId = 'dock-repairs';
const created = createGanttModel({
    id: 'dock-repair-deadlines',
    projects: [{ id: projectId, name: 'Dock repairs', zone: 'UTC', anchor: '2026-11-16T08:00:00Z' }],
    tasks: [
        { id: 'weld', name: 'Weld ramp plates', duration: { value: 16, unit: 'hour' }, deadline: '2026-11-16T17:00:00Z' },
        { id: 'rail', name: 'Refit handrail', duration: { value: 16, unit: 'hour' }, constraint: { kind: 'start-not-before', at: '2026-11-18T08:00:00Z' }, deadline: '2026-11-18T17:00:00Z' }
    ]
});

if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\\n'));

const repairs = created.value;
const day = 86_400_000;

@Component({
    selector: 'deadline-review-demo',
    imports: [DatePipe, NgTemplateOutlet, GanttModule, ButtonDirective, Popover, GanttDemoControls, ScenarioLayout, CheckCircle, ExclamationTriangle, Undo],
    standalone: true,
    template: \`
        <gantt-demo-controls label="Deadline history">
            <button type="button" pButton size="small" severity="secondary" [outlined]="true" [disabled]="pending() || !store.getSnapshot().canUndo" (click)="root.getActions().undo()">
                <svg data-p-icon="undo" aria-hidden="true"></svg>
                Undo deadline change
            </button>
        </gantt-demo-controls>
        <p-gantt-root scenarioLayout #root="pGanttRoot" [store]="store" [projectId]="projectId" [columns]="columns" [rowHeight]="40" [showDefaultDiagnostics]="false">
            <div class="diagnostics-slot">
                <p-gantt-diagnostics severity="warning">
                    <section *pGanttDiagnosticsDef="let panel" class="deadline-review" aria-label="Deadline review">
                        @let changes = deadlines(panel.diagnostics, panel.snapshot);
                        <ng-template #review let-change let-message="message">
                            @let dates = 'Due ' + (change.task.deadline | date: 'MMM d' : 'UTC') + ' · Forecast ' + (change.finish | date: 'MMM d' : 'UTC');
                            <span class="deadline-item" [title]="message || change.task.name + ' · ' + dates">
                                @if (message) {
                                    {{ message }}
                                } @else {
                                    <strong>{{ change.task.name }}</strong>
                                    <span class="deadline-dates">{{ dates }}</span>
                                    <span class="deadline-slip">{{ slip(change.task.deadline, change.finish) }}</span>
                                }
                            </span>
                            <button
                                type="button"
                                pButton
                                size="small"
                                severity="secondary"
                                [outlined]="true"
                                [disabled]="pending()"
                                [attr.aria-label]="'Use forecast finish for ' + change.task.name"
                                (click)="more.hide(); acceptForecast(root, change.task, change.finish, heading)"
                            >
                                Use forecast finish
                            </button>
                        </ng-template>
                        @if (changes.length) {
                            <span class="deadline-badge" aria-hidden="true"><svg data-p-icon="exclamation-triangle"></svg>{{ changes.length }}</span>
                        } @else {
                            <span class="deadline-badge deadline-badge-clear" aria-hidden="true"><svg data-p-icon="check-circle"></svg></span>
                        }
                        <h3 #heading class="deadline-heading" [class.deadline-heading-hidden]="changes.length > 0" aria-live="polite" tabindex="-1">
                            {{ changes.length === 0 ? 'No deadlines to review' : changes.length === 1 ? '1 deadline to review' : changes.length + ' deadlines to review' }}
                        </h3>
                        @if (changes[0]; as first) {
                            <div class="deadline-line">
                                <ng-container [ngTemplateOutlet]="review" [ngTemplateOutletContext]="{ $implicit: first, message: error() }" />
                                @if (changes.length > 1) {
                                    <button
                                        pButton
                                        type="button"
                                        size="small"
                                        severity="secondary"
                                        [text]="true"
                                        aria-haspopup="dialog"
                                        [attr.aria-label]="changes.length - 1 + ' more ' + (changes.length === 2 ? 'deadline' : 'deadlines') + ' to review'"
                                        [attr.aria-expanded]="more.overlayVisible()"
                                        (click)="more.toggle($event)"
                                    >
                                        +{{ changes.length - 1 }} more
                                    </button>
                                }
                            </div>
                        } @else if (error()) {
                            <p class="deadline-line deadline-error" role="status" [title]="error()">{{ error() }}</p>
                        }
                        <p-popover #more appendTo="body" ariaLabel="Other deadlines to review" [styleClass]="popoverClass" [dt]="popoverTokens">
                            <ng-template #content>
                                <ul class="deadline-more">
                                    @for (change of changes.slice(1); track change.task.id) {
                                        <li><ng-container [ngTemplateOutlet]="review" [ngTemplateOutletContext]="{ $implicit: change }" /></li>
                                    }
                                </ul>
                            </ng-template>
                        </p-popover>
                    </section>
                </p-gantt-diagnostics>
            </div>
            <p-gantt-workspace>
                <p-gantt-grid label="Dock repairs" />
                <p-gantt-timeline label="Dock repair dates" [cellWidth]="106" />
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
        .diagnostics-slot:has(.deadline-line) {
            background: color-mix(in srgb, var(--deadline-warn) 8%, var(--p-content-background));
        }
        .deadline-review {
            position: relative;
            display: flex;
            align-items: center;
            gap: 0.75rem;
            block-size: 100%;
            padding-inline: 1rem 0.75rem;
            font-size: 0.875rem;
        }
        .deadline-badge {
            display: inline-flex;
            flex: none;
            align-items: center;
            gap: 0.375rem;
            padding: 0.25rem 0.5rem;
            border-radius: 999px;
            background: color-mix(in srgb, var(--deadline-warn) 16%, transparent);
            color: var(--deadline-warn);
            font-size: 0.75rem;
            font-weight: 600;
            font-variant-numeric: tabular-nums;
        }
        .deadline-badge svg {
            inline-size: 0.875rem;
            block-size: 0.875rem;
        }
        .deadline-badge-clear {
            padding: 0;
            background: transparent;
            color: var(--p-primary-color);
        }
        .deadline-heading {
            margin: 0;
            font-size: 0.875rem;
            font-weight: 400;
            color: var(--p-text-muted-color);
        }
        .deadline-heading-hidden {
            position: absolute;
            inline-size: 1px;
            block-size: 1px;
            overflow: hidden;
            clip-path: inset(50%);
            white-space: nowrap;
        }
        .deadline-line {
            display: flex;
            flex: 1 1 auto;
            align-items: center;
            gap: 0.5rem 0.75rem;
            min-inline-size: 0;
            margin: 0;
        }
        .deadline-line > button,
        .deadline-more button {
            flex: none;
            white-space: nowrap;
        }
        .deadline-item {
            flex: 1 1 auto;
            min-inline-size: 0;
            overflow: hidden;
            white-space: nowrap;
            text-overflow: ellipsis;
        }
        .deadline-item strong {
            font-weight: 600;
        }
        .deadline-error {
            overflow: hidden;
            white-space: nowrap;
            text-overflow: ellipsis;
            color: var(--p-form-field-invalid-color);
        }
        .deadline-dates {
            margin-inline-start: 0.625rem;
            color: var(--p-text-muted-color);
            font-size: 0.8125rem;
            font-variant-numeric: tabular-nums;
        }
        .deadline-slip {
            margin-inline-start: 0.625rem;
            color: var(--deadline-warn, light-dark(var(--p-amber-600), var(--p-amber-400)));
            font-size: 0.8125rem;
            font-weight: 600;
        }
        .deadline-more {
            display: grid;
            gap: 0.5rem;
            max-inline-size: min(30rem, calc(100vw - 3.5rem));
            max-block-size: min(20rem, calc(100dvh - 5rem));
            margin: 0;
            padding: 0;
            overflow: auto;
            overscroll-behavior: contain;
            list-style: none;
            font-size: 0.875rem;
        }
        .deadline-more li {
            display: flex;
            align-items: center;
            gap: 0.75rem;
            min-inline-size: 0;
        }
        ::ng-deep .gantt-demo-popover::before,
        ::ng-deep .gantt-demo-popover::after {
            display: none;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DeadlineReviewDemo {
    protected readonly popoverClass = ganttDemoPopoverStyleClass;
    protected readonly popoverTokens = ganttDemoPopoverDt;
    readonly projectId = projectId;
    readonly columns = [taskColumn];
    readonly store = injectGanttStore(repairs, { calculation: { kind: 'project', projectId } });
    readonly pending = signal(false);
    readonly error = signal('');

    deadlines(diagnostics: readonly GanttReadonly<GanttDiagnostic>[], snapshot: GanttReadonly<GanttSnapshot> | null) {
        if (!snapshot) return [];

        return diagnostics
            .filter(({ code }) => code === 'deadline-missed')
            .flatMap(({ entities }) => {
                const ref = entities.find((entity) => entity.kind === 'task' && entity.projectId === projectId);
                const task = snapshot.model.tasks.find((record) => record.projectId === projectId && record.id === ref?.id);
                const finish = snapshot.schedule?.tasks.find((record) => record.task.projectId === projectId && record.task.taskId === ref?.id)?.finish;

                return task && finish ? [{ task, finish }] : [];
            });
    }

    slip(deadline: string | undefined, finish: string): string {
        if (!deadline) return '';

        const days = Math.round((Date.parse(finish.slice(0, 10)) - Date.parse(deadline.slice(0, 10))) / day);

        if (days > 0) return days === 1 ? '1 day late' : \`\${days} days late\`;

        return \`\${Math.max(1, Math.round((Date.parse(finish) - Date.parse(deadline)) / 3_600_000))}h late\`;
    }

    async acceptForecast(root: GanttRootHandle, task: GanttReadonly<GanttTaskRecord>, finish: string, heading: HTMLElement): Promise<void> {
        if (this.pending()) return;

        this.pending.set(true);
        this.error.set('');

        try {
            const result = await root.getActions().execute([{ kind: 'put', collection: 'tasks', record: { ...task, deadline: finish } }]);

            if (result.status !== 'committed') this.error.set(result.diagnostics[0]?.message ?? 'The deadline could not be saved.');

            heading.focus({ preventScroll: true });
        } finally {
            this.pending.set(false);
        }
    }
}`
};
