import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { code as l1Code } from '../../listings/phase-summary-bars-demo-96e38e';
import { code as l2Code } from '../../listings/gantt-demo-controls-c21ddf';
import { code as l3Code } from '../../listings/gantt-demo-control-row-aceac7';
import { code as l4Code } from '../../listings/gantt-scenario-layout-d95ad5';
import { PhaseSummaryBarsDemo } from '../../demos/features-customization-taskbar-templates-phase-summary-bars-demo';

@Component({
    selector: 'gantt-features-customization-taskbar-templates-draw-a-phase-rollup-bracket-doc',
    standalone: true,
    imports: [RouterLink, AppDocSectionText, AppCode, PhaseSummaryBarsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Set <i>shell: 'none'</i> on the <i>summary</i> definition and draw a bracket across its allocated width. Use <i>bar.rollupProgress</i> for the fill and <i>bar.snapshot.model.tasks</i> for additional details. This example counts
                completed work items directly under each phase. A narrower bar keeps the percentage and the narrowest keeps the bracket. Work bars and milestones use the native shell.
            </p>
            <p>
                Compare <strong>Dock prep</strong> at 62% with <strong>Sea trials</strong> and <strong>Handover</strong>. Select <strong>Toggle Safety check duration</strong> to extend Safety check from 18 to 36 hours and see Dock prep drop to 53%.
                Select it again to restore 18 hours and see Dock prep return to 62%. Collapse Dock prep in the Grid to see the same rollup with its child rows hidden. Expand the phase to see the work bars again.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Import Angular's <i>DecimalPipe</i> to format the percentage. Use <i>rollupProgress === null</i> to detect when there is no eligible working duration. A measured 0% has an eligible denominator. The native summary fill and
                <i>bar.progress</i> use the summary's own completion when it has one, including 0, and this rollup otherwise, unless the project sets <i>physicalRollup: 'none'</i>. See
                <a [routerLink]="'/gantt/reference/slots-contexts'" fragment="accepted-snapshots-and-rollup-progress" class="doc-link">Slots and contexts</a> for eligibility and payload types.
            </p>
        </app-docsectiontext>
        <div class="card">
            <phase-summary-bars-demo />
        </div>
        <p class="doc-section-file"><strong>PhaseSummaryBarsDemo.ts</strong></p>
        <app-code [code]="l1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoControls.ts</strong></p>
        <app-code [code]="l2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoControlRow.ts</strong></p>
        <app-code [code]="l3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttScenarioLayout.ts</strong></p>
        <app-code [code]="l4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class GanttFeaturesCustomizationTaskbarTemplatesDrawAPhaseRollupBracketDoc {
    readonly code1: Code = {
        html: `<ng-template pGanttTaskbarDef="summary" let-bar let-accepted="snapshot">
    {{ bar.task.name }} @if (bar.rollupProgress !== null) { {{ bar.rollupProgress | number:'1.0-0' }}% complete } @if (accepted.schedule?.status === 'partial') { (partial schedule) }
</ng-template>`
    };
    readonly l1: Code = l1Code;
    readonly l2: Code = l2Code;
    readonly l3: Code = l3Code;
    readonly l4: Code = l4Code;
}
