import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { code as l1Code } from '../../listings/completion-editor-demo-abe224';
import { code as l2Code } from '../../listings/gantt-demo-controls-c21ddf';
import { code as l3Code } from '../../listings/gantt-demo-control-row-aceac7';
import { code as l4Code } from '../../listings/gantt-demo-editor-dialog-9f8d01';
import { code as l5Code } from '../../listings/gantt-demo-inline-editor-235035';
import { code as l6Code } from '../../listings/gantt-demo-status-0f73c5';
import { code as l7Code } from '../../listings/gantt-demo-popover-bb1874';
import { code as l8Code } from '../../listings/gantt-scenario-layout-d95ad5';
import { code as l9Code } from '../../listings/gantt-workflow-controls-8373c4';
import { code as l10Code } from '../../listings/launch-plan-f3e23d';
import { CompletionEditorDemo } from '../../demos/features-customization-editor-completion-editor-demo';

@Component({
    selector: 'gantt-features-customization-editor-update-physical-completion-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, CompletionEditorDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Use an <i>actuals</i> section to show completion as a percentage. Pass <i>setDraft</i> a copy of the editor draft with <i>completion.physical</i> updated. The Store expects a decimal string between <i>0</i> and <i>1</i>. The form
                converts the number on input, shows the accepted and draft values side by side, and marks the accepted value on the draft meter. The quick-set buttons write the same draft as the number field.
            </p>
            <p>
                Select <strong>Update survey completion</strong> and enter <i>80</i>, or choose <strong>75%</strong>. The form previews the draft while the Timeline still shows the accepted 65%. Select <strong>Save completion</strong> to update the
                Timeline and the meter in the Grid's Complete column. Open it again and press <strong>Escape</strong> to discard a second edit. Select <strong>Undo change</strong> to restore 65%.
            </p>
        </app-docsectiontext>
        <div class="card">
            <completion-editor-demo />
        </div>
        <p class="doc-section-file"><strong>CompletionEditorDemo.ts</strong></p>
        <app-code [code]="l1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoControls.ts</strong></p>
        <app-code [code]="l2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoControlRow.ts</strong></p>
        <app-code [code]="l3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoEditorDialog.ts</strong></p>
        <app-code [code]="l4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoInlineEditor.ts</strong></p>
        <app-code [code]="l5" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoStatus.ts</strong></p>
        <app-code [code]="l6" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoPopover.ts</strong></p>
        <app-code [code]="l7" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttScenarioLayout.ts</strong></p>
        <app-code [code]="l8" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttWorkflowControls.ts</strong></p>
        <app-code [code]="l9" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>LaunchPlan.ts</strong></p>
        <app-code [code]="l10" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class GanttFeaturesCustomizationEditorUpdatePhysicalCompletionDoc {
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
}
