import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttExamplesEngineeringDeliveryExploreTheCompletePlanDoc } from '@/doc/gantt/sections/examples-engineering-delivery/explore-the-complete-plan-doc';
import { GanttExamplesEngineeringDeliveryChangeTheReleaseDoc } from '@/doc/gantt/sections/examples-engineering-delivery/change-the-release-doc';
import { GanttExamplesEngineeringDeliveryInspectRelationshipsDoc } from '@/doc/gantt/sections/examples-engineering-delivery/inspect-relationships-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Gantt Engineering delivery - Optimus UI"
        header="Engineering delivery"
        description="Combine WBS, mixed scheduling, lag, constraints, splits, baselines, and one-step cascade history."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttExamplesEngineeringDeliveryDemo {
    docs = [
        { id: 'explore-the-complete-plan', label: 'Explore the complete plan', component: GanttExamplesEngineeringDeliveryExploreTheCompletePlanDoc },
        { id: 'change-the-release', label: 'Change the release', component: GanttExamplesEngineeringDeliveryChangeTheReleaseDoc },
        { id: 'inspect-relationships', label: 'Inspect relationships', component: GanttExamplesEngineeringDeliveryInspectRelationshipsDoc }
    ];
}
