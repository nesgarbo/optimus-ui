import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-keyboard-grid-and-timeline-navigation-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Key</th>
                            <th>Grid</th>
                            <th>Timeline</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Up or Down</td>
                            <td>Move one logical row. From the first row, Up focuses the current column's resizer or header.</td>
                            <td>Reveal the neighboring task row.</td>
                        </tr>
                        <tr>
                            <td>Left or Right</td>
                            <td>Move one column in the direction of the arrow.</td>
                            <td>Keep focus on the current task.</td>
                        </tr>
                        <tr>
                            <td>Home or End</td>
                            <td>Move to the first or last column in the row.</td>
                            <td>Reveal the current task.</td>
                        </tr>
                        <tr>
                            <td>Ctrl+Home or Ctrl+End</td>
                            <td>Move to the first cell of the first logical row or the last cell of the last logical row.</td>
                            <td>Reveal the first or last logical row.</td>
                        </tr>
                        <tr>
                            <td>Page Up or Page Down</td>
                            <td>Move ten logical rows up or down, stopping at the edge of the view.</td>
                            <td>Reveal the row ten logical rows up or down, stopping at the edge of the view.</td>
                        </tr>
                        <tr>
                            <td>Enter</td>
                            <td>Select and activate the task from its focused cell.</td>
                            <td>Select and activate the focused task bar.</td>
                        </tr>
                        <tr>
                            <td>Space</td>
                            <td>Select and activate the task. In <i>multiple</i> mode, toggle its selection instead.</td>
                            <td>Same as the Grid.</td>
                        </tr>
                        <tr>
                            <td>F2</td>
                            <td>Open the editor for the focused task when editing is available.</td>
                            <td>Open the editor for the focused task when editing is available.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>Tab moves between the chart's focus regions and projected controls. Grid and Timeline each have one default navigation entry.</p>
            <p>
                When a Grid cell or task bar has focus, Gantt uses Alt+Left and Alt+Right and prevents browser history navigation even when the focused task has no action for the key. A task bar does the same with Alt+Shift+Left and Alt+Shift+Right.
                On a Grid cell, Alt+Shift+Left and Alt+Shift+Right outdent and indent in an editable Gantt and stay with the browser otherwise. Other Ctrl or Command chords stay with your application or browser. The exceptions are the ones on this
                page: Ctrl+Home and Ctrl+End, Ctrl+Up and Ctrl+Down, Ctrl or Cmd+A in <i>multiple</i> selection mode, Ctrl or Cmd+Enter in an editable Gantt, and the undo and redo keys.
            </p>
        </app-docsectiontext>
    `
})
export class GanttReferenceKeyboardGridAndTimelineNavigationDoc {}
