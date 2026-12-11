import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttReferenceCalendarsQuantitiesDurationAndWorkDoc } from '@/doc/gantt/sections/reference-calendars-quantities/duration-and-work-doc';
import { GanttReferenceCalendarsQuantitiesCalendarsAndZonesDoc } from '@/doc/gantt/sections/reference-calendars-quantities/calendars-and-zones-doc';
import { GanttReferenceCalendarsQuantitiesResourcesAndEffortDoc } from '@/doc/gantt/sections/reference-calendars-quantities/resources-and-effort-doc';
import { GanttReferenceCalendarsQuantitiesActualsProgressAndBaselinesDoc } from '@/doc/gantt/sections/reference-calendars-quantities/actuals-progress-and-baselines-doc';
import { GanttReferenceCalendarsQuantitiesConflictsAndReadinessDoc } from '@/doc/gantt/sections/reference-calendars-quantities/conflicts-and-readiness-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Calendars and quantities - Optimus UI" header="Calendars and quantities" description="Duration, effort, calendars, civil entry, actuals, and conflicts in the Gantt document." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttReferenceCalendarsQuantitiesDemo {
    docs = [
        { id: 'duration-and-work', label: 'Duration and work', component: GanttReferenceCalendarsQuantitiesDurationAndWorkDoc },
        { id: 'calendars-and-zones', label: 'Calendars and zones', component: GanttReferenceCalendarsQuantitiesCalendarsAndZonesDoc },
        { id: 'resources-and-effort', label: 'Resources and effort', component: GanttReferenceCalendarsQuantitiesResourcesAndEffortDoc },
        { id: 'actuals-progress-and-baselines', label: 'Actuals, progress, and baselines', component: GanttReferenceCalendarsQuantitiesActualsProgressAndBaselinesDoc },
        { id: 'conflicts-and-readiness', label: 'Conflicts and readiness', component: GanttReferenceCalendarsQuantitiesConflictsAndReadinessDoc }
    ];
}
