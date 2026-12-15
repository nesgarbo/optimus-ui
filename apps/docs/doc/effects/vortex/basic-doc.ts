import { Component } from '@angular/core';
import { Vortex } from '@openng/optimus-ui/effects/vortex';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'vortex-basic-doc',
    standalone: true,
    imports: [Vortex, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Waves are built on the GPU (WebGPU compute plus one instanced draw). Without WebGPU they are SVG paths rotated by CSS. The animation pauses while the element is off screen.</p>
        </app-docsectiontext>
        <div class="card p-0 overflow-hidden">
            <p-vortex style="height: 22rem">
                <div class="flex items-center justify-center text-3xl font-semibold" style="height: 22rem">Vortex</div>
            </p-vortex>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class VortexBasicDoc {
    code = {
        html: `<p-vortex style="height: 22rem">
    <div class="flex items-center justify-center text-3xl font-semibold" style="height: 22rem">Vortex</div>
</p-vortex>`
    };
}
