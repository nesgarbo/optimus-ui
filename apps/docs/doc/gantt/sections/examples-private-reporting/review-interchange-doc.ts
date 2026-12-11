import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-examples-private-reporting-review-interchange-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Open <strong>Data interchange</strong> and select <strong>Project XML</strong> or <strong>XLSX</strong>, then choose <strong>Review / create data export</strong>. Read and accept each disclosed nonexact loss before creating the
                artifact. <strong>Preview exported data</strong> parses the bytes without changing the Store. Review external identities and losses before applying a replacement.
            </p>
            <p>
                MSPDI requires a source zone and the project-local date policy. XLSX uses the 21-sheet <i>primeui-gantt-data-1</i> profile. The
                <a [routerLink]="'/gantt/features/data-export/interchange'" class="doc-link">interchange guide</a> describes their supported records and limits.
            </p>
        </app-docsectiontext>
    `
})
export class GanttExamplesPrivateReportingReviewInterchangeDoc {}
