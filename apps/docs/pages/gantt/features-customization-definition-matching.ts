import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesCustomizationDefinitionMatchingPickTheSelectorKeyDoc } from '@/doc/gantt/sections/features-customization-definition-matching/pick-the-selector-key-doc';
import { GanttFeaturesCustomizationDefinitionMatchingResolveTwoDefinitionsForTheSameColumnDoc } from '@/doc/gantt/sections/features-customization-definition-matching/resolve-two-definitions-for-the-same-column-doc';
import { GanttFeaturesCustomizationDefinitionMatchingMatchEditorFieldsDoc } from '@/doc/gantt/sections/features-customization-definition-matching/match-editor-fields-doc';
import { GanttFeaturesCustomizationDefinitionMatchingReadTheNearestOwnersContextDoc } from '@/doc/gantt/sections/features-customization-definition-matching/read-the-nearest-owners-context-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Gantt Choose a template and fallback - Optimus UI"
        header="Choose a template and fallback"
        description="Match a structural definition to a column, task kind, resource kind, or editor section."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesCustomizationDefinitionMatchingDemo {
    docs = [
        { id: 'pick-the-selector-key', label: 'Pick the selector key', component: GanttFeaturesCustomizationDefinitionMatchingPickTheSelectorKeyDoc },
        { id: 'resolve-two-definitions-for-the-same-column', label: 'Resolve two definitions for the same column', component: GanttFeaturesCustomizationDefinitionMatchingResolveTwoDefinitionsForTheSameColumnDoc },
        { id: 'match-editor-fields', label: 'Match editor fields', component: GanttFeaturesCustomizationDefinitionMatchingMatchEditorFieldsDoc },
        { id: 'read-the-nearest-owners-context', label: "Read the nearest owner's context", component: GanttFeaturesCustomizationDefinitionMatchingReadTheNearestOwnersContextDoc }
    ];
}
