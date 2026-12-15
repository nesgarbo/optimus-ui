import { Component } from '@angular/core';
import { ThreeGlobe } from '@openng/optimus-ui/effects/three-globe';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'three-globe-basic-doc',
    standalone: true,
    imports: [ThreeGlobe, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                One fragment shader (WebGPU, then WebGL2, then Canvas2D) draws the lit sphere, the atmosphere, animated great-circle arcs, markers and pulse rings; the CPU only packs the projected arcs once per frame. The three.js original is
                replaced with no dependency (up to 64 arcs and 64 markers on the GPU). Drag to rotate; it pauses off screen and shows the full arcs when the user prefers reduced motion.
            </p>
        </app-docsectiontext>
        <div class="card p-0">
            <div class="p-4 bg-surface-900"><p-three-globe style="width: min(30rem, 100%); margin: 0 auto" /></div>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class ThreeGlobeBasicDoc {
    code = {
        html: `<p-three-globe style="width: 30rem" />`
    };
}
