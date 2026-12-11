import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-keyboard-move-or-resize-task-bars-in-the-timeline-doc',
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
                            <th>Result</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Alt+Left or Alt+Right</td>
                            <td>Move the focused task bar by one snap step.</td>
                        </tr>
                        <tr>
                            <td>Alt+Shift+Left or Alt+Shift+Right</td>
                            <td>Move the resize edge by one snap step.</td>
                        </tr>
                        <tr>
                            <td>Enter or release Alt</td>
                            <td>Submit the change.</td>
                        </tr>
                        <tr>
                            <td>Escape</td>
                            <td>Cancel the change. Leaving the task bar cancels it too.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Focus a scheduled task bar in an editable plan. These shortcuts are unavailable on summary bars and while creating a Timeline dependency. Milestones support moving only. Resizing changes the finish in a forward-scheduled project and
                the start in a backward-scheduled project. Use Option for Alt on a Mac.
            </p>
            <p>The arrows follow the displayed time axis. Right moves the task or edge later in LTR with forward time or in RTL with reverse time. Left moves it later in the other two combinations.</p>
        </app-docsectiontext>
    `
})
export class GanttReferenceKeyboardMoveOrResizeTaskBarsInTheTimelineDoc {}
