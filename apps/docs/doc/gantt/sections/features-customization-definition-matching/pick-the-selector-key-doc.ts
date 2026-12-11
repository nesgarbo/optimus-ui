import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { code as l1Code } from '../../listings/plan-appearance-demo-d46da5';
import { code as l2Code } from '../../listings/gantt-demo-controls-c21ddf';
import { code as l3Code } from '../../listings/gantt-demo-control-row-aceac7';
import { code as l4Code } from '../../listings/gantt-scenario-layout-d95ad5';
import { code as l5Code } from '../../listings/site-delivery-plan-131342';
import { PlanAppearanceDemo } from '../../demos/features-customization-definition-matching-plan-appearance-demo';

@Component({
    selector: 'gantt-features-customization-definition-matching-pick-the-selector-key-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, PlanAppearanceDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Use the column ID for a cell, the task kind for a bar or tooltip, and the resource kind for a resource row. The runtime picks an exact match before a fallback with no key. When several definitions in one owner match the same key, the
                last declaration wins.
            </p>
            <p>
                The exact milestone definition sets <i>shell: 'none'</i> and paints <strong>Handover</strong> as a ring. Turn off <strong>Milestone template</strong> to remove that definition. The fallback renders the task name beside the native
                diamond. Both treatments use the same date and keyboard focus target. Leave a matching definition in place with an empty template to render no inner content in the selected shell.
            </p>
        </app-docsectiontext>
        <div class="card">
            <plan-appearance-demo />
        </div>
        <p class="doc-section-file"><strong>PlanAppearanceDemo.ts</strong></p>
        <app-code [code]="l1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoControls.ts</strong></p>
        <app-code [code]="l2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoControlRow.ts</strong></p>
        <app-code [code]="l3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttScenarioLayout.ts</strong></p>
        <app-code [code]="l4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>SiteDeliveryPlan.ts</strong></p>
        <app-code [code]="l5" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class GanttFeaturesCustomizationDefinitionMatchingPickTheSelectorKeyDoc {
    readonly l1: Code = l1Code;
    readonly l2: Code = l2Code;
    readonly l3: Code = l3Code;
    readonly l4: Code = l4Code;
    readonly l5: Code = l5Code;
}
