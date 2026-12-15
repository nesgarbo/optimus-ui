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
                Why Canvas2D: the dotted land is rasterized once into a cached layer from the same 2 KB bitmask as the globe (Natural Earth 110m, public domain), then only the lines are redrawn per frame. No SVG, no worker and no dotted-map
                dependency. Set <i>animated</i> to draw the lines in turn; it pauses off screen.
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
