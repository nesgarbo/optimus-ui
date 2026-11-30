import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-controlled-state-synchronize-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>store.synchronize(model, revision, transactionId, origin?)</i> accepts a newer, validated and authoritative host model on a controlled store. The default origin is <i>{{ '{' }} kind: 'remote' {{ '}' }}</i
                >. A successful synchronization invalidates the pending proposal and the previews, clears the Undo and Redo history and emits a commit without a new proposal. Its revision can advance by more than one step.
            </p>
            <p>
                Equal content at the current revision returns <i>noop</i>, and a snapshot that conflicts at the same revision or is older is <i>stale</i>. Never synchronize with the ID of the pending proposal as an echo: resolve that proposal through
                <i>acknowledge</i> first. An invalid snapshot leaves the committed model unchanged. The session reconciles its selection and focus against the surviving visible records. Synchronization is not a merge of concurrent authors' changes.
            </p>
        </app-docsectiontext>
    `
})
export class ControlledStateSynchronizeDoc {}
