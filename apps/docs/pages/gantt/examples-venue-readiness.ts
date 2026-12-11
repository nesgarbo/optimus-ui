import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttExamplesVenueReadinessVenueReadinessDoc } from '@/doc/gantt/sections/examples-venue-readiness/venue-readiness-doc';
import { GanttExamplesVenueReadinessFindChecksThatNeedSignOffDoc } from '@/doc/gantt/sections/examples-venue-readiness/find-checks-that-need-sign-off-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Venue readiness - Optimus UI" header="Venue readiness" description="Review the inspections that need sign-off before doors open." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttExamplesVenueReadinessDemo {
    docs = [
        { id: 'overview', label: 'Venue readiness', component: GanttExamplesVenueReadinessVenueReadinessDoc },
        { id: 'find-checks-that-need-sign-off', label: 'Find checks that need sign-off', component: GanttExamplesVenueReadinessFindChecksThatNeedSignOffDoc }
    ];
}
