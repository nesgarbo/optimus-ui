import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-bpmn-basics-node-and-flow-profiles-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Every node has a <i>processId</i> and a <i>scopeId</i>, and these must agree with its actual ownership. Use a process page ID at the root, a participant ID inside its lanes, or a subprocess record ID for an inner scope. Lanes organize
                geometry without becoming BPMN scopes.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Node <i>kind</i></th>
                            <th>Required discriminator or identity</th>
                            <th>Detailed guide</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>task</i>, <i>call</i>, <i>subprocess</i></td>
                            <td><i>task</i>; optional <i>calledElement</i>; <i>subprocess</i> plus <i>collapsed</i></td>
                            <td>Activities page, Activity reference</td>
                        </tr>
                        <tr>
                            <td><i>event</i>, <i>boundary</i></td>
                            <td><i>position</i> / <i>trigger</i>; <i>attachedToId</i> / <i>interrupting</i></td>
                            <td>Events page, Event reference</td>
                        </tr>
                        <tr>
                            <td><i>gateway</i></td>
                            <td><i>gateway</i> and profile-specific properties</td>
                            <td>Gateways page, Gateway reference</td>
                        </tr>
                        <tr>
                            <td><i>participant</i></td>
                            <td>Process identity; optional <i>laneMode: 'body'</i></td>
                            <td>Pools and messages page, Participant reference</td>
                        </tr>
                        <tr>
                            <td><i>dataReference</i>, <i>dataInput</i>, <i>dataOutput</i>, <i>group</i></td>
                            <td>Binding, IO or category identity</td>
                            <td>Data and groups page, Data reference</td>
                        </tr>
                        <tr>
                            <td><i>annotation</i></td>
                            <td>Scope-owned text artifact</td>
                            <td>Association below</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Flow <i>kind</i></th>
                            <th>Properties and legal use</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>sequence</i></td>
                            <td>
                                Same process and scope; optional nonblank <i>condition</i> of at most 2048 characters. No input to a Start, boundary or Link catch event, no output from an End, Link throw or compensation boundary event, and no
                                sequence endpoint on artifacts, pools, event subprocesses or compensation activities.
                            </td>
                        </tr>
                        <tr>
                            <td><i>association</i></td>
                            <td>Required <i>direction: 'none' | 'one' | 'both'</i>; one annotation with one flow node, or a one-way compensation boundary-to-handler relationship. Same process and scope.</td>
                        </tr>
                        <tr>
                            <td><i>message</i></td>
                            <td>Collaboration-page ownership, compatible endpoints in distinct participants; optional envelope display.</td>
                        </tr>
                        <tr>
                            <td><i>dataAssociation</i></td>
                            <td>Same process and scope; <i>direction: 'input' | 'output'</i> and the actual owner-local <i>ioId</i>.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                All flow data includes <i>processId</i> and <i>scopeId</i>. Conditions belong on the outgoing flows of tasks, calls, non-event subprocesses, and exclusive, inclusive or Complex gateways. A <i>defaultFlowId</i> names an actual outgoing
                sequence, and that sequence carries no condition. Parallel and event-based gateways have no conditional or default choices.
            </p>
        </app-docsectiontext>
    `
})
export class BpmnBasicsNodeAndFlowProfilesDoc {}
