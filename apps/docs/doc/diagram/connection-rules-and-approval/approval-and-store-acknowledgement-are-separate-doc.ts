import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-connection-rules-and-approval-approval-and-store-acknowledgement-are-separate-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Connection state</th>
                            <th>Responsibility</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>preview</i></td>
                            <td>Current transient gesture/candidate</td>
                        </tr>
                        <tr>
                            <td><i>pending-approval</i></td>
                            <td>Application decides on the exact connection request</td>
                        </tr>
                        <tr>
                            <td><i>accepted</i></td>
                            <td>Candidate passed approval and revalidation; transaction follows</td>
                        </tr>
                        <tr>
                            <td><i>pending-store</i></td>
                            <td>A controlled store awaits its separate transaction acknowledgement</td>
                        </tr>
                        <tr>
                            <td><i>committed</i></td>
                            <td>Saved transaction accepted</td>
                        </tr>
                        <tr>
                            <td><i>rejected</i>, <i>cancelled</i>, <i>stale</i></td>
                            <td>No commit for that candidate; inspect current diagnostics</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                This example uses a managed store, so approved transactions commit without a controlled acknowledgement screen. Controlled store proposal/acknowledgement is an independent host workflow; see Controlled State and Data Binding.
                Approving a connection request does not acknowledge a controlled transaction.
            </p>
            <p>
                The connection editor's <i>availability(command)</i> reports current permission and diagnostics. <i>execute</i> validates again. Undo/Redo replay accepted history under current rules without requesting the original approval again.
                Structural graph duplication with mandatory connector approval must not use another editor to bypass the approval lane.
            </p>
        </app-docsectiontext>
    `
})
export class ConnectionRulesAndApprovalApprovalAndStoreAcknowledgementAreSeparateDoc {}
