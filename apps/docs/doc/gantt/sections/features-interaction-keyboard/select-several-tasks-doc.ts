import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-interaction-keyboard-select-several-tasks-doc',
    standalone: true,
    imports: [RouterLink, AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Set <i>selectionMode="multiple"</i> on the root. Press Space to add or remove the focused task, Shift+Up or Shift+Down to extend the range, and Ctrl+A or Cmd+A to select every row. Press Escape to clear the selection. See
                <a [routerLink]="'/gantt/features/interaction/task-selection'" class="doc-link">Select tasks</a>.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesInteractionKeyboardSelectSeveralTasksDoc {}
