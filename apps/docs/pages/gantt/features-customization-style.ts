import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesCustomizationStyleApplyAnOverrideToOneChartDoc } from '@/doc/gantt/sections/features-customization-style/apply-an-override-to-one-chart-doc';
import { GanttFeaturesCustomizationStylePinTheTimelineMarkerDoc } from '@/doc/gantt/sections/features-customization-style/pin-the-timeline-marker-doc';
import { GanttFeaturesCustomizationStyleStyleTasksAndDependenciesDoc } from '@/doc/gantt/sections/features-customization-style/style-tasks-and-dependencies-doc';
import { GanttFeaturesCustomizationStyleDistinguishApprovedDatesFromTheForecastDoc } from '@/doc/gantt/sections/features-customization-style/distinguish-approved-dates-from-the-forecast-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Scope style overrides - Optimus UI" header="Scope style overrides" description="Set chart colors and task bar shapes, and pin the timeline marker." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesCustomizationStyleDemo {
    docs = [
        { id: 'apply-an-override-to-one-chart', label: 'Apply an override to one chart', component: GanttFeaturesCustomizationStyleApplyAnOverrideToOneChartDoc },
        { id: 'pin-the-timeline-marker', label: 'Pin the timeline marker', component: GanttFeaturesCustomizationStylePinTheTimelineMarkerDoc },
        { id: 'style-tasks-and-dependencies', label: 'Style tasks and dependencies', component: GanttFeaturesCustomizationStyleStyleTasksAndDependenciesDoc },
        { id: 'distinguish-approved-dates-from-the-forecast', label: 'Distinguish approved dates from the forecast', component: GanttFeaturesCustomizationStyleDistinguishApprovedDatesFromTheForecastDoc }
    ];
}
