import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-bpmn-xml-supported-interchange-and-diagnostics-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The profile covers the supported task and Call Activity, nested subprocess, loop, event, gateway and flow families, the data, catalog and IO associations, and the Group and Category membership. Each displayed semantic node or flow
                needs valid DI. Separate nested subprocess planes are rebased through their owner, and alternate views of one semantic root are rejected.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                Collaborations are not part of the profile. Participants, lanes and message flows are outside it: the writer rejects a collaboration page and a message flow (<i>unsupported-collaboration</i>, <i>unsupported-message-flow</i>), and the
                reader rejects <i>collaboration</i>, <i>participant</i> and <i>laneSet</i> elements (<i>unsupported-collaboration</i>, <i>unsupported-lanes</i>) even with <i>unsupported: 'omit'</i>, because omitting them would change the graph.
                Export a process page, and use the native JSON formats to save collaboration diagrams.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                Executable timer and expression bodies and unresolved standard declarations have no complete native representation; an explicit omission may report a loss where the graph remains valid. Diagnostics expose <i>severity</i>, <i>code</i>,
                <i>path</i>, an optional <i>id</i> and <i>occurrences</i>, the <i>message</i> and a <i>representation</i> of <i>standard</i>, <i>extension</i>, <i>approximation</i>, <i>loss</i> or <i>incomplete</i>. A success with completeness
                warnings does not certify executable correctness.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                The interoperability corpus section below lists the families of synthetic inputs that the engine is checked against and the rejected ownership profiles. Use it to compare a candidate with the supported profile; it does not establish
                compatibility with every BPMN file.
            </p>
        </app-docsectiontext>
    `
})
export class BpmnXmlSupportedInterchangeAndDiagnosticsDoc {}
