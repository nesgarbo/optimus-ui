import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-events-and-commands-result-status-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>A <i>DiagramTransactionResult</i> always includes <i>status</i>, <i>transactionId</i>, <i>revision</i> and <i>diagnostics</i>. Additional editor results can add the created IDs or the state of an operation.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Status</th>
                            <th>Meaning and response</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>'committed'</i></td>
                            <td>The accepted state is available in the store snapshot.</td>
                        </tr>
                        <tr>
                            <td><i>'pending'</i></td>
                            <td>A controlled owner has not accepted or rejected the proposal yet: keep the pending feedback.</td>
                        </tr>
                        <tr>
                            <td><i>'rejected'</i></td>
                            <td>Validation, policy or the owner rejected the action: show its diagnostic reason.</td>
                        </tr>
                        <tr>
                            <td><i>'cancelled'</i></td>
                            <td>The owner cancelled the proposal or the operation: clear the pending UI.</td>
                        </tr>
                        <tr>
                            <td><i>'stale'</i></td>
                            <td>The revision of the proposal no longer applies: refresh the state and reconsider the action.</td>
                        </tr>
                        <tr>
                            <td><i>'duplicate'</i></td>
                            <td>The transaction identity was already handled: do not replay it under the same ID.</td>
                        </tr>
                        <tr>
                            <td><i>'noop'</i></td>
                            <td>No authored change was made: do not report a new edit.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Managed mode installs an accepted proposal immediately. Controlled mode exposes <i>pendingProposal</i> and emits the proposal to its observers. An accepted <i>DiagramAcknowledgement</i> carries <i>transactionId</i>,
                <i>status: 'accepted'</i>, <i>baseRevision</i> and <i>revision</i>, and a rejection carries <i>transactionId</i>, <i>baseRevision</i> and <i>status: 'rejected'</i>. The host must match the pending proposal and the current revision,
                and <i>store.synchronize()</i> installs a newer authoritative host snapshot without a proposal. See <a routerLink="/diagram" fragment="controlled-state-usage" class="doc-link">Controlled state</a>.
            </p>
        </app-docsectiontext>
    `
})
export class EventsAndCommandsResultStatusDoc {}
