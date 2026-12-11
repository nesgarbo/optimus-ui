import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttExamplesFollowTheSunMaintenanceCompareTheHandoffClocksDoc } from '@/doc/gantt/sections/examples-follow-the-sun-maintenance/compare-the-handoff-clocks-doc';
import { GanttExamplesFollowTheSunMaintenanceChangeLanguageAndDirectionDoc } from '@/doc/gantt/sections/examples-follow-the-sun-maintenance/change-language-and-direction-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Follow-the-sun maintenance - Optimus UI" header="Follow-the-sun maintenance" description="Read the same overnight maintenance handoff in Berlin, New York, and Dubai." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttExamplesFollowTheSunMaintenanceDemo {
    docs = [
        { id: 'compare-the-handoff-clocks', label: 'Compare the handoff clocks', component: GanttExamplesFollowTheSunMaintenanceCompareTheHandoffClocksDoc },
        { id: 'change-language-and-direction', label: 'Change language and direction', component: GanttExamplesFollowTheSunMaintenanceChangeLanguageAndDirectionDoc }
    ];
}
