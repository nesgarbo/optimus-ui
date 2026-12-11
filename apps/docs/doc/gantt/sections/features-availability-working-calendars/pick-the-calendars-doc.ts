import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-availability-working-calendars-pick-the-calendars-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Set the project's <i>calendarId</i>. A task can override it. A participating resource can also supply a calendar that affects the task's available work. Use each calendar's explicit zone to interpret civil weekdays and shifts.</p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesAvailabilityWorkingCalendarsPickTheCalendarsDoc {}
