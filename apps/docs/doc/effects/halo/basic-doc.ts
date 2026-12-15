import { Component } from '@angular/core';
import { Halo } from '@openng/optimus-ui/effects/halo';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'halo-basic-doc',
    standalone: true,
    imports: [Halo, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>The drift is a CSS animation. The pointer easing runs on a single animation frame loop that stops once the glow settles.</p>
        </app-docsectiontext>
        <div class="card">
            <p-halo class="block rounded-lg" style="height:22rem">
                <div class="relative flex items-center justify-center text-3xl font-semibold" style="height:22rem">Halo</div>
            </p-halo>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class HaloBasicDoc {
    code = {
        html: `<p-halo class="block rounded-lg" style="height:22rem">
    <div class="relative flex items-center justify-center text-3xl font-semibold" style="height:22rem">Halo</div>
</p-halo>`
    };
}
