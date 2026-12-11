import { Code } from '@/domain/code';

export const code: Code = {
    typescript: `import { ChangeDetectionStrategy, Component, ViewEncapsulation, signal } from '@angular/core';
import { Check } from '@primeicons/angular/check';
import { Replay } from '@primeicons/angular/replay';
import { Search } from '@primeicons/angular/search';
import { Undo } from '@primeicons/angular/undo';
import { injectGanttStore, type GanttRootPayload, type GanttReadonly } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { GanttDemoAction } from '@/doc/gantt/shared/GanttWorkflowControls';
import { completion, launchPlan, projectId, surveyTask, taskColumn } from '@/doc/gantt/shared/LaunchPlan';

@Component({
    selector: 'plan-toolbar-demo',
    imports: [GanttModule, GanttDemoAction, Check, Replay, Search, Undo],
    standalone: true,
    template: \`
        <p-gantt-root class="review-plan" [store]="store" [projectId]="projectId" [columns]="columns" [showDefaultDiagnostics]="false" [rowHeight]="40">
            <p-gantt-toolbar label="Review commands" style="padding: 0.625rem 0.75rem">
                <div *pGanttToolbarDef="let toolbar" class="command-bar">
                    @let task = selectedTask(toolbar);
                    <span class="selection-chip" [class.selection-empty]="!task" aria-live="polite">
                        @if (task) {
                            <strong>{{ task.name }}</strong>
                            <span class="selection-meter" aria-hidden="true"><span [style.inline-size.%]="complete(task)"></span></span>
                            <span class="selection-percent">{{ complete(task) }}%</span>
                        } @else {
                            Select a work item
                        }
                    </span>
                    <div class="command-group">
                        <gantt-demo-action [appearance]="task ? 'outlined' : 'primary'" (press)="findSurvey(toolbar)"><svg data-p-icon="search" aria-hidden="true"></svg>Find survey</gantt-demo-action>
                        <gantt-demo-action [appearance]="task && complete(task) < 100 ? 'primary' : 'outlined'" [disabled]="!task || complete(task) === 100 || pending()" (press)="markDone(toolbar)"
                            ><svg data-p-icon="check" aria-hidden="true"></svg>Mark done</gantt-demo-action
                        >
                        <span class="command-divider" aria-hidden="true"></span>
                        <gantt-demo-action appearance="text" label="Undo" title="Undo" [disabled]="!toolbar.snapshot.canUndo || pending()" (press)="toolbar.actions.undo()">
                            <svg data-p-icon="undo" aria-hidden="true"></svg>
                        </gantt-demo-action>
                        <gantt-demo-action appearance="text" label="Redo" title="Redo" [disabled]="!toolbar.snapshot.canRedo || pending()" (press)="toolbar.actions.redo()">
                            <svg data-p-icon="replay" aria-hidden="true"></svg>
                        </gantt-demo-action>
                    </div>
                </div>
            </p-gantt-toolbar>

            <p-gantt-workspace>
                <p-gantt-grid label="Harbor work items" />
                <p-gantt-timeline label="Harbor review plan" [cellWidth]="115" />
            </p-gantt-workspace>
        </p-gantt-root>
    \`,
    styles: \`
        p-gantt-root.review-plan {
            width: 100%;
            min-width: 0;
            contain: inline-size;
        }
        .review-plan .command-bar {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 0.5rem 1rem;
            inline-size: 100%;
            min-inline-size: 0;
        }
        .review-plan .selection-chip {
            box-sizing: border-box;
            display: grid;
            grid-template-columns: minmax(0, 1fr) 3rem 2.5rem;
            align-items: center;
            gap: 0.625rem;
            inline-size: min(17rem, 100%);
            block-size: 2.25rem;
            padding-inline: 0.75rem;
            border: 1px solid var(--p-content-border-color);
            border-radius: var(--p-content-border-radius);
            background: var(--p-content-hover-background);
            font-size: 0.8125rem;
        }
        .review-plan .selection-chip strong {
            overflow: hidden;
            font-weight: 600;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
        .review-plan .selection-empty {
            display: flex;
            border-style: dashed;
            background: transparent;
            color: var(--p-text-muted-color);
        }
        .review-plan .selection-meter {
            display: block;
            block-size: 0.25rem;
            overflow: hidden;
            border-radius: 999px;
            background: var(--p-content-border-color);
        }
        .review-plan .selection-meter > span {
            display: block;
            block-size: 100%;
            background: var(--p-primary-color);
        }
        .review-plan .selection-percent {
            color: var(--p-text-muted-color);
            text-align: end;
            font-variant-numeric: tabular-nums;
        }
        .review-plan .command-group {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.375rem;
            min-inline-size: 0;
        }
        .review-plan .command-divider {
            inline-size: 1px;
            block-size: 1.5rem;
            margin-inline: 0.25rem;
            background: var(--p-content-border-color);
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class PlanToolbarDemo {
    readonly projectId = projectId;
    readonly columns = [taskColumn];
    readonly store = injectGanttStore(launchPlan, { calculation: { kind: 'project', projectId } });
    readonly complete = completion;
    readonly pending = signal(false);

    selectedTask(toolbar: GanttReadonly<GanttRootPayload>) {
        const ref = toolbar.selection[0];

        return toolbar.selection.length === 1 && ref ? toolbar.snapshot.model.tasks.find((task) => task.projectId === ref.projectId && task.id === ref.taskId && task.kind === 'task') : undefined;
    }

    findSurvey(toolbar: GanttReadonly<GanttRootPayload>): void {
        toolbar.actions.select([surveyTask]);
        toolbar.actions.reveal(surveyTask);
    }

    async markDone(toolbar: GanttReadonly<GanttRootPayload>): Promise<void> {
        const task = this.selectedTask(toolbar);

        if (!task || this.pending()) return;

        this.pending.set(true);

        try {
            await toolbar.actions.execute([{ kind: 'put', collection: 'tasks', record: { ...task, completion: { ...task.completion, physical: '1' } } }]);
        } finally {
            this.pending.set(false);
        }
    }
}`
};
