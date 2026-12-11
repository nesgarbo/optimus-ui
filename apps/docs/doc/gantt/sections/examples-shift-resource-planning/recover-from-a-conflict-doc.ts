import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-examples-shift-resource-planning-recover-from-a-conflict-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Open <strong>Calendar actions</strong> and select <strong>Close working calendar</strong>. The infeasible edit is rejected, and the accepted dates remain available. <strong>Restore calendar</strong> confirms the retained calendar.
                <strong>Try ordinary actuals overwrite</strong> demonstrates historical protection. A historical correction requires the explicit correction command and a reason.
            </p>
        </app-docsectiontext>
    `
})
export class GanttExamplesShiftResourcePlanningRecoverFromAConflictDoc {}
