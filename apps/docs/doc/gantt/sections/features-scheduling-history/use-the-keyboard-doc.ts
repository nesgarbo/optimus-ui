import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-scheduling-history-use-the-keyboard-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Focus the Grid, Timeline, or Gantt Toolbar. Press <strong>Ctrl+Z</strong> or <strong>Cmd+Z</strong> to undo. Press <strong>Ctrl+Y</strong> or <strong>Ctrl+Shift+Z</strong> to redo. Text fields and editable content keep their own
                keyboard behavior. A read-only Gantt skips history shortcuts.
            </p>
            <p>To disable the history shortcuts for one Gantt, bind <i>[historyShortcuts]="false"</i> on <i>&lt;p-gantt-root&gt;</i>. Toolbar buttons and history actions remain available according to the Store state.</p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesSchedulingHistoryUseTheKeyboardDoc {}
