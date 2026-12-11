import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-calendars-quantities-resources-and-effort-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Fixed-duration, fixed-work, and fixed-units modes combine task calendars with participating assignment calendars. Contours supply explicit units or effort periods. Independent and crew participation have different availability rules.
                Report-only assignments contribute load without driving the task's placement.
            </p>
            <p>Capacity exceptions and intraday demand produce overload intervals. Histogram totals use effort, while peak units describe concurrent demand. Resource leveling remains deferred.</p>
        </app-docsectiontext>
    `
})
export class GanttReferenceCalendarsQuantitiesResourcesAndEffortDoc {}
