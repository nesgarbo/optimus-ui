import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-controlled-state-results-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Store result or member</th>
                            <th>Contract</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>status</i></td>
                            <td><i>committed</i>, <i>pending</i>, <i>rejected</i>, <i>cancelled</i>, <i>stale</i>, <i>duplicate</i> or <i>noop</i>.</td>
                        </tr>
                        <tr>
                            <td><i>transactionId</i>, <i>revision</i>, <i>diagnostics</i></td>
                            <td>The attempt ID, the current committed revision and readable validation and ownership diagnostics.</td>
                        </tr>
                        <tr>
                            <td><i>subscribeCommits</i></td>
                            <td>
                                Completed events <i>{{ '{' }} id, origin, baseRevision, model, patches, revision {{ '}' }}</i
                                >.
                            </td>
                        </tr>
                        <tr>
                            <td><i>subscribeEntity(id, listener)</i></td>
                            <td>Record updates for that ID. A read can return undefined after the record is removed.</td>
                        </tr>
                        <tr>
                            <td><i>subscribePreviews</i></td>
                            <td>Transient node bounds and rotation previews, including cleared values.</td>
                        </tr>
                        <tr>
                            <td>Subscription return</td>
                            <td>An unsubscribe function: keep it and call it.</td>
                        </tr>
                        <tr>
                            <td><i>notationModules</i></td>
                            <td>Optional semantic validators and reference owners, fixed when the store is created. Configure them before you create the store.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Drive the visible pending and error feedback from state signals. Never treat a provider's success or a connection approval as permission to accept a host proposal. Unsubscribe your observers and dispose an application-owned store when
                its owner is destroyed. The Angular root disposes its own sessions.
            </p>
            <p><b>Restart example</b> restores the local fixture and clears its history. It does not reset any external service.</p>
        </app-docsectiontext>
    `
})
export class ControlledStateResultsDoc {}
