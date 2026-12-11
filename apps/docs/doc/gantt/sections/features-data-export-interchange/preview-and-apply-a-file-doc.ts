import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { code as l1Code } from '../../listings/interchange-demo-4081f5';
import { code as l2Code } from '../../listings/gantt-demo-disclosure-f92630';
import { code as l3Code } from '../../listings/gantt-demo-popover-bb1874';
import { code as l4Code } from '../../listings/gantt-workflow-controls-8373c4';
import { code as l5Code } from '../../listings/gantt-demo-controls-c21ddf';
import { code as l6Code } from '../../listings/gantt-demo-control-row-aceac7';
import { code as l7Code } from '../../listings/id-305586';
import { code as l8Code } from '../../listings/gantt-demo-file-bce57f';
import { code as l9Code } from '../../listings/gantt-demo-status-0f73c5';
import { code as l10Code } from '../../listings/gantt-demo-identity-mappings-277761';
import { code as l11Code } from '../../listings/gantt-scenario-layout-d95ad5';
import { InterchangeDemo } from '../../demos/features-data-export-interchange-interchange-demo';

@Component({
    selector: 'gantt-features-data-export-interchange-preview-and-apply-a-file-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, InterchangeDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Review every reported conversion or omission before applying an import. The XML profile follows the published Project schema; Project 2021 and Project 2024 desktop open/save/reimport qualification is pending.</p>
            <p>
                Select <strong>Preview import</strong> to review the supplied XML. The chart shows the accepted site tasks until you apply the replacement. To try another format, choose it and select <strong>Load sample</strong> or a local file. XML
                dates use the explicit <strong>Project source zone</strong>. <strong>Source identity</strong> identifies the external file across edits. Keep that identity stable when importing later revisions of the same file.
            </p>
        </app-docsectiontext>
        <div class="card">
            <interchange-demo />
        </div>
        <p class="doc-section-file"><strong>InterchangeDemo.ts</strong></p>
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
        <p class="doc-section-file"><strong>id.ts</strong></p>
        <app-code [code]="l7" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoFile.ts</strong></p>
        <app-code [code]="l8" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoStatus.ts</strong></p>
        <app-code [code]="l9" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoIdentityMappings.ts</strong></p>
        <app-code [code]="l10" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttScenarioLayout.ts</strong></p>
        <app-code [code]="l11" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                <strong>Preview import</strong> parses detached data. The current document stays unchanged. <strong>Identity mappings</strong> shows the total count, typed external UIDs, and native IDs. Use the page controls when the mappings span
                multiple pages. Existing target mappings take precedence. Integer and string external IDs remain distinct; collisions reject the import.
            </p>
            <p>
                Select each acceptable loss, then choose <strong>Apply replacement</strong>. The replacement is one atomic undoable transaction. Existing historical facts stay protected. A replacement that contradicts stored actuals needs the
                explicit correction workflow or a separate document. Clear <strong>Map into current document and project</strong> to enable <strong>Open as new document</strong>, which starts a separate history after the same loss review.
            </p>
            <p>
                <strong>Create export</strong> reports nonexact mappings before returning bytes. Review those losses and select <strong>Create export</strong> again. <strong>Download</strong> saves the resulting artifact;
                <strong>Preview round trip</strong> imports its bytes into a detached candidate. Neither parsing nor export starts a download or network request automatically.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesDataExportInterchangePreviewAndApplyAFileDoc {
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
