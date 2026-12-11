import { Code } from '@/domain/code';

export const code: Code = {
    typescript: `import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, inject } from '@angular/core';
import { CheckCircle } from '@primeicons/angular/check-circle';
import { Circle } from '@primeicons/angular/circle';
import { Flag } from '@primeicons/angular/flag';
import { GANTT_CONTEXT, GANTT_TOOLTIP_CONTEXT } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Tag } from '@openng/optimus-ui/tag';
import { GanttDemoControls } from '@/doc/gantt/shared/GanttDemoControls';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { launchPlan, projectId, taskColumn } from '@/doc/gantt/shared/LaunchPlan';

@Component({
    selector: 'span[ganttHandoffDetails]',
    imports: [DatePipe, Tag, CheckCircle, Circle, Flag],
    standalone: true,
    template: \`
        <span class="handoff-head">
            <span class="handoff-icon"><svg data-p-icon="flag" aria-hidden="true"></svg></span>
            <span class="handoff-title">
                <strong>{{ tooltip.task().name }}</strong>
                @if (tooltip.schedule()?.finish; as finish) {
                    <time [attr.datetime]="finish">{{ finish | date: 'EEE, MMM d · HH:mm' : 'UTC' }} UTC</time>
                }
            </span>
        </span>
        @if (prerequisites().length) {
            <p-tag [value]="waiting() ? 'Waiting on ' + waiting() : 'Ready to sign'" [severity]="waiting() ? 'warn' : 'success'" [rounded]="true" />
            <span class="handoff-list">
                @for (item of prerequisites(); track item.id) {
                    <span class="handoff-item" [class.handoff-done]="item.percent === 100">
                        @if (item.percent === 100) {
                            <svg data-p-icon="check-circle" aria-hidden="true"></svg>
                        } @else {
                            <svg data-p-icon="circle" aria-hidden="true"></svg>
                        }
                        <span>{{ item.name }}</span>
                        <span class="handoff-percent">{{ item.percent }}%</span>
                    </span>
                }
            </span>
        }
    \`,
    styles: \`
        :host {
            display: grid;
            justify-items: start;
            gap: 0.625rem;
            box-sizing: border-box;
            inline-size: 16rem;
            max-inline-size: 100%;
            padding: 0.25rem;
            font-size: 0.75rem;
            line-height: 1.4;
        }
        .handoff-head {
            display: flex;
            align-items: center;
            gap: 0.625rem;
            inline-size: 100%;
        }
        .handoff-icon {
            display: grid;
            flex: none;
            place-items: center;
            inline-size: 2rem;
            block-size: 2rem;
            border-radius: 50%;
            background: var(--p-highlight-background);
            color: var(--p-highlight-color);
        }
        .handoff-icon svg {
            inline-size: 0.875rem;
            block-size: 0.875rem;
        }
        .handoff-title {
            display: grid;
            min-inline-size: 0;
            line-height: 1.25;
        }
        .handoff-title strong {
            font-size: 0.875rem;
            font-weight: 600;
        }
        .handoff-title time {
            color: var(--p-gantt-muted-color, var(--p-text-muted-color));
            font-variant-numeric: tabular-nums;
        }
        p-tag {
            --p-tag-font-size: 0.6875rem;
            --p-tag-padding: 0.125rem 0.5rem;
        }
        .handoff-list {
            display: grid;
            gap: 0.375rem;
            inline-size: 100%;
            padding-block-start: 0.5rem;
            border-block-start: 1px solid var(--p-gantt-border-color, var(--p-content-border-color));
        }
        .handoff-item {
            display: grid;
            grid-template-columns: 1rem minmax(0, 1fr) auto;
            align-items: center;
            gap: 0.5rem;
        }
        .handoff-item svg {
            inline-size: 0.875rem;
            block-size: 0.875rem;
            color: var(--p-gantt-muted-color, var(--p-text-muted-color));
        }
        .handoff-done svg {
            color: var(--p-primary-color);
        }
        .handoff-percent {
            color: var(--p-gantt-muted-color, var(--p-text-muted-color));
            font-variant-numeric: tabular-nums;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class GanttHandoffDetails {
    protected readonly tooltip = inject(GANTT_TOOLTIP_CONTEXT);
    private readonly root = inject(GANTT_CONTEXT);
    protected readonly prerequisites = computed(() => {
        const milestone = this.tooltip.task();
        const { dependencies, tasks } = this.root.snapshot().model;
        const incoming = dependencies.filter(({ to }) => to.projectId === milestone.projectId && to.taskId === milestone.id);

        return incoming.map(({ id, from }) => {
            const task = tasks.find((record) => record.projectId === from.projectId && record.id === from.taskId);

            return { id, name: task?.name ?? from.taskId, percent: Math.round(Number(task?.completion?.physical ?? 0) * 100) };
        });
    });
    protected readonly waiting = computed(() => this.prerequisites().filter(({ percent }) => percent < 100).length);
}

@Component({
    selector: 'milestone-handoff-tooltip-demo',
    imports: [GanttModule, ButtonDirective, GanttDemoControls, ScenarioLayout, GanttHandoffDetails],
    standalone: true,
    template: \`
        <gantt-demo-controls label="Handoff navigation">
            <button type="button" pButton size="small" severity="secondary" [outlined]="true" (click)="root.getActions().reveal(signoff)">Find sign-off</button>
        </gantt-demo-controls>
        <p-gantt-root scenarioLayout #root="pGanttRoot" class="handoff-tooltips" [value]="plan" [projectId]="signoff.projectId" [columns]="columns" [showDefaultDiagnostics]="false" [rowHeight]="44">
            <span *pGanttTooltipDef="'milestone'" ganttHandoffDetails></span>
            <p-gantt-workspace>
                <p-gantt-grid label="Handoff work items" />
                <p-gantt-timeline label="Harbor handoff schedule" [cellWidth]="112" />
            </p-gantt-workspace>
        </p-gantt-root>
    \`,
    styles: \`
        .handoff-tooltips [data-slot='gantt-task-tooltip'] {
            border-radius: var(--p-content-border-radius);
            box-shadow: var(--p-overlay-popover-shadow);
            pointer-events: none;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class MilestoneHandoffTooltipDemo {
    readonly plan = launchPlan;
    readonly signoff = { projectId, taskId: 'signoff' };
    readonly columns = [taskColumn];
}`
};
