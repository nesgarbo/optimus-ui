import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-data-export-interchange-bound-parsing-and-cancel-work-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Default limits are 64 MiB source bytes, depth 64, 1,000,000 total records, 8 MiB extension JSON, and a 60-second deadline. XLSX adds 64 MiB compressed bytes, 256 MiB expanded bytes, 100 sheets, and 1,000,000 physical rows per sheet
                including headers. Positive safe-integer limits and a positive finite <i>deadlineMs</i> are honored without silent clamping. Unsupported platform sizes fail with an actionable diagnostic.
            </p>
            <p>
                Supply <i>signal</i> for cancellation and <i>onProgress</i> for parse/mapping progress. Malformed UTF-8, XML, archive metadata, CRC checksums, sheet headers, or scope references fail before a candidate is returned. XML DTDs and
                external entities are disabled. No format loads URLs or linked projects. A settled import candidate remains reviewable after its original parse signal is aborted.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesDataExportInterchangeBoundParsingAndCancelWorkDoc {}
