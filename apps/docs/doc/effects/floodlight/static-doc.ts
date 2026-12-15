import { Component } from '@angular/core';
import { Floodlight } from '@openng/optimus-ui/effects/floodlight';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'floodlight-static-doc',
    standalone: true,
    imports: [Floodlight, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Set <i>animate</i> to false to show the beams in place without the sweep.</p>
        </app-docsectiontext>
        <div class="card p-0 overflow-hidden">
            <p-floodlight [animate]="false" style="height: 14rem">
                <div class="flex items-center justify-center text-2xl font-semibold" style="height: 14rem">No animation</div>
            </p-floodlight>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class FloodlightStaticDoc {
    code = {
        html: `<p-floodlight [animate]="false" style="height: 14rem">
    <div class="flex items-center justify-center text-2xl font-semibold" style="height: 14rem">No animation</div>
</p-floodlight>`
    };
}
