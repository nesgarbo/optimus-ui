import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-events-and-commands-observers-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Channel</th>
                            <th>Payload and ownership</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>subscribeCommits()</i></td>
                            <td>The accepted <i>DiagramCommit</i>.</td>
                        </tr>
                        <tr>
                            <td><i>subscribeProposals()</i></td>
                            <td>The controlled <i>DiagramProposal</i>.</td>
                        </tr>
                        <tr>
                            <td><i>subscribeTransactions()</i></td>
                            <td>The settled or pending <i>DiagramTransactionResult</i>.</td>
                        </tr>
                        <tr>
                            <td><i>subscribeEntity(id, listener)</i></td>
                            <td>The current record, or <i>undefined</i> after its removal.</td>
                        </tr>
                        <tr>
                            <td><i>subscribePreviews()</i></td>
                            <td>A <i>DiagramPreviewEvent</i>, <i>&#123; nodeId, value &#125;</i>, where <i>value</i> is a readonly preview or <i>null</i>.</td>
                        </tr>
                        <tr>
                            <td>Session <i>subscribe()</i></td>
                            <td>The immutable selection, focus, viewport and editing state.</td>
                        </tr>
                        <tr>
                            <td>Root <i>(commit)</i></td>
                            <td>The accepted model commit.</td>
                        </tr>
                        <tr>
                            <td>Root <i>(navigatePage)</i></td>
                            <td>The page navigation request, which the host performs.</td>
                        </tr>
                        <tr>
                            <td>Root <i>(connectionTypeChange)</i></td>
                            <td>The paired output of the <i>connectionType</i> model of the root.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Subscriptions return unsubscribe functions. Keep them with the owner that created them, and unsubscribe before you replace or dispose that owner. The outputs of the optional import, export and print components describe those
                operations: they do not imply that a preview was accepted or that a print dialog completed.
            </p>
        </app-docsectiontext>
    `
})
export class EventsAndCommandsObserversDoc {}
