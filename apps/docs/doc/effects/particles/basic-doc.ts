import { Component } from '@angular/core';
import { Particles } from '@openng/optimus-ui/effects/particles';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'particles-basic-doc',
    standalone: true,
    imports: [Particles, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Canvas2D with typed arrays and one animation loop. The pixel ratio is capped at 2, the loop pauses off screen and in hidden tabs, and a still frame is drawn for reduced motion.</p>
        </app-docsectiontext>
        <div class="card">
            <p-particles class="block rounded-lg" style="height:20rem" [quantity]="120">
                <div class="flex items-center justify-center text-3xl font-semibold" style="height:20rem">Move the pointer</div>
            </p-particles>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class ParticlesBasicDoc {
    code = {
        html: `<p-particles class="block rounded-lg" style="height:20rem" [quantity]="120">
    <div class="flex items-center justify-center text-3xl font-semibold" style="height:20rem">Move the pointer</div>
</p-particles>`
    };
}
