import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { code as l1Code } from '../../listings/deadline-review-demo-89998d';
import { code as l2Code } from '../../listings/gantt-demo-popover-bb1874';
import { code as l3Code } from '../../listings/gantt-demo-controls-c21ddf';
import { code as l4Code } from '../../listings/gantt-demo-control-row-aceac7';
import { code as l5Code } from '../../listings/gantt-scenario-layout-d95ad5';
import { code as l6Code } from '../../listings/launch-plan-f3e23d';
import { DeadlineReviewDemo } from '../../demos/features-customization-diagnostics-deadline-review-demo';

@Component({
    selector: 'gantt-features-customization-diagnostics-resolve-a-deadline-warning-from-a-review-queue-doc',
    standalone: true,
    imports: [RouterLink, AppDocSectionText, AppCode, DeadlineReviewDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Filter the diagnostic payload by <i>deadline-missed</i> and use its task references to find the current deadline and accepted forecast finish. The review queue shows how many deadlines are open, the due and forecast dates, and how
                late the forecast runs. It sends a Store command to update the authored deadline. The queue reflects the diagnostics from the recalculated schedule.
            </p>
            <p>
                Select <strong>Use forecast finish</strong> for <strong>Weld ramp plates</strong>, which runs a day late. Its warning leaves the queue and <strong>Refit handrail</strong> remains. Select <strong>Undo deadline change</strong> to bring
                the first warning back.
            </p>
        </app-docsectiontext>
        <div class="card">
            <deadline-review-demo />
        </div>
        <p class="doc-section-file"><strong>DeadlineReviewDemo.ts</strong></p>
        <app-code [code]="l1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoPopover.ts</strong></p>
        <app-code [code]="l2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoControls.ts</strong></p>
        <app-code [code]="l3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoControlRow.ts</strong></p>
        <app-code [code]="l4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttScenarioLayout.ts</strong></p>
        <app-code [code]="l5" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>LaunchPlan.ts</strong></p>
        <app-code [code]="l6" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>A source or operation warning can appear before a calculation is available. Treat <i>panel.snapshot</i> and its <i>schedule</i> as nullable. Join forecasts by project ID and task ID.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Use a task action for diagnostics that reference a task in the current view. Diagnostics about other entities can be presented as text. A child in the definition can inject <i>GANTT_DIAGNOSTICS_CONTEXT</i>.
                <a [routerLink]="'/gantt/reference/slots-contexts'" class="doc-link">Slots and contexts</a>
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesCustomizationDiagnosticsResolveADeadlineWarningFromAReviewQueueDoc {
    readonly code1: Code = {
        typescript: `import type { GanttDiagnostic, GanttReadonly, GanttSnapshot } from '@openng/optimus-ui/gantt';

function forecastFinish(snapshot: GanttReadonly<GanttSnapshot> | null, diagnostic: GanttReadonly<GanttDiagnostic>) {
    const ref = diagnostic.entities.find((entity) => entity.kind === 'task' && entity.projectId !== undefined);

    return ref ? snapshot?.schedule?.tasks.find(({ task }) => task.projectId === ref.projectId && task.taskId === ref.id)?.finish : undefined;
}`
    };
    readonly l1: Code = l1Code;
    readonly l2: Code = l2Code;
    readonly l3: Code = l3Code;
    readonly l4: Code = l4Code;
    readonly l5: Code = l5Code;
    readonly l6: Code = l6Code;
}
