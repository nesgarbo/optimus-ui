import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { code as l1Code } from '../../listings/output-demo-8521d4';
import { code as l2Code } from '../../listings/gantt-demo-disclosure-f92630';
import { code as l3Code } from '../../listings/gantt-demo-popover-bb1874';
import { code as l4Code } from '../../listings/gantt-workflow-controls-8373c4';
import { code as l5Code } from '../../listings/gantt-demo-controls-c21ddf';
import { code as l6Code } from '../../listings/gantt-demo-control-row-aceac7';
import { code as l7Code } from '../../listings/gantt-demo-file-bce57f';
import { code as l8Code } from '../../listings/gantt-demo-status-0f73c5';
import { code as l9Code } from '../../listings/gantt-scenario-layout-d95ad5';
import { OutputDemo } from '../../demos/features-data-export-visual-output-output-demo';

@Component({
    selector: 'gantt-features-data-export-visual-output-review-the-complete-report-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, OutputDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Select a local static TrueType font that you have permission to embed. For a single-task report, select <strong>Design review 1</strong> and set <strong>Scope</strong> to <strong>selection</strong>. Choose a format and select
                <strong>Review output</strong>. The review shows pagination and every content fallback or linked omission. Select the losses you accept before choosing <strong>Create</strong>. The widget emits bytes.
                <strong>Download artifact</strong> is an explicit application action.
            </p>
        </app-docsectiontext>
        <div class="card">
            <output-demo />
        </div>
        <p class="doc-section-file"><strong>OutputDemo.ts</strong></p>
        <app-code [code]="l1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoDisclosure.ts</strong></p>
        <app-code [code]="l2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoPopover.ts</strong></p>
        <app-code [code]="l3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttWorkflowControls.ts</strong></p>
        <app-code [code]="l4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoControls.ts</strong></p>
        <app-code [code]="l5" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoControlRow.ts</strong></p>
        <app-code [code]="l6" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoFile.ts</strong></p>
        <app-code [code]="l7" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoStatus.ts</strong></p>
        <app-code [code]="l8" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttScenarioLayout.ts</strong></p>
        <app-code [code]="l9" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Collapse the summary to compare the mounted rows with the complete 41-task report. Capture a baseline, select RTL or reversed time, and compare schedule, resource, and assignment reports. Filtered scope uses the declared Team column
                even when that column is hidden from output. Selection and viewport scopes report excluded linked endpoints.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesDataExportVisualOutputReviewTheCompleteReportDoc {
    readonly l1: Code = l1Code;
    readonly l2: Code = l2Code;
    readonly l3: Code = l3Code;
    readonly l4: Code = l4Code;
    readonly l5: Code = l5Code;
    readonly l6: Code = l6Code;
    readonly l7: Code = l7Code;
    readonly l8: Code = l8Code;
    readonly l9: Code = l9Code;
}
