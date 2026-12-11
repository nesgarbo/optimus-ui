import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { code as l1Code } from '../../listings/cell-template-precedence-demo-b5ad48';
import { code as l2Code } from '../../listings/gantt-demo-controls-c21ddf';
import { code as l3Code } from '../../listings/gantt-demo-control-row-aceac7';
import { code as l4Code } from '../../listings/gantt-scenario-layout-d95ad5';
import { code as l5Code } from '../../listings/launch-plan-f3e23d';
import { CellTemplatePrecedenceDemo } from '../../demos/features-customization-definition-matching-cell-template-precedence-demo';

@Component({
    selector: 'gantt-features-customization-definition-matching-resolve-two-definitions-for-the-same-column-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, CellTemplatePrecedenceDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The Grid has a fallback for all cells and two exact definitions for the Review column. Select <strong>Checklist</strong> to register both exact definitions. The later one shows each row's review action and whether it is done. Select
                <strong>Status</strong> to remove it and reveal the earlier status badge. <strong>Plain</strong> removes both exact definitions and uses the fallback to display the column value. The note beside the modes names the definition that
                renders the Review column.
            </p>
            <p>
                Compare the <strong>Ramp survey</strong> row in all three modes. Its review cell changes from the checked <strong>Confirm ramp slope</strong> action to an <strong>In review</strong> badge to plain <strong>In review</strong> text. The
                Work item column uses the fallback throughout.
            </p>
        </app-docsectiontext>
        <div class="card">
            <cell-template-precedence-demo />
        </div>
        <p class="doc-section-file"><strong>CellTemplatePrecedenceDemo.ts</strong></p>
        <app-code [code]="l1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoControls.ts</strong></p>
        <app-code [code]="l2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoControlRow.ts</strong></p>
        <app-code [code]="l3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttScenarioLayout.ts</strong></p>
        <app-code [code]="l4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>LaunchPlan.ts</strong></p>
        <app-code [code]="l5" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class GanttFeaturesCustomizationDefinitionMatchingResolveTwoDefinitionsForTheSameColumnDoc {
    readonly l1: Code = l1Code;
    readonly l2: Code = l2Code;
    readonly l3: Code = l3Code;
    readonly l4: Code = l4Code;
    readonly l5: Code = l5Code;
}
