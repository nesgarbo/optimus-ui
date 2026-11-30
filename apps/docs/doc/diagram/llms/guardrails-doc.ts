import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-llms-guardrails-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <ul>
                <li>
                    Import the runtime from <i>&#64;openng/optimus-ui/diagram</i> and the types from <i>&#64;openng/optimus-ui/types/diagram</i>. There are no sub-entries such as <i>/layout</i> or <i>/palette</i>, no <i>&#64;primeui</i> packages and
                    no license registration.
                </li>
                <li>Let the application own the store, the root own its session and the viewport render the scene. Do not add duplicate node or connector renderers.</li>
                <li>Supply existing page and layer IDs and the required ancestors, give the viewport an explicit height and dispose the resources that the application owns.</li>
                <li>Register the matching notation modules when you create the store, and supply the symbols they reference to the root.</li>
                <li>Check the results and the diagnostics of an operation before you report a success. Use the documented inputs, outputs and template contexts, and do not invent selectors or properties.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class LlmsGuardrailsDoc {}
