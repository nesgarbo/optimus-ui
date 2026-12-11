import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { code as l1Code } from '../../listings/plan-toolbar-demo-42f9c0';
import { code as l2Code } from '../../listings/gantt-workflow-controls-8373c4';
import { code as l3Code } from '../../listings/gantt-demo-controls-c21ddf';
import { code as l4Code } from '../../listings/gantt-demo-control-row-aceac7';
import { code as l5Code } from '../../listings/launch-plan-f3e23d';
import { PlanToolbarDemo } from '../../demos/features-customization-toolbar-plan-toolbar-demo';

@Component({
    selector: 'gantt-features-customization-toolbar-supply-a-definition-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, PlanToolbarDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>A <i>pGanttToolbarDef</i> receives the current snapshot, selection, view, projection, and actions. The toolbar renders the matching definition in place of its projected content.</p>
            <p>
                Select <strong>Find survey</strong> to select and reveal <strong>Ramp survey</strong>. The selection chip shows the selected work item and its completion in a fixed-width slot, so the commands never move, and the primary style moves
                to the next useful command. Select <strong>Mark done</strong> to save 100% physical completion. The command uses the task record from the current snapshot. <strong>Undo</strong> and <strong>Redo</strong> use the same Store history.
                With focus on a toolbar button, use the arrow keys to move between enabled commands.
            </p>
        </app-docsectiontext>
        <div class="card">
            <plan-toolbar-demo />
        </div>
        <p class="doc-section-file"><strong>PlanToolbarDemo.ts</strong></p>
        <app-code [code]="l1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttWorkflowControls.ts</strong></p>
        <app-code [code]="l2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoControls.ts</strong></p>
        <app-code [code]="l3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoControlRow.ts</strong></p>
        <app-code [code]="l4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>LaunchPlan.ts</strong></p>
        <app-code [code]="l5" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class GanttFeaturesCustomizationToolbarSupplyADefinitionDoc {
    readonly l1: Code = l1Code;
    readonly l2: Code = l2Code;
    readonly l3: Code = l3Code;
    readonly l4: Code = l4Code;
    readonly l5: Code = l5Code;
}
