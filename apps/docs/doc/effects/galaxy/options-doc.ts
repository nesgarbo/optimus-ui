import { Component } from '@angular/core';
import { Galaxy } from '@openng/optimus-ui/effects/galaxy';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'galaxy-options-doc',
    standalone: true,
    imports: [Galaxy, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p><i>hueShift</i>, <i>saturation</i> and <i>density</i> change the look. With <i>mouseRepulsion</i> off the field just shifts slightly with the pointer, and <i>disableAnimation</i> freezes it.</p>
        </app-docsectiontext>
        <div class="card p-0 overflow-hidden">
            <div class="grid gap-4 md:grid-cols-2">
                <p-galaxy [hueShift]="220" [saturation]="0.8" [density]="1.6" [mouseRepulsion]="false" style="height: 14rem"></p-galaxy>
                <p-galaxy [hueShift]="20" [saturation]="1" [glowIntensity]="0.6" [twinkleIntensity]="0.8" [disableAnimation]="true" style="height: 14rem"></p-galaxy>
            </div>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class GalaxyOptionsDoc {
    code = {
        html: `<div class="grid gap-4 md:grid-cols-2">
    <p-galaxy [hueShift]="220" [saturation]="0.8" [density]="1.6" [mouseRepulsion]="false" style="height: 14rem"></p-galaxy>
    <p-galaxy [hueShift]="20" [saturation]="1" [glowIntensity]="0.6" [twinkleIntensity]="0.8" [disableAnimation]="true" style="height: 14rem"></p-galaxy>
</div>`
    };
}
