import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-bpmn-pools-and-messages-message-flow-reference-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Message data has <i>kind: 'message'</i>, with a <i>processId</i> and a <i>scopeId</i> equal to the collaboration page. Both compatible endpoints must be in different participant processes on that page. Supported sources and targets
                include participants, tasks, calls, non-event subprocesses and the appropriate standalone Message throw and catch positions. A standalone Message boundary is allowed as a target and never as a source. Other boundaries, gateways,
                artifacts and composite events are excluded as endpoints. A message flow inside one participant is rejected.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th><i>messageVisibleKind</i></th>
                            <th>Saved presentation</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Omitted</td>
                            <td>Plain dashed Message Flow</td>
                        </tr>
                        <tr>
                            <td><i>initiating</i></td>
                            <td>Initiating envelope at the route midpoint</td>
                        </tr>
                        <tr>
                            <td><i>non_initiating</i></td>
                            <td>Non-initiating envelope at the route midpoint</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                The envelope stays upright as the route changes. It is an adornment of the connector midpoint, and the labels remain independently editable. <i>editor.updateFlow</i> uses the connection adornment path for a Message Flow display
                change, including the current appearance permissions, the approval and the acknowledgement of a controlled store, and <i>DiagramBpmnRoot.updateFlow</i> reports that status. The inspector action <i>messageDisplay</i> clears the
                optional field for the plain display or saves the exact chosen value. It does not send a message or infer process routing.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                <i>editor.connect</i> constructs a Message Flow through the connection controller, and <i>reconnect(id, 'source' | 'target', nodeId)</i> rechecks the legality of the endpoint and the process. For sequence flows or annotation
                associations inside a pool, keep both endpoints and the flow in the same semantic scope. Visual Groups, described on the Data and groups page, can categorize records across pools without moving them into a shared process.
            </p>
        </app-docsectiontext>
    `
})
export class BpmnPoolsAndMessagesMessageFlowReferenceDoc {}
