import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-data-export-visual-output-portable-content-and-private-operation-doc',
    standalone: true,
    imports: [RouterLink, AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Use <a [routerLink]="'/gantt/features/data-export/portable-content'" class="doc-link">portable representations</a> to choose what appears in the report. Supply explicit font and asset bytes. Review losses for the exact captured
                revision and options before creating the artifact.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesDataExportVisualOutputPortableContentAndPrivateOperationDoc {}
