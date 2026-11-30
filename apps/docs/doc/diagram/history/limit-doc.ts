import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-history-limit-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Member</th>
                            <th>Contract</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Store option <i>historyLimit</i></td>
                            <td>A nonnegative safe integer, 100 by default. Zero keeps no Undo entries, and the oldest entries are discarded at the limit.</td>
                        </tr>
                        <tr>
                            <td><i>historySize</i></td>
                            <td>The current number of Undo entries, not a revision number and not the total of edits ever made.</td>
                        </tr>
                        <tr>
                            <td><i>canUndo</i>, <i>canRedo</i></td>
                            <td>Store availability. False for an unavailable store, a pending proposal or an empty direction. The editor policy can restrict replay further.</td>
                        </tr>
                        <tr>
                            <td><i>inspectHistory('undo' | 'redo')</i></td>
                            <td>Readonly prospective patches for application inspection. It does not run the replay.</td>
                        </tr>
                        <tr>
                            <td><i>session.undo()</i>, <i>session.redo()</i></td>
                            <td>Check the current editor permissions, then replay through the store and return the operation result.</td>
                        </tr>
                        <tr>
                            <td><i>store.undo(id, origin?)</i>, <i>store.redo(id, origin?)</i></td>
                            <td>Direct application authority. The origins default to <i>undo</i> and <i>redo</i>, and a unique transaction ID is required.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                A transaction that changes nothing returns <i>noop</i>, does not advance the revision, adds no entry and keeps Redo. In the example, Undo a batch and submit a no-op: Redo stays ready. Commit a different edit after an Undo and the Redo
                stack clears. Rejected, stale, cancelled and duplicate transactions and unresolved pending ones add no committed history. Accepting a controlled proposal applies its history effect, and rejecting it does not.
            </p>
            <p>
                The history limit is an option you pass when the store is created. Keep that store stable while you refresh source data, because replacing the store starts a new history lifetime. Native serialization saves the model content, not the
                Undo and Redo stacks.
            </p>
        </app-docsectiontext>
    `
})
export class HistoryLimitDoc {}
