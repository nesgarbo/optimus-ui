import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesInteractionKeyboardRevealAndEditATaskDoc } from '@/doc/gantt/sections/features-interaction-keyboard/reveal-and-edit-a-task-doc';
import { GanttFeaturesInteractionKeyboardSelectSeveralTasksDoc } from '@/doc/gantt/sections/features-interaction-keyboard/select-several-tasks-doc';
import { GanttFeaturesInteractionKeyboardMoveOrResizeATaskBarDoc } from '@/doc/gantt/sections/features-interaction-keyboard/move-or-resize-a-task-bar-doc';
import { GanttFeaturesInteractionKeyboardInsertDeleteAndMoveRowsDoc } from '@/doc/gantt/sections/features-interaction-keyboard/insert-delete-and-move-rows-doc';
import { GanttFeaturesInteractionKeyboardCreateADependencyFromTheEditorDoc } from '@/doc/gantt/sections/features-interaction-keyboard/create-a-dependency-from-the-editor-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Work with a plan using the keyboard - Optimus UI" header="Work with a plan using the keyboard" description="Reveal, move, resize, and edit tasks with the keyboard." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesInteractionKeyboardDemo {
    docs = [
        { id: 'reveal-and-edit-a-task', label: 'Reveal and edit a task', component: GanttFeaturesInteractionKeyboardRevealAndEditATaskDoc },
        { id: 'select-several-tasks', label: 'Select several tasks', component: GanttFeaturesInteractionKeyboardSelectSeveralTasksDoc },
        { id: 'move-or-resize-a-task-bar', label: 'Move or resize a task bar', component: GanttFeaturesInteractionKeyboardMoveOrResizeATaskBarDoc },
        { id: 'insert-delete-and-move-rows', label: 'Insert, delete, and move rows', component: GanttFeaturesInteractionKeyboardInsertDeleteAndMoveRowsDoc },
        { id: 'create-a-dependency-from-the-editor', label: 'Create a dependency from the editor', component: GanttFeaturesInteractionKeyboardCreateADependencyFromTheEditorDoc }
    ];
}
