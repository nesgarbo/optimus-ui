import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-accessibility-qualification-boundary-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                WCAG 2.2 AA is the interactive qualification target. Automated ARIA assertions do not establish screen-reader usability. Platform qualification includes NVDA with Windows Chrome and Firefox and VoiceOver with macOS Safari. Searchable
                PDF text does not establish tagged PDF or PDF/UA.
            </p>
        </app-docsectiontext>
    `
})
export class GanttReferenceAccessibilityQualificationBoundaryDoc {}
