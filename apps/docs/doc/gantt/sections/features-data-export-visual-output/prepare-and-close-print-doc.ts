import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-data-export-visual-output-prepare-and-close-print-doc',
    standalone: true,
    imports: [RouterLink, AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Use <a [routerLink]="'/gantt/features/data-export/print'" class="doc-link">Prepare a printable plan</a> to review the same captured scope, prepare the document, and manage the print frame.</p>
            <p>The application owns the emitted bytes and download URLs. Revoke those URLs when finished.</p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesDataExportVisualOutputPrepareAndClosePrintDoc {}
