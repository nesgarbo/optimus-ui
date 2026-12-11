import { Code } from '@/domain/code';

export const code: Code = {
    typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import type { GanttTextOverrides } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { AvatarModule } from '@openng/optimus-ui/avatar';
import { completion, launchPlan, projectId, taskBrief, taskColumn } from '@/doc/gantt/shared/LaunchPlan';

@Component({
    selector: 'taskbar-templates-demo',
    imports: [GanttModule, AvatarModule],
    standalone: true,
    template: \`
        <p-gantt-root [value]="plan" [projectId]="projectId" [columns]="columns" [showDefaultDiagnostics]="false" [rowHeight]="56" [text]="text" taskbarShell="none">
            <span class="crew-card" aria-hidden="true" *pGanttTaskbarDef="'task'; let bar" [attr.data-status]="brief(bar.task.id)?.status" [class.crew-card-selected]="bar.selected">
                @if (brief(bar.task.id); as item) {
                    <p-avatar [label]="item.lead" shape="circle" />
                    @if (bar.layout.width >= 132) {
                        <span class="crew-caption">
                            <strong>{{ bar.task.name }}</strong>
                            <small>{{ percent.format(bar.progress / 100) }} · {{ item.status }}</small>
                        </span>
                    } @else if (bar.layout.width >= 68) {
                        <strong class="crew-percent">{{ percent.format(bar.progress / 100) }}</strong>
                    }
                }
                <span class="crew-progress" [style.inline-size.%]="bar.progress"></span>
            </span>
            <ng-template pGanttTaskbarDef="milestone" pGanttTaskbarDefShell="default">
                <strong class="approval-caption">Approval</strong>
            </ng-template>

            <p-gantt-workspace>
                <p-gantt-grid label="Harbor work items" />
                <p-gantt-timeline label="Harbor crew cards" [cellWidth]="144" />
            </p-gantt-workspace>
        </p-gantt-root>
    \`,
    styles: \`
        p-gantt-root {
            width: 100%;
            min-width: 0;
            contain: inline-size;
        }
        .crew-card {
            --crew-status: var(--p-primary-color);
            position: relative;
            box-sizing: border-box;
            display: flex;
            align-items: center;
            gap: 0.5rem;
            inline-size: 100%;
            block-size: 100%;
            padding-inline: 0.625rem 0.5rem;
            overflow: hidden;
            border: 1px solid var(--p-content-border-color);
            border-radius: 0.5rem;
            background: var(--p-content-background);
            color: var(--p-text-color);
            pointer-events: none;
        }
        .crew-card[data-status='In review'] {
            --crew-status: light-dark(var(--p-amber-500), var(--p-amber-400));
        }
        .crew-card[data-status='Scheduled'] {
            --crew-status: var(--p-text-muted-color);
        }
        .crew-card-selected {
            border-color: var(--p-primary-color);
            background: var(--p-highlight-background);
        }
        .crew-card p-avatar {
            flex: none;
            --p-avatar-width: 1.5rem;
            --p-avatar-height: 1.5rem;
            --p-avatar-font-size: 0.625rem;
            --p-avatar-background: color-mix(in srgb, var(--crew-status) 20%, var(--p-content-background));
            --p-avatar-color: var(--p-text-color);
        }
        .crew-caption {
            display: grid;
            min-inline-size: 0;
            gap: 0.125rem;
            line-height: 1.15;
        }
        .crew-caption > *,
        .crew-percent {
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
        .crew-caption strong,
        .crew-percent {
            font-size: 0.75rem;
            font-weight: 600;
            font-variant-numeric: tabular-nums;
        }
        .crew-caption small {
            color: var(--p-text-muted-color);
            font-size: 0.6875rem;
            font-variant-numeric: tabular-nums;
        }
        .crew-progress {
            position: absolute;
            inset-block-end: 0;
            inset-inline-start: 0;
            block-size: 3px;
            background: var(--crew-status);
        }
        .approval-caption {
            font-size: 0.75rem;
            padding: 0.25rem 0.5rem;
            border-radius: 999px;
            background: var(--p-highlight-background);
            color: var(--p-highlight-color);
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class TaskbarTemplatesDemo {
    readonly plan = launchPlan;
    readonly projectId = projectId;
    readonly columns = [taskColumn];
    readonly brief = taskBrief;
    readonly percent = new Intl.NumberFormat('en', { style: 'percent' });
    readonly text: GanttTextOverrides = {
        formatTaskLabel: (task, schedule, label) => {
            const brief = taskBrief(task.id);
            const details = brief ? [brief.owner, brief.status, \`\${completion(task)}% complete\`] : [task.kind === 'summary' ? \`Phase, \${label.formattedProgress} complete\` : 'Approval milestone'];
            const timing = schedule?.start && schedule.finish ? this.dates.formatRange(new Date(schedule.start), new Date(schedule.finish)) : '';

            return [task.name, ...details, timing].filter(Boolean).join('. ');
        }
    };
    private readonly dates = new Intl.DateTimeFormat('en', { timeZone: 'UTC', month: 'short', day: 'numeric', hour: 'numeric' });
}`
};
