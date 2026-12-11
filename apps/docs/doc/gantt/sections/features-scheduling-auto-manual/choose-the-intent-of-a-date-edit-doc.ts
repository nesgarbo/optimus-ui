import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-scheduling-auto-manual-choose-the-intent-of-a-date-edit-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                For a single date change through <i>set-task-date</i>, provide <i>intent: 'bound'</i> to edit a scheduling bound or <i>intent: 'manual'</i> to author a manual date. When editing both manual dates, submit them in one task record so
                validation can consider the complete interval. Read the accepted dates from the calculated schedule after the edit. See <a [routerLink]="'/gantt/features/scheduling/constraints'" class="doc-link">Constraints and deadlines</a>.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesSchedulingAutoManualChooseTheIntentOfADateEditDoc {}
