import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-resources-assignments-and-effort-distinguish-driving-effort-from-reported-demand-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                A driving assignment can participate in placement and remaining effort. A report-only assignment contributes to demand reporting. The task's participation and calendar settings affect which work intervals contribute. Use the accepted
                schedule's assignment periods to inspect allocated work and the load query to compare it with capacity.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesResourcesAssignmentsAndEffortDistinguishDrivingEffortFromReportedDemandDoc {}
