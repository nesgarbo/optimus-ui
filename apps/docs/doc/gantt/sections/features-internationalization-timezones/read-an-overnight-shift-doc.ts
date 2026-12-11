import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-internationalization-timezones-read-an-overnight-shift-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The <a [routerLink]="'/gantt/examples/shift-resource-planning'" class="doc-link">shift planning example</a> uses Berlin and New York calendars. Berlin's repeated hour changes the elapsed length of an overnight shift.
                <i>GanttCalendarRecord.dst</i> describes the gap and fold policies. Read <i>GanttCalculationContext.timezoneRules</i> if your application needs to record whether the source of timezone rules was pinned.
            </p>
            <p>
                Supply task instants with explicit offsets. Copied editors enter times in the display zone. The native fallback editor takes wall times in the display zone, or RFC 3339 instants with an offset. Enter a local shift as a civil time in
                its calendar's zone. See <a [routerLink]="'/gantt/features/availability/shifts-and-working-time'" class="doc-link">Shifts and working time</a>.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesInternationalizationTimezonesReadAnOvernightShiftDoc {}
