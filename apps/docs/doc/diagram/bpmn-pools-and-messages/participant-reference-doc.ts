import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-bpmn-pools-and-messages-participant-reference-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The page envelope is <i>bpmnEnvelope(&#123; kind: 'collaboration' &#125;)</i>. Use <i>editor.createParticipant(id, pageId, layerId, x, y)</i> rather than <i>updateNode</i> to turn a generic task into a pool. It needs a collaboration
                page, and it creates a horizontal pool of type <i>pool</i> with an initial length of 700 and one lane named Process, with the ID <i>&lt;id&gt;:lane</i> and a size of 280. The <i>processId</i> and <i>scopeId</i> of a participant are
                its own ID. Child nodes use the identity of the participant, and lane children have local geometry under the actual lane record. Inner subprocesses introduce their own scope.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                An omitted <i>laneMode</i> represents explicit semantic lanes. <i>laneMode: 'body'</i> represents one layout-only body lane with no BPMN lane identity. Use a participant and pool structure consistent with that choice, especially when
                you import or export. A pool is not an ordinary activity and cannot be a sequence endpoint. A process page is not a participant and does not imply message collaboration.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                Use <i>session.swimlanes.execute</i> for participant and lane operations such as create, lane insert, lane update, lane remove and ordering; the Swimlanes pages describe the generic geometry and actions. Use <i>editor.reparent</i> to
                transfer process content, so that the semantic scope and the actual lane parent change together. Transfers that would leave incompatible flows or references are rejected as a whole.
            </p>
        </app-docsectiontext>
    `
})
export class BpmnPoolsAndMessagesParticipantReferenceDoc {}
