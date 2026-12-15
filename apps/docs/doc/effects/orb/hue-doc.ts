import { Component } from '@angular/core';
import { Orb } from '@openng/optimus-ui/effects/orb';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'orb-hue-doc',
    standalone: true,
    imports: [Orb, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Rotate the palette with <i>hue</i>. <i>forceHoverState</i> keeps the hover distortion on, and <i>rotateOnHover</i> disables the spin.</p>
        </app-docsectiontext>
        <div class="card p-0 overflow-hidden">
            <div class="grid gap-4 md:grid-cols-3">
                <p-orb [hue]="120" style="height: 14rem"></p-orb>
                <p-orb [hue]="200" [forceHoverState]="true" [hoverIntensity]="0.6" style="height: 14rem"></p-orb>
                <p-orb [hue]="300" [rotateOnHover]="false" style="height: 14rem"></p-orb>
            </div>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class OrbHueDoc {
    code = {
        html: `<div class="grid gap-4 md:grid-cols-3">
    <p-orb [hue]="120" style="height: 14rem"></p-orb>
    <p-orb [hue]="200" [forceHoverState]="true" [hoverIntensity]="0.6" style="height: 14rem"></p-orb>
    <p-orb [hue]="300" [rotateOnHover]="false" style="height: 14rem"></p-orb>
</div>`
    };
}
