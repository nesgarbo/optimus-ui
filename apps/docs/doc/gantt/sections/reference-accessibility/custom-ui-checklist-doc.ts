import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-accessibility-custom-ui-checklist-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Check contrast in the application's actual light and dark themes. Test focus obstruction, text zoom, forced colors, reduced motion, target sizes, RTL, and independent reverse time with the UI widgets and custom content together. A
                custom export representation describes printed content separately from interactive templates.
            </p>
        </app-docsectiontext>
    `
})
export class GanttReferenceAccessibilityCustomUiChecklistDoc {}
