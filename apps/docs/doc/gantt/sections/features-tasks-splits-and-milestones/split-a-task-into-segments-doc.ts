import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-tasks-splits-and-milestones-split-a-task-into-segments-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Use stable segment IDs and ordered segment records. Each authored segment carries its own duration and can have dates. The task's working duration excludes the gaps between segment intervals. Read the calculated spans in
                <i>GanttTaskSchedule.segments</i> using the segment ID.
            </p>
            <p>
                Engineering delivery includes a split security audit. Inspect the two strokes on its row. Use the copied task editor's <strong>Split task</strong> and <strong>Merge splits</strong> controls to edit the split through an accepted
                transaction where available.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesTasksSplitsAndMilestonesSplitATaskIntoSegmentsDoc {}
