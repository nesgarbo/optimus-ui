import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-history-navigation-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Select and focus Review, delete it and then Undo. The session can restore the previous selection and focus when the deleted records come back and are still eligible in the current session. An ordinary commit reconciles the selection
                against the surviving visible records, and Undo never restores an old viewport. An import or a remote commit clears the removal-restoration records of the session, and a new session starts without any.
            </p>
            <p>
                Pan, Fit, zoom, selection changes, focus changes and active tool changes add no model history: use <i>Pan view</i> between edits and compare the entry count. The command group applies the same editor policy as the keyboard shortcuts
                Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z or Y when the canvas owns the input. Native text fields and composing input keep their own editing and history keys.
            </p>
            <p>
                Receipt retention is independent of history. The default <i>receiptLimit: 4096</i> expires the oldest finalized transaction IDs, and <i>historyLimit: 0</i> does not turn that window off. The controlled state page explains the retry
                semantics and the explicit lifetime option.
            </p>
            <p>Saving acknowledges a checkpoint independently of history. Undo can bring the model back to saved content, but a revision alone does not say whether the current content is dirty. The save and load page covers this.</p>
            <p>Unsubscribe the application observers and dispose an owned store on destruction. Angular roots own and dispose their sessions, and a history refresh needs neither owner to be recreated.</p>
            <p>
                <b>Restart example</b> deliberately starts a new model and session, and disposes the previous owned controllers and subscriptions. Use it to repeat a failure or a deleted-content scenario. Ordinary refresh, save, load and paste keep
                the current store and session. Restart does not reset any external service: these providers are local demonstration fixtures.
            </p>
        </app-docsectiontext>
    `
})
export class HistoryNavigationDoc {}
