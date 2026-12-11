import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesTasksTaskEditorDialogOpenTheCurrentEditorInADialogDoc } from '@/doc/gantt/sections/features-tasks-task-editor-dialog/open-the-current-editor-in-a-dialog-doc';
import { GanttFeaturesTasksTaskEditorDialogCloseAfterAcceptanceDoc } from '@/doc/gantt/sections/features-tasks-task-editor-dialog/close-after-acceptance-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Open an editor in a dialog - Optimus UI" header="Open an editor in a dialog" description="Compose an app-owned task dialog around the same accepted Store." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesTasksTaskEditorDialogDemo {
    docs = [
        { id: 'open-the-current-editor-in-a-dialog', label: 'Open the current editor in a dialog', component: GanttFeaturesTasksTaskEditorDialogOpenTheCurrentEditorInADialogDoc },
        { id: 'close-after-acceptance', label: 'Close after acceptance', component: GanttFeaturesTasksTaskEditorDialogCloseAfterAcceptanceDoc }
    ];
}
