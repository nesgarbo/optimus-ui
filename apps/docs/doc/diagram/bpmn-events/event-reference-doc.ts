import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-bpmn-events-event-reference-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The table lists the triggers each position accepts. The inspector actions below change these values through typed edits.</p>
        </app-docsectiontext>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Position</th>
                            <th>Triggers</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Top-level <i>start</i></td>
                            <td><i>none</i>, <i>message</i>, <i>timer</i>, <i>signal</i>, <i>conditional</i>, <i>multiple</i>, <i>parallelMultiple</i></td>
                        </tr>
                        <tr>
                            <td><i>intermediateCatch</i></td>
                            <td><i>message</i>, <i>timer</i>, <i>signal</i>, <i>conditional</i>, <i>link</i>, <i>multiple</i>, <i>parallelMultiple</i></td>
                        </tr>
                        <tr>
                            <td><i>intermediateThrow</i></td>
                            <td><i>none</i>, <i>message</i>, <i>signal</i>, <i>escalation</i>, <i>compensation</i>, <i>link</i>, <i>multiple</i></td>
                        </tr>
                        <tr>
                            <td><i>end</i></td>
                            <td><i>none</i>, <i>message</i>, <i>signal</i>, <i>terminate</i>, <i>error</i>, <i>escalation</i>, <i>cancel</i>, <i>compensation</i>, <i>multiple</i>; Cancel directly inside a transaction scope only</td>
                        </tr>
                        <tr>
                            <td><i>boundary</i></td>
                            <td><i>message</i>, <i>timer</i>, <i>signal</i>, <i>conditional</i>, <i>error</i>, <i>escalation</i>, <i>cancel</i>, <i>compensation</i>, <i>multiple</i>, <i>parallelMultiple</i>; host and interruption rules above</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                <i>BPMN_EVENT_TRIGGERS</i> supplies the position choices and <i>BPMN_BOUNDARY_TRIGGERS</i> supplies the boundary choices. An event <i>interrupting</i> value is accepted only for Start, with the event-subprocess scope rules above. The
                inspector (<i>DiagramBpmnInspectorUI</i>, or the headless <i>DiagramBpmnInspectorModel</i>) exposes <i>eventPosition</i>, <i>eventTrigger</i>, <i>toggleInterrupting</i>, <i>boundaryTrigger</i>, <i>placeBoundary</i>,
                <i>addDefinition</i>, <i>removeDefinition</i>, <i>clearDefinitions</i>, <i>definitionDetail</i>, <i>definitionText</i>, <i>linkProperties</i>, <i>clearLink</i>, <i>compensationTarget</i> and <i>associateHandler</i>. Changing a trigger
                reconciles incompatible properties, and failed relationships are atomic. All updates share the history of the store and the current editing policy.
            </p>
        </app-docsectiontext>
    `
})
export class BpmnEventsEventReferenceDoc {}
