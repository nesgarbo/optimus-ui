import { Code } from '@/domain/code';

export const code: Code = {
    typescript: `import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { CalendarClock } from '@primeicons/angular/calendar-clock';
import { ListCheck } from '@primeicons/angular/list-check';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { AvatarModule } from '@openng/optimus-ui/avatar';
import { Tag } from '@openng/optimus-ui/tag';
import { completion, launchPlan, projectId, taskBrief, taskColumn } from '@/doc/gantt/shared/LaunchPlan';

@Component({
    selector: 'custom-task-tooltip-demo',
    imports: [GanttModule, AvatarModule, Tag, CalendarClock, ListCheck],
    standalone: true,
    template: \`
        <p-gantt-root class="harbor-tooltips" [value]="plan" [projectId]="projectId" [columns]="columns" [showDefaultDiagnostics]="false" [rowHeight]="44">
            <ng-container *pGanttTooltipDef="'task'; let tooltip">
                @if (brief(tooltip.task.id); as item) {
                    <span class="review-card">
                        <span class="review-head">
                            <p-avatar [label]="item.lead" shape="circle" aria-hidden="true" />
                            <span class="review-title">
                                <strong>{{ tooltip.task.name }}</strong>
                                <small>{{ item.owner }}</small>
                            </span>
                            <p-tag [value]="item.status" [severity]="severity(item.status)" [rounded]="true" />
                        </span>
                        <span class="review-progress">
                            <span class="review-meter" aria-hidden="true"><span [style.inline-size.%]="progress(tooltip.task)"></span></span>
                            <span>{{ progress(tooltip.task) }}% complete</span>
                        </span>
                        @let timing = tooltip.schedule;
                        @if (timing && timing.start && timing.finish) {
                            <span class="review-line">
                                <svg data-p-icon="calendar-clock" aria-hidden="true"></svg>
                                <span>{{ dateRange(timing.start, timing.finish) }} UTC</span>
                            </span>
                        }
                        <span class="review-line review-checkpoint">
                            <svg data-p-icon="list-check" aria-hidden="true"></svg>
                            <span>{{ item.checkpoint }}</span>
                        </span>
                    </span>
                }
            </ng-container>
            <p-gantt-workspace>
                <p-gantt-grid label="Harbor work items" />
                <p-gantt-timeline label="Harbor task details" [cellWidth]="130" />
            </p-gantt-workspace>
        </p-gantt-root>
    \`,
    styles: \`
        p-gantt-root.harbor-tooltips {
            width: 100%;
            min-width: 0;
            contain: inline-size;
        }
        .harbor-tooltips [data-slot='gantt-task-tooltip'] {
            border-radius: var(--p-content-border-radius);
            box-shadow: var(--p-overlay-popover-shadow);
            pointer-events: none;
        }
        .harbor-tooltips .review-card {
            display: grid;
            gap: 0.625rem;
            box-sizing: border-box;
            inline-size: 18rem;
            max-inline-size: 100%;
            padding: 0.25rem;
            font-size: 0.75rem;
            line-height: 1.4;
            container: review-tooltip / inline-size;
        }
        .harbor-tooltips .review-head {
            display: flex;
            align-items: center;
            gap: 0.625rem;
            min-inline-size: 0;
        }
        .harbor-tooltips .review-head p-avatar {
            flex: none;
            --p-avatar-width: 2rem;
            --p-avatar-height: 2rem;
            --p-avatar-font-size: 0.75rem;
            --p-avatar-background: var(--p-highlight-background);
            --p-avatar-color: var(--p-highlight-color);
        }
        .harbor-tooltips .review-title {
            display: grid;
            flex: 1 1 auto;
            min-inline-size: 0;
            line-height: 1.25;
        }
        .harbor-tooltips .review-title strong {
            font-size: 0.875rem;
            font-weight: 600;
        }
        .harbor-tooltips .review-title small {
            color: var(--p-gantt-muted-color, var(--p-text-muted-color));
            font-size: 0.75rem;
        }
        .harbor-tooltips .review-head p-tag {
            flex: none;
            --p-tag-font-size: 0.6875rem;
            --p-tag-padding: 0.125rem 0.5rem;
        }
        .harbor-tooltips .review-progress {
            display: grid;
            grid-template-columns: minmax(0, 1fr) auto;
            align-items: center;
            gap: 0.625rem;
            color: var(--p-gantt-muted-color, var(--p-text-muted-color));
            font-variant-numeric: tabular-nums;
        }
        .harbor-tooltips .review-meter {
            display: block;
            block-size: 0.375rem;
            overflow: hidden;
            border-radius: 999px;
            background: var(--p-content-border-color);
        }
        .harbor-tooltips .review-meter > span {
            display: block;
            block-size: 100%;
            background: var(--p-primary-color);
        }
        .harbor-tooltips .review-line {
            display: grid;
            grid-template-columns: 1rem minmax(0, 1fr);
            gap: 0.5rem;
            align-items: start;
        }
        .harbor-tooltips .review-line svg {
            inline-size: 0.875rem;
            block-size: 0.875rem;
            margin-block-start: 0.125rem;
            color: var(--p-gantt-muted-color, var(--p-text-muted-color));
        }
        .harbor-tooltips .review-checkpoint {
            padding: 0.5rem 0.625rem;
            border-radius: var(--p-content-border-radius);
            background: var(--p-content-hover-background);
        }
        @media (max-width: 30rem) {
            .harbor-tooltips .review-card {
                row-gap: 0.25rem;
            }
        }
        @container review-tooltip (max-width: 13rem) {
            .harbor-tooltips .review-head {
                display: grid;
                grid-template-columns: auto minmax(0, 1fr);
                gap: 0.125rem 0.5rem;
            }
            .harbor-tooltips .review-head p-tag {
                grid-column: 1 / -1;
                justify-self: start;
            }
            .harbor-tooltips .review-line {
                display: block;
                line-height: 1.25;
            }
            .harbor-tooltips .review-line svg {
                display: inline-block;
                inline-size: 0.75rem;
                block-size: 0.75rem;
                margin-block-start: 0;
                margin-inline-end: 0.25rem;
                vertical-align: text-bottom;
            }
            .harbor-tooltips .review-checkpoint {
                padding: 0.1875rem 0.375rem;
            }
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class CustomTaskTooltipDemo {
    readonly plan = launchPlan;
    readonly projectId = projectId;
    readonly columns = [taskColumn];
    readonly brief = taskBrief;
    readonly progress = completion;
    private readonly dates = new Intl.DateTimeFormat('en', { timeZone: 'UTC', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

    dateRange(start: string, finish: string): string {
        return this.dates.formatRange(new Date(start), new Date(finish));
    }

    severity(status: string): 'warn' | 'info' | 'secondary' {
        return status === 'In review' ? 'warn' : status === 'In progress' ? 'info' : 'secondary';
    }
}`
};
