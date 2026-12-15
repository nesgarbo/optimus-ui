import { Component } from '@angular/core';
import { Globe } from '@openng/optimus-ui/effects/globe';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'globe-basic-doc',
    standalone: true,
    imports: [Globe, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                A single fragment shader (WebGPU, then WebGL2, then Canvas2D) ray-traces the sphere with lighting and an atmosphere rim, and draws the land as dots from a 1° Natural Earth mask (public domain). There is no three.js and no dependency.
                Drag to rotate. It pauses off screen and stays still when the user prefers reduced motion.
            </p>
        </app-docsectiontext>
        <div class="card p-0">
            <p-globe style="width: min(28rem, 100%); margin: 1rem auto" />
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class GlobeBasicDoc {
    code = {
        html: `<p-globe style="width: 28rem" />`
    };
}
