import { Component } from '@angular/core';
import { Particles } from '@openng/optimus-ui/effects/particles';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'particles-drift-doc',
    standalone: true,
    imports: [Particles, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Give every particle a base velocity and make them larger.</p>
        </app-docsectiontext>
        <div class="card">
            <p-particles class="block rounded-lg" style="height:20rem" color="#38bdf8" [quantity]="80" [size]="1.2" [vy]="-0.4" [speed]="2">
                <div class="flex items-center justify-center text-3xl font-semibold" style="height:20rem">Rising</div>
            </p-particles>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class ParticlesDriftDoc {
    code = {
        html: `<p-particles class="block rounded-lg" style="height:20rem" color="#38bdf8" [quantity]="80" [size]="1.2" [vy]="-0.4" [speed]="2">
    <div class="flex items-center justify-center text-3xl font-semibold" style="height:20rem">Rising</div>
</p-particles>`
    };
}
