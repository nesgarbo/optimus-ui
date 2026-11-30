import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-save-and-load-load-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>load(loader)</i> expects a Promise of native JSON or of an application envelope that you registered. Start Load, then edit or Cancel before it completes. A newer commit, an editing preview or a proposal makes that load stale, so
                the old result cannot replace the work done in between. <i>cancel()</i> settles the local job at once. It does not undo a host proposal that was already submitted and does not roll back remote storage.
            </p>
            <p>
                The controller has one latest-wins operation lane: starting a newer operation cancels the previous one locally. That protects the local application and does not order the writes on your service. Use conditional revisions, idempotency
                or storage serialization to stop a late old save from overwriting newer remote bytes, and reconcile uncertain provider outcomes with your storage protocol.
            </p>
            <p>
                Providers receive <i>{{ '{' }} requestId, revision, signal {{ '}' }}</i
                >. The portable signal exposes <i>aborted</i> and the methods to add and remove abort listeners, and it is not a DOM <i>AbortSignal</i>. Forward it to your own transport controller when you need to, and remove the listeners in
                <i>finally</i>. The local example removes its timer and listener when it completes or aborts. Providers stay responsible for their transport cleanup.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Controller member or state</th>
                            <th>Contract</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Constructor <i>(store, codec?)</i></td>
                            <td>A stable store. The default codec is native JSON with no application profiles.</td>
                        </tr>
                        <tr>
                            <td><i>import(text)</i></td>
                            <td>Synchronous decode plus an atomic replacement transaction.</td>
                        </tr>
                        <tr>
                            <td><i>load(loader)</i>, <i>save(saver)</i>, <i>retry()</i></td>
                            <td>A Promise of the final local state. A retry with no earlier operation reports an error.</td>
                        </tr>
                        <tr>
                            <td><i>cancel()</i>, <i>dispose()</i></td>
                            <td>End the local owned work. Disposal also removes the controller subscriptions.</td>
                        </tr>
                        <tr>
                            <td><i>state</i>, <i>subscribe(listener)</i></td>
                            <td>The current snapshot and observable updates. The subscription returns an unsubscribe function.</td>
                        </tr>
                        <tr>
                            <td><i>status</i></td>
                            <td><i>idle</i>, <i>loading</i>, <i>saving</i>, <i>saved</i>, <i>committed</i>, <i>pending</i>, <i>noop</i>, <i>error</i>, <i>cancelled</i>, <i>stale</i> or <i>disposed</i>.</td>
                        </tr>
                        <tr>
                            <td><i>requestId</i>, <i>checkpointRevision</i></td>
                            <td>The optional attempt ID and the saved checkpoint revision.</td>
                        </tr>
                        <tr>
                            <td><i>remoteAcknowledged</i>, <i>transaction</i></td>
                            <td>The optional provider-success fact and the store result. Host acceptance stays separate.</td>
                        </tr>
                        <tr>
                            <td><i>diagnostics</i></td>
                            <td>
                                An array of <i>{{ '{' }} code, path, message {{ '}' }}</i
                                >. Show the actionable message next to the operation.
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Pending proposals and previews block the start of persistence work. The ownership of a preview or a proposal during a save can invalidate the local acknowledgement even when the provider succeeded. A provider failure reports
                <i>provider-error</i>, and an invalid input reports the codec diagnostics. Resolve controlled proposals on the store, as the controlled state page shows.
            </p>
        </app-docsectiontext>
    `
})
export class SaveAndLoadLoadDoc {}
