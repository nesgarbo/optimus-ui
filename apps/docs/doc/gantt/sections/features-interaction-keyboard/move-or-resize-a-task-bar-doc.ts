import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-interaction-keyboard-move-or-resize-a-task-bar-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Focus a scheduled task bar. Hold Alt and press Left or Right to move the ghost by one snap step. On a Mac, use Option.</p>
            <p>Hold Alt and Shift while pressing Left or Right to resize the finish. In a backward-scheduled project, this resizes the start. Press Enter or release Alt to submit the change. Press Escape or leave the bar to cancel.</p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesInteractionKeyboardMoveOrResizeATaskBarDoc {}
