import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-keyboard-undo-and-redo-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                With focus in the Grid, Timeline, or Toolbar, press Ctrl+Z or Cmd+Z to undo. Press Ctrl+Y, Ctrl+Shift+Z, Cmd+Y, or Cmd+Shift+Z to redo. Text inputs and editable content keep their own keyboard behavior. The keys are off in a read-only
                Gantt. Set <i>[historyShortcuts]="false"</i> on <i>p-gantt-root</i> to turn them off. See <a [routerLink]="'/gantt/features/scheduling/history'" fragment="use-the-keyboard" class="doc-link">Undo and redo</a> for Store behavior.
            </p>
        </app-docsectiontext>
    `
})
export class GanttReferenceKeyboardUndoAndRedoDoc {}
