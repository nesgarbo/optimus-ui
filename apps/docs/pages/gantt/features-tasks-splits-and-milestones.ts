import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesTasksSplitsAndMilestonesSplitATaskIntoSegmentsDoc } from '@/doc/gantt/sections/features-tasks-splits-and-milestones/split-a-task-into-segments-doc';
import { GanttFeaturesTasksSplitsAndMilestonesMarkAMilestoneDoc } from '@/doc/gantt/sections/features-tasks-splits-and-milestones/mark-a-milestone-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Splits and milestones - Optimus UI" header="Splits and milestones" description="Represent interrupted work and zero-duration schedule points." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesTasksSplitsAndMilestonesDemo {
    docs = [
        { id: 'split-a-task-into-segments', label: 'Split a task into segments', component: GanttFeaturesTasksSplitsAndMilestonesSplitATaskIntoSegmentsDoc },
        { id: 'mark-a-milestone', label: 'Mark a milestone', component: GanttFeaturesTasksSplitsAndMilestonesMarkAMilestoneDoc }
    ];
}
