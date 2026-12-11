import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesAvailabilityWorkingCalendarsPickTheCalendarsDoc } from '@/doc/gantt/sections/features-availability-working-calendars/pick-the-calendars-doc';
import { GanttFeaturesAvailabilityWorkingCalendarsResolveInheritedRulesDoc } from '@/doc/gantt/sections/features-availability-working-calendars/resolve-inherited-rules-doc';
import { GanttFeaturesAvailabilityWorkingCalendarsCompareCalendarPrecedenceDoc } from '@/doc/gantt/sections/features-availability-working-calendars/compare-calendar-precedence-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Working calendars - Optimus UI" header="Working calendars" description="Assign working weeks to projects, tasks, and resources." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesAvailabilityWorkingCalendarsDemo {
    docs = [
        { id: 'pick-the-calendars', label: 'Pick the calendars', component: GanttFeaturesAvailabilityWorkingCalendarsPickTheCalendarsDoc },
        { id: 'resolve-inherited-rules', label: 'Resolve inherited rules', component: GanttFeaturesAvailabilityWorkingCalendarsResolveInheritedRulesDoc },
        { id: 'compare-calendar-precedence', label: 'Compare calendar precedence', component: GanttFeaturesAvailabilityWorkingCalendarsCompareCalendarPrecedenceDoc }
    ];
}
