import { Component } from '@angular/core';
import { LightRays } from '@openng/optimus-ui/effects/light-rays';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'light-rays-follow-doc',
    standalone: true,
    imports: [LightRays, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p><i>followMouse</i> bends the rays toward the pointer by <i>mouseInfluence</i>. <i>pulsating</i>, <i>distortion</i> and <i>noiseAmount</i> add life.</p>
        </app-docsectiontext>
        <div class="card p-0 overflow-hidden">
            <p-light-rays raysOrigin="top-left" raysColor="var(--p-orange-200)" [followMouse]="true" [mouseInfluence]="0.4" [pulsating]="true" [distortion]="0.4" [noiseAmount]="0.2" [lightSpread]="0.8" style="height: 22rem"></p-light-rays>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class LightRaysFollowDoc {
    code = {
        html: `<p-light-rays raysOrigin="top-left" raysColor="var(--p-orange-200)" [followMouse]="true" [mouseInfluence]="0.4" [pulsating]="true" [distortion]="0.4" [noiseAmount]="0.2" [lightSpread]="0.8" style="height: 22rem"></p-light-rays>`
    };
}
