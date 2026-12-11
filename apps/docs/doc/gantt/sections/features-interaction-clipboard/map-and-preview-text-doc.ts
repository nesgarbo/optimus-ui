import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { code as l1Code } from '../../listings/controlled-field-demo-24a143';
import { code as l2Code } from '../../listings/gantt-demo-editor-dialog-9f8d01';
import { code as l3Code } from '../../listings/gantt-demo-disclosure-f92630';
import { code as l4Code } from '../../listings/gantt-demo-popover-bb1874';
import { code as l5Code } from '../../listings/gantt-workflow-controls-8373c4';
import { code as l6Code } from '../../listings/gantt-demo-controls-c21ddf';
import { code as l7Code } from '../../listings/gantt-demo-control-row-aceac7';
import { code as l8Code } from '../../listings/gantt-demo-inline-editor-235035';
import { code as l9Code } from '../../listings/gantt-demo-status-0f73c5';
import { code as l10Code } from '../../listings/gantt-scenario-layout-d95ad5';
import { ControlledFieldDemo } from '../../demos/features-interaction-clipboard-controlled-field-demo';

@Component({
    selector: 'gantt-features-interaction-clipboard-map-and-preview-text-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, ControlledFieldDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>For TSV, identify the target tasks and supply <i>columns</i> in input order. Declare units for duration and work, or scheduling intent for a start or finish column.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Inspect the proposal or errors. Apply the preview with <i>commit()</i>, or discard it with <i>cancel()</i>. For native fragments, review external dependency policy and the returned identity map before applying the paste.</p>
        </app-docsectiontext>
        <div class="card">
            <controlled-field-demo />
        </div>
        <p class="doc-section-file"><strong>ControlledFieldDemo.ts</strong></p>
        <app-code [code]="l1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoEditorDialog.ts</strong></p>
        <app-code [code]="l2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoDisclosure.ts</strong></p>
        <app-code [code]="l3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoPopover.ts</strong></p>
        <app-code [code]="l4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttWorkflowControls.ts</strong></p>
        <app-code [code]="l5" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoControls.ts</strong></p>
        <app-code [code]="l6" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoControlRow.ts</strong></p>
        <app-code [code]="l7" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoInlineEditor.ts</strong></p>
        <app-code [code]="l8" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoStatus.ts</strong></p>
        <app-code [code]="l9" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttScenarioLayout.ts</strong></p>
        <app-code [code]="l10" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class GanttFeaturesInteractionClipboardMapAndPreviewTextDoc {
    readonly code1: Code = {
        typescript: `import { previewGanttPaste, type GanttStore, type GanttTaskRef } from '@openng/optimus-ui/gantt';

function previewFieldEdit(store: GanttStore, tsv: string, target: GanttTaskRef) {
    return previewGanttPaste(store, tsv, {
        projectId: target.projectId,
        target: [target],
        columns: [{ field: 'name' }, { field: 'duration', unit: 'hour' }]
    });
}`
    };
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
