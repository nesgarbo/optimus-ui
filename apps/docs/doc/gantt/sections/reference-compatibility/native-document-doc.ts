import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-compatibility-native-document-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Schema 1.0 and edit protocol 1 have separate version identities. Native JSON preserves supported typed fields, exact quantities, project-qualified references, actuals, baselines, recorded costs and rates, versions, scenarios, leveling
                provenance, and extensions. Unknown required semantics reject or remain inspectable; they do not activate a future algorithm.
            </p>
        </app-docsectiontext>
    `
})
export class GanttReferenceCompatibilityNativeDocumentDoc {}
