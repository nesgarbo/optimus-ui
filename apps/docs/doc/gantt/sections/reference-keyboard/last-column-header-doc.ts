import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-keyboard-last-column-header-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>When the Grid sits beside the Timeline, its last column ends at the Grid width splitter and has no column resizer. Its header takes focus instead.</p>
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
                            <td>Down</td>
                            <td>Return to the first task row in that column.</td>
                        </tr>
                        <tr>
                            <td>Up</td>
                            <td>Keep focus on the header.</td>
                        </tr>
                        <tr>
                            <td>Left</td>
                            <td>Move to the previous column's resizer. In RTL, press Right.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>Use these keys without modifiers. A header whose resizer is hidden at the Grid's visible edge takes the same keys, and its arrows move to the neighboring column on either side.</p>
        </app-docsectiontext>
    `
})
export class GanttReferenceKeyboardLastColumnHeaderDoc {}
