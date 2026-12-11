import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-accessibility-focus-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The Grid maintains a single default tab entry. Virtualization reveals and mounts an offscreen destination before moving focus. The editor retains its logical task while rows scroll. Keep focus indicators visible on application
                controls.
            </p>
        </app-docsectiontext>
    `
})
export class GanttReferenceAccessibilityFocusDoc {}
