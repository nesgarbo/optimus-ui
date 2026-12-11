import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-keyboard-resize-columns-and-panes-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Focus</th>
                            <th>Key</th>
                            <th>Result</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Grid column resizer</td>
                            <td>Left or Right</td>
                            <td>Resize the column in 16-pixel steps, within its width limits. Right widens in LTR and Left widens in RTL.</td>
                        </tr>
                        <tr>
                            <td>Grid column resizer</td>
                            <td>Down</td>
                            <td>Return to the first task row in that column.</td>
                        </tr>
                        <tr>
                            <td>Grid column resizer</td>
                            <td>Escape during a pointer drag</td>
                            <td>Cancel the drag and keep the starting width.</td>
                        </tr>
                        <tr>
                            <td>Grid width splitter</td>
                            <td>Left or Right</td>
                            <td>Move the splitter in 16-pixel steps, within its open range. From the collapsed position, the arrow toward the Timeline opens the Grid to its smallest open width.</td>
                        </tr>
                        <tr>
                            <td>Grid width splitter</td>
                            <td>Enter</td>
                            <td>Collapse the Grid or restore its previous width.</td>
                        </tr>
                        <tr>
                            <td>Grid width splitter</td>
                            <td>Home</td>
                            <td>Collapse the Grid to zero width.</td>
                        </tr>
                        <tr>
                            <td>Grid width splitter</td>
                            <td>End</td>
                            <td>Open the Grid to the maximum width that leaves room for the Timeline.</td>
                        </tr>
                        <tr>
                            <td>Grid width splitter</td>
                            <td>Escape during a pointer drag</td>
                            <td>Cancel the drag and restore the starting position.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>Use the Grid column resizer's arrow keys without modifiers.</p>
        </app-docsectiontext>
    `
})
export class GanttReferenceKeyboardResizeColumnsAndPanesDoc {}
