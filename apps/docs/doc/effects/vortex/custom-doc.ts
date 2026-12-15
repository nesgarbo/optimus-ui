import { Component } from '@angular/core';
import { Vortex } from '@openng/optimus-ui/effects/vortex';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'vortex-custom-doc',
    standalone: true,
    imports: [Vortex, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Set the colors, the number of waves, the stroke width, the blur and the duration.</p>
        </app-docsectiontext>
        <div class="card p-0 overflow-hidden">
            <p-vortex [firstGradientColors]="['var(--p-cyan-400)', 'var(--p-blue-500)']" [secondGradientColors]="['var(--p-pink-400)']" [waveAmount]="12" strokeWidth="14px" vortexBlur="6px" animationDuration="12s" style="height: 18rem">
                <div class="flex items-center justify-center text-2xl font-semibold" style="height: 18rem">Calmer vortex</div>
            </p-vortex>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class VortexCustomDoc {
    code = {
        html: `<p-vortex [firstGradientColors]="['var(--p-cyan-400)', 'var(--p-blue-500)']" [secondGradientColors]="['var(--p-pink-400)']" [waveAmount]="12" strokeWidth="14px" vortexBlur="6px" animationDuration="12s" style="height: 18rem">
    <div class="flex items-center justify-center text-2xl font-semibold" style="height: 18rem">Calmer vortex</div>
</p-vortex>`
    };
}
