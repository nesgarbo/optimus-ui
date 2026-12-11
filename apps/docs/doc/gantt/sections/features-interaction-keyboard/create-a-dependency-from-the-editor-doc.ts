import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-interaction-keyboard-create-a-dependency-from-the-editor-doc',
    standalone: true,
    imports: [RouterLink, AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Open the task's dependency form. Use the labeled controls to select the relationship and other endpoint. Activate the creation button with the keyboard. Creating a link here uses the same review and transaction as the Timeline
                controls.
            </p>
            <p>
                For key combinations by part, see <a [routerLink]="'/gantt/reference/keyboard'" class="doc-link">Keyboard reference</a>. For application labels and focus ownership, see
                <a [routerLink]="'/gantt/reference/accessibility'" class="doc-link">Accessibility</a>.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesInteractionKeyboardCreateADependencyFromTheEditorDoc {}
