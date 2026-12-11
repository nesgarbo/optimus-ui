import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-interaction-keyboard-insert-delete-and-move-rows-doc',
    standalone: true,
    imports: [RouterLink, AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                On a Grid cell in an editable Gantt, press Insert, or Ctrl+Enter (Cmd+Enter on a Mac), to add a task above the focused row and open its editor. Press Delete or Backspace to delete the selected tasks with their subtasks. Press
                Alt+Shift+Right to indent them under the row above, or Alt+Shift+Left to move them out of their summary. Each key is one Undo step. See
                <a [routerLink]="'/gantt/reference/keyboard'" fragment="insert-delete-and-move-rows" class="doc-link">Insert, delete, and move rows</a>.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesInteractionKeyboardInsertDeleteAndMoveRowsDoc {}
