import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-calendars-quantities-actuals-progress-and-baselines-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Physical, duration, and work completion retain separate meanings. A summary without its own completion shows its leaf tasks' completion weighted by working duration. Set the project's <i>settings.physicalRollup</i> to <i>'none'</i> to
                show only a summary's own completion. Ordinary scheduling preserves protected actual segments. Correcting history requires the explicit actuals command and a reason. Remaining work can be rescheduled after the status date without
                moving recorded facts.
            </p>
            <p>A baseline captures immutable task, assignment, calendar, and conversion data. Replacing it requires the expected capture time. Variance compares compatible current and captured quantities without changing either document.</p>
        </app-docsectiontext>
    `
})
export class GanttReferenceCalendarsQuantitiesActualsProgressAndBaselinesDoc {}
