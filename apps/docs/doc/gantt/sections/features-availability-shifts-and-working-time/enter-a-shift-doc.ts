import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-features-availability-shifts-and-working-time-enter-a-shift-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                A <i>GanttLocalShift</i> has civil start and end times. Set <i>endDay: 1</i> if the shift ends on the following date. A 22:00 to 06:00 shift crosses midnight. Its elapsed length can change across a daylight-saving transition in the
                calendar zone.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class GanttFeaturesAvailabilityShiftsAndWorkingTimeEnterAShiftDoc {
    readonly code1: Code = {
        typescript: `import type { GanttLocalShift } from '@openng/optimus-ui/gantt';

const overnight: GanttLocalShift = { start: '22:00:00', end: '06:00:00', endDay: 1 };`
    };
}
