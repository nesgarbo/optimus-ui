import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-tasks-actuals-and-progress-correct-protected-work-explicitly-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Actuals record historical dates, quantities, and segments. An ordinary scheduling edit preserves protected history. To correct historical data, use the <i>correct-actuals</i> command and include a reason. To move future work, use the
                remaining-work workflow and keep the recorded intervals intact.
            </p>
            <p>
                Open <a [routerLink]="'/gantt/features/availability/shifts-and-working-time'" class="doc-link">Shifts and working time</a> and select <strong>Try ordinary actuals overwrite</strong>. The rejected change shows why the correction needs
                a separate action.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesTasksActualsAndProgressCorrectProtectedWorkExplicitlyDoc {}
