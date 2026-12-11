import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-features-availability-calendar-exceptions-add-an-override-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Choose a dated, weekly, or yearly rule in <i>GanttCalendarRecord.overrides</i> and set the replacement shifts. Use an empty shift list to close the matching dates. Higher priority wins among applicable overrides. Equal-priority
                overlapping rules are invalid.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class GanttFeaturesAvailabilityCalendarExceptionsAddAnOverrideDoc {
    readonly code1: Code = {
        typescript: `import type { GanttCalendarOverride } from '@openng/optimus-ui/gantt';

const holiday: GanttCalendarOverride = {
    id: 'site-holiday',
    priority: 10,
    rule: { kind: 'dates', start: '2026-10-26', end: '2026-10-26' },
    shifts: [],
    reason: 'Site closed'
};`
    };
}
