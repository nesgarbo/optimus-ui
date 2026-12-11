import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesAvailabilityCalendarExceptionsAddAnOverrideDoc } from '@/doc/gantt/sections/features-availability-calendar-exceptions/add-an-override-doc';
import { GanttFeaturesAvailabilityCalendarExceptionsCheckTheAcceptedScheduleDoc } from '@/doc/gantt/sections/features-availability-calendar-exceptions/check-the-accepted-schedule-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Calendar exceptions - Optimus UI" header="Calendar exceptions" description="Close a holiday or replace shifts for a dated exception." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesAvailabilityCalendarExceptionsDemo {
    docs = [
        { id: 'add-an-override', label: 'Add an override', component: GanttFeaturesAvailabilityCalendarExceptionsAddAnOverrideDoc },
        { id: 'check-the-accepted-schedule', label: 'Check the accepted schedule', component: GanttFeaturesAvailabilityCalendarExceptionsCheckTheAcceptedScheduleDoc }
    ];
}
