import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-calendars-quantities-duration-and-work-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Public quantity inputs use named units. <i>&#123; value: 1, unit: 'day' &#125;</i> is one working day by default. The project's <i>hoursPerDay</i> converts the input to working hours, and calendars determine where those hours fit. An
                elapsed day has 24 continuous hours. A work day measures resource effort through the same project conversion.
            </p>
            <p>
                The document stores work and duration in decimal-string seconds. All three completion fields (duration, work, and physical) use fractions from <i>0</i> to <i>1</i>. Assignment units use the same scale, so <i>0.5</i> means a 50%
                assignment and <i>1.5</i> means 150%. Convert values supplied on a 0–100 percentage scale before setting these fields. Work itself measures effort in time, such as six hours. Display rounding leaves the stored quantities unchanged.
                Unsupported precision returns a diagnostic.
            </p>
        </app-docsectiontext>
    `
})
export class GanttReferenceCalendarsQuantitiesDurationAndWorkDoc {}
