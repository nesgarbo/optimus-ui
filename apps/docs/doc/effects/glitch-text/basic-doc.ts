import { Component } from '@angular/core';
import { GlitchText } from '@openng/optimus-ui/effects/glitch-text';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'glitch-text-basic-doc',
    standalone: true,
    imports: [GlitchText, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Two decorative copies are clipped with animated clip-path and offset with colored text-shadows. Set <i>backgroundColor</i> to the surface color behind the text so the layers hide the base.</p>
        </app-docsectiontext>
        <div class="card flex items-center justify-center" style="min-height: 10rem">
            <p-glitch-text text="GLITCH" class="text-7xl font-black" />
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class GlitchTextBasicDoc {
    code = {
        html: `<p-glitch-text text="GLITCH" class="text-7xl font-black" />`
    };
}
