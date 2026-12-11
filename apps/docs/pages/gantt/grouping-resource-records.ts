import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttGroupingResourceRecordsChooseAResourceScopeDoc } from '@/doc/gantt/sections/grouping-resource-records/choose-a-resource-scope-doc';
import { GanttGroupingResourceRecordsDescribeAvailabilityAndCapacityDoc } from '@/doc/gantt/sections/grouping-resource-records/describe-availability-and-capacity-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Resource records - Optimus UI" header="Resource records" description="Choose resource scope, identity, calendars, and capacity for task assignments." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttGroupingResourceRecordsDemo {
    docs = [
        { id: 'choose-a-resource-scope', label: 'Choose a resource scope', component: GanttGroupingResourceRecordsChooseAResourceScopeDoc },
        { id: 'describe-availability-and-capacity', label: 'Describe availability and capacity', component: GanttGroupingResourceRecordsDescribeAvailabilityAndCapacityDoc }
    ];
}
