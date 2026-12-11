import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesCustomizationEditorEditATaskNameDoc } from '@/doc/gantt/sections/features-customization-editor/edit-a-task-name-doc';
import { GanttFeaturesCustomizationEditorUpdatePhysicalCompletionDoc } from '@/doc/gantt/sections/features-customization-editor/update-physical-completion-doc';
import { GanttFeaturesCustomizationEditorBuildAnEditorFromAFormModelDoc } from '@/doc/gantt/sections/features-customization-editor/build-an-editor-from-a-form-model-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Customize the task editor - Optimus UI" header="Customize the task editor" description="Edit an owned draft with PrimeNG controls and show Store validation feedback." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesCustomizationEditorDemo {
    docs = [
        { id: 'edit-a-task-name', label: 'Edit a task name', component: GanttFeaturesCustomizationEditorEditATaskNameDoc },
        { id: 'update-physical-completion', label: 'Update physical completion', component: GanttFeaturesCustomizationEditorUpdatePhysicalCompletionDoc },
        { id: 'build-an-editor-from-a-form-model', label: 'Build an editor from a form model', component: GanttFeaturesCustomizationEditorBuildAnEditorFromAFormModelDoc }
    ];
}
