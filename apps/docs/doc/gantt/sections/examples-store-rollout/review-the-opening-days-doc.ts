import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-examples-store-rollout-review-the-opening-days-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Choose <strong>Fold markets</strong> to see both opening plans on two rows, then expand either market from the grid to inspect its work. Resize <strong>Set opening stock</strong> to see the new date flow to that store's opening
                milestone if stock work runs past the planned opening.
            </p>
            <p>
                The open brackets span the current work and opening milestone for each market. Compare them with the planned dates in the timeline header and the <strong>On plan</strong> or <strong>Moved</strong> status in the grid. Focus or hover
                over a task to see its handoff and owner. <a [routerLink]="'/gantt/features/tasks/hierarchy'" class="doc-link">Hierarchy</a>
            </p>
        </app-docsectiontext>
    `
})
export class GanttExamplesStoreRolloutReviewTheOpeningDaysDoc {}
