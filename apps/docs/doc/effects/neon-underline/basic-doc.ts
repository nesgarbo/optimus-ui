import { Component } from '@angular/core';
import { NeonUnderline } from '@openng/optimus-ui/effects/neon-underline';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'neon-underline-basic-doc',
    standalone: true,
    imports: [NeonUnderline, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>A gradient line plus a blurred copy, drawn with pseudo elements. No JavaScript.</p>
        </app-docsectiontext>
        <div class="card flex items-center justify-center" style="min-height: 10rem">
            <p-neon-underline text="Neon underline" class="text-4xl font-semibold" />
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class NeonUnderlineBasicDoc {
    code = {
        html: `<p-neon-underline text="Neon underline" class="text-4xl font-semibold" />`
    };
}
