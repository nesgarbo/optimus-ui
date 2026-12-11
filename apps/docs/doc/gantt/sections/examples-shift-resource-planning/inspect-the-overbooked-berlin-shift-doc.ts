import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-examples-shift-resource-planning-inspect-the-overbooked-berlin-shift-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The demo opens on the Berlin crew’s <strong>24–25 October</strong> shift. The clock change repeats one local hour during the 22:00–06:00 window. The strip shows <strong>17 h booked / 7 h capacity</strong> for the full shift, including
                the capacity reduction during the night.
            </p>
            <p>
                Choose <strong>Show contributing tasks</strong> to select <strong>Install overnight</strong> and <strong>Parallel verification</strong> and focus the first in the timeline. Open <strong>Resource load</strong> for the daily, weekly, or
                monthly report. Its overload buttons select contributors for the corresponding report row.
            </p>
            <p>A site holiday closes a later shift, a crew absence closes another, and <strong>New York handover</strong> uses a separate resource calendar.</p>
        </app-docsectiontext>
    `
})
export class GanttExamplesShiftResourcePlanningInspectTheOverbookedBerlinShiftDoc {}
