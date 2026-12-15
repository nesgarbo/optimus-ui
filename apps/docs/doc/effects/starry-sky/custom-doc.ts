import { Component } from '@angular/core';
import { StarrySky } from '@openng/optimus-ui/effects/starry-sky';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'starry-sky-custom-doc',
    standalone: true,
    imports: [StarrySky, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Denser stars, a different sky color and custom shooting stars, or none at all.</p>
        </app-docsectiontext>
        <div class="card">
            <p-starry-sky class="block rounded-lg" style="height:22rem" skyColor="#3b1d5a" [stars]="{ density: 0.0004, allTwinkle: false }" [shootingStars]="{ starColor: '#fde68a', trailColor: '#f59e0b', minDelay: 600, maxDelay: 1800 }">
                <div class="flex items-center justify-center text-3xl font-semibold" style="height:22rem">Dusk</div>
            </p-starry-sky>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class StarrySkyCustomDoc {
    code = {
        html: `<p-starry-sky class="block rounded-lg" style="height:22rem" skyColor="#3b1d5a" [stars]="{ density: 0.0004, allTwinkle: false }" [shootingStars]="{ starColor: '#fde68a', trailColor: '#f59e0b', minDelay: 600, maxDelay: 1800 }">
    <div class="flex items-center justify-center text-3xl font-semibold" style="height:22rem">Dusk</div>
</p-starry-sky>`
    };
}
