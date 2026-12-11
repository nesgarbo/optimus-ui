import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-examples-field-persistence-review-a-proposal-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Open <strong>Draft and paste</strong> and choose <strong>Propose saved draft</strong>. Choose <strong>Reject remote proposal</strong> in the survey toolbar. The accepted graph remains unchanged, and the recoverable draft stays in the
                input. Reopen <strong>Draft and paste</strong>, correct the draft, and propose it again. Choose <strong>Accept remote proposal</strong> in the survey toolbar. The host accepts exactly that candidate at its base revision plus one. The
                proposal carries the draft plan. Acceptance emits scoped authored and scheduled deltas.
            </p>
            <p>After rejecting one proposal and accepting its replacement, choose <strong>Deliver stale acknowledgement</strong>. The older acceptance returns as stale, and the newer accepted name remains in the grid and timeline.</p>
        </app-docsectiontext>
    `
})
export class GanttExamplesFieldPersistenceReviewAProposalDoc {}
