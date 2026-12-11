import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-keyboard-insert-delete-and-move-rows-doc',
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
                            <th>Grid cell</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Insert, Ctrl+Enter, or Cmd+Enter</td>
                            <td>Insert a new task above the focused row, under the same parent. Gantt selects it, focuses its row, and opens the editor.</td>
                        </tr>
                        <tr>
                            <td>Delete or Backspace</td>
                            <td>Delete the targets with their subtasks, links, and assignments. Focus moves to the next row, or the previous one at the end.</td>
                        </tr>
                        <tr>
                            <td>Alt+Shift+Right</td>
                            <td>Indent each target under the row above it at the same level. A task or milestone that gains subtasks becomes a summary.</td>
                        </tr>
                        <tr>
                            <td>Alt+Shift+Left</td>
                            <td>Outdent each target so it sits right after its old parent. The rows below it stay with that parent.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The targets are the selected tasks when the selection contains the focused task. Otherwise the focused task is the only target. Collapsed and filtered tasks are skipped. A target whose parent is also a target moves with that parent,
                and targets keep their order. Rows that can't move stay where they are, and when none can move, the live region says why. In RTL, Alt+Shift+Left indents and Alt+Shift+Right outdents.
            </p>
            <p>Each key commits one transaction, so one Undo reverses it. The live region announces how many tasks were deleted, indented, or outdented, or why nothing changed. Focus stays on the row after indent and outdent.</p>
            <p>
                These keys work only on Grid cells in an editable Gantt: <i>readOnly</i> is false and a source is loaded. In a read-only Gantt, Gantt leaves them to your application or browser and announces nothing. Set
                <i>[authoringShortcuts]="false"</i> on <i>p-gantt-root</i> to turn them off. Gantt skips them in text inputs, during text composition, and when another handler has already prevented the key event. On a Mac, use Cmd+Enter to insert and
                Option for Alt. In the Timeline, Alt+Shift+Left and Alt+Shift+Right still resize task bars. To veto a deletion, use the Store's <i>beforeTransaction</i>.
            </p>
        </app-docsectiontext>
    `
})
export class GanttReferenceKeyboardInsertDeleteAndMoveRowsDoc {}
