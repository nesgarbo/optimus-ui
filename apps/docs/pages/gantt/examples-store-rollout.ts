import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttExamplesStoreRolloutStoreRolloutDoc } from '@/doc/gantt/sections/examples-store-rollout/store-rollout-doc';
import { GanttExamplesStoreRolloutReviewTheOpeningDaysDoc } from '@/doc/gantt/sections/examples-store-rollout/review-the-opening-days-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Store rollout - Optimus UI" header="Store rollout" description="Compare the Porto and Valencia opening plans and handoffs." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttExamplesStoreRolloutDemo {
    docs = [
        { id: 'overview', label: 'Store rollout', component: GanttExamplesStoreRolloutStoreRolloutDoc },
        { id: 'review-the-opening-days', label: 'Review the opening days', component: GanttExamplesStoreRolloutReviewTheOpeningDaysDoc }
    ];
}
