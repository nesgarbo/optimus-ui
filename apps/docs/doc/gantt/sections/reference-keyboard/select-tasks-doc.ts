import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-keyboard-select-tasks-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p><i>selectionMode</i> on <i>p-gantt-root</i> decides which of these keys change the selection. See <a [routerLink]="'/gantt/features/interaction/task-selection'" fragment="choose-a-selection-mode" class="doc-link">Select tasks</a>.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Key</th>
                            <th>Grid cell</th>
                            <th>Timeline bar</th>
                            <th>Mode</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Enter</td>
                            <td>Select the task and activate it.</td>
                            <td>Same as the Grid.</td>
                            <td><i>single</i>, <i>multiple</i></td>
                        </tr>
                        <tr>
                            <td>Space</td>
                            <td>Toggle the task without activating it.</td>
                            <td>Same as the Grid.</td>
                            <td><i>multiple</i></td>
                        </tr>
                        <tr>
                            <td>Shift+Up or Shift+Down</td>
                            <td>Move focus and extend the selection from the anchor.</td>
                            <td>Extend the selection to the next row.</td>
                            <td><i>multiple</i></td>
                        </tr>
                        <tr>
                            <td>Ctrl+A or Cmd+A</td>
                            <td>Select every row in the current row list.</td>
                            <td>Same as the Grid.</td>
                            <td><i>multiple</i></td>
                        </tr>
                        <tr>
                            <td>Escape</td>
                            <td>Clear the selection.</td>
                            <td>Clear it when no drag or link runs.</td>
                            <td><i>single</i>, <i>multiple</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                With the pointer, Ctrl+click or Cmd+click toggles a task and Shift+click selects the range from the anchor in <i>multiple</i> mode. On a Mac, use Cmd for Ctrl. In <i>none</i> mode, Enter and Space only fire <i>taskClick</i>, and
                Escape and Ctrl+A stay with your application or browser. Escape with nothing selected is not handled either.
            </p>
            <p>Escape first cancels a running drag, keyboard move, or Timeline link. Collapsed or filtered tasks stay selected, but a range, Shift+arrow, and Ctrl or Cmd+A add only rows in the current row list.</p>
        </app-docsectiontext>
    `
})
export class GanttReferenceKeyboardSelectTasksDoc {}
