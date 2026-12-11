import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-keyboard-navigate-timeline-dependencies-doc',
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
                            <td>Task bar</td>
                            <td><i>]</i> or <i>[</i></td>
                            <td>Focus the first or last visible dependency of the task, respectively.</td>
                        </tr>
                        <tr>
                            <td>Dependency</td>
                            <td><i>]</i> or <i>[</i></td>
                            <td>Focus the next or previous visible dependency of the same task. The list wraps.</td>
                        </tr>
                        <tr>
                            <td>Dependency</td>
                            <td>Enter or Space</td>
                            <td>Activate the focused dependency.</td>
                        </tr>
                        <tr>
                            <td>Dependency</td>
                            <td>Escape</td>
                            <td>Return to the task bar.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The bracket shortcuts use the characters produced by your keyboard layout, including brackets entered with Option or AltGr. Ctrl shortcuts without AltGr and shortcuts with Command are left to the application or browser. A bar needs a
                visible incoming or outgoing link for these keys to move focus. Bracket navigation from a task bar is unavailable while creating a dependency. Timeline dependencies are reached from task bars and stay outside the Tab order.
            </p>
            <p>Gantt skips Alt+arrow shortcuts and bracket navigation during text composition or when another handler has already prevented the key event.</p>
        </app-docsectiontext>
    `
})
export class GanttReferenceKeyboardNavigateTimelineDependenciesDoc {}
