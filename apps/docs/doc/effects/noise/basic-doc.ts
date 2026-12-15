import { Component } from '@angular/core';
import { Noise } from '@openng/optimus-ui/effects/noise';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'noise-basic-doc',
    standalone: true,
    imports: [Noise, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Place it over other content. It is absolutely positioned, covers its positioned parent and never takes pointer events.</p>
        </app-docsectiontext>
        <div class="card p-0 overflow-hidden">
            <div class="relative overflow-hidden" style="height: 22rem; background: linear-gradient(135deg, var(--p-blue-600), var(--p-purple-600))">
                <div class="flex items-center justify-center text-3xl font-semibold" style="height: 22rem; color: var(--p-surface-0)">Grain</div>
                <p-noise />
            </div>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class NoiseBasicDoc {
    code = {
        html: `<div class="relative overflow-hidden" style="height: 22rem; background: linear-gradient(135deg, var(--p-blue-600), var(--p-purple-600))">
    <div class="flex items-center justify-center text-3xl font-semibold" style="height: 22rem; color: var(--p-surface-0)">Grain</div>
    <p-noise />
</div>`
    };
}
