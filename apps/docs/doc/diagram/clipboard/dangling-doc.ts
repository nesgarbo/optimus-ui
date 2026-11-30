import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-clipboard-dangling-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                A copy takes the selected nodes and their descendants, the connectors owned by those descendants, and every connection whose two endpoints are copied. A connector you select explicitly is included too. An endpoint outside that graph
                becomes a captured free point.
            </p>
            <p>
                In the destination example, capture Review plus its connector and leave Approve outside the fragment. By default the paste rejects the whole graph. Switch on the explicit <i>connectionOptions.allowDangling</i> policy to accept the
                free endpoint. A plain copy of Review alone does not drag in every connected edge, and a rejected paste never leaves partial nodes behind.
            </p>
            <p>
                A full pool carries its lanes, phases and membership, and a partial lane copy is rejected: copy the complete pool. Ordinary content copied out of a lane loses its old phase membership. Notation references need their own closure rules
                and the installed notation module, not a generic ID replacement. The BPMN, activity and sequence notation pages describe the supported semantic fragments and their rejection rules.
            </p>
        </app-docsectiontext>
    `
})
export class ClipboardDanglingDoc {}
