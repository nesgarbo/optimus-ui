import { Component } from '@angular/core';
import { Halo } from '@openng/optimus-ui/effects/halo';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'halo-position-doc',
    standalone: true,
    imports: [Halo, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Anchor the glow in a corner, resize it and recolor it. Turn interaction off for a purely ambient glow.</p>
        </app-docsectiontext>
        <div class="card">
            <p-halo
                class="block rounded-lg"
                style="height:22rem"
                position="top-right"
                [size]="260"
                [interactive]="false"
                colors="#fde68a 10%, #fb7185 55%, #6366f1 100%"
                [shadowColors]="['rgba(253,230,138,0.6)', 'rgba(251,113,133,0.4)', 'rgba(99,102,241,0.5)']"
            >
                <div class="relative flex items-center justify-center text-3xl font-semibold" style="height:22rem">Corner glow</div>
            </p-halo>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class HaloPositionDoc {
    code = {
        html: `<p-halo class="block rounded-lg" style="height:22rem" position="top-right" [size]="260" [interactive]="false" colors="#fde68a 10%, #fb7185 55%, #6366f1 100%" [shadowColors]="['rgba(253,230,138,0.6)', 'rgba(251,113,133,0.4)', 'rgba(99,102,241,0.5)']">
    <div class="relative flex items-center justify-center text-3xl font-semibold" style="height:22rem">Corner glow</div>
</p-halo>`
    };
}
