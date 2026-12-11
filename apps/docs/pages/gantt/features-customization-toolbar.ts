import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesCustomizationToolbarAddACopiedToolbarDoc } from '@/doc/gantt/sections/features-customization-toolbar/add-a-copied-toolbar-doc';
import { GanttFeaturesCustomizationToolbarSupplyADefinitionDoc } from '@/doc/gantt/sections/features-customization-toolbar/supply-a-definition-doc';
import { GanttFeaturesCustomizationToolbarFilterThePlanFromTheToolbarDoc } from '@/doc/gantt/sections/features-customization-toolbar/filter-the-plan-from-the-toolbar-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Customize the toolbar - Optimus UI" header="Customize the toolbar" description="Bind plan commands to the Gantt snapshot, selection, and actions." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesCustomizationToolbarDemo {
    docs = [
        { id: 'add-a-copied-toolbar', label: 'Add a copied toolbar', component: GanttFeaturesCustomizationToolbarAddACopiedToolbarDoc },
        { id: 'supply-a-definition', label: 'Supply a definition', component: GanttFeaturesCustomizationToolbarSupplyADefinitionDoc },
        { id: 'filter-the-plan-from-the-toolbar', label: 'Filter the plan from the toolbar', component: GanttFeaturesCustomizationToolbarFilterThePlanFromTheToolbarDoc }
    ];
}
