import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { code as l1Code } from '../../listings/authoring-demo-53313f';
import { code as l2Code } from '../../listings/gantt-demo-status-0f73c5';
import { code as l3Code } from '../../listings/gantt-demo-popover-bb1874';
import { code as l4Code } from '../../listings/gantt-demo-controls-c21ddf';
import { code as l5Code } from '../../listings/gantt-demo-control-row-aceac7';
import { code as l6Code } from '../../listings/gantt-workflow-controls-8373c4';
import { code as l7Code } from '../../listings/gantt-demo-plan-toolbar-10a4f8';
import { code as l8Code } from '../../listings/gantt-scenario-layout-d95ad5';
import { code as l9Code } from '../../listings/gantt-demo-dialog-d60b87';
import { code as l10Code } from '../../listings/gantt-demo-disclosure-f92630';
import { code as l11Code } from '../../listings/gantt-demo-editor-dialog-9f8d01';
import { AuthoringDemo } from '../../demos/features-interaction-resize-authoring-demo';

@Component({
    selector: 'gantt-features-interaction-resize-change-one-endpoint-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, AuthoringDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Use the handle on the start or finish of a scheduled task bar. The edge refers to chronology. Its visual side depends on the root's direction and Timeline chronology. Drag the finish handle on <strong>Design review</strong> to extend
                it. Follow the links to see the successor dates after the edit. The candidate must respect scheduling constraints and available working time. Use the editor to enter an exact date or to change both manual endpoints in one operation.
            </p>
        </app-docsectiontext>
        <div class="card">
            <authoring-demo />
        </div>
        <p class="doc-section-file"><strong>AuthoringDemo.ts</strong></p>
        <app-code [code]="l1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoStatus.ts</strong></p>
        <app-code [code]="l2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoPopover.ts</strong></p>
        <app-code [code]="l3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoControls.ts</strong></p>
        <app-code [code]="l4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoControlRow.ts</strong></p>
        <app-code [code]="l5" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttWorkflowControls.ts</strong></p>
        <app-code [code]="l6" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoPlanToolbar.ts</strong></p>
        <app-code [code]="l7" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttScenarioLayout.ts</strong></p>
        <app-code [code]="l8" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoDialog.ts</strong></p>
        <app-code [code]="l9" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoDisclosure.ts</strong></p>
        <app-code [code]="l10" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoEditorDialog.ts</strong></p>
        <app-code [code]="l11" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class GanttFeaturesInteractionResizeChangeOneEndpointDoc {
    readonly l1: Code = l1Code;
    readonly l2: Code = l2Code;
    readonly l3: Code = l3Code;
    readonly l4: Code = l4Code;
    readonly l5: Code = l5Code;
    readonly l6: Code = l6Code;
    readonly l7: Code = l7Code;
    readonly l8: Code = l8Code;
    readonly l9: Code = l9Code;
    readonly l10: Code = l10Code;
    readonly l11: Code = l11Code;
}
