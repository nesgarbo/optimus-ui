import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesInternationalizationTimezonesPickADisplayZoneDoc } from '@/doc/gantt/sections/features-internationalization-timezones/pick-a-display-zone-doc';
import { GanttFeaturesInternationalizationTimezonesReadAnOvernightShiftDoc } from '@/doc/gantt/sections/features-internationalization-timezones/read-an-overnight-shift-doc';
import { GanttFeaturesInternationalizationTimezonesEnterDatesInTheDisplayZoneDoc } from '@/doc/gantt/sections/features-internationalization-timezones/enter-dates-in-the-display-zone-doc';
import { GanttFeaturesInternationalizationTimezonesChooseATimeThatOccursTwiceOrNotAtAllDoc } from '@/doc/gantt/sections/features-internationalization-timezones/choose-a-time-that-occurs-twice-or-not-at-all-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Display zones and civil time - Optimus UI" header="Display zones and civil time" description="Distinguish presentation from the calendars that determine working time." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesInternationalizationTimezonesDemo {
    docs = [
        { id: 'pick-a-display-zone', label: 'Pick a display zone', component: GanttFeaturesInternationalizationTimezonesPickADisplayZoneDoc },
        { id: 'read-an-overnight-shift', label: 'Read an overnight shift', component: GanttFeaturesInternationalizationTimezonesReadAnOvernightShiftDoc },
        { id: 'enter-dates-in-the-display-zone', label: 'Enter dates in the display zone', component: GanttFeaturesInternationalizationTimezonesEnterDatesInTheDisplayZoneDoc },
        { id: 'choose-a-time-that-occurs-twice-or-not-at-all', label: 'Choose a time that occurs twice or not at all', component: GanttFeaturesInternationalizationTimezonesChooseATimeThatOccursTwiceOrNotAtAllDoc }
    ];
}
