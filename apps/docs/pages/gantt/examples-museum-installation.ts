import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttExamplesMuseumInstallationMuseumInstallationDoc } from '@/doc/gantt/sections/examples-museum-installation/museum-installation-doc';
import { GanttExamplesMuseumInstallationReviewCrewAssignmentsAndObjectChecksDoc } from '@/doc/gantt/sections/examples-museum-installation/review-crew-assignments-and-object-checks-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Museum installation - Optimus UI" header="Museum installation" description="Follow the crew installing works on paper in the west gallery." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttExamplesMuseumInstallationDemo {
    docs = [
        { id: 'overview', label: 'Museum installation', component: GanttExamplesMuseumInstallationMuseumInstallationDoc },
        { id: 'review-crew-assignments-and-object-checks', label: 'Review crew assignments and object checks', component: GanttExamplesMuseumInstallationReviewCrewAssignmentsAndObjectChecksDoc }
    ];
}
