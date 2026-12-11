import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-views-resource-workload-switch-views-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Import <i>GanttModule</i> from <i>&#64;openng/optimus-ui/gantt</i> to use the resource panel and histogram. Place <i>&lt;p-gantt-resource-panel&gt;</i> inside the root. Set the root's <i>view</i> to <i>tasks</i>, <i>resources</i>, or
                <i>assignments</i>. The panel follows the root unless you supply a <i>mode</i> input.
            </p>
            <p>
                Choose <strong>Resources</strong> to see tasks grouped under Field crew and Inspection crew. Choose <strong>Assignments</strong> to show individual assignment IDs and units. Select a task row to share its selection with the plan, or
                select a resource name to select its assigned tasks. <strong>Tasks</strong> opens the scheduled task timeline.
            </p>
        </app-docsectiontext>
    `
})
export class GanttViewsResourceWorkloadSwitchViewsDoc {}
