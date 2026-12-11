import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-data-export-print-review-printing-before-opening-the-dialog-doc',
    standalone: true,
    imports: [RouterLink, AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Capture the current root with <i>getActions().captureExportContext()</i>. Choose the report, scope, page options, and fonts. Use
                <a [routerLink]="'/gantt/features/data-export/portable-content'" class="doc-link">portable content</a> when the report needs custom representations. Review the same captured data and options through <i>preflightGanttExport</i> with
                <i>format: 'svg'</i>. Record any accepted loss IDs. Supply the accepted options and the capture to <i>prepareGanttPrint</i>. Omit the format field when preparing print.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesDataExportPrintReviewPrintingBeforeOpeningTheDialogDoc {}
