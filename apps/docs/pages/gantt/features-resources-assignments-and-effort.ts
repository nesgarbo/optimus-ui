import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesResourcesAssignmentsAndEffortCompareEffortModesDoc } from '@/doc/gantt/sections/features-resources-assignments-and-effort/compare-effort-modes-doc';
import { GanttFeaturesResourcesAssignmentsAndEffortDistinguishDrivingEffortFromReportedDemandDoc } from '@/doc/gantt/sections/features-resources-assignments-and-effort/distinguish-driving-effort-from-reported-demand-doc';
import { GanttFeaturesResourcesAssignmentsAndEffortTryAnEffortEditDoc } from '@/doc/gantt/sections/features-resources-assignments-and-effort/try-an-effort-edit-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Assignments, effort, and units - Optimus UI" header="Assignments, effort, and units" description="Choose which quantity should stay fixed when an assignment or task changes." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesResourcesAssignmentsAndEffortDemo {
    docs = [
        { id: 'compare-effort-modes', label: 'Compare effort modes', component: GanttFeaturesResourcesAssignmentsAndEffortCompareEffortModesDoc },
        { id: 'distinguish-driving-effort-from-reported-demand', label: 'Distinguish driving effort from reported demand', component: GanttFeaturesResourcesAssignmentsAndEffortDistinguishDrivingEffortFromReportedDemandDoc },
        { id: 'try-an-effort-edit', label: 'Try an effort edit', component: GanttFeaturesResourcesAssignmentsAndEffortTryAnEffortEditDoc }
    ];
}
