import { Component } from '@angular/core';
import { DarkVeil } from '@openng/optimus-ui/effects/dark-veil';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'dark-veil-effects-doc',
    standalone: true,
    imports: [DarkVeil, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Rotate the colors with <i>hueShift</i> and add a CRT feel with scanlines, grain and <i>warpAmount</i>.</p>
        </app-docsectiontext>
        <div class="card p-0 overflow-hidden">
            <p-dark-veil [hueShift]="180" [scanlineIntensity]="0.4" [scanlineFrequency]="2" [noiseIntensity]="0.08" [warpAmount]="0.6" style="height: 18rem">
                <div class="flex items-center justify-center text-2xl font-semibold" style="height: 18rem">Retro veil</div>
            </p-dark-veil>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class DarkVeilEffectsDoc {
    code = {
        html: `<p-dark-veil [hueShift]="180" [scanlineIntensity]="0.4" [scanlineFrequency]="2" [noiseIntensity]="0.08" [warpAmount]="0.6" style="height: 18rem">
    <div class="flex items-center justify-center text-2xl font-semibold" style="height: 18rem">Retro veil</div>
</p-dark-veil>`
    };
}
