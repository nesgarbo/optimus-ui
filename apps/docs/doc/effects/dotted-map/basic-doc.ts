import { Component } from '@angular/core';
import { DottedMap } from '@openng/optimus-ui/effects/dotted-map';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'dotted-map-basic-doc',
    standalone: true,
    imports: [DottedMap, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                The dotted land, the curved routes and the markers are drawn by one shader pass (WebGPU, then WebGL2, then Canvas2D) from the same 2 KB bitmask as the globe (Natural Earth 110m, public domain). No SVG, no worker and no dotted-map
                dependency. The GPU draws up to 32 routes; the Canvas2D fallback has no limit. Set <i>animated</i> to draw the lines in turn; it pauses off screen.
            </p>
        </app-docsectiontext>
        <div class="card p-0">
            <p-dotted-map [animated]="true" style="width: 100%" />
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class DottedMapBasicDoc {
    code = {
        html: `<p-dotted-map [animated]="true" />`
    };
}
