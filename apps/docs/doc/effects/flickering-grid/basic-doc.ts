import { Component } from '@angular/core';
import { FlickeringGrid } from '@openng/optimus-ui/effects/flickering-grid';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'flickering-grid-basic-doc',
    standalone: true,
    imports: [FlickeringGrid, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Canvas2D with a Float32Array of opacities. Only the flicker chance and the draw run per frame; the loop pauses off screen.</p>
        </app-docsectiontext>
        <div class="card">
            <p-flickering-grid class="block rounded-lg border border-surface" style="height:20rem">
                <div class="flex items-center justify-center text-3xl font-semibold" style="height:20rem">Flicker</div>
            </p-flickering-grid>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class FlickeringGridBasicDoc {
    code = {
        html: `<p-flickering-grid class="block rounded-lg border border-surface" style="height:20rem">
    <div class="flex items-center justify-center text-3xl font-semibold" style="height:20rem">Flicker</div>
</p-flickering-grid>`
    };
}
