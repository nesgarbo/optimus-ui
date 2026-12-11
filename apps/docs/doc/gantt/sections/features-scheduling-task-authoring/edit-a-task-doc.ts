import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-scheduling-task-authoring-edit-a-task-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Select a task row and choose <strong>Edit selected</strong>, or press F2 from its grid cell. To choose a scheduling bound or enter manual dates, open <strong>Advanced scheduling</strong> and go to <strong>Schedule</strong>. Use
                <strong>Dependencies</strong> to add or remove links. Changes to links apply immediately. To change working time, open <strong>Calendar</strong> and select <strong>Save calendar</strong>. Use <strong>Save task</strong> for the task
                draft and review any diagnostic before retrying a rejected edit.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesSchedulingTaskAuthoringEditATaskDoc {}
