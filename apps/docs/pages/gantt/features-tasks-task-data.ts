import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesTasksTaskDataDefineATaskDoc } from '@/doc/gantt/sections/features-tasks-task-data/define-a-task-doc';
import { GanttFeaturesTasksTaskDataReadCalculatedFieldsSeparatelyDoc } from '@/doc/gantt/sections/features-tasks-task-data/read-calculated-fields-separately-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Task records - Optimus UI" header="Task records" description="Model task identity, authored fields, and calculated values." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesTasksTaskDataDemo {
    docs = [
        { id: 'define-a-task', label: 'Define a task', component: GanttFeaturesTasksTaskDataDefineATaskDoc },
        { id: 'read-calculated-fields-separately', label: 'Read calculated fields separately', component: GanttFeaturesTasksTaskDataReadCalculatedFieldsSeparatelyDoc }
    ];
}
