import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-internationalization-locale-override-a-phrase-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Use a formatter for a phrase whose word order depends on the language. <i>formatColumnWidthLabel</i> receives the current header, including a custom header. <i>formatPlanUpdated</i> receives a revision number already formatted for the
                root locale. Use <i>formatTaskLabel</i> to supply the full task description. Its third argument gives the completion the bar paints, with <i>formattedProgress</i> already formatted for the root locale. Use <i>formatDiagnostic</i> to
                translate messages by diagnostic code. Copied controls and application templates own their display text.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesInternationalizationLocaleOverrideAPhraseDoc {}
