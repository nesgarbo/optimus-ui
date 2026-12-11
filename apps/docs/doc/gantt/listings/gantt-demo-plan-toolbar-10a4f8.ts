import { Code } from '@/domain/code';

export const code: Code = {
    typescript: `import { ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';

@Component({
    selector: 'gantt-demo-plan-toolbar',
    template: \`
        <div class="authoring-controls"><ng-content select="gantt-toolbar-ui" /></div>
        <div class="gantt-workflow-toolbar">
            <div class="gantt-workflow-group" role="group" aria-label="Plan context">
                <ng-content select="[workflowContext]" />
            </div>
            <div class="gantt-workflow-group" role="group" aria-label="Plan tools">
                <ng-content select="[workflowActions]" />
                <ng-content />
            </div>
        </div>
    \`,
    styles: \`
        gantt-demo-plan-toolbar[data-workflow] {
            container: gantt-demo-workflow / inline-size;
        }
        gantt-demo-plan-toolbar[data-workflow] > .authoring-controls:has(> gantt-toolbar-ui) {
            padding: 0.5rem 0.75rem;
        }
        gantt-demo-plan-toolbar > .gantt-workflow-toolbar:not(:has(.gantt-workflow-group:not(:empty))) {
            display: none;
        }
        @container gantt-demo-workflow (max-width: 40rem) {
            gantt-demo-plan-toolbar[data-workflow] > .authoring-controls:has(> gantt-toolbar-ui) {
                padding-block: 0.75rem;
            }
            gantt-demo-plan-toolbar[data-workflow] > .authoring-controls > gantt-toolbar-ui > :is(.gantt-primeone-toolbar, .gantt-tailwind-toolbar),
            gantt-demo-plan-toolbar[data-workflow] > .gantt-workflow-toolbar {
                row-gap: 0.75rem;
            }
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: { '[attr.data-workflow]': 'workflow() ? true : null', class: 'block w-full min-w-0' }
})
export class GanttDemoPlanToolbar {
    readonly workflow = input(false);
}`
};
