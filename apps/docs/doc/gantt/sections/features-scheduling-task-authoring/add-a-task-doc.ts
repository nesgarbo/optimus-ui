import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-scheduling-task-authoring-add-a-task-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Select <strong>Add task</strong> in the toolbar. Enter a task name and duration in hours, then select <strong>Save task</strong>. An accepted save adds one root task and creates one Undo entry. <strong>Cancel</strong> or Escape before
                saving leaves the plan unchanged. When the dialog closes, focus returns to the button that opened it.
            </p>
            <p>
                In a host-controlled plan, Save submits the draft for review. The task appears after the host accepts it. To add a summary, open <strong>More actions</strong>, then choose <strong>Add summary</strong> under <strong>Outline</strong>.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesSchedulingTaskAuthoringAddATaskDoc {}
