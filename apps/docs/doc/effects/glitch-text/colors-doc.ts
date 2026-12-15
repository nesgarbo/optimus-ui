import { Component } from '@angular/core';
import { GlitchText } from '@openng/optimus-ui/effects/glitch-text';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'glitch-text-colors-doc',
    standalone: true,
    imports: [GlitchText, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>A larger <i>speed</i> value is slower.</p>
        </app-docsectiontext>
        <div class="card flex items-center justify-center" style="min-height: 10rem">
            <p-glitch-text text="SIGNAL LOST" [speed]="1.5" firstShadow="-3px 0 var(--p-lime-400)" secondShadow="3px 0 var(--p-fuchsia-300)" class="text-5xl font-black" />
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class GlitchTextColorsDoc {
    code = {
        html: `<p-glitch-text text="SIGNAL LOST" [speed]="1.5" firstShadow="-3px 0 var(--p-lime-400)" secondShadow="3px 0 var(--p-fuchsia-300)" class="text-5xl font-black" />`
    };
}
