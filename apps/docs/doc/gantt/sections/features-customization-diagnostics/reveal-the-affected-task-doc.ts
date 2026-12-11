import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { code as l1Code } from '../../listings/plan-diagnostics-demo-ee933b';
import { code as l2Code } from '../../listings/gantt-demo-popover-bb1874';
import { PlanDiagnosticsDemo } from '../../demos/features-customization-diagnostics-plan-diagnostics-demo';

@Component({
    selector: 'gantt-features-customization-diagnostics-reveal-the-affected-task-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, PlanDiagnosticsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Place <i>p-gantt-diagnostics</i> inside the Gantt root and supply a <i>pGanttDiagnosticsDef</i> template. The template receives <i>diagnostics</i>, <i>snapshot</i>, and <i>navigate(diagnostic)</i>. Set <i>severity="warning"</i> on the
                diagnostics part to include warnings, errors, and fatal diagnostics.
            </p>
            <p>
                The Terminal inspection plan gives <strong>Crane inspection</strong> a deadline of November 26 and a start of November 30. The example shows the scheduler's <i>deadline-missed</i> warning and reads its task reference to label the
                action. It reads the scheduled finish from <i>panel.snapshot</i> to show how many days late the task runs. Select <strong>Show task</strong> to scroll the Timeline to Crane inspection and focus its bar. From there, use the Timeline's
                normal keyboard navigation.
            </p>
        </app-docsectiontext>
        <div class="card">
            <plan-diagnostics-demo />
        </div>
        <p class="doc-section-file"><strong>PlanDiagnosticsDemo.ts</strong></p>
        <app-code [code]="l1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoPopover.ts</strong></p>
        <app-code [code]="l2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class GanttFeaturesCustomizationDiagnosticsRevealTheAffectedTaskDoc {
    readonly l1: Code = l1Code;
    readonly l2: Code = l2Code;
}
