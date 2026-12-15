import { Component } from '@angular/core';
import { BackgroundBeams } from '@openng/optimus-ui/effects/background-beams';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'background-beams-basic-doc',
    standalone: true,
    imports: [BackgroundBeams, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>SVG paths with SMIL-animated gradients, so no JavaScript runs per frame. Timings are seeded for stable server rendering. Pulses pause off screen.</p>
        </app-docsectiontext>
        <div class="card">
            <p-background-beams class="block rounded-lg" style="height:24rem">
                <div class="relative flex items-center justify-center text-3xl font-semibold" style="height:24rem">Beams</div>
            </p-background-beams>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class BackgroundBeamsBasicDoc {
    code = {
        html: `<p-background-beams class="block rounded-lg" style="height:24rem">
    <div class="relative flex items-center justify-center text-3xl font-semibold" style="height:24rem">Beams</div>
</p-background-beams>`
    };
}
