import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesCustomizationTooltipsAddAReviewTooltipDoc } from '@/doc/gantt/sections/features-customization-tooltips/add-a-review-tooltip-doc';
import { GanttFeaturesCustomizationTooltipsStyleTheTooltipPanelDoc } from '@/doc/gantt/sections/features-customization-tooltips/style-the-tooltip-panel-doc';
import { GanttFeaturesCustomizationTooltipsShowTheMilestoneHandoffDoc } from '@/doc/gantt/sections/features-customization-tooltips/show-the-milestone-handoff-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Customize task tooltips - Optimus UI" header="Customize task tooltips" description="Show the task owner, schedule, and review checkpoint on hover and focus." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesCustomizationTooltipsDemo {
    docs = [
        { id: 'add-a-review-tooltip', label: 'Add a review tooltip', component: GanttFeaturesCustomizationTooltipsAddAReviewTooltipDoc },
        { id: 'style-the-tooltip-panel', label: 'Style the tooltip panel', component: GanttFeaturesCustomizationTooltipsStyleTheTooltipPanelDoc },
        { id: 'show-the-milestone-handoff', label: 'Show the milestone handoff', component: GanttFeaturesCustomizationTooltipsShowTheMilestoneHandoffDoc }
    ];
}
