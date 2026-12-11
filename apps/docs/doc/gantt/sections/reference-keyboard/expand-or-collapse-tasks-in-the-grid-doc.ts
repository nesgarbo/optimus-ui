import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-keyboard-expand-or-collapse-tasks-in-the-grid-doc',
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
                            <td>Collapse or expand the focused summary in LTR. In RTL, Alt+Right collapses and Alt+Left expands.</td>
                        </tr>
                        <tr>
                            <td>Alt+Shift+= or Alt+Shift+-</td>
                            <td>Expand or collapse the focused summary in LTR and RTL.</td>
                        </tr>
                        <tr>
                            <td>Alt+Shift+asterisk</td>
                            <td>Expand all summaries, including nested summaries hidden under a collapsed parent.</td>
                        </tr>
                        <tr>
                            <td>Ctrl+Up or Ctrl+Down</td>
                            <td>Alternative shortcuts to collapse or expand all summaries in LTR and RTL.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
    `
})
export class GanttReferenceKeyboardExpandOrCollapseTasksInTheGridDoc {}
