import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesTasksTaskTooltipsReadATaskTooltipDoc } from '@/doc/gantt/sections/features-tasks-task-tooltips/read-a-task-tooltip-doc';
import { GanttFeaturesTasksTaskTooltipsChooseTheTooltipContentDoc } from '@/doc/gantt/sections/features-tasks-task-tooltips/choose-the-tooltip-content-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Task tooltips - Optimus UI" header="Task tooltips" description="Read task details from the Timeline's built-in tooltip." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesTasksTaskTooltipsDemo {
    docs = [
        { id: 'read-a-task-tooltip', label: 'Read a task tooltip', component: GanttFeaturesTasksTaskTooltipsReadATaskTooltipDoc },
        { id: 'choose-the-tooltip-content', label: 'Choose the tooltip content', component: GanttFeaturesTasksTaskTooltipsChooseTheTooltipContentDoc }
    ];
}
