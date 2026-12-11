import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesInteractionDragDropMoveATaskBarDoc } from '@/doc/gantt/sections/features-interaction-drag-drop/move-a-task-bar-doc';
import { GanttFeaturesInteractionDragDropObserveTheEditDoc } from '@/doc/gantt/sections/features-interaction-drag-drop/observe-the-edit-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Move tasks - Optimus UI" header="Move tasks" description="Move a scheduled task and observe the accepted result." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesInteractionDragDropDemo {
    docs = [
        { id: 'move-a-task-bar', label: 'Move a task bar', component: GanttFeaturesInteractionDragDropMoveATaskBarDoc },
        { id: 'observe-the-edit', label: 'Observe the edit', component: GanttFeaturesInteractionDragDropObserveTheEditDoc }
    ];
}
