import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { code as l1Code } from '../../listings/portable-output-demo-79081e';
import { code as l2Code } from '../../listings/gantt-demo-disclosure-f92630';
import { code as l3Code } from '../../listings/gantt-demo-popover-bb1874';
import { code as l4Code } from '../../listings/gantt-workflow-controls-8373c4';
import { code as l5Code } from '../../listings/gantt-demo-controls-c21ddf';
import { code as l6Code } from '../../listings/gantt-demo-control-row-aceac7';
import { code as l7Code } from '../../listings/gantt-demo-file-bce57f';
import { code as l8Code } from '../../listings/gantt-demo-status-0f73c5';
import { code as l9Code } from '../../listings/gantt-scenario-layout-d95ad5';
import { PortableOutputDemo } from '../../demos/features-data-export-portable-content-portable-output-demo';

@Component({
    selector: 'gantt-features-data-export-portable-content-review-what-leaves-the-application-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, PortableOutputDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                A template can contain private information and interactive controls. Choose what the separate output representation should include. Preflight reports fallback and omission IDs against the captured revision and options. Review again
                after changing providers, fonts, assets, or layout.
            </p>
            <p>
                Select a local TrueType font you have permission to embed. Choose <strong>schedule</strong>, select <strong>Review output</strong>, then <strong>Create SVG</strong> and <strong>Download artifact</strong>. The SVG uses the portable
                provider for bar fills. Choose <strong>resources</strong> and repeat the review and download to see the separate resource provider include the number of load buckets.
            </p>
        </app-docsectiontext>
        <div class="card">
            <portable-output-demo />
        </div>
        <p class="doc-section-file"><strong>PortableOutputDemo.ts</strong></p>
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
    `
})
export class GanttFeaturesDataExportPortableContentReviewWhatLeavesTheApplicationDoc {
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
