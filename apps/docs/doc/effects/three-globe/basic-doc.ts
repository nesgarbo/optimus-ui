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
                Why Canvas2D: arcs are great-circle interpolations lifted by an altitude and projected orthographically, which needs no scene graph. The three.js original is replaced by about 300 lines with no dependency. Drag to rotate; it pauses
                off screen and shows the full arcs when the user prefers reduced motion.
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
