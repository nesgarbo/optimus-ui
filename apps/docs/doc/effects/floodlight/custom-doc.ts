import { Component } from '@angular/core';
import { Floodlight } from '@openng/optimus-ui/effects/floodlight';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'floodlight-custom-doc',
    standalone: true,
    imports: [Floodlight, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Pass any CSS background as <i>gradientFirst</i>, <i>gradientSecond</i> and <i>gradientThird</i>, and <i>duration</i> as a CSS time.</p>
        </app-docsectiontext>
        <div class="card p-0 overflow-hidden">
            <p-floodlight
                gradientFirst="radial-gradient(50% 50% at 50% 50%, hsla(330, 100%, 75%, 0.25) 0, transparent 80%)"
                gradientSecond="radial-gradient(50% 50% at 50% 50%, hsla(330, 100%, 75%, 0.15) 0, transparent 80%)"
                gradientThird="radial-gradient(50% 50% at 50% 50%, hsla(280, 100%, 75%, 0.15) 0, transparent 80%)"
                duration="3s"
                [animateOnlyOnce]="true"
                style="height: 18rem"
            >
                <div class="flex items-center justify-center text-2xl font-semibold" style="height: 18rem">Pink floodlight</div>
            </p-floodlight>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class FloodlightCustomDoc {
    code = {
        html: `<p-floodlight
    gradientFirst="radial-gradient(50% 50% at 50% 50%, hsla(330, 100%, 75%, 0.25) 0, transparent 80%)"
    gradientSecond="radial-gradient(50% 50% at 50% 50%, hsla(330, 100%, 75%, 0.15) 0, transparent 80%)"
    gradientThird="radial-gradient(50% 50% at 50% 50%, hsla(280, 100%, 75%, 0.15) 0, transparent 80%)"
    duration="3s"
    [animateOnlyOnce]="true"
    style="height: 18rem">
    <div class="flex items-center justify-center text-2xl font-semibold" style="height: 18rem">Pink floodlight</div>
</p-floodlight>`
    };
}
