import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-domain-notation-recover-unsupported-envelopes-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                A store without the owning module keeps opaque notation payloads for recovery, without validating them as domain data. Copying without a module marks the payload <i>unresolved</i>, so identifiers cannot become live references in
                another graph. An active module rejects unsupported versions and unresolved payloads: repair them or clear them explicitly before creating the active store, and keep a recoverable native model rather than discarding unknown data.
            </p>
            <p>
                A <i>DiagramNotationEnvelope</i> has <i>module</i>, <i>version</i>, JSON <i>data</i> and optional <i>unresolved</i>. A <i>DiagramNotationModule</i> is runtime only and has an <i>id</i> and a pure, synchronous <i>validate</i>;
                <i>remap</i> is optional, as are <i>historyPermissions</i>, <i>prepareCut</i> and <i>preparePaste</i>. Paste preparation can return a page envelope, derived label texts and inert remap data, and the graph and its metadata commit
                together. These hooks never write to the store. Prefer the built-in modules to an application remapper when one fits.
            </p>
        </app-docsectiontext>
    `
})
export class DomainNotationRecoverUnsupportedEnvelopesDoc {}
