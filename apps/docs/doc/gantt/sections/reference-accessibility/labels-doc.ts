import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-accessibility-labels-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Set <i>label</i> on the Grid and Timeline when the surrounding context does not identify each pane. Give application buttons readable names. Supply text or symbols alongside critical, overload, and variance colors.</p>
        </app-docsectiontext>
    `
})
export class GanttReferenceAccessibilityLabelsDoc {}
