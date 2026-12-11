import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesCustomizationResourceUiDefineAResourceRowDoc } from '@/doc/gantt/sections/features-customization-resource-ui/define-a-resource-row-doc';
import { GanttFeaturesCustomizationResourceUiAddDispatchDetailsByResourceKindDoc } from '@/doc/gantt/sections/features-customization-resource-ui/add-dispatch-details-by-resource-kind-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Customize resource rows - Optimus UI" header="Customize resource rows" description="Show a capacity badge and interval count inside the resource panel." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesCustomizationResourceUiDemo {
    docs = [
        { id: 'define-a-resource-row', label: 'Define a resource row', component: GanttFeaturesCustomizationResourceUiDefineAResourceRowDoc },
        { id: 'add-dispatch-details-by-resource-kind', label: 'Add dispatch details by resource kind', component: GanttFeaturesCustomizationResourceUiAddDispatchDetailsByResourceKindDoc }
    ];
}
