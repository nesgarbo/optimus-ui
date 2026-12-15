import { Component } from '@angular/core';
import { StarrySky } from '@openng/optimus-ui/effects/starry-sky';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'starry-sky-basic-doc',
    standalone: true,
    imports: [StarrySky, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Stars and shooting stars are drawn by one shader pass on one canvas (WebGPU, then WebGL2, then Canvas2D). Configure the field with <i>stars</i> and the shooting stars with <i>shootingStars</i>.</p>
        </app-docsectiontext>
        <div class="card">
            <p-starry-sky class="block rounded-lg" style="height:22rem">
                <div class="flex items-center justify-center text-3xl font-semibold" style="height:22rem">Starry sky</div>
            </p-starry-sky>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class StarrySkyBasicDoc {
    code = {
        html: `<p-starry-sky class="block rounded-lg" style="height:22rem">
    <div class="flex items-center justify-center text-3xl font-semibold" style="height:22rem">Starry sky</div>
</p-starry-sky>`
    };
}
