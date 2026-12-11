import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesSchedulingTaskAuthoringAddATaskDoc } from '@/doc/gantt/sections/features-scheduling-task-authoring/add-a-task-doc';
import { GanttFeaturesSchedulingTaskAuthoringEditATaskDoc } from '@/doc/gantt/sections/features-scheduling-task-authoring/edit-a-task-doc';
import { GanttFeaturesSchedulingTaskAuthoringTryTaskAuthoringDoc } from '@/doc/gantt/sections/features-scheduling-task-authoring/try-task-authoring-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Add and edit tasks - Optimus UI" header="Add and edit tasks" description="Draft new tasks and edit existing ones through Gantt's Store actions." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesSchedulingTaskAuthoringDemo {
    docs = [
        { id: 'add-a-task', label: 'Add a task', component: GanttFeaturesSchedulingTaskAuthoringAddATaskDoc },
        { id: 'edit-a-task', label: 'Edit a task', component: GanttFeaturesSchedulingTaskAuthoringEditATaskDoc },
        { id: 'try-task-authoring', label: 'Try task authoring', component: GanttFeaturesSchedulingTaskAuthoringTryTaskAuthoringDoc }
    ];
}
