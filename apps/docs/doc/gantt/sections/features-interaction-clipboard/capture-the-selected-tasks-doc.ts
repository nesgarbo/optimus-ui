import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-interaction-clipboard-capture-the-selected-tasks-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Call <i>captureGanttClipboard(snapshot, selection)</i> with the accepted snapshot and task references. The result provides a versioned native fragment and TSV text. Use a user-initiated app action to write to the browser clipboard.
                Keep standard copy and paste behavior in native text controls.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesInteractionClipboardCaptureTheSelectedTasksDoc {}
