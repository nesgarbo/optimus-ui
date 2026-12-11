import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-accessibility-overlays-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>When custom content opens a modal, give the dialog a name, keep keyboard focus inside while it is open, provide Escape dismissal, and return focus to the invoking control when it closes.</p>
        </app-docsectiontext>
    `
})
export class GanttReferenceAccessibilityOverlaysDoc {}
