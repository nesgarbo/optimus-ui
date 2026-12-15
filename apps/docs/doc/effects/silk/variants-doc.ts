import { Component } from '@angular/core';
import { Silk } from '@openng/optimus-ui/effects/silk';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'silk-variants-doc',
    standalone: true,
    imports: [Silk, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Set <i>color</i>, <i>speed</i>, <i>scale</i> and <i>rotation</i> to restyle the fabric. <i>noiseIntensity</i> controls the film grain.</p>
        </app-docsectiontext>
        <div class="card p-0 overflow-hidden">
            <div class="grid gap-4 md:grid-cols-2">
                <p-silk color="var(--p-blue-600)" [speed]="0.2" [scale]="1.6" [rotation]="0.6" [noiseIntensity]="0.8" style="height: 14rem"></p-silk>
                <p-silk color="var(--p-pink-600)" [speed]="0.05" [scale]="0.8" [noiseIntensity]="2.5" style="height: 14rem"></p-silk>
            </div>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class SilkVariantsDoc {
    code = {
        html: `<div class="grid gap-4 md:grid-cols-2">
    <p-silk color="var(--p-blue-600)" [speed]="0.2" [scale]="1.6" [rotation]="0.6" [noiseIntensity]="0.8" style="height: 14rem"></p-silk>
    <p-silk color="var(--p-pink-600)" [speed]="0.05" [scale]="0.8" [noiseIntensity]="2.5" style="height: 14rem"></p-silk>
</div>`
    };
}
