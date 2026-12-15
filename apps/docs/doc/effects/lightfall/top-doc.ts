import { Component } from '@angular/core';
import { Lightfall } from '@openng/optimus-ui/effects/lightfall';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'lightfall-top-doc',
    standalone: true,
    imports: [Lightfall, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Start the beam at the top edge in another color and lower the quality for less GPU work.</p>
        </app-docsectiontext>
        <div class="card">
            <p-lightfall class="block rounded-lg" style="height:26rem" origin="top" color="var(--p-cyan-400)" [quality]="0.5" [wispDensity]="1.5">
                <div class="relative flex items-center justify-center text-3xl font-semibold" style="height:26rem">Cyan beam</div>
            </p-lightfall>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class LightfallTopDoc {
    code = {
        html: `<p-lightfall class="block rounded-lg" style="height:26rem" origin="top" color="var(--p-cyan-400)" [quality]="0.5" [wispDensity]="1.5">
    <div class="relative flex items-center justify-center text-3xl font-semibold" style="height:26rem">Cyan beam</div>
</p-lightfall>`
    };
}
