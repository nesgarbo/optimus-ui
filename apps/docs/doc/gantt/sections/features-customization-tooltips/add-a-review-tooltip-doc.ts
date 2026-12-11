import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { code as l1Code } from '../../listings/custom-task-tooltip-demo-8b39bc';
import { code as l2Code } from '../../listings/launch-plan-f3e23d';
import { CustomTaskTooltipDemo } from '../../demos/features-customization-tooltips-custom-task-tooltip-demo';

@Component({
    selector: 'gantt-features-customization-tooltips-add-a-review-tooltip-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, CustomTaskTooltipDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Project a <i>pGanttTooltipDef</i> into the root. Match a task kind or omit the kind to supply a fallback. The payload includes the task, its accepted schedule, and the default description in <i>tooltip.text</i>.</p>
            <p>
                Hover over <strong>Ramp survey</strong> or focus its bar in the Timeline. The review card shows the lead, the review status, a completion meter, the scheduled dates, and the checkpoint to confirm during review. Compare it with
                <strong>Crew drill</strong>, which is scheduled and not started. The summary and milestone use the default tooltip.
            </p>
        </app-docsectiontext>
        <div class="card">
            <custom-task-tooltip-demo />
        </div>
        <p class="doc-section-file"><strong>CustomTaskTooltipDemo.ts</strong></p>
        <app-code [code]="l1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>LaunchPlan.ts</strong></p>
        <app-code [code]="l2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class GanttFeaturesCustomizationTooltipsAddAReviewTooltipDoc {
    readonly l1: Code = l1Code;
    readonly l2: Code = l2Code;
}
