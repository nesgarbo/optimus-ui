import { Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-data-binding-outcomes-doc',
    standalone: true,
    imports: [AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p><i>state</i> is a snapshot of the controller, and <i>subscribe(listener)</i> returns the function that unsubscribes it. Copy each update into an Angular signal, as the demos do.</p>
        </app-docsectiontext>
        <div class="doc-tablewrapper">
            <table class="doc-table">
                <thead>
                    <tr>
                        <th>DiagramDataState</th>
                        <th>Meaning</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td><i>idle</i>, <i>loading</i>, <i>mutating</i></td>
                        <td>No operation yet, waiting for the loader, or waiting for the writer.</td>
                    </tr>
                    <tr>
                        <td><i>committed</i>, <i>noop</i>, <i>pending</i></td>
                        <td>The full snapshot is applied, the model did not change, or a host decision is required.</td>
                    </tr>
                    <tr>
                        <td><i>error</i>, <i>cancelled</i>, <i>stale</i>, <i>disposed</i></td>
                        <td>An invalid snapshot or a provider failure, a local cancel, superseded ownership or a request, or a controller that is no longer available.</td>
                    </tr>
                    <tr>
                        <td><i>requestId</i>, <i>message</i>, <i>transaction</i></td>
                        <td>The optional ID of the attempt, a readable diagnosis and the underlying store result.</td>
                    </tr>
                    <tr>
                        <td><i>remoteAcknowledged</i></td>
                        <td>Optional fact that the writer succeeded, independent of the local acceptance.</td>
                    </tr>
                </tbody>
            </table>
        </div>
        <app-docsectiontext>
            <p>
                Refresh and load are blocked while a preview or a pending host proposal exists. Keep the same store and root while rows refresh. To tear down, unsubscribe your observers, dispose the controller, and then dispose the store.
                <b>Restart example</b> in the demos restores the local fixture and clears its history; it does not reset an external service.
            </p>
            <p>When a controlled host decides the proposal of a snapshot, the state follows the decision: <i>committed</i> when it is accepted, <i>error</i> when it is rejected and <i>cancelled</i> when the proposal is cancelled.</p>
        </app-docsectiontext>
    `
})
export class DataBindingOutcomesDoc {}
