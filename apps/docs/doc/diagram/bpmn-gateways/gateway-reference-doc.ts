import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-bpmn-gateways-gateway-reference-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>A <i>DiagramBpmnNode</i> with <i>kind: 'gateway'</i> has a <i>gateway</i> value from <i>BPMN_GATEWAYS</i>: <i>exclusive</i>, <i>inclusive</i>, <i>parallel</i>, <i>complex</i> or <i>eventBased</i>.</p>
        </app-docsectiontext>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Property</th>
                            <th>Accepted by</th>
                            <th>Default and rule</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>activationCondition</i></td>
                            <td>Complex only</td>
                            <td>Optional nonblank text of at most 2048 characters</td>
                        </tr>
                        <tr>
                            <td><i>instantiate</i></td>
                            <td>Event-based only</td>
                            <td>Boolean, defaults to <i>false</i></td>
                        </tr>
                        <tr>
                            <td><i>eventGatewayType</i></td>
                            <td>Event-based only</td>
                            <td><i>'exclusive' | 'parallel'</i>, defaults to <i>exclusive</i>; <i>parallel</i> requires instantiation</td>
                        </tr>
                        <tr>
                            <td><i>defaultFlowId</i></td>
                            <td>Every gateway except Parallel and event-based</td>
                            <td>Optional ID of an actual outgoing sequence without a condition</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>Every gateway has the actual process and scope identity and a square symbol body.</p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                The inspector actions are <i>gatewayChange</i>, <i>gatewayInstantiate</i>, <i>eventGatewayMode</i>, <i>gatewayActivation</i>, <i>setDefault</i> and, on the flow, <i>conditionChange</i>. They submit through the same typed editor and
                the current policy. The validators recheck reverse edits to target roles and attachments, so changing a catch into an incompatible task or attaching a boundary to a Receive target cannot bypass the restrictions. Warnings and rejected
                transactions remain distinct.
            </p>
        </app-docsectiontext>
    `
})
export class BpmnGatewaysGatewayReferenceDoc {}
