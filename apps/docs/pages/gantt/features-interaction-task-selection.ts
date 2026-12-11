import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesInteractionTaskSelectionBindASelectionDoc } from '@/doc/gantt/sections/features-interaction-task-selection/bind-a-selection-doc';
import { GanttFeaturesInteractionTaskSelectionChooseASelectionModeDoc } from '@/doc/gantt/sections/features-interaction-task-selection/choose-a-selection-mode-doc';
import { GanttFeaturesInteractionTaskSelectionCollapsedAndFilteredTasksDoc } from '@/doc/gantt/sections/features-interaction-task-selection/collapsed-and-filtered-tasks-doc';
import { GanttFeaturesInteractionTaskSelectionApplyABatchDeliberatelyDoc } from '@/doc/gantt/sections/features-interaction-task-selection/apply-a-batch-deliberately-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Gantt Select tasks and apply batch changes - Optimus UI"
        header="Select tasks and apply batch changes"
        description="Select one or many tasks with the pointer or keyboard, then apply a deliberate batch action."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesInteractionTaskSelectionDemo {
    docs = [
        { id: 'bind-a-selection', label: 'Bind a selection', component: GanttFeaturesInteractionTaskSelectionBindASelectionDoc },
        { id: 'choose-a-selection-mode', label: 'Choose a selection mode', component: GanttFeaturesInteractionTaskSelectionChooseASelectionModeDoc },
        { id: 'collapsed-and-filtered-tasks', label: 'Collapsed and filtered tasks', component: GanttFeaturesInteractionTaskSelectionCollapsedAndFilteredTasksDoc },
        { id: 'apply-a-batch-deliberately', label: 'Apply a batch deliberately', component: GanttFeaturesInteractionTaskSelectionApplyABatchDeliberatelyDoc }
    ];
}
