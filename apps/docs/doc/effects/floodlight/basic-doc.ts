import { Component } from '@angular/core';
import { Floodlight } from '@openng/optimus-ui/effects/floodlight';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'floodlight-basic-doc',
    standalone: true,
    imports: [Floodlight, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>The beams sweep in when the element scrolls into view. Content stays above the layout and the beams ignore pointer events.</p>
        </app-docsectiontext>
        <div class="card p-0 overflow-hidden">
            <p-floodlight style="height: 22rem">
                <div class="flex items-center justify-center text-3xl font-semibold" style="height: 22rem">Floodlight</div>
            </p-floodlight>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class FloodlightBasicDoc {
    code = {
        html: `<p-floodlight style="height: 22rem">
    <div class="flex items-center justify-center text-3xl font-semibold" style="height: 22rem">Floodlight</div>
</p-floodlight>`
    };
}
