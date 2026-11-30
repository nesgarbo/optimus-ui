import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-bpmn-xml-namespaces-and-ids-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Element names use expanded namespace names, independent of the spelling of the prefix. Same-document BPMN QName fields accept unprefixed local IDs and valid references prefixed with the target namespace. IDREF fields reject prefixes.
                A foreign namespace cannot acquire authority by reusing a local ID.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                Writer IDs encode <i>[domain, pageId, ownerId, nativeId]</i> injectively. Canvas records, DI, labels, catalogs, event definitions and owner-local IO have distinct domains. The reader allocation handles XML IDs outside the native ASCII
                and length rules without merging or truncating them. Use the returned <i>identities</i> rather than reconstructing IDs. Owned identity hints cannot resurrect undeclared standard records or override the standard geometry and semantics.
            </p>
        </app-docsectiontext>
    `
})
export class BpmnXmlNamespacesAndIdsDoc {}
