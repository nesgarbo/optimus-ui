import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-features-availability-working-calendars-resolve-inherited-rules-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Use <i>baseId</i> to share a base week. A child entry replaces that weekday's shifts. An explicit empty day closes it. A dated workweek supersedes the regular week for the dates it covers. The applicable workweek with the highest
                priority wins. If it omits a weekday, that weekday is closed within the workweek. <a [routerLink]="'/gantt/features/availability/calendar-exceptions'" class="doc-link">Calendar exceptions</a> apply after the workweek.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Include the <i>standard-week</i> calendar in the same model. This derived week inherits its other weekdays and closes Fridays.</p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesAvailabilityWorkingCalendarsResolveInheritedRulesDoc {
    readonly code1: Code = {
        typescript: `import type { GanttCalendarInput } from '@openng/optimus-ui/gantt';

const siteWeek: GanttCalendarInput = {
    id: 'site-week',
    name: 'Site week',
    zone: 'Europe/Berlin',
    baseId: 'standard-week',
    week: [{ day: 5, shifts: [] }]
};`
    };
}
