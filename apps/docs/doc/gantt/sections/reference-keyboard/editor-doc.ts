import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-keyboard-editor-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Press Escape anywhere in the editor to cancel the draft and return focus to the task. Use Tab and the standard keys for the focused control in the editor. Nested controls such as date pickers can handle Escape first. To create a
                dependency by keyboard, use the labeled dependency editor controls, which also choose the relationship and lag, or select the tasks and choose <strong>Link tasks</strong> under <strong>More actions</strong> in the toolbar widget.
            </p>
            <p>Use the task editor to change the task record. See <a [routerLink]="'/gantt/reference/api'" fragment="root-bindings" class="doc-link">Gantt API</a> for column settings.</p>
        </app-docsectiontext>
    `
})
export class GanttReferenceKeyboardEditorDoc {}
