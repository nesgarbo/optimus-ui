import { Component } from '@angular/core';
import { CrypticText } from '@openng/optimus-ui/effects/cryptic-text';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'cryptic-text-basic-doc',
    standalone: true,
    imports: [CrypticText, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Reveals left to right when it scrolls into view and again on hover. The real text is always in the DOM for assistive technology.</p>
        </app-docsectiontext>
        <div class="card flex items-center justify-center" style="min-height: 10rem">
            <p-cryptic-text text="Decrypting the message" class="text-3xl font-mono font-semibold" />
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class CrypticTextBasicDoc {
    code = {
        html: `<p-cryptic-text text="Decrypting the message" class="text-3xl font-mono font-semibold" />`
    };
}
