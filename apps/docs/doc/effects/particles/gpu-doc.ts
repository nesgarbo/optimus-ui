import { Component, signal } from '@angular/core';
import { Particles } from '@openng/optimus-ui/effects/particles';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'particles-gpu-doc',
    standalone: true,
    imports: [Particles, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                With WebGPU the particle state lives in a storage buffer, a compute shader updates it every frame and one instanced draw renders it, so 100k particles stay smooth. Without WebGPU the same inputs run on Canvas2D. The active backend is
                exposed by the <i>backend</i> signal.
            </p>
        </app-docsectiontext>
        <div class="card">
            <div class="mb-3 flex flex-wrap items-center gap-3">
                @for (n of counts; track n) {
                    <button type="button" class="rounded border border-surface px-3 py-1" [class.font-bold]="n === quantity()" (click)="quantity.set(n)">{{ n.toLocaleString() }}</button>
                }
                <span class="ml-auto">Particles: <b>{{ quantity().toLocaleString() }}</b> | Backend: <b>{{ p.backend() }}</b></span>
            </div>
            <p-particles #p class="block rounded-lg" style="height:24rem" [quantity]="quantity()" [size]="0.6" />
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class ParticlesGpuDoc {
    counts = [1000, 10000, 100000, 250000];
    quantity = signal(100000);
    code = {
        html: `<p-particles #p [quantity]="100000" />
Backend: {{ p.backend() }}`
    };
}
