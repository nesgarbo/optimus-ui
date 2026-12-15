import { Component } from '@angular/core';
import { CrypticText } from '@openng/optimus-ui/effects/cryptic-text';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'cryptic-text-charset-doc',
    standalone: true,
    imports: [CrypticText, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p></p>
        </app-docsectiontext>
        <div class="card flex items-center justify-center" style="min-height: 10rem">
            <p-cryptic-text text="01001000 01101001" charset="01" [duration]="1500" [once]="false" class="text-3xl font-mono" />
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class CrypticTextCharsetDoc {
    code = {
        html: `<p-cryptic-text text="01001000 01101001" charset="01" [duration]="1500" [once]="false" class="text-3xl font-mono" />`
    };
}
