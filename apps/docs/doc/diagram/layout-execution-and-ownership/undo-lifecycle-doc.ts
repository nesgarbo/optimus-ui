import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-layout-execution-and-ownership-undo-lifecycle-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                A valid result on a managed store is one transaction that holds every changed position, so one Undo restores all of them. A <i>noop</i> adds no history. On a controlled store the host acceptance commits the proposal, and a rejection
                adds no committed history; delivery of a result alone is not acceptance. Connector routing stays separate.
            </p>
            <p>
                Keep the store, the session and the controller stable for ordinary Run, Cancel, settings and Undo. Restart cancels work explicitly and disposes the old store, and Angular tears down the subscriptions of the directive, its controller
                and the session of the root on replacement or destruction. A consumer of the controller directly must unsubscribe and call <i>dispose()</i> when its owner ends. No demo starts expensive work by itself.
            </p>
        </app-docsectiontext>
    `
})
export class LayoutExecutionAndOwnershipUndoLifecycleDoc {}
