import { Component } from '@angular/core';
import { SteelBeams } from '@openng/optimus-ui/effects/steel-beams';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'steel-beams-basic-doc',
    standalone: true,
    imports: [SteelBeams, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                Why a shader: each beam is an extruded height field lit by one directional light, which a single WebGL2 fragment shader draws in one pass with no scene graph and no three.js. It pauses off screen and in hidden tabs, and draws one
                frame when the user prefers reduced motion.
            </p>
        </app-docsectiontext>
        <div class="card p-0 overflow-hidden">
            <p-steel-beams style="height: 22rem"><div class="flex items-center justify-center text-4xl font-semibold text-white mix-blend-difference" style="height: 22rem">Steel beams</div></p-steel-beams>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class SteelBeamsBasicDoc {
    code = {
        html: `<p-steel-beams style="height: 22rem">
    <h1>Steel beams</h1>
</p-steel-beams>`
    };
}
