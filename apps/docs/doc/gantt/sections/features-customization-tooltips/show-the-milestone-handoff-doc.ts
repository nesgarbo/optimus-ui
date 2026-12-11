import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { code as l1Code } from '../../listings/milestone-handoff-tooltip-demo-e68e3a';
import { code as l2Code } from '../../listings/gantt-demo-controls-c21ddf';
import { code as l3Code } from '../../listings/gantt-demo-control-row-aceac7';
import { code as l4Code } from '../../listings/gantt-scenario-layout-d95ad5';
import { code as l5Code } from '../../listings/launch-plan-f3e23d';
import { MilestoneHandoffTooltipDemo } from '../../demos/features-customization-tooltips-milestone-handoff-tooltip-demo';

@Component({
    selector: 'gantt-features-customization-tooltips-show-the-milestone-handoff-doc',
    standalone: true,
    imports: [RouterLink, AppDocSectionText, AppCode, MilestoneHandoffTooltipDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Match <i>milestone</i> and put a reusable child in the definition. The child reads the current milestone and scheduled finish through <i>GANTT_TOOLTIP_CONTEXT</i>. It reads incoming links, their task names, and their completion from
                the nearest root's snapshot.
            </p>
            <p>
                Select <strong>Find sign-off</strong> to reveal and focus <strong>Dock sign-off</strong>. The gate card shows its scheduled time, whether it is ready to sign, and each prerequisite with its completion. <strong>Safety check</strong> is
                30% complete, so the gate is waiting on one task. Move focus to a work bar to see its default description.
            </p>
        </app-docsectiontext>
        <div class="card">
            <milestone-handoff-tooltip-demo />
        </div>
        <p class="doc-section-file"><strong>MilestoneHandoffTooltipDemo.ts</strong></p>
        <app-code [code]="l1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoControls.ts</strong></p>
        <app-code [code]="l2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoControlRow.ts</strong></p>
        <app-code [code]="l3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttScenarioLayout.ts</strong></p>
        <app-code [code]="l4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>LaunchPlan.ts</strong></p>
        <app-code [code]="l5" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Keep the tooltip readable from the bar's focus target. Keep it presentational so the bar's resize and dependency handles remain reachable. Put editing controls in a
                <a [routerLink]="'/gantt/features/customization/editor'" class="doc-link">task editor</a> or <a [routerLink]="'/gantt/features/customization/toolbar'" class="doc-link">toolbar</a>. See
                <a [routerLink]="'/gantt/reference/slots-contexts'" class="doc-link">Slots and contexts</a> for the tooltip payload.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesCustomizationTooltipsShowTheMilestoneHandoffDoc {
    readonly l1: Code = l1Code;
    readonly l2: Code = l2Code;
    readonly l3: Code = l3Code;
    readonly l4: Code = l4Code;
    readonly l5: Code = l5Code;
}
